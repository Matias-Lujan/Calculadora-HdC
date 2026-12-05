import type { MealProblem } from '../../../../lib/errors.ts'
import type { InsulinType } from '../../types.ts'

// The fields of the rows of insulin, "Rápida" and "Lenta" (M18).
export const INSULIN_ROW_IDS: Record<InsulinType, string> = {
  rapid: 'entry-rapid-units',
  basal: 'entry-basal-units',
}
// The line of the meal under "Rápida" (what the count gives, or why there
// is none): where a problem of the meal itself (the total or the dose)
// takes the user, without opening the keyboard.
export const MEAL_LINE_ID = 'entry-meal-line'
// What opens the search: "+ Agregar alimento" (with items) and the search
// field of a sheet without foods. The focus goes back to them when it
// closes, and to them when no card is left after a removed one.
export const ADD_FOOD_BUTTON_ID = 'meal-add-food'
export const SEARCH_FIELD_ID = 'meal-food-search-open'
// The notices of a saved meal just loaded ("Repetir"), which get the focus.
export const COPY_NOTICE_ID = 'meal-copy-notice'
// The notice of a correction, which gets the focus when it is loaded.
export const CORRECTION_NOTICE_ID = 'meal-correction-notice'

/** The element to take the user to for a problem (UX-14), or null. */
export function problemElementId(
  problem: MealProblem,
  itemKey: number | null,
): string | null {
  switch (problem.code) {
    case 'QUANTITY':
      return `meal-item-${itemKey}-quantity`
    case 'FOOD':
      return `meal-item-${itemKey}`
    case 'MEAL':
      return MEAL_LINE_ID
    case 'INSULIN':
    case 'NO_UNITS':
      return INSULIN_ROW_IDS[problem.insulinType]
    case 'NOTHING':
      // Nothing written: the message goes next to "Guardar", and the focus
      // does not move.
      return null
  }
}

export function errorOf<E>(result: { value: number } | { error: E }): E | null {
  return 'error' in result ? result.error : null
}
