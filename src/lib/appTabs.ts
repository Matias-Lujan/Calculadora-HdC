// Which tab of the bar is marked on each screen (UX-53): the bar has Hoy,
// Historial and Alimentos (M17: the meal is a sheet over Hoy), and a screen
// that is not one of them marks the one it was opened from. Lives in lib
// because the bar (components/AppLayout.tsx) and the screens that open
// others share it.

/** The path of each tab of the bar. */
export type TabPath = '/' | '/history' | '/foods'

function backOf(state: unknown): unknown {
  return typeof state === 'object' && state !== null && 'back' in state
    ? state.back
    : undefined
}

/**
 * The tab marked at `pathname` with the location state `state`, or null if
 * none is. Configuración (and its Ejercicio and Sensor de glucosa), the 24-hour chart and the sheet of the meal
 * (`/meal`, over Hoy) mark Hoy; a meal opened from the marks of the 24-hour
 * chart marks Hoy, and any other one, Historial.
 */
export function markedTab(pathname: string, state: unknown): TabPath | null {
  if (
    pathname === '/' ||
    pathname === '/settings' ||
    pathname === '/settings/exercise' ||
    pathname === '/settings/sensor' ||
    pathname === '/glucose' ||
    pathname === '/meal'
  )
    return '/'
  if (pathname === '/history') return '/history'
  if (pathname.startsWith('/history/')) {
    const back = backOf(state)
    return back === 'glucose' ? '/' : '/history'
  }
  if (pathname === '/foods' || pathname.startsWith('/foods/')) return '/foods'
  return null
}
