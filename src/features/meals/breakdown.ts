import {
  cookedGramsPer100gRaw,
  foodUnitsWord,
  formatCarbs,
  formatCarbsWhole,
  formatDoseCompact,
  formatGrams,
  formatUserNumber,
  withUnitsWord,
  type FoodState,
  type ItemSuccess,
  type MealItemInput,
  type WeighedAs,
} from '../../domain/dose/index.ts'
import type { Food } from '../../lib/foods.ts'
import { cookedPer100gText } from '../../lib/foodText.ts'
import type { SavedMealItem } from './types.ts'

// The texts of the meal breakdown (spec §8.3). They only format: every
// number comes from the food, the typed input or calculateMeal's result
// (in the history, from the values saved in the record).
// Carbs with formatCarbs, grams (and how much 100 g raw yield) with
// formatGrams, dose with formatDoseCompact (up to 2 decimals, without
// trailing zeros, UX-245); typed units and the ratio exact, with
// formatUserNumber.
// What is always in sight (the carbs of an item, the ratio) and the
// calculation, which opens in a bubble from the number (spec §6.6, §14 #52,
// UX-60). The total and the dose of the dose display are only numbers,
// with formatCarbsWhole and formatDoseCompact.

/** The carbs of a valid item, in sight: "75 g de HC". */
export function itemCarbsText(carbsG: number): string {
  return `${formatCarbsWhole(carbsG)} g de HC`
}

/**
 * The ratio the dose is calculated with, always in sight in the dose
 * display: "Ratio: 1 unidad cada 15 g de HC", with the ratio exact.
 */
export function ratioText(carbRatioGPerUnit: number): string {
  return `Ratio: 1 unidad cada ${formatUserNumber(carbRatioGPerUnit)} g de HC`
}

/**
 * The carbs of the food: "20,2 g de HC cada 100 g", or "78,0 g de HC cada
 * 100 g crudos" for a food eaten cooked.
 */
export function foodCarbsLine(
  food: Pick<Food, 'state' | 'carbs_per_100g'>,
): string {
  const carbs = `${formatCarbs(food.carbs_per_100g)} g de HC cada 100 g`
  return food.state === 'as_eaten' ? carbs : `${carbs} crudos`
}

/**
 * How much a food eaten cooked yields, "100 g crudos rinden 260 g cocidos".
 * null for an as_eaten food (its factor is ignored), without a factor, or
 * with one whose yield cannot be shown.
 */
export function foodYieldLine(
  food: Pick<Food, 'state' | 'cooking_factor'>,
): string | null {
  if (food.state === 'as_eaten' || food.cooking_factor === null) return null
  return cookedPer100gText(food.cooking_factor)
}

/**
 * The unit of the grams of a food: "g cocidos" or "g crudos" for one that is
 * cooked, as it was weighed (UX-255); "g" for the others.
 */
export function gramsUnitText(state: FoodState, weighedAs: WeighedAs): string {
  if (state === 'as_eaten') return 'g'
  return weighedAs === 'raw' ? 'g crudos' : 'g cocidos'
}

/**
 * The lines of the food: its carbs and, if there is one, its yield. Weighed
 * raw, the yield is not used and is not said.
 */
export function foodLines(
  food: Pick<Food, 'state' | 'carbs_per_100g' | 'cooking_factor'>,
  weighedAs: WeighedAs = 'cooked',
): string[] {
  const yieldText = weighedAs === 'raw' ? null : foodYieldLine(food)
  return yieldText === null
    ? [foodCarbsLine(food)]
    : [foodCarbsLine(food), yieldText]
}

/**
 * The calculation of a valid item, from the typed quantity to its carbs:
 * - eaten cooked: "Cocido: 78,0 × 100 ÷ 260 = 30,0 g de HC cada 100 g" and
 *   "250 g cocidos × 30,0 ÷ 100 = 75,0 g de HC" (if the yield cannot be shown,
 *   "Cocido: 30,0 g de HC cada 100 g", without the calculation);
 * - weighed raw: "70 g crudos × 78,0 ÷ 100 = 54,6 g de HC";
 * - in units: "0,5 unidad de 45 g = 22,5 g" ("unidad" up to 1, "2 unidades
 *   de 50 g" from there on, as the quantity of a saved item says; the name
 *   of the unit is in the hint under the field) and "22,5 g × 58,0 ÷ 100 =
 *   13,1 g de HC";
 * - in grams: "120 g × 20,2 ÷ 100 = 24,2 g de HC".
 */
export function itemCalculationLines(
  input: MealItemInput,
  result: Pick<ItemSuccess, 'grams' | 'effectiveCarbsPer100g' | 'carbsG'>,
): string[] {
  const effective = formatCarbs(result.effectiveCarbsPer100g)
  const carbs = `${formatCarbs(result.carbsG)} g de HC`
  const grams = formatGrams(result.grams)

  // In a valid item weighed cooked the raw carbs and the factor are loaded;
  // the null checks only narrow the types.
  if (
    input.foodState === 'raw_cooked' &&
    input.weighedAs === 'cooked' &&
    input.carbsPer100g !== null &&
    input.cookingFactor !== null
  ) {
    const cookedGrams = cookedGramsPer100gRaw(input.cookingFactor)
    const cooked =
      cookedGrams === null
        ? `Cocido: ${effective} g de HC cada 100 g`
        : `Cocido: ${formatCarbs(input.carbsPer100g)} × 100 ÷ ${formatGrams(cookedGrams)} = ${effective} g de HC cada 100 g`
    return [cooked, `${grams} g cocidos × ${effective} ÷ 100 = ${carbs}`]
  }

  const lines: string[] = []
  if (
    input.quantityMode === 'units' &&
    input.quantity !== null &&
    input.unitWeightG !== null
  ) {
    lines.push(
      `${unitsQuantityText(input.quantity, input.unitWeightG)} = ${grams} g`,
    )
  }
  const unit = gramsUnitText(input.foodState, input.weighedAs)
  lines.push(`${grams} ${unit} × ${effective} ÷ 100 = ${carbs}`)
  return lines
}

