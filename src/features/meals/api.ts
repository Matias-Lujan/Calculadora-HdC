import { FunctionsHttpError } from '@supabase/supabase-js'
import { z } from 'zod'
import { GlucoseError, UnauthorizedError } from '../../lib/errors.ts'
import { supabase } from '../../lib/supabase.ts'
import { mealWindow } from './glucoseChart.ts'
import { glucoseSuccessSchema } from '../../../supabase/functions/glucose-latest/contract.ts'
import {
  glucoseErrorSchema,
  type GlucoseReading,
  lastBasalSchema,
  type LastBasal,
  listedMealSchema,
  mealMarkSchema,
  type MealMark,
  recentMealSchema,
  savedGlucoseReadingSchema,
  type SavedGlucoseReading,
  referenceFoodSchema,
  savedMealSchema,
  type CreateMealPayload,
  type MealToSave,
  type MealsPage,
  type RecordToSave,
  type NewTableFood,
  type RecentMeal,
  type ReferenceFood,
  type SavedMeal,
  type SavedMealResult,
} from './types.ts'

// RLS lets each user insert and read only their own meals (spec §7.3).
// user_id is not sent: the column default (auth.uid()) sets it.

const insertedIdSchema = z.object({ id: z.string() })

/**
 * The USDA foods of the reference table (spec §5.2) that are eaten as they
 * are (`as_eaten`, spec §14 #51), all at once: they are
 * fewer than the 1000 rows a Supabase response is cut at. Any signed-in
 * user can read them (spec §7.3).
 */
export async function fetchReferenceFoods(): Promise<ReferenceFood[]> {
  const { data, error } = await supabase
    .from('reference_foods')
    .select(
      'reference_db, reference_code, description_original, name_es, state, carbs_per_100g',
    )
    .eq('reference_db', 'usda_fdc')
    .eq('state', 'as_eaten')
  if (error) throw error
  return z.array(referenceFoodSchema).parse(data as unknown)
}

/**
 * The id of the user's copy of a reference table food (spec §6.2, §14 #51):
 * the oldest active one with that code, read from the server (not the
 * cache). If there is none, the copy is inserted. There is no unique index:
 * two tabs saving at once can leave two copies, which is accepted.
 */
export async function findOrCreateTableFood(
  copy: NewTableFood,
): Promise<string> {
  const { data, error } = await supabase
    .from('foods')
    .select('id')
    .eq('source', 'reference')
    .eq('reference_db', copy.reference_db)
    .eq('reference_code', copy.reference_code)
    .is('archived_at', null)
    .order('created_at')
    .limit(1)
    .maybeSingle()
  if (error) throw error
  if (data !== null) return insertedIdSchema.parse(data as unknown).id

  const { data: inserted, error: insertError } = await supabase
    .from('foods')
    .insert(copy)
    .select('id')
    .single()
  if (insertError) throw insertError
  return insertedIdSchema.parse(inserted as unknown).id
}

/**
 * Saves a record and returns its id. A record of another kind than a
 * counted meal (insulin only, or eaten without counting, spec §6.6) has no
 * items: it goes straight to create_meal, with an empty list.
 *
 * For a counted meal, first, each reference table food of the meal (one per
 * code, in order) is resolved to its copy in the catalog, with
 * findOrCreateTableFood. If one fails, its error is thrown and the meal is not saved; the copies already
 * created stay, and a retry finds them (spec §14 #51).
 *
 * Then the meal and all its items are saved in a single call to the
 * create_meal function (spec §7.2), which inserts them in one transaction:
 * all or nothing. Its error is thrown as is. It carries the key of the meal
 * (`clientKey`): if that user already saved a meal with that key (a retry
 * after a lost answer, or saving again after coming back to Inicio), the
 * function inserts nothing and returns the id of that meal.
 */
