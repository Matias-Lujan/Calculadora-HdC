import {
  formatDoseCompact,
  formatUserNumber,
  needsCookingFactor,
} from '../../domain/dose/index.ts'
import type { MealCopySkipReason } from '../../lib/errors.ts'
import type { Food } from '../../lib/foods.ts'
import {
  canUseUnits,
  type LoadedValue,
  type UncountedEntryDraft,
} from './mealDraft.ts'
import { itemsInOrder } from './recentMeals.ts'
import type {
  CopyableMealItem,
  InsulinType,
  MealItemDraft,
  SavedMeal,
} from './types.ts'

// "Editar" a saved entry (spec §6.6, §6.7, UX-181, UX-182): loaded in its
// own sheet, each food as it is today in the catalog. Only the quantities
// as they were entered are copied: the carbs and the dose are calculated
// again, with today's values and ratio.

/** An item that could not be copied, and why. */
export type SkippedItem = { foodName: string; reason: MealCopySkipReason }

/**
 * The items of a saved meal as items of the meal form, in the order they
 * were entered, with keys from 0. Each one takes its food from the catalog
 * (`foods`: the active ones, by food_id) and its quantity as it was entered,
 * exact, in its mode, weighed cooked or raw as it was saved. An item is not
 * copied (and comes back in `skipped`, with its saved name) if its food is
 * not in the catalog (archived or gone), was not weighed raw and the food
 * needs how much it yields today (its grams were not raw: taking them as
 * raw would change the dose), or was entered in units and the food has no
 * weight per unit today.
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
    const raw = food?.state === 'raw_cooked' && item.weighed_as === 'raw'
    const skip = (reason: MealCopySkipReason) =>
      skipped.push({ foodName: item.food_name, reason })
    if (food === undefined) {
      skip('NOT_IN_CATALOG')
    } else if (!raw && needsCookingFactor(food.state, food.cooking_factor)) {
      skip('MISSING_COOKING_FACTOR')
    } else if (item.quantity_mode === 'units' && !canUseUnits(food)) {
      skip('NO_UNIT_WEIGHT')
    } else {
      const quantity = item.quantity_mode === 'units' ? item.units : item.grams
      copied.push({
        key: copied.length,
        food,
        quantityMode: item.quantity_mode,
        weighedAs: raw ? 'raw' : 'cooked',
        quantityText: quantity === null ? '' : formatUserNumber(quantity),
      })
    }
  }
  return { items: copied, skipped }
}

/** A dose as loaded, without trailing zeros ("8,55"), and its exact value. */
function loadedDose(units: number): LoadedValue<number> {
  return { text: formatDoseCompact(units), value: units }
}

// "Editar" (M24, UX-182, UX-183): everything noted at the same time (the
// meal and its insulins) is edited in one sheet, apart from "Anotar".

/** The meal of an entry to edit, or null if there is only insulin. */
export type EditableMeal =
  | { kind: 'counted'; items: CopyableMealItem[] }
  | { kind: 'unknown_carbs'; notes: string | null }

/**
 * What a saved entry brings to "Editar": the ids it replaces, its exact
 * instant, its meal and the units of each insulin as loaded (while the row
 * keeps that text, the exact value is saved).
 */
export type EditableEntry = {
  ids: string[]
  eatenAt: string
  meal: EditableMeal | null
  rapid: LoadedValue<number> | null
  basal: LoadedValue<number> | null
}

/**
 * The records noted at the same time (SavedEntry.records) as one entry to
 * edit, or null if it cannot be edited in one sheet: none, more than one
 * meal, or more than one insulin of the same type. The dose of a meal of
 * before M18 (more than 0) is its rapid insulin, and counts as one.
 */
