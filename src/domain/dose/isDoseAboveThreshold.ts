/**
 * Whether a dose is above the alert of Configuración (spec §8.5): strictly
 * greater than the threshold; never with no alert (null). It is the
 * comparison of DOSE_ABOVE_THRESHOLD in calculateMeal, and the one for a dose
 * the user types without a calculation.
 */
export function isDoseAboveThreshold(
  units: number,
  maxDoseWarningUnits: number | null,
): boolean {
  return maxDoseWarningUnits !== null && units > maxDoseWarningUnits
}