const NO_BREAK_SPACE = '\u00a0'

/**
 * A line of a calculation as the bubble shows it (UX-246): the operation,
 * from its first number to the result after the last "=" (and its "g"),
 * never breaks in the middle, and every "=" is glued to what is on both
 * sides (UX-73). "Cocido: 78,0 × 100 ÷ 260 = 30,0 g de HC cada 100 g"
 * breaks only in "Cocido:" or "de HC cada 100 g". A line without "=" stays
 * as it is.
 */
export function unbrokenCalculationLine(line: string): string {
  const equals = line.lastIndexOf(' = ')
  const start = line.search(/\d/)
  if (equals === -1 || start === -1 || start > equals) return line
  const after = equals + ' = '.length
  const result = /^\S+(?: g\b)?/.exec(line.slice(after))
  const end = after + (result === null ? 0 : result[0].length)
  const operation = line.slice(start, end).replaceAll(' ', NO_BREAK_SPACE)
  return `${line.slice(0, start)}${operation}${line.slice(end)}`.replaceAll(
    ' = ',
    `${NO_BREAK_SPACE}=${NO_BREAK_SPACE}`,
  )
}

/**
 * A quantity in units, with the units exact and the word that agrees:
 * "1 unidad de 50 g", "0,5 unidad de 45 g", "2 unidades de 50 g".
 */
function unitsQuantityText(units: number, unitWeightG: number): string {
  return `${formatUserNumber(units)} ${foodUnitsWord(units)} de ${formatGrams(unitWeightG)} g`
}

/**
 * The lines of a saved item (the history detail, spec §6.7): the same lines
 * the meal screen showed, from the values saved in the record and without
 * calculating again. The quantity is the saved units in units mode,
 * otherwise the saved grams (in grams mode they are the typed quantity).
 * In units, "0,5 unidad de 45 g = 22,5 g", as on the meal screen.
 */
export function savedItemLines(item: SavedMealItem): string[] {
  const input: MealItemInput = {
    foodState: item.food_state,
    carbsPer100g: item.carbs_per_100g,
    weighedAs: item.weighed_as,
    cookingFactor: item.cooking_factor,
    unitWeightG: item.unit_weight_g,
    quantityMode: item.quantity_mode,
    quantity: item.quantity_mode === 'units' ? item.units : item.grams,
  }
  return [
    ...foodLines(
      {
        state: item.food_state,
        carbs_per_100g: item.carbs_per_100g,
        cooking_factor: item.cooking_factor,
      },
      item.weighed_as,
    ),
    ...itemCalculationLines(input, {
      grams: item.grams,
      effectiveCarbsPer100g: item.effective_carbs_per_100g,
      carbsG: item.carbs_g,
    }),
  ]
}

/**
 * How much of a saved item was eaten, in sight in the history detail
 * (UX-12), from the saved values: "250 g cocidos" or "70 g crudos" (a food
 * that is cooked, as it was weighed),
 * "1 unidad de 50 g", "0,5 unidad de 50 g", "2 unidades de 50 g" (in units,
 * with the units exact, UX-66; the record does not keep the name of the
 * unit) or "120 g".
 */
export function savedItemQuantityText(
  item: Pick<
    SavedMealItem,
    | 'food_state'
    | 'quantity_mode'
    | 'units'
    | 'unit_weight_g'
    | 'grams'
    | 'weighed_as'
  >,
): string {
  if (
    item.quantity_mode === 'units' &&
    item.units !== null &&
    item.unit_weight_g !== null
  ) {
    return unitsQuantityText(item.units, item.unit_weight_g)
  }
  return `${formatGrams(item.grams)} ${gramsUnitText(item.food_state, item.weighed_as)}`
}

/**
 * The lines under the numbers of the dose display of a saved meal (UX-234),
 * one under the other: "La cuenta daba 5,39 unidades" (the number never
 * apart from its word) and "Ratio: 1 unidad cada 15 g de HC", with the
 * ratio saved in the record.
 */
export function savedDoseNoteLines(
  calculatedDoseUnits: number,
  carbRatioGPerUnit: number,
): [string, string] {
  return [
    `La cuenta daba ${withUnitsWord(formatDoseCompact(calculatedDoseUnits))}`,
    ratioText(carbRatioGPerUnit),
  ]
}

/**
 * The calculation of the meal, in the bubble of the dose display. There is
 * no line with the sum of the items: each addend is rounded on its own and
 * the sum would not always add up to the rounded total (spec §14 #52).
 * "Dosis = 128,2 ÷ 15 = 8,55 unidades", with the ratio exact. */
export function doseLine(
  totalCarbsG: number,
  carbRatioGPerUnit: number,
  doseUnits: number,
): string {
  return `Dosis = ${formatCarbs(totalCarbsG)} ÷ ${formatUserNumber(carbRatioGPerUnit)} = ${withUnitsWord(formatDoseCompact(doseUnits))}`
}
