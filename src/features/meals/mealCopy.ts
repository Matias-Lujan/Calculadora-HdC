import { z } from 'zod'
import {
  formatDoseCompact,
  formatUserNumber,
  needsCookingFactor,
} from '../../domain/dose/index.ts'
import type { MealCopySkipReason } from '../../lib/errors.ts'
import type { Food } from '../../lib/foods.ts'
import {
  UNCOUNTED_NOTES_MAX,
  canUseUnits,
  type LoadedValue,
  type UncountedEntryDraft,
} from './mealDraft.ts'
import { itemsInOrder } from './recentMeals.ts'
import {
  INSULIN_TYPES,
  copyableMealItemSchema,
  type CopyableMealItem,
  type InsulinType,
  type MealItemDraft,
  type SavedMeal,
} from './types.ts'

// "Repetir" and "Corregir" a saved record (spec §6.6, §6.7): loaded in the
// sheet "Anotar" again, each food as it is today in the catalog. Only the
// quantities as they were entered are copied: the carbs and the dose are
// calculated again, with today's values and ratio.

/** An item that could not be copied, and why. */
export type SkippedItem = { foodName: string; reason: MealCopySkipReason }

/**
 * The items of a saved meal as items of the meal form, in the order they
 * were entered, with keys from 0. Each one takes its food from the catalog
 * (`foods`: the active ones, by food_id) and its quantity as it was entered,
 * exact, in its mode. An item is not copied (and comes back in `skipped`,
 * with its saved name) if its food is not in the catalog (archived or
 * gone), still needs how much it yields, or was entered in units and the
 * food has no weight per unit today.
 */
export function copyMealItems(
  items: readonly CopyableMealItem[],
  foods: readonly Food[],
): { items: MealItemDraft[]; skipped: SkippedItem[] } {
  const byId = new Map(foods.map((food) => [food.id, food]))
  const copied: MealItemDraft[] = []
  const skipped: SkippedItem[] = []
  for (const item of itemsInOrder(items)) {
    const food = byId.get(item.food_id)
    const skip = (reason: MealCopySkipReason) =>
      skipped.push({ foodName: item.food_name, reason })
    if (food === undefined) {
      skip('NOT_IN_CATALOG')
    } else if (needsCookingFactor(food.state, food.cooking_factor)) {
      skip('MISSING_COOKING_FACTOR')
    } else if (item.quantity_mode === 'units' && !canUseUnits(food)) {
      skip('NO_UNIT_WEIGHT')
    } else {
      const quantity = item.quantity_mode === 'units' ? item.units : item.grams
      copied.push({
        key: copied.length,
        food,
        quantityMode: item.quantity_mode,
        quantityText: quantity === null ? '' : formatUserNumber(quantity),
      })
    }
  }
  return { items: copied, skipped }
}

/** "Repetir" (a new meal, now) or "Corregir" (it replaces the record). */
export type MealCopyMode = 'repeat' | 'correct'

/**
 * The saved record the detail sends to the sheet "Anotar" (spec §6.6,
 * §6.7): a counted meal, to repeat or correct; a meal not counted or an
 * insulin, only to correct (M18).
 */
export type MealCopyRequest =
  | {
      kind: 'counted'
      mode: MealCopyMode
      mealId: string
      eatenAt: string
      appliedDoseUnits: number | null
      items: CopyableMealItem[]
    }
  | {
      kind: 'unknown_carbs'
      mode: 'correct'
      mealId: string
      eatenAt: string
      appliedDoseUnits: number | null
      notes: string | null
    }
  | {
      kind: 'insulin_only'
      mode: 'correct'
      mealId: string
      eatenAt: string
      insulinType: InsulinType
      appliedDoseUnits: number
    }

const savedRecord = {
  mealId: z.guid(),
  eatenAt: z.iso.datetime({ offset: true }),
}

const mealCopyStateSchema = z.object({
  copyMeal: z.discriminatedUnion('kind', [
    z.object({
      kind: z.literal('counted'),
      mode: z.enum(['repeat', 'correct']),
      ...savedRecord,
      appliedDoseUnits: z.number().nonnegative().nullable(),
      items: z.array(copyableMealItemSchema).min(1),
    }),
    z.object({
      kind: z.literal('unknown_carbs'),
      mode: z.literal('correct'),
      ...savedRecord,
      appliedDoseUnits: z.number().nonnegative().nullable(),
      notes: z.string().max(UNCOUNTED_NOTES_MAX).nullable(),
    }),
    z.object({
      kind: z.literal('insulin_only'),
      mode: z.literal('correct'),
      ...savedRecord,
      insulinType: z.enum(INSULIN_TYPES),
      appliedDoseUnits: z.number().positive(),
    }),
  ]),
}) satisfies z.ZodType<{ copyMeal: MealCopyRequest }>

/**
 * What the detail sends to repeat or correct a saved record, or null if it
 * cannot: only a counted meal is repeated.
 */
