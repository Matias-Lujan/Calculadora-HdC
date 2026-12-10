// What is being entered in "Anotar" (before M18, Comida), and what is being
// edited in "Editar" (M24), kept in sessionStorage while the app is open
// (spec §6.6, §14 #61): leaving the sheet and coming back does not lose it,
// and closing the app for good starts empty. Each one has its own key, so
// editing a saved entry never touches what is in progress in "Anotar", nor
// the other way around. It lives in lib because both are cleared on every
// sign-out (queryClient.ts), so another account on the same device never
// sees the previous one's meal. The meals feature validates what it reads
// (it enters as `unknown`).
//
// Every access is wrapped in try/catch: sessionStorage can be missing or
// throw (private browsing, a full quota), and then the draft is simply not
// kept.

const MEAL_DRAFT_KEY = 'meal-draft'
const EDIT_DRAFT_KEY = 'entry-edit-draft'

/** The draft stored in `key`, parsed from JSON; null if none or it fails. */
function readDraft(key: string): unknown {
  try {
    const text = sessionStorage.getItem(key)
    return text === null ? null : (JSON.parse(text) as unknown)
  } catch {
    return null
  }
}

function writeDraft(key: string, draft: unknown): void {
  try {
    sessionStorage.setItem(key, JSON.stringify(draft))
  } catch {
    // Not kept: what was entered stays in the form while it is open.
  }
}

function clearDraft(key: string): void {
  try {
    sessionStorage.removeItem(key)
  } catch {
    // Nothing to clear.
  }
}

/** Clears the draft in `key` only if its `clientKey` is that one. */
function clearDraftOf(key: string, clientKey: string): void {
  const draft = readDraft(key)
  if (
    typeof draft === 'object' &&
    draft !== null &&
    'clientKey' in draft &&
    draft.clientKey === clientKey
  ) {
    clearDraft(key)
  }
}

/** The stored draft, parsed from JSON; null if there is none or it fails. */
export function readMealDraft(): unknown {
  return readDraft(MEAL_DRAFT_KEY)
}

/**
 * Whether there is something in progress in "Anotar", for the dot on Hoy
 * (M17, M18): a stored draft with at least one item, with "No sé cuántos
 * hidratos tiene" on (`uncounted`, an object), or with something typed in a
 * row of insulin (`rapidText`, `basalText`). Only its shape is looked at;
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
  if (hasText(draft, 'rapidText') || hasText(draft, 'basalText')) return true
  return (
    'items' in draft && Array.isArray(draft.items) && draft.items.length > 0
  )
}

/** Whether the draft has a text with something besides spaces in `key`. */
function hasText(draft: object, key: 'rapidText' | 'basalText'): boolean {
  const value: unknown = key in draft ? Reflect.get(draft, key) : undefined
  return typeof value === 'string' && value.trim() !== ''
}

export function writeMealDraft(draft: unknown): void {
  writeDraft(MEAL_DRAFT_KEY, draft)
}

export function clearMealDraft(): void {
  clearDraft(MEAL_DRAFT_KEY)
}

/**
 * Clears the stored draft only if it is the meal with `clientKey` (spec
 * §14 #85): after a save ends, the draft may already be another meal, and
 * that one stays. Only the key is looked at.
 */
export function clearMealDraftOf(clientKey: string): void {
  clearDraftOf(MEAL_DRAFT_KEY, clientKey)
}

/** The stored draft of "Editar", parsed from JSON; null if none or it fails. */
export function readEditDraft(): unknown {
  return readDraft(EDIT_DRAFT_KEY)
}

export function writeEditDraft(draft: unknown): void {
  writeDraft(EDIT_DRAFT_KEY, draft)
}

export function clearEditDraft(): void {
  clearDraft(EDIT_DRAFT_KEY)
}

/**
 * Clears the draft of "Editar" only if it is the edit with `clientKey`:
 * after a save ends, it may already be another one. Only the key is looked
 * at.
 */
export function clearEditDraftOf(clientKey: string): void {
  clearDraftOf(EDIT_DRAFT_KEY, clientKey)
}