export function editableEntry(
  records: readonly SavedMeal[],
): EditableEntry | null {
  const first = records[0]
  if (first === undefined) return null
  let meal: EditableMeal | null = null
  let meals = 0
  const insulins: Record<InsulinType, LoadedValue<number>[]> = {
    rapid: [],
    basal: [],
  }
  for (const record of records) {
    if (record.kind === 'insulin_only') {
      insulins[record.insulin_type].push(loadedDose(record.applied_dose_units))
      continue
    }
    meals += 1
    meal =
      record.kind === 'counted'
        ? { kind: 'counted', items: record.meal_items }
        : { kind: 'unknown_carbs', notes: record.notes }
    const units = record.applied_dose_units
    if (units !== null && units > 0) insulins.rapid.push(loadedDose(units))
  }
  if (meals > 1 || insulins.rapid.length > 1 || insulins.basal.length > 1) {
    return null
  }
  return {
    ids: records.map((record) => record.id),
    eatenAt: first.eaten_at,
    meal,
    rapid: insulins.rapid[0] ?? null,
    basal: insulins.basal[0] ?? null,
  }
}

/**
 * An item that could not be brought to "Editar", and where it went: after
 * the copied item with `afterKey`, or first (null).
 */
export type EditSkippedItem = SkippedItem & { afterKey: number | null }

/** How the sheet "Editar" starts from a saved entry. */
export type EditForm = {
  items: MealItemDraft[]
  skipped: EditSkippedItem[]
  uncounted: UncountedEntryDraft | null
  rapidText: string
  basalText: string
  loaded: {
    rapid: LoadedValue<number> | null
    basal: LoadedValue<number> | null
  }
  /** A new key: saving the edit is a new entry (spec §7.2). */
  clientKey: string
}

/**
 * The sheet "Editar" with a saved entry, with today's foods (`foods`, the
 * active ones): the items as copyMealItems brings them, each one not
 * brought in its place among them, the box on for a meal not counted (with
 * its description) and the units of each insulin as loaded.
 */
export function editForm(
  entry: EditableEntry,
  foods: readonly Food[],
): EditForm {
  const { meal } = entry
  const { items, skipped } =
    meal?.kind === 'counted'
      ? copyItemsInPlace(meal.items, foods)
      : { items: [], skipped: [] }
  return {
    items,
    skipped,
    uncounted:
      meal?.kind === 'unknown_carbs' ? { notesText: meal.notes ?? '' } : null,
    rapidText: entry.rapid?.text ?? '',
    basalText: entry.basal?.text ?? '',
    loaded: { rapid: entry.rapid, basal: entry.basal },
    clientKey: crypto.randomUUID(),
  }
}

/** copyMealItems, with the place of each item not brought. */
function copyItemsInPlace(
  items: readonly CopyableMealItem[],
  foods: readonly Food[],
): { items: MealItemDraft[]; skipped: EditSkippedItem[] } {
  const copied: MealItemDraft[] = []
  const skipped: EditSkippedItem[] = []
  for (const item of itemsInOrder(items)) {
    const one = copyMealItems([item], foods)
    const draft = one.items[0]
    const skip = one.skipped[0]
    if (draft !== undefined) {
      copied.push({ ...draft, key: copied.length })
    } else if (skip !== undefined) {
      skipped.push({ ...skip, afterKey: copied.at(-1)?.key ?? null })
    }
  }
  return { items: copied, skipped }
}

/**
 * Where each item not brought goes in the list of "Editar" (UX-183): slot 0
 * is before the first item and slot i + 1 is after the item at index i.
 * One whose item was removed goes at the end.
 */
export function skippedSlots(
  itemKeys: readonly number[],
  skipped: readonly EditSkippedItem[],
): EditSkippedItem[][] {
  const slots: EditSkippedItem[][] = Array.from(
    { length: itemKeys.length + 1 },
    () => [],
  )
  for (const item of skipped) {
    const slot =
      item.afterKey === null
        ? 0
        : itemKeys.indexOf(item.afterKey) + 1 || itemKeys.length
    slots[slot]?.push(item)
  }
  return slots
}
