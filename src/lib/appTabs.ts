import { isFromMeal } from './mealHandoff.ts'

// Which tab of the bar is marked on each screen (UX-53): the bar has Hoy,
// Comida, Historial and Alimentos, and a screen that is not one of them
// marks the one it was opened from. Lives in lib because the bar
// (components/AppLayout.tsx) and the screens that open others share it.

/** The path of each tab of the bar. */
export type TabPath = '/' | '/meal' | '/history' | '/foods'

/**
 * The location state of a meal opened from Hoy (its list or the marks of
 * its chart): its detail says "‹ Hoy", goes back to it and marks Hoy. It is
 * also one of the ways back of the detail (features/meals/history.ts).
 */
export const FROM_TODAY_STATE = { back: 'today' } as const

function backOf(state: unknown): unknown {
  return typeof state === 'object' && state !== null && 'back' in state
    ? state.back
    : undefined
}

/**
 * The tab marked at `pathname` with the location state `state`, or null if
 * none is. Configuración opens over Hoy and marks it; the 24-hour chart
 * marks Comida when it was opened from the meal (FROM_MEAL_STATE) and Hoy
 * otherwise; a meal opened from Hoy, or from the marks of the 24-hour chart,
 * marks Hoy, and any other one, Historial.
 */
export function markedTab(pathname: string, state: unknown): TabPath | null {
  if (pathname === '/' || pathname === '/settings') return '/'
  if (pathname === '/meal') return '/meal'
  if (pathname === '/glucose') return isFromMeal(state) ? '/meal' : '/'
  if (pathname === '/history') return '/history'
  if (pathname.startsWith('/history/')) {
    const back = backOf(state)
    return back === 'today' || back === 'glucose' ? '/' : '/history'
  }
  if (pathname === '/foods' || pathname.startsWith('/foods/')) return '/foods'
  return null
}
