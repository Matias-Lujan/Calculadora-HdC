import { z } from 'zod'
import type { QuantityMode } from '../../domain/dose/index.ts'
import type { Tables, TablesInsert } from '../../lib/database.types.ts'
import { GLUCOSE_ERROR_CODES } from '../../lib/errors.ts'
import type { Food } from '../../lib/foods.ts'
import {
  REFERENCE_TABLES,
  type ReferenceTable,
} from '../../lib/referenceTables.ts'

type ReferenceFoodRow = Pick<
  Tables<'reference_foods'>,
  | 'reference_db'
  | 'reference_code'
  | 'description_original'
  | 'name_es'
  | 'state'
  | 'carbs_per_100g'
>

/**
 * A food of the reference tables (spec §5.2), as the meal screen reads it.
 * Only the rows of the tables the app brings (M26) of foods eaten as they
 * are (`as_eaten`) are read: a
 * `raw_cooked` one would need a cooking factor the table does not have
 * (spec §6.2, §14 #51).
 */
export const referenceFoodSchema = z.object({
  reference_db: z.enum(REFERENCE_TABLES),
  reference_code: z.string(),
  description_original: z.string(),
  name_es: z.string(),
  state: z.literal('as_eaten'),
  carbs_per_100g: z.number(),
}) satisfies z.ZodType<ReferenceFoodRow>

export type ReferenceFood = z.infer<typeof referenceFoodSchema>

/**
 * A food that can go in a meal: a food of the catalog, or a food of the
 * reference table not copied to the catalog yet (`id === null`, spec §6.2).
 */
export type MealFood = Omit<Food, 'id'> & { id: string | null }

/**
 * One item of the meal being entered, as the form holds it.
 * - `key`: stable id of the item in the form (React key and field id). Its
 *   position in the meal is its index in the list.
 * - `food`: a copy of the food row taken when it was picked. Editing or
 *   archiving the food afterwards does not change the item, so what is
 *   saved is what was shown.
 * - `quantityText`: the quantity field, as typed (spec §8.7).
 */
export type MealItemDraft = {
  key: number
  food: MealFood
  quantityMode: QuantityMode
  quantityText: string
}

/**
 * The copy of a reference table food that saveEntry looks for in the
 * catalog, or inserts if there is none (spec §6.2). Without user_id (column
 * default, auth.uid()).
 */
export type NewTableFood = Required<
  Pick<
    TablesInsert<'foods'>,
    | 'name'
    | 'brand'
    | 'source'
    | 'state'
    | 'carbs_per_100g'
    | 'reference_db'
    | 'reference_code'
    | 'reference_description'
  >
> & {
  source: 'reference'
  reference_db: ReferenceTable
  reference_code: string
}

/**
 * The food an item points to: a food of the catalog (its id), or the copy
 * of a reference table food that saveEntry resolves before the meal.
 */
export type MealItemFood = { id: string } | { copy: NewTableFood }

/**
 * A counted meal to insert (spec §7.1): the calculation result and the
 * values that produced it (required for this kind, though the columns allow
 * null). Without id, user_id (column default, auth.uid()), notes
 * (not entered yet), deleted_at and created_at.
 */
export type NewMeal = {
  [
    K in
      | 'eaten_at'
      | 'carb_ratio_g_per_unit'
      | 'total_carbs_g'
      | 'calculated_dose_units'
      | 'calc_version'
  ]-?: NonNullable<TablesInsert<'meals'>[K]>
} & {
  /** Always given: saving asks for it (spec §6.6), though the column allows null. */
  applied_dose_units: number
}

/**
 * An item of a meal to insert: a copy of the food values used and the
 * result of its calculation (spec §6.7), and the food it points to.
 * saveEntry turns `food` into food_id (resolving the copy of a reference
 * table food first); create_meal sets meal_id, and id and user_id come from
 * the column defaults.
 */
export type NewMealItem = Required<
  Omit<TablesInsert<'meal_items'>, 'id' | 'user_id' | 'meal_id' | 'food_id'>
> & { food: MealItemFood }

/** A counted meal and its items, in order, with its dose (toNewMealRecord). */
export type NewMealRecord = {
  meal: NewMeal
  items: NewMealItem[]
}

