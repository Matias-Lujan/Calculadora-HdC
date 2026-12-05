import {
  CALC_VERSION,
  cookedGramsPer100gRaw,
  formatDoseCompact,
  formatGrams,
  formatUserNumber,
  isDoseAboveThreshold,
  parsePositiveUserNumber,
  parseUserNumber,
  type DoseSettings,
  type ItemResult,
  type ItemSuccess,
  type MealItemInput,
  type MealResult,
  type MealSuccess,
  type PositiveNumberError,
} from '../../domain/dose/index.ts'
import type {
  MealItemFoodError,
  MealProblem,
  MealSaveWarning,
} from '../../lib/errors.ts'
import type { Food } from '../../lib/foods.ts'
import type { Settings } from '../../lib/settings.ts'
import type { CorrectedEntry } from './storedDraft.ts'
import { tableFoodCopy } from './tableFoods.ts'
import type {
  EntryCountedRecord,
  EntryRecord,
  EntryToSave,
  MealFood,
  InsulinType,
  MealItemDraft,
  NewMealItem,
  NewMealRecord,
} from './types.ts'

// Pure logic of the meal form (spec §6.6). It does no math of its own: the
// numbers go through src/domain/dose.

/**
 * Whether the quantity of a food can be entered in units: only `as_eaten`
 * foods with a weight per unit (spec §6.6; a `raw_cooked` food is always
 * entered in cooked grams).
 */
export function canUseUnits(
  food: Pick<Food, 'state' | 'unit_weight_g'>,
): boolean {
  return food.state === 'as_eaten' && food.unit_weight_g !== null
}

/**
 * The item added when a food is picked: in units if the food allows it,
 * otherwise in grams, with the quantity empty.
 */
export function newItemDraft(key: number, food: MealFood): MealItemDraft {
  return {
    key,
    food,
    quantityMode: canUseUnits(food) ? 'units' : 'grams',
    quantityText: '',
  }
}

/**
 * What the calculation receives for an item. The quantity is the typed text
 * as parseUserNumber reads it (null if empty or not a number); its range
 * (> 0) is checked by calculateMeal (INVALID_QUANTITY).
 */
export function toMealItemInput(item: MealItemDraft): MealItemInput {
  return {
    foodState: item.food.state,
    carbsPer100g: item.food.carbs_per_100g,
    cookingFactor: item.food.cooking_factor,
    unitWeightG: item.food.unit_weight_g,
    quantityMode: item.quantityMode,
    quantity: parseUserNumber(item.quantityText),
  }
}

export function toDoseSettings(settings: Settings): DoseSettings {
  return {
    carbRatioGPerUnit: settings.carb_ratio_g_per_unit,
    maxDoseWarningUnits: settings.max_dose_warning_units,
    maxItemGramsWarning: settings.max_item_grams_warning,
  }
}

/**
 * The error the quantity field shows on blur, or null if it is valid. The
 * text is checked with parsePositiveUserNumber; if it passes but the
 * calculation of the item still reports INVALID_QUANTITY (a number so big
 * that the item overflows, spec §8.4), the field shows INVALID_NUMBER, so a
 * blocked item never goes without an error on its field.
 */
export function quantityError(
  text: string,
  result: ItemResult | undefined,
): PositiveNumberError | null {
  const parsed = parsePositiveUserNumber(text)
  if ('error' in parsed) return parsed.error
  if (
    result !== undefined &&
    !result.ok &&
    result.errors.includes('INVALID_QUANTITY')
  ) {
    return 'INVALID_NUMBER'
  }
  return null
}

/**
 * The error a field shows when the user leaves it (M17): `error`, the one
 * its text has now; but an empty field that shows no error keeps showing
 * none, so picking a food (or clearing the dose) and leaving its field
 * without typing is not an error yet. An empty field shows its error only
 * after "Guardar"; once shown, the error keeps following the text.
 */
export function errorOnBlur<E>(
  text: string,
  shown: E | null,
  error: E | null,
): E | null {
  return text.trim() === '' && shown === null ? null : error
}

/**
 * The errors of an item that come from its food (shown right away), without
 * INVALID_QUANTITY, which the quantity field shows on blur.
 */
export function foodErrors(result: ItemResult): MealItemFoodError[] {
  if (result.ok) return []
  return result.errors.filter(
    (code): code is MealItemFoodError => code !== 'INVALID_QUANTITY',
  )
}

