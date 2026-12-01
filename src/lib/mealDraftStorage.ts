// The meal being entered in Comida, kept in sessionStorage while the app is
// open (spec §6.6, §14 #61): leaving Comida and coming back does not lose
// it, and closing the app for good starts empty. It lives in lib because it
// is cleared on every sign-out (queryClient.ts), so another account on the
// same device never sees the previous one's meal. The meals feature
// validates what it reads (it enters as `unknown`).
//
// Every access is wrapped in try/catch: sessionStorage can be missing or
// throw (private browsing, a full quota), and then the meal is simply not
// kept.

const MEAL_DRAFT_KEY = 'meal-draft'

/** The stored draft, parsed from JSON; null if there is none or it fails. */
export function readMealDraft(): unknown {
  try {
    const text = sessionStorage.getItem(MEAL_DRAFT_KEY)
    return text === null ? null : (JSON.parse(text) as unknown)
  } catch {
    return null
  }
}

/**
 * Whether there is a meal in progress, for "Comida sin guardar" on Hoy
 * (M17): a stored draft with at least one item, or with "Hidratos
 * desconocidos" on (`uncounted`, an object). Only its shape is looked at;
 * the meals feature validates the rest when the sheet reads it.
 */
export function hasMealDraft(): boolean {
  const draft = readMealDraft()
  if (typeof draft !== 'object' || draft === null) return false
  if (
    'uncounted' in draft &&
    typeof draft.uncounted === 'object' &&
    draft.uncounted !== null
  ) {
    return true
  }
  return (
    'items' in draft && Array.isArray(draft.items) && draft.items.length > 0
  )
}

export function writeMealDraft(draft: unknown): void {
  try {
    sessionStorage.setItem(MEAL_DRAFT_KEY, JSON.stringify(draft))
  } catch {
    // Not kept: the meal stays in the form while Comida is open.
  }
}

export function clearMealDraft(): void {
  try {
    sessionStorage.removeItem(MEAL_DRAFT_KEY)
  } catch {
    // Nothing to clear.
  }
}

/**
 * Clears the stored draft only if it is the meal with `clientKey` (spec
 * §14 #85): after a save ends, the draft may already be another meal (one
 * loaded with "Repetir" or "Corregir" meanwhile), and that one stays. Only
 * the key is looked at.
 */
export function clearMealDraftOf(clientKey: string): void {
  const draft = readMealDraft()
  if (
    typeof draft === 'object' &&
    draft !== null &&
    'clientKey' in draft &&
    draft.clientKey === clientKey
  ) {
    clearMealDraft()
  }
}