/**
 * Which insulin a record of only insulin is (M18, spec §6.6, #152): rapid
 * (the one of the meals) or basal ("Lenta"). The insulin of a meal is
 * always rapid.
 */
export const INSULIN_TYPES = ['rapid', 'basal'] as const

export type InsulinType = (typeof INSULIN_TYPES)[number]

// "Anotar" (M18, spec §6.6, §7.2): what was eaten and the insulin, saved
// together with create_entry, each part as its own record. The meal never
// carries a dose (its insulin is the rapid record), and no record carries
// eaten_at nor client_key: the entry has them, and the base sets them on
// every record.

/** A counted meal of an entry: the calculation, without a dose. */
export type EntryCountedRecord = {
  meal: Omit<NewMeal, 'eaten_at' | 'applied_dose_units'>
  items: NewMealItem[]
}

/** Something eaten without counting it, with its optional description. */
export type EntryUncountedRecord = {
  kind: 'unknown_carbs'
  notes: string | null
}

/**
 * An insulin of an entry, without food (spec §6.6): kind insulin_only, with
 * how many units (greater than 0), which insulin it is and nothing of the
 * calculation.
 */
export type EntryInsulinRecord = {
  kind: 'insulin_only'
  applied_dose_units: number
  insulin_type: InsulinType
}

/** One part of an entry: the meal (counted or not) or an insulin. */
export type EntryRecord =
  EntryCountedRecord | EntryUncountedRecord | EntryInsulinRecord

/**
 * What saving an entry sends: its records in order (the meal, the rapid
 * insulin, the basal insulin, each one optional), the instant they share,
 * the ids of the records it replaces (an edit; empty for a new entry) and
 * the key of the entry in progress (spec §7.2).
 */
export type EntryToSave = {
  records: EntryRecord[]
  eatenAt: string
  replaces: readonly string[]
  clientKey: string
}

/**
 * The ids of the saved records, in the order of `records`, and, for an
 * edit, whether all the records it replaces were deleted (null for a new
 * entry).
 */
export type SavedEntryResult = {
  ids: string[]
  replacedDeleted: boolean | null
}

/**
 * The payload of the create_entry function (spec §7.2): the instant and the
 * key of the entry, and each record as create_meal reads it (the foods of a
 * counted meal already resolved to their food_id; the other kinds with an
 * empty list of items).
 */
export type CreateEntryPayload = {
  eaten_at: string
  client_key: string
  records: (
    | {
        meal: EntryCountedRecord['meal'] & { kind: 'counted' }
        items: (Omit<NewMealItem, 'food'> & { food_id: string })[]
      }
    | { meal: EntryUncountedRecord | EntryInsulinRecord; items: [] }
  )[]
}

// Saved records, as the history reads them (spec §6.7). The rows enter as
// `unknown` and are validated here. `eaten_at` comes from PostgREST with an
// offset ("2026-11-14T16:05:00+00:00"), which z.iso.datetime() only accepts
// with `offset: true`; z.number() rejects NaN and infinities.

type MealSummaryRow = Pick<
  Tables<'meals'>,
  | 'id'
  | 'eaten_at'
  | 'total_carbs_g'
  | 'calculated_dose_units'
  | 'applied_dose_units'
>

/**
 * The numbers of a counted meal in the history list. Unknown columns (like
 * kind, notes or the embed of its items) are dropped.
 */
export const mealSummarySchema = z.object({
  id: z.string(),
  eaten_at: z.iso.datetime({ offset: true }),
  total_carbs_g: z.number(),
  calculated_dose_units: z.number(),
  applied_dose_units: z.number().nullable(),
}) satisfies z.ZodType<MealSummaryRow>

export type MealSummary = z.infer<typeof mealSummarySchema>

// The other two kinds (spec §6.6) have none of the calculation values (null
// in the base, dropped here) nor items.

/**
 * A record of only insulin: its applied dose, greater than 0, and which
 * insulin it is.
 */
const insulinRecordSchema = z.object({
  kind: z.literal('insulin_only'),
  id: z.string(),
  eaten_at: z.iso.datetime({ offset: true }),
  applied_dose_units: z.number().positive(),
  insulin_type: z.enum(INSULIN_TYPES),
})

