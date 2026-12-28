// The sheet of the meal (`/meal`) opens over Hoy with an entry of its own in
// the browser history, so "atrás" closes it (M17). Closing it with its ✕
// has to leave the history as "atrás" would: back to the entry of Hoy that
// opened it, also after the screens of a food opened from the sheet (the
// photo, the manual one), which add or replace entries. Hoy remembers the
// position of its entry here when it opens the sheet; the bar
// (AppLayout) forgets it when another screen is shown. Lives in lib because
// both use it. Without it (after a reload, or a sheet opened from another
// screen), closing replaces the entry with Hoy.

let openerIndex: number | null = null

/** The position of the current entry in the browser history (react-router keeps it in `idx`). */
export function currentIndex(): number | null {
  const state: unknown = window.history.state
  if (typeof state !== 'object' || state === null || !('idx' in state))
    return null
  return typeof state.idx === 'number' ? state.idx : null
}

/** Hoy is about to open the sheet: its entry is the one to go back to. */
export function rememberSheetOpener(): void {
  openerIndex = currentIndex()
}

/** Another screen was shown: the remembered entry is no longer Hoy's. */
export function forgetSheetOpener(): void {
  openerIndex = null
}

/**
 * How many entries to go back to reach the screen that opened the sheet (a
 * negative number), or null if it is not known.
 */
export function closeDelta(
  opener: number | null,
  current: number | null,
): number | null {
  if (opener === null || current === null || current <= opener) return null
  return opener - current
}

/** closeDelta for the current entry. */
export function sheetCloseDelta(): number | null {
  return closeDelta(openerIndex, currentIndex())
}

/**
 * Whether the screens at `pathname` keep the remembered entry: the sheets
 * ("Anotar" and "Editar", whose opener is the detail) and those of a food.
 */
export function keepsSheetOpener(pathname: string): boolean {
  return (
    pathname === '/meal' ||
    /^\/history\/[^/]+\/edit$/.test(pathname) ||
    pathname.startsWith('/foods/')
  )
}
