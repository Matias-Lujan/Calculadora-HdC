import { isValidCarbsPer100g } from './carbsPer100g.ts'

/**
 * The carbs in one unit of a food (spec §6.5): unit weight × carbs every
 * 100 g ÷ 100, exact and never rounded (round only for display). It is the
 * same multiplication calculateMeal does for 1 unit. Only `as_eaten` foods
 * have a unit weight (spec §6.6), so the carbs every 100 g are the ones of
 * the food as it is eaten.
 *
 * Returns null if the unit weight is not a finite number > 0, the carbs are
 * not a valid carbs every 100 g (finite, 0 to 100) or the result overflows:
 * a result is always a finite number.
 */
export function carbsPerUnit(
  unitWeightG: number,
  carbsPer100g: number,
): number | null {
  if (!Number.isFinite(unitWeightG) || unitWeightG <= 0) return null
  if (!isValidCarbsPer100g(carbsPer100g)) return null
  const carbs = (unitWeightG * carbsPer100g) / 100
  return Number.isFinite(carbs) ? carbs : null
}