/**
 * Something eaten without counting it: the applied dose and the
 * description (notes), both optional.
 */
const uncountedRecordSchema = z.object({
  kind: z.literal('unknown_carbs'),
  id: z.string(),
  eaten_at: z.iso.datetime({ offset: true }),
  applied_dose_units: z.number().nullable(),
  notes: z.string().nullable(),
})

/** The name of a food of a meal, for the list and the marks of a chart. */
const listedMealItemSchema = z.object({
  position: z.number(),
  food_name: z.string(),
}) satisfies z.ZodType<Pick<Tables<'meal_items'>, 'position' | 'food_name'>>

/**
 * A record in the history list (spec §6.7), by its kind (M17). A counted
 * meal comes with the names of its foods, and without items it is not valid
 * (the reading leaves those out, #145).
 */
export const listedMealSchema = z.discriminatedUnion('kind', [
  mealSummarySchema.extend({
    kind: z.literal('counted'),
    meal_items: z.array(listedMealItemSchema).min(1),
  }),
  insulinRecordSchema,
  uncountedRecordSchema,
])

export type ListedMeal = z.infer<typeof listedMealSchema>

/** A counted meal of the history list. */
export type ListedCountedMeal = Extract<ListedMeal, { kind: 'counted' }>

/** One page of the history list; `hasMore` says whether there is a next one. */
export type MealsPage = {
  meals: ListedMeal[]
  hasMore: boolean
}

type SavedMealItemRow = Pick<
  Tables<'meal_items'>,
  | 'position'
  | 'food_id'
  | 'food_name'
  | 'food_brand'
  | 'food_state'
  | 'quantity_mode'
  | 'units'
  | 'unit_weight_g'
  | 'grams'
  | 'carbs_per_100g'
  | 'cooking_factor'
  | 'effective_carbs_per_100g'
  | 'carbs_g'
>

/**
 * An item of a saved meal: the copy of the food values and the result of
 * its calculation, as they were saved (spec §6.7), and the food it points
 * to (to edit the meal with today's values of that food). The
 * enums narrow the `text` columns to the values their CHECKs allow.
 */
export const savedMealItemSchema = z.object({
  position: z.number(),
  food_id: z.string(),
  food_name: z.string(),
  food_brand: z.string().nullable(),
  food_state: z.enum(['as_eaten', 'raw_cooked']),
  quantity_mode: z.enum(['grams', 'units']),
  units: z.number().nullable(),
  unit_weight_g: z.number().nullable(),
  grams: z.number(),
  carbs_per_100g: z.number(),
  cooking_factor: z.number().nullable(),
  effective_carbs_per_100g: z.number(),
  carbs_g: z.number(),
}) satisfies z.ZodType<SavedMealItemRow>

export type SavedMealItem = z.infer<typeof savedMealItemSchema>

/**
 * A saved record for the detail, by its kind (M17). A counted meal comes
 * with its items, and without them it is not valid.
 */
export const savedMealSchema = z.discriminatedUnion('kind', [
  mealSummarySchema.extend({
    kind: z.literal('counted'),
    carb_ratio_g_per_unit: z.number(),
    meal_items: z.array(savedMealItemSchema).min(1),
  }) satisfies z.ZodType<
    MealSummaryRow &
      Pick<Tables<'meals'>, 'carb_ratio_g_per_unit'> & {
        meal_items: SavedMealItemRow[]
      }
  >,
  insulinRecordSchema,
  uncountedRecordSchema,
])

export type SavedMeal = z.infer<typeof savedMealSchema>

/** A saved counted meal, with its items. */
export type SavedCountedMeal = Extract<SavedMeal, { kind: 'counted' }>

/**
 * Everything noted at the same time (UX-188): the records with the same
 * eaten_at, the meal first and then the insulins, rapid before basal, and
 * the one that was opened, which is one of them.
 */
export type SavedEntry = { record: SavedMeal; records: SavedMeal[] }

/**
 * What editing a meal reads of each item (spec §6.6): the
 * food it points to, its name as saved (for the notices) and the quantity
 * as it was entered.
 */
export const copyableMealItemSchema = savedMealItemSchema.pick({
  position: true,
  food_id: true,
  food_name: true,
  quantity_mode: true,
  units: true,
  grams: true,
})

