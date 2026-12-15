import { FunctionsHttpError } from '@supabase/supabase-js'
import { z } from 'zod'
import { GlucoseError, UnauthorizedError } from '../../lib/errors.ts'
import type { ReferenceTable } from '../../lib/referenceTables.ts'
import { supabase } from '../../lib/supabase.ts'
import { mealWindow } from './glucoseChart.ts'
import { glucoseSuccessSchema } from '../../../supabase/functions/glucose-latest/contract.ts'
import {
  chartWorkoutSchema,
  type ChartWorkout,
  glucoseErrorSchema,
  type GlucoseReading,
  lastBasalSchema,
  type LastBasal,
  listedMealSchema,
  type ListedMeal,
  mealMarkSchema,
  type MealMark,
  recentMealSchema,
  savedGlucoseReadingSchema,
  type SavedGlucoseReading,
  referenceFoodSchema,
  savedMealSchema,
  type CreateEntryPayload,
  type EntryToSave,
  type NewMealItem,
  type SavedEntryResult,
  type MealsPage,
  type NewTableFood,
  type RecentMeal,
  type ReferenceFood,
  type SavedEntry,
} from './types.ts'

// RLS lets each user insert and read only their own meals (spec §7.3).
// user_id is not sent: the column default (auth.uid()) sets it.

const insertedIdSchema = z.object({ id: z.string() })

/**
 * The foods of the given tables the app brings (spec §5.2, §6.2, M26, M28)
 * that are eaten as they are (`as_eaten`, spec §14 #51): only the tables the
 * user has on, since the newer ones start off and asking for all of them
 * would bring about 2000 rows nobody uses. One request per table, at the
 * same time, so each one stays under the 1000 rows a Supabase response is
 * cut at. No tables, no request. If one fails, it throws. Any signed-in user
 * can read them (spec §7.3).
 */
export async function fetchReferenceFoods(
  tables: readonly ReferenceTable[],
): Promise<ReferenceFood[]> {
  const rows = await Promise.all(
    tables.map(async (db) => {
      const { data, error } = await supabase
        .from('reference_foods')
        .select(
          'reference_db, reference_code, description_original, name_es, state, carbs_per_100g',
        )
        .eq('reference_db', db)
        .eq('state', 'as_eaten')
      if (error) throw error
      return z.array(referenceFoodSchema).parse(data as unknown)
    }),
  )
  return rows.flat()
}