/**
 * A saved value loaded in a field, rounded to be shown (`text`), and the
 * exact value it stands for: while the field keeps that text, the exact one
 * is saved ("Corregir", spec §6.7).
 */
export type LoadedValue<T> = { text: string; value: T }

/**
 * The first item to fix, in the order of the screen (an error of its food,
 * then its quantity), with its key; null if every item is valid.
 */
function firstItemProblem(
  items: readonly MealItemDraft[],
  result: MealResult,
): { problem: MealProblem; itemKey: number } | null {
  for (const [index, item] of items.entries()) {
    const calc = result.items[index]
    const foodName = item.food.name
    if (calc !== undefined && foodErrors(calc).length > 0) {
      return { problem: { code: 'FOOD', foodName }, itemKey: item.key }
    }
    const error = quantityError(item.quantityText, calc)
    if (error !== null) {
      return {
        problem: { code: 'QUANTITY', foodName, error },
        itemKey: item.key,
      }
    }
  }
  return null
}

/** An item just removed from the meal, kept to undo it. */
export type RemovedItem = { item: MealItemDraft; index: number }

/**
 * The items without the one with `key`, and that one with its place, to
 * undo it (spec §6.6: removing asks for nothing, and "Deshacer" brings it
 * back). `removed` is null if no item has that key.
 */
export function removeItem(
  items: readonly MealItemDraft[],
  key: number,
): { items: MealItemDraft[]; removed: RemovedItem | null } {
  const index = items.findIndex((item) => item.key === key)
  const item = items[index]
  if (item === undefined) return { items: [...items], removed: null }
  return {
    items: items.filter((other) => other !== item),
    removed: { item, index },
  }
}

/**
 * The items with a removed one back in its place, as it was (its food and
 * what was typed). If items were removed in the meantime, it goes at the
 * end at most; if its key is already there (it was restored), nothing
 * changes.
 */
export function restoreItem(
  items: readonly MealItemDraft[],
  removed: RemovedItem,
): MealItemDraft[] {
  if (items.some((item) => item.key === removed.item.key)) return [...items]
  const index = Math.min(removed.index, items.length)
  return [...items.slice(0, index), removed.item, ...items.slice(index)]
}

/**
 * Each item with its calculation. calculateMeal returns one result per item,
 * in the same order: a missing one is a programming error.
 */
function withResults(
  items: readonly MealItemDraft[],
  result: MealSuccess,
): { item: MealItemDraft; calc: ItemSuccess }[] {
  if (result.items.length !== items.length) {
    throw new Error('The meal result does not match its items')
  }
  return items.map((item, index) => {
    const calc = result.items[index]
    if (calc === undefined) {
      throw new Error('The meal result does not match its items')
    }
    return { item, calc }
  })
}

/**
 * The warnings of one item (spec §8.5), with their values formatted, in the
 * order calculateMeal gives them. They are shown under its quantity as soon
 * as the calculation gives them, without waiting for the blur (they do not
 * block), and asked for again before saving. An item that is not valid has
 * none; a valid one has them even if another item of the meal is not valid
 * (calculateMeal keeps each item's result). The comparison with the alerts
 * is calculateMeal's: this only formats.
 */
export function itemWarnings(
  item: MealItemDraft,
  calc: ItemResult | undefined,
  settings: Settings,
): MealSaveWarning[] {
  if (calc === undefined || !calc.ok) return []
  const warnings: MealSaveWarning[] = []
  for (const code of calc.warnings) {
    if (code === 'ITEM_GRAMS_ABOVE_THRESHOLD') {
      warnings.push({
        code,
        foodName: item.food.name,
        grams: formatGrams(calc.grams),
        threshold: formatUserNumber(settings.max_item_grams_warning),
      })
    } else if (item.food.cooking_factor !== null) {
      // COOKING_FACTOR_UNUSUAL only comes with a factor. It is said as how
      // much 100 g raw yield (null if that cannot be shown).
      const cookedGrams = cookedGramsPer100gRaw(item.food.cooking_factor)
      warnings.push({
        code,
        foodName: item.food.name,
        cookedGrams: cookedGrams === null ? null : formatGrams(cookedGrams),
      })
    }
  }
  return warnings
}