export async function createMeal(
  record: RecordToSave,
  clientKey: string,
): Promise<string> {
  if ('kind' in record) {
    // Without food: no items and nothing to resolve.
    return callCreateMeal({
      meal: { ...record, client_key: clientKey },
      items: [],
    })
  }
  const copies = new Map<string, string>()
  for (const { food } of record.items) {
    if ('copy' in food && !copies.has(food.copy.reference_code)) {
      copies.set(
        food.copy.reference_code,
        await findOrCreateTableFood(food.copy),
      )
    }
  }
  const payload: CreateMealPayload = {
    meal: { ...record.meal, kind: 'counted', client_key: clientKey },
    items: record.items.map(({ food, ...row }) => {
      const foodId =
        'id' in food ? food.id : copies.get(food.copy.reference_code)
      if (foodId === undefined) throw new Error('A table food was not resolved')
      return { ...row, food_id: foodId }
    }),
  }
  return callCreateMeal(payload)
}

/** One call to create_meal; returns the id of the meal. */
async function callCreateMeal(payload: CreateMealPayload): Promise<string> {
  const { data, error } = await supabase.rpc('create_meal', { payload })
  if (error) throw error
  return z.guid().parse(data as unknown)
}

// The history (spec §6.7, §14 #47): records of every kind (M17, #145).
// Deleted ones (deleted_at) never show, and neither do counted meals without
// items (left in dev by failed saves before create_meal, #46): the filter
// keeps a counted meal only with at least one item (null filtering on the
// embed), on the server, so the pages of the list keep their size.

/** Keeps every record but a counted meal without items. */
const WITH_ITEMS_IF_COUNTED = 'kind.neq.counted,meal_items.not.is.null'

/** Meals per page of the history list. */
export const MEALS_PAGE_SIZE = 50

/**
 * A page of the history list, most recent first, from `offset` (0-based).
 * It asks for one row more than the page: the extra row only says whether
 * there is a next page, and is not returned. created_at breaks ties between
 * meals eaten at the same instant, so the order is stable between pages.
 */
export async function fetchMealsPage(offset: number): Promise<MealsPage> {
  const { data, error } = await supabase
    .from('meals')
    .select(
      'id, eaten_at, kind, insulin_type, notes, total_carbs_g, calculated_dose_units, applied_dose_units, meal_items(position, food_name)',
    )
    .is('deleted_at', null)
    .or(WITH_ITEMS_IF_COUNTED)
    .order('eaten_at', { ascending: false })
    .order('created_at', { ascending: false })
    .range(offset, offset + MEALS_PAGE_SIZE)
  if (error) throw error
  // The items come in any order: the list sorts the names by position.
  const rows = z.array(listedMealSchema).parse(data as unknown)
  return {
    meals: rows.slice(0, MEALS_PAGE_SIZE),
    hasMore: rows.length > MEALS_PAGE_SIZE,
  }
}

/**
 * A saved meal with its items in order, from the values stored in the
 * record (never the catalog). Returns null when it does not exist, is
 * deleted, is another user's or is a counted meal without items. An id that is not a UUID
 * would make Postgres fail (22P02), so it is answered as "not found"
 * without querying (like fetchFood).
 */
export async function fetchMeal(id: string): Promise<SavedMeal | null> {
  if (!z.guid().safeParse(id).success) return null
  const { data, error } = await supabase
    .from('meals')
    .select(
      'id, eaten_at, kind, insulin_type, notes, carb_ratio_g_per_unit, total_carbs_g, calculated_dose_units, applied_dose_units, meal_items(position, food_id, food_name, food_brand, food_state, quantity_mode, units, unit_weight_g, grams, carbs_per_100g, cooking_factor, effective_carbs_per_100g, carbs_g)',
    )
    .eq('id', id)
    .is('deleted_at', null)
    .or(WITH_ITEMS_IF_COUNTED)
    .order('position', { referencedTable: 'meal_items' })
    .maybeSingle()
  if (error) throw error
  if (data === null) return null
  return savedMealSchema.parse(data as unknown)
}

