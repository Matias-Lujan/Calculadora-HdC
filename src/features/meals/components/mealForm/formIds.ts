import type { MealProblem } from '../../../../lib/errors.ts'
import type { InsulinType } from '../../types.ts'

// The fields of the rows of insulin, "Rápida" and "Lenta" (M18).
export const INSULIN_ROW_IDS: Record<InsulinType, string> = {
  rapid: 'entry-rapid-units',
  basal: 'entry-basal-units',
}
// Why there is no calculation, in the row under the numbers of the dose
// display (UX-233): where a problem of the meal itself (the ratio, or a
// total or a dose too big) takes the user, without opening the keyboard.
export const MEAL_LINE_ID = 'entry-meal-line'
// What opens the search: "+ Agregar alimento" (with items) and the search
// field of a sheet without foods. The focus goes back to them when it
// closes, and to them when no card is left after a removed one.
export const ADD_FOOD_BUTTON_ID = 'meal-add-food'
export const SEARCH_FIELD_ID = 'meal-food-search-open'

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