function toNewMealItem(
  item: MealItemDraft,
  calc: ItemSuccess,
  position: number,
): NewMealItem {
  const { food } = item
  const inUnits = item.quantityMode === 'units'
  const units = inUnits ? toMealItemInput(item).quantity : null
  if (inUnits && units === null) {
    throw new Error('A calculated item in units has no quantity')
  }
  return {
    // A food of the reference table not copied yet is resolved by
    // saveEntry (spec §6.2).
    food: food.id !== null ? { id: food.id } : { copy: tableFoodCopy(food) },
    position,
    food_name: food.name,
    food_brand: food.brand,
    food_source: food.source,
    food_state: food.state,
    quantity_mode: item.quantityMode,
    units,
    unit_weight_g: inUnits ? food.unit_weight_g : null,
    grams: calc.grams,
    carbs_per_100g: food.carbs_per_100g,
    cooking_factor: food.state === 'raw_cooked' ? food.cooking_factor : null,
    effective_carbs_per_100g: calc.effectiveCarbsPer100g,
    carbs_g: calc.carbsG,
  }
}

/**
 * A counted meal with its dose inside, as it was saved before M18 (spec
 * §6.7, §7.1): a copy of the values used and of the calculation result,
 * without math of its own and without rounding. The sheet no longer saves
 * it (entryToSave): the tests use it to check saved meals against the
 * CHECKs of the base and the history. Each item goes at the position of its
 * index, from 0.
 */
export function toNewMealRecord(
  items: readonly MealItemDraft[],
  result: MealSuccess,
  settings: Settings,
  appliedDoseUnits: number,
  eatenAt: string,
): NewMealRecord {
  return {
    meal: {
      eaten_at: eatenAt,
      carb_ratio_g_per_unit: settings.carb_ratio_g_per_unit,
      total_carbs_g: result.totalCarbsG,
      calculated_dose_units: result.doseUnits,
      applied_dose_units: appliedDoseUnits,
      calc_version: CALC_VERSION,
    },
    items: withResults(items, result).map(({ item, calc }, index) =>
      toNewMealItem(item, calc, index),
    ),
  }
}

/**
 * The warning of a typed dose of rapid insulin above the alert (spec §8.5);
 * null without a dose, without an alert or under it.
 */
export function appliedDoseWarning(
  units: number | null,
  settings: Settings,
): MealSaveWarning | null {
  const threshold = settings.max_dose_warning_units
  if (units === null || threshold === null) return null
  if (!isDoseAboveThreshold(units, threshold)) return null
  return {
    code: 'APPLIED_DOSE_ABOVE_THRESHOLD',
    dose: formatDoseCompact(units),
    threshold: formatUserNumber(threshold),
  }
}

/** The longest description of a meal not counted (#145). */
export const UNCOUNTED_NOTES_MAX = 500

/**
 * The description that is saved: trimmed and cut at UNCOUNTED_NOTES_MAX
 * characters; null if nothing is left.
 */
export function uncountedNotes(text: string): string | null {
  const notes = text.trim().slice(0, UNCOUNTED_NOTES_MAX).trim()
  return notes === '' ? null : notes
}

// "Anotar" (M18, UX-125): one sheet for what was eaten and the insulin, each
// part saved as its own record (create_entry). The meal never carries a
// dose: the insulin is its own row, "Rápida" or "Lenta", empty if it is not
// noted.

/** What the user entered of something eaten without counting it (M18). */
export type UncountedEntryDraft = {
  /** "Qué comiste (opcional)". */
  notesText: string
}

/**
 * The units of a row of insulin: null if it is empty (it is not saved);
 * otherwise a number greater than 0 (0 is an error). If the row still holds
 * the text it was loaded with (`loaded`, a correction), the exact loaded
 * value.
 */
export function insulinUnits(
  text: string,
  loaded: LoadedValue<number> | null = null,
): { value: number | null } | { error: PositiveNumberError } {
  if (text.trim() === '') return { value: null }
  if (loaded !== null && loaded.value > 0 && text === loaded.text) {
    return { value: loaded.value }
  }
  return parsePositiveUserNumber(text)
}

/** The error a row of insulin shows: none while it is empty. */
export function insulinUnitsError(
  text: string,
  loaded: LoadedValue<number> | null = null,
): PositiveNumberError | null {
  const units = insulinUnits(text, loaded)
  return 'error' in units ? units.error : null
}

/** What the "Anotar" sheet has, as typed, to save it or to warn. */
export type EntryInput = {
  items: readonly MealItemDraft[]
  /** calculateMeal of the items. */
  result: MealResult
  /** "No sé cuántos hidratos tiene" on (only without items), or null. */
  uncounted: UncountedEntryDraft | null
  rapidText: string
  basalText: string
  /** What is being corrected ("Corregir"), or null. */
  correcting: CorrectedEntry | null
}