/**
 * Soft-deletes a meal (spec §6.7): it leaves the history and cannot be
 * recovered. The client sets the date (the column has no default or
 * trigger). Not filtered by deleted_at is null, like archiveFood (#40):
 * deleting again only overwrites the date. The select policy of meals does
 * not filter deleted meals, so the row comes back, and .single() fails if
 * no row was updated (another user's, or one that does not exist).
 */
export async function deleteMeal(id: string): Promise<void> {
  const { error } = await supabase
    .from('meals')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
    .select('id')
    .single()
  if (error) throw error
}

/** How many of the last meals the shortcuts of an empty Inicio read. */
export const RECENT_MEALS_LIMIT = 30

/**
 * The last meals, for the shortcuts of an empty Inicio (spec §6.6): the
 * RECENT_MEALS_LIMIT most recent ones by eaten_at (like the history: not
 * deleted, with at least one item: only counted meals have items), each with what "Recientes", "A esta
 * hora comiste" and "Repetir" need. The items come in any order.
 */
export async function fetchRecentMeals(): Promise<RecentMeal[]> {
  const { data, error } = await supabase
    .from('meals')
    .select(
      'id, eaten_at, total_carbs_g, meal_items!inner(position, food_id, food_name, quantity_mode, units, grams)',
    )
    .is('deleted_at', null)
    .order('eaten_at', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(RECENT_MEALS_LIMIT)
  if (error) throw error
  return z.array(recentMealSchema).parse(data as unknown)
}

/**
 * The last basal insulin of the user (M18, UX-109): the most recent record
 * of only insulin of type basal, not deleted, or null if there is none.
 */
export async function fetchLastBasal(): Promise<LastBasal | null> {
  const { data, error } = await supabase
    .from('meals')
    .select('eaten_at, applied_dose_units')
    .eq('kind', 'insulin_only')
    .eq('insulin_type', 'basal')
    .is('deleted_at', null)
    .order('eaten_at', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return data === null ? null : lastBasalSchema.parse(data as unknown)
}

/**
 * Saves a meal from Inicio (spec §6.6). A correction (spec §6.7, "Corregir")
 * is two requests, without a function in the base: first the new meal is
 * created, all or nothing, with createMeal (if it fails, its error is
 * thrown and nothing is deleted); then the corrected one is soft-deleted.
 * That second step is not filtered by deleted_at (like deleteMeal): a retry
 * with the same key gets the meal already created and finds the corrected
 * one already deleted by the first attempt, and that ends well too (spec
 * §14 #85). If it fails (the network, or the meal no longer exists), the new
 * meal stays saved and `replacedDeleted` is false.
 */
export async function saveMeal({
  record,
  replaces,
  clientKey,
}: MealToSave): Promise<SavedMealResult> {
  const id = await createMeal(record, clientKey)
  if (replaces === null) return { id, replacedDeleted: null }
  try {
    const { error } = await supabase
      .from('meals')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', replaces)
      .select('id')
      .single()
    if (error) throw error
    return { id, replacedDeleted: true }
  } catch {
    return { id, replacedDeleted: false }
  }
}

/**
 * glucose-latest makes four calls to LibreLinkUp at most, of up to 10 s
 * each (spec §9.8): the client waits a bit longer.
 */
const GLUCOSE_TIMEOUT_MS = 45_000

/**
 * The error to throw for a failed call to glucose-latest: a 401 (from the
 * function or the platform, whatever its body) is UnauthorizedError; an
 * expected error of §9.8 is a GlucoseError; anything else (INTERNAL_ERROR,
 * a body that is not JSON, the network) is thrown as it came.
 */
async function glucoseFailure(error: unknown): Promise<unknown> {
  if (!(error instanceof FunctionsHttpError)) return error
  const response: unknown = error.context
  if (!(response instanceof Response)) return error
  if (response.status === 401) return new UnauthorizedError()
  const body: unknown = await response.json().catch(() => null)
  const parsed = glucoseErrorSchema.safeParse(body)
  if (!parsed.success) return error
  const { code, retryable, retry_at } = parsed.data.error
  return new GlucoseError(code, retryable, retry_at ?? null)
}

/**
 * The last reading of the sensor (spec §6.9, §9.8), validated with zod;
 * null if the sensor has none right now. A 200 with another shape throws.
 */
export async function fetchLatestGlucose(): Promise<GlucoseReading | null> {
  const { data, error } = await supabase.functions.invoke('glucose-latest', {
    timeout: GLUCOSE_TIMEOUT_MS,
  })
  if (error) throw await glucoseFailure(error)
  return glucoseSuccessSchema.parse(data as unknown).reading
}

/** The chart covers the last 24 hours (spec §6.10). */
const GLUCOSE_DAY_MS = 24 * 60 * 60 * 1000

/** The start of the last 24 hours, as the filters of the chart use it. */
function dayStart(): string {
  return new Date(Date.now() - GLUCOSE_DAY_MS).toISOString()
}

/**
 * The saved readings of the last 24 hours (spec §6.10, §7.1), oldest
 * first. RLS lets each user read only their own. About 96 graph points
 * plus at most one live reading every 5 min (about 288): under 400 rows,
 * far from the 1000 a response is cut at.
 */
export async function fetchGlucoseDay(): Promise<SavedGlucoseReading[]> {
  const { data, error } = await supabase
    .from('glucose_readings')
    .select('measured_at, mgdl')
    .gte('measured_at', dayStart())
    .order('measured_at', { ascending: true })
  if (error) throw error
  return z.array(savedGlucoseReadingSchema).parse(data as unknown)
}

/**
 * The saved readings of the window of a meal (UX-56, #121): from 1 hour
 * before it to 4 hours after, both ends included, oldest first. They are
 * kept with the meal (#123), so they are there after the 24 hours too. At
 * most about 20 graph points and 60 live readings.
 */
export async function fetchMealGlucose(
  eatenAt: string,
): Promise<SavedGlucoseReading[]> {
  const { start, end } = mealWindow(Date.parse(eatenAt))
  const { data, error } = await supabase
    .from('glucose_readings')
    .select('measured_at, mgdl')
    .gte('measured_at', new Date(start).toISOString())
    .lte('measured_at', new Date(end).toISOString())
    .order('measured_at', { ascending: true })
  if (error) throw error
  return z.array(savedGlucoseReadingSchema).parse(data as unknown)
}

/**
 * The records (not deleted) eaten from `from` on and, if `to` is given, up
 * to it (both included), oldest first, for the marks of a glucose chart
 * (spec §6.10, UX-57), of every kind (M17, #145): the time, the id and what
 * names each one (the names of the foods, the dose of insulin alone, the
 * description of a meal not counted), never carbs (#102). A counted meal
 * without items (it should not exist, #46) is dropped. The items come in
 * any order.
 */
async function fetchMealMarks(from: string, to?: string): Promise<MealMark[]> {
  let query = supabase
    .from('meals')
    .select(
      'id, eaten_at, kind, insulin_type, notes, applied_dose_units, meal_items(position, food_name)',
    )
    .is('deleted_at', null)
    .gte('eaten_at', from)
  if (to !== undefined) query = query.lte('eaten_at', to)
  const { data, error } = await query.order('eaten_at', { ascending: true })
  if (error) throw error
  return z
    .array(mealMarkSchema)
    .parse(data as unknown)
    .filter((mark) => mark.kind !== 'counted' || mark.meal_items.length > 0)
}

/** The meals of the last 24 hours, for the marks of the chart (spec §6.10). */
export function fetchDayMealMarks(): Promise<MealMark[]> {
  return fetchMealMarks(dayStart())
}

/**
 * The meals of the window of a meal (UX-56), itself included, for the
 * marks of its chart.
 */
export function fetchMealMarksAround(eatenAt: string): Promise<MealMark[]> {
  const { start, end } = mealWindow(Date.parse(eatenAt))
  return fetchMealMarks(
    new Date(start).toISOString(),
    new Date(end).toISOString(),
  )
}