export type CopyableMealItem = z.infer<typeof copyableMealItemSchema>

/**
 * A recent meal, for the shortcuts of an empty Inicio (spec §6.6): its
 * foods for "Recientes", and its time, names and carbs for "A esta hora
 * comiste".
 */
export const recentMealSchema = z.object({
  id: z.string(),
  eaten_at: z.iso.datetime({ offset: true }),
  total_carbs_g: z.number(),
  meal_items: z.array(copyableMealItemSchema).min(1),
}) satisfies z.ZodType<
  Pick<Tables<'meals'>, 'id' | 'eaten_at' | 'total_carbs_g'> & {
    meal_items: CopyableMealItem[]
  }
>

export type RecentMeal = z.infer<typeof recentMealSchema>

/**
 * The last basal insulin saved (M18, UX-109): when and how many units, for
 * "Última" under "Lenta" in the sheet of only insulin.
 */
export const lastBasalSchema = z.object({
  eaten_at: z.iso.datetime({ offset: true }),
  applied_dose_units: z.number().positive(),
})

export type LastBasal = z.infer<typeof lastBasalSchema>

/**
 * The last reading of the sensor, as glucose-latest answers it (spec §9.8).
 * Only shown on Inicio: it never goes into the calculation nor into a meal
 * (CLAUDE.md, rule 7).
 */
export type { GlucoseReading } from '../../../supabase/functions/glucose-latest/contract.ts'

/**
 * A saved reading of the last 24 hours (spec §6.10, §7.1), for the chart.
 * Only shown: never in the calculation nor in a meal (CLAUDE.md, rule 7).
 */
export const savedGlucoseReadingSchema = z.object({
  measured_at: z.iso.datetime({ offset: true }),
  mgdl: z.number(),
}) satisfies z.ZodType<Pick<Tables<'glucose_readings'>, 'measured_at' | 'mgdl'>>

export type SavedGlucoseReading = z.infer<typeof savedGlucoseReadingSchema>

/**
 * A workout of the watch (M22, spec §7), as the glucose chart reads it: its
 * span (drawn behind the curve, UX-138), what it was and its details. Only
 * shown on the charts of the glucose: never in the calculation nor near the
 * dose (UX-143).
 */
export const chartWorkoutSchema = z.object({
  external_id: z.string(),
  activity_type: z.string(),
  started_at: z.iso.datetime({ offset: true }),
  ended_at: z.iso.datetime({ offset: true }),
  active_kcal: z.number().nullable(),
  details: z.record(z.string(), z.json()),
}) satisfies z.ZodType<
  Pick<
    Tables<'workouts'>,
    | 'external_id'
    | 'activity_type'
    | 'started_at'
    | 'ended_at'
    | 'active_kcal'
    | 'details'
  >
>

export type ChartWorkout = z.infer<typeof chartWorkoutSchema>

/**
 * A saved record as its mark on a glucose chart reads it (spec §6.10,
 * UX-57), by its kind (M17, #145): when it was eaten, its id (the mark opens
 * it) and what names it (for the bubble of grouped marks and VoiceOver): the
 * names of the foods of a counted meal, the dose and the type of insulin alone, the
 * description of a meal not counted. Never carbs (#102). A counted meal
 * without items is read here and dropped by the reading (fetchMealMarks).
 */
export const mealMarkSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('counted'),
    id: z.string(),
    eaten_at: z.iso.datetime({ offset: true }),
    meal_items: z.array(listedMealItemSchema),
  }),
  insulinRecordSchema,
  z.object({
    kind: z.literal('unknown_carbs'),
    id: z.string(),
    eaten_at: z.iso.datetime({ offset: true }),
    notes: z.string().nullable(),
  }),
])

export type MealMark = z.infer<typeof mealMarkSchema>

/**
 * The body of an expected error of glucose-latest. A code the app does not
 * know (INTERNAL_ERROR included) does not match: it is an unexpected error.
 */
export const glucoseErrorSchema = z.object({
  ok: z.literal(false),
  error: z.object({
    code: z.enum(GLUCOSE_ERROR_CODES),
    retryable: z.boolean(),
    // While waiting after a failed login: when it logs in again.
    retry_at: z.iso.datetime().optional(),
  }),
})