/** The key of a table food: the same code can be in two tables. */
function tableKey(copy: NewTableFood): string {
  return `${copy.reference_db}:${copy.reference_code}`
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
 * Resolves each reference table food of the items (one per table and code,
 * in order) to its copy in the catalog, with findOrCreateTableFood: the id
 * of each copy, by tableKey. If one fails, its error is thrown; the copies already
 * created stay, and a retry finds them (spec §14 #51).
 */
async function resolveTableFoods(
  items: NewMealItem[],
): Promise<Map<string, string>> {
  const copies = new Map<string, string>()
  for (const { food } of items) {
    if ('copy' in food && !copies.has(tableKey(food.copy))) {
      copies.set(tableKey(food.copy), await findOrCreateTableFood(food.copy))
    }
  }
  return copies
}

/** The items, with each food turned into its food_id. */
function withFoodIds(
  items: NewMealItem[],
  copies: Map<string, string>,
): (Omit<NewMealItem, 'food'> & { food_id: string })[] {
  return items.map(({ food, ...row }) => {
    const foodId = 'id' in food ? food.id : copies.get(tableKey(food.copy))
    if (foodId === undefined) throw new Error('A table food was not resolved')
    return { ...row, food_id: foodId }
  })
}

// The history (spec §6.7, §14 #47): records of every kind (M17, #145).
// Deleted ones (deleted_at) never show, and neither do counted meals without
// items (left in dev by failed saves before create_meal, #46): the filter
// keeps a counted meal only with at least one item (null filtering on the
// embed), on the server, so the pages of the list keep their size.

/** Keeps every record but a counted meal without items. */
const WITH_ITEMS_IF_COUNTED = 'kind.neq.counted,meal_items.not.is.null'

/** What a row of the history shows of a record (listedMealSchema). */
const LISTED_MEAL_COLUMNS =
  'id, eaten_at, kind, insulin_type, notes, total_carbs_g, calculated_dose_units, applied_dose_units, meal_items(position, food_name)'

/** Meals per page of the history list. */
export const MEALS_PAGE_SIZE = 50

/**
 * A page of the history list, most recent first, from `offset` (0-based).
 * It asks for one row more than the page: the extra row only says whether
 * there is a next page, and is not returned. created_at, and then id, break
 * ties between records eaten at the same instant (the records of an entry
 * share eaten_at and can share created_at), so the order is stable between
 * pages. The list then puts each entry in its order (inEntryOrder).
 */
export async function fetchMealsPage(offset: number): Promise<MealsPage> {
  const { data, error } = await supabase
    .from('meals')
    .select(LISTED_MEAL_COLUMNS)
    .is('deleted_at', null)
    .or(WITH_ITEMS_IF_COUNTED)
    .order('eaten_at', { ascending: false })
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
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
 * The records of a day of the history (UX-190), with `from <= eaten_at <
 * to` (dayRange: the day of Buenos Aires), with the same filters and order
 * as the list. All of them: a day has far fewer than the 1000 rows a
 * response can carry.
 */
export async function fetchDayMeals(range: {
  from: string
  to: string
}): Promise<ListedMeal[]> {
  const { data, error } = await supabase
    .from('meals')
    .select(LISTED_MEAL_COLUMNS)
    .is('deleted_at', null)
    .or(WITH_ITEMS_IF_COUNTED)
    .gte('eaten_at', range.from)
    .lt('eaten_at', range.to)
    .order('eaten_at', { ascending: false })
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
  if (error) throw error
  return z.array(listedMealSchema).parse(data as unknown)
}

const eatenAtSchema = z.object({ eaten_at: z.string() })

/**
 * Everything noted at the same time as a record (UX-188): the records not
 * deleted with exactly its eaten_at (the link of an entry, decisions #162),
 * the meal first and then the insulins, rapid before basal. Each comes from
 * the values stored in the record (never the catalog), a counted meal with
 * its items in order. Any record of the entry gives the same entry; `record`
 * is the one asked for. Returns null when it does not exist, is deleted, is
 * another user's or is a counted meal without items. An id that is not a
 * UUID would make Postgres fail (22P02), so it is answered as "not found"
 * without querying (like fetchFood). Two readings: the instant of the
 * record, then everything at that instant.
 */
export async function fetchEntry(id: string): Promise<SavedEntry | null> {
  if (!z.guid().safeParse(id).success) return null
  const found = await supabase
    .from('meals')
    .select('eaten_at')
    .eq('id', id)
    .is('deleted_at', null)
    .maybeSingle()
  if (found.error) throw found.error
  if (found.data === null) return null
  const { eaten_at } = eatenAtSchema.parse(found.data as unknown)
  const { data, error } = await supabase
    .from('meals')
    .select(
      'id, eaten_at, kind, insulin_type, notes, carb_ratio_g_per_unit, total_carbs_g, calculated_dose_units, applied_dose_units, meal_items(position, food_id, food_name, food_brand, food_state, quantity_mode, units, unit_weight_g, grams, carbs_per_100g, cooking_factor, effective_carbs_per_100g, carbs_g)',
    )
    .eq('eaten_at', eaten_at)
    .is('deleted_at', null)
    .or(WITH_ITEMS_IF_COUNTED)
    // The meals have no insulin_type: null goes first.
    .order('insulin_type', { ascending: false, nullsFirst: true })
    .order('created_at', { ascending: true })
    .order('id', { ascending: true })
    .order('position', { referencedTable: 'meal_items' })
  if (error) throw error
  const records = z.array(savedMealSchema).parse(data as unknown)
  // Postgres reads a UUID in capitals as the same one.
  const record = records.find(
    (saved) => saved.id.toLowerCase() === id.toLowerCase(),
  )
  // Deleted between both readings, or a counted meal without items.
  if (record === undefined) return null
  return { record, records }
}

/**
 * Soft-deletes the records of an entry (spec §6.7, UX-188) in a single
 * request: they leave the history and cannot be recovered. The client sets
 * the date (the column has no default or trigger). Not filtered by
 * deleted_at is null, like archiveFood (#40): deleting again only
 * overwrites the date. The select policy of meals does not filter deleted
 * meals, so each updated row comes back: fewer rows than ids (another
 * user's, or one that does not exist) is an error.
 */
export async function deleteEntry(ids: readonly string[]): Promise<void> {
  if (ids.length === 0) return
  const { data, error } = await supabase
    .from('meals')
    .update({ deleted_at: new Date().toISOString() })
    .in('id', ids)
    .select('id')
  if (error) throw error
  const deleted = z.array(insertedIdSchema).parse(data as unknown)
  if (deleted.length !== ids.length) {
    throw new Error('Not every record of the entry was deleted')
  }
}

/** How many of the last meals the shortcuts of an empty Inicio read. */
export const RECENT_MEALS_LIMIT = 30

/**
 * The last meals, for the shortcuts of an empty Inicio (spec §6.6): the
 * RECENT_MEALS_LIMIT most recent ones by eaten_at (like the history: not
 * deleted, with at least one item: only counted meals have items), each
 * with what "Recientes" and "A esta hora comiste" need. The items come in
 * any order.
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
 * The second step of saving an edit (spec §6.7, #76), after the new records
 * are created: soft-deletes the records it replaces, in a single request.
 * It is not filtered by deleted_at (like deleteEntry): a retry with the same
 * key gets the records already created and finds the replaced ones already
 * deleted by the first attempt, and that ends well too (spec §14 #85). Each
 * updated row comes back (as in deleteEntry). Null without ids, true if all
 * were deleted and false if that failed or fewer rows came back (the
 * network, or a record that no longer exists): the new records stay saved.
 */
async function deleteReplaced(
  replaces: readonly string[],
): Promise<boolean | null> {
  if (replaces.length === 0) return null
  try {
    const { data, error } = await supabase
      .from('meals')
      .update({ deleted_at: new Date().toISOString() })
      .in('id', replaces)
      .select('id')
    if (error) throw error
    const deleted = z.array(insertedIdSchema).parse(data as unknown)
    return deleted.length === replaces.length
  } catch {
    return false
  }
}

/**
 * Saves an entry of the "Anotar" sheet (M18, spec §6.6): its records (the
 * meal, the rapid insulin, the basal insulin) in a single call to the
 * create_entry function (spec §7.2), all or nothing, and returns their ids
 * in the order of `records`. First, the reference table foods of a counted
 * meal are resolved to their copy in the catalog (resolveTableFoods). The base derives the key of each
 * record from `clientKey`: a retry of the same entry returns the same ids
 * and creates nothing new. An edit then soft-deletes the records it
 * replaces (deleteReplaced): only after creating, never if creating failed.
 */
export async function saveEntry({
  records,
  eatenAt,
  replaces,
  clientKey,
}: EntryToSave): Promise<SavedEntryResult> {
  const payload: CreateEntryPayload = {
    eaten_at: eatenAt,
    client_key: clientKey,
    records: [],
  }
  for (const record of records) {
    if ('kind' in record) {
      payload.records.push({ meal: record, items: [] })
    } else {
      const copies = await resolveTableFoods(record.items)
      payload.records.push({
        meal: { ...record.meal, kind: 'counted' },
        items: withFoodIds(record.items, copies),
      })
    }
  }
  const { data, error } = await supabase.rpc('create_entry', { payload })
  if (error) throw error
  const ids = z
    .array(z.guid())
    .length(records.length)
    .parse(data as unknown)
  return { ids, replacedDeleted: await deleteReplaced(replaces) }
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
 * The workouts that cross the last 24 hours (M22, UX-138): the ones that
 * ended after its start, oldest first. RLS lets each user read only their
 * own. A few a day at most.
 */
export async function fetchDayWorkouts(): Promise<ChartWorkout[]> {
  const { data, error } = await supabase
    .from('workouts')
    .select(
      'external_id, activity_type, started_at, ended_at, active_kcal, details',
    )
    .gt('ended_at', dayStart())
    .order('started_at', { ascending: true })
  if (error) throw error
  return z.array(chartWorkoutSchema).parse(data as unknown)
}

/**
 * The workouts that cross the window of a meal (M22, UX-141): the ones that
 * ended after 1 hour before it and started before 4 hours after, oldest
 * first, of any day. RLS lets each user read only their own.
 */
export async function fetchMealWorkouts(
  eatenAt: string,
): Promise<ChartWorkout[]> {
  const { start, end } = mealWindow(Date.parse(eatenAt))
  const { data, error } = await supabase
    .from('workouts')
    .select(
      'external_id, activity_type, started_at, ended_at, active_kcal, details',
    )
    .gt('ended_at', new Date(start).toISOString())
    .lt('started_at', new Date(end).toISOString())
    .order('started_at', { ascending: true })
  if (error) throw error
  return z.array(chartWorkoutSchema).parse(data as unknown)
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