/**
 * The value a row of insulin was loaded with, when correcting: the insulin
 * corrected, in its row; the dose of an old meal, in "Rápida".
 */
export function loadedInsulin(
  correcting: CorrectedEntry | null,
  insulinType: InsulinType,
): LoadedValue<number> | null {
  if (correcting === null) return null
  if ('kind' in correcting) {
    return correcting.insulinType === insulinType ? correcting.loaded : null
  }
  return insulinType === 'rapid' ? correcting.appliedDose : null
}

/** A counted meal of an entry: the calculation, without a dose. */
function toEntryCountedRecord(
  items: readonly MealItemDraft[],
  result: MealSuccess,
  settings: Settings,
): EntryCountedRecord {
  return {
    meal: {
      carb_ratio_g_per_unit: settings.carb_ratio_g_per_unit,
      total_carbs_g: result.totalCarbsG,
      calculated_dose_units: result.doseUnits,
      calc_version: CALC_VERSION,
    },
    items: withResults(items, result).map(({ item, calc }, index) =>
      toNewMealItem(item, calc, index),
    ),
  }
}

/**
 * What "Guardar" saves (M18): the records in order (the meal, counted or
 * not; the rapid insulin; the basal one, each only if there is one), at the
 * instant of saving (`now`) or, for a correction, at the exact instant of
 * what it corrects, which it replaces. Or the first thing to fix, in the
 * order of the screen: each item, the meal itself (its total or its dose),
 * "Rápida", "Lenta", and last, that there is nothing to save. With the
 * problem, the key of its item, if it is one.
 */
export function entryToSave(
  input: EntryInput,
  settings: Settings,
  clientKey: string,
  now: Date,
): { entry: EntryToSave } | { problem: MealProblem; itemKey: number | null } {
  const { items, result, correcting } = input
  const itemProblem = firstItemProblem(items, result)
  if (itemProblem !== null) return itemProblem
  let meal: EntryRecord | null = null
  if (items.length > 0) {
    if (!result.ok) return { problem: { code: 'MEAL' }, itemKey: null }
    meal = toEntryCountedRecord(items, result, settings)
  } else if (input.uncounted !== null) {
    meal = {
      kind: 'unknown_carbs',
      notes: uncountedNotes(input.uncounted.notesText),
    }
  }
  const rows = [
    ['rapid', input.rapidText],
    ['basal', input.basalText],
  ] as const
  const records: EntryRecord[] = meal === null ? [] : [meal]
  for (const [insulinType, text] of rows) {
    const units = insulinUnits(text, loadedInsulin(correcting, insulinType))
    if ('error' in units) {
      return {
        problem: { code: 'INSULIN', insulinType, error: units.error },
        itemKey: null,
      }
    }
    if (units.value !== null) {
      records.push({
        kind: 'insulin_only',
        applied_dose_units: units.value,
        insulin_type: insulinType,
      })
    }
  }
  if (records.length === 0) {
    // Correcting an insulin, there is only its row: ask for its units.
    if (correcting !== null && 'kind' in correcting) {
      return {
        problem: { code: 'NO_UNITS', insulinType: correcting.insulinType },
        itemKey: null,
      }
    }
    return { problem: { code: 'NOTHING' }, itemKey: null }
  }
  return {
    entry: {
      records,
      eatenAt: correcting?.eatenAt ?? now.toISOString(),
      replaces: correcting?.mealId ?? null,
      clientKey,
    },
  }
}

/**
 * The warnings to confirm before saving in "Anotar" (spec §8.5), with their
 * values formatted: the items' ones in the order of the items, then the one
 * of the rapid insulin typed above the alert. The calculated dose no longer
 * warns (M18), and the basal one never does.
 */
export function entryWarnings(
  input: EntryInput,
  settings: Settings,
): MealSaveWarning[] {
  const warnings = input.items.flatMap((item, index) =>
    itemWarnings(item, input.result.items[index], settings),
  )
  const rapid = insulinUnits(
    input.rapidText,
    loadedInsulin(input.correcting, 'rapid'),
  )
  const dose =
    'error' in rapid ? null : appliedDoseWarning(rapid.value, settings)
  return dose === null ? warnings : [...warnings, dose]
}
