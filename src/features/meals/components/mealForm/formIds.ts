import type { MealProblem } from '../../../../lib/errors.ts'

export const APPLIED_DOSE_ID = 'meal-applied-dose'
// The group of "Insulina", with the line of the calculated dose: where a
// problem of the meal itself (the total or the dose) takes the user.
export const APPLIED_DOSE_GROUP_ID = 'meal-applied-dose-group'
// What opens the search: "+ Agregar alimento" (with items) and the search
// field of an empty Comida. The focus goes back to them when it closes, and
// to them when no card is left after a removed one.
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
    case 'APPLIED_DOSE':
      return APPLIED_DOSE_ID
    case 'EATEN_AT':
      // The time is not on screen (M17): it is the one of saving, or the
      // one of the corrected meal.
      return null
    case 'MEAL':
      // The total and the dose: the line under "Insulina".
      return APPLIED_DOSE_GROUP_ID
  }
}

export function errorOf<E>(result: { value: number } | { error: E }): E | null {
  return 'error' in result ? result.error : null
}