export function mealCopyRequestOf(
  meal: SavedMeal,
  mode: MealCopyMode,
): MealCopyRequest | null {
  const record = { mealId: meal.id, eatenAt: meal.eaten_at }
  switch (meal.kind) {
    case 'counted':
      return {
        kind: 'counted',
        mode,
        ...record,
        appliedDoseUnits: meal.applied_dose_units,
        items: meal.meal_items,
      }
    case 'unknown_carbs':
      return mode === 'correct'
        ? {
            kind: 'unknown_carbs',
            mode,
            ...record,
            appliedDoseUnits: meal.applied_dose_units,
            notes: meal.notes,
          }
        : null
    case 'insulin_only':
      return mode === 'correct'
        ? {
            kind: 'insulin_only',
            mode,
            ...record,
            insulinType: meal.insulin_type,
            appliedDoseUnits: meal.applied_dose_units,
          }
        : null
  }
}

// The detail and Inicio talk through the router's navigation state, like
// the photo (src/lib/mealHandoff.ts); both are of this feature. The state
// survives a reload, so it enters as `unknown` and is validated.

/** The navigation state that asks Inicio to load a saved meal. */
export function mealCopyState(request: MealCopyRequest): {
  copyMeal: MealCopyRequest
} {
  return { copyMeal: request }
}

/** The saved meal Inicio has to load, or null if the state has none. */
export function mealCopyRequest(state: unknown): MealCopyRequest | null {
  const parsed = mealCopyStateSchema.safeParse(state)
  return parsed.success ? parsed.data.copyMeal : null
}

/**
 * The meal that is being corrected, kept with the meal in progress (spec
 * §6.7): which one it replaces, its exact instant, the dose of an old meal
 * with its insulin inside as loaded in "Rápida" (while the row keeps that
 * text, the exact value is saved), and the items that could not be brought,
 * shown until saving or cancelling.
 */
export type CorrectedMeal = {
  mealId: string
  eatenAt: string
  /** The dose of an old meal, as loaded; null if it had none (or 0). */
  appliedDose: LoadedValue<number> | null
  skipped: SkippedItem[]
}

/**
 * The insulin being corrected ("Corregir", M18): which record it replaces,
 * its exact instant, which insulin it is and its units as loaded (while the
 * row keeps that text, the exact value is saved).
 */
export type CorrectedInsulin = {
  kind: 'insulin'
  mealId: string
  eatenAt: string
  insulinType: InsulinType
  loaded: LoadedValue<number>
}

/** What is being corrected: a meal (without `kind`) or an insulin. */
export type CorrectedEntry = CorrectedMeal | CorrectedInsulin

/** What the sheet loads from a saved record. */
export type CopiedMeal = {
  items: MealItemDraft[]
  skipped: SkippedItem[]
  uncounted: UncountedEntryDraft | null
  rapidText: string
  basalText: string
  correcting: CorrectedEntry | null
}

/** A dose as loaded, without trailing zeros ("8,55"), and its exact value. */
function loadedDose(units: number): LoadedValue<number> {
  return { text: formatDoseCompact(units), value: units }
}

/**
 * What the sheet loads from a request (M18, UX-123): "Repetir" brings only
 * the items (copyMealItems), never a dose. "Corregir" brings only what is
 * corrected, at its exact instant, and remembers which record it replaces:
 * a counted meal, its items; a meal not counted, the box on with its
 * description; an old one of either with its dose inside (more than 0), also
 * that dose in "Rápida"; an insulin, only its row with its units.
 */
export function copiedMeal(
  request: MealCopyRequest,
  foods: readonly Food[],
): CopiedMeal {
  const { mealId, eatenAt } = request
  if (request.kind === 'insulin_only') {
    const loaded = loadedDose(request.appliedDoseUnits)
    return {
      items: [],
      skipped: [],
      uncounted: null,
      rapidText: request.insulinType === 'rapid' ? loaded.text : '',
      basalText: request.insulinType === 'basal' ? loaded.text : '',
      correcting: {
        kind: 'insulin',
        mealId,
        eatenAt,
        insulinType: request.insulinType,
        loaded,
      },
    }
  }
  const { items, skipped } =
    request.kind === 'counted'
      ? copyMealItems(request.items, foods)
      : { items: [], skipped: [] }
  const uncounted =
    request.kind === 'unknown_carbs' ? { notesText: request.notes ?? '' } : null
  if (request.mode === 'repeat') {
    return {
      items,
      skipped,
      uncounted,
      rapidText: '',
      basalText: '',
      correcting: null,
    }
  }
  const units = request.appliedDoseUnits
  const appliedDose = units !== null && units > 0 ? loadedDose(units) : null
  return {
    items,
    skipped,
    uncounted,
    rapidText: appliedDose?.text ?? '',
    basalText: '',
    correcting: { mealId, eatenAt, appliedDose, skipped },
  }
}
