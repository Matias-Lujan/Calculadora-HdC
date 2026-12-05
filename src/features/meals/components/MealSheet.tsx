import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { APP_NAV_ID } from '../../../components/AppLayout.tsx'
import { pageTitle, press } from '../../../components/styles.ts'

/** The title of the sheet, which names the dialog. */
export const MEAL_SHEET_TITLE_ID = 'meal-sheet-title'

/** The part of the sheet that scrolls. */
export const MEAL_SHEET_SCROLL_ID = 'meal-sheet-scroll'

/** The title of the sheet, under the band of the ✕. */
export const mealSheetTitle = `${pageTitle}`

/**
 * Where the sheet is drawn, without its z-index: the search (FoodSearchSheet)
 * takes the same place over it.
 */
export const mealSheetPanel =
  'fixed inset-x-0 top-[calc(150px+env(safe-area-inset-top))] bottom-0 mx-auto flex max-w-md flex-col rounded-t-display bg-paper shadow-level-2 outline-none'

/** The handle on top of the sheet (only drawn: it does not drag). */
export function SheetHandle() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto mt-2 h-1.25 w-9 shrink-0 rounded-full bg-line-strong/50"
    />
  )
}

type Props = {
  /** The ✕, Escape or a tap on the veil. */
  onClose: () => void
  children: ReactNode
}

/**
 * The sheet of the meal over Hoy (M17, spec §6.6): fixed at the bottom,
 * over everything (also the tab bar, which is inert while it is open),
 * from about 150 px under the top, with its content scrolling inside. A
 * veil covers the rest, also the band of the glucose, so no color of the
 * glucose is next to the dose (UX-80). Without transforms: the search
 * opens in its place from inside it.
 */
export function MealSheet({ onClose, children }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null)

  // The bar at the bottom is outside: aria-modal alone does not keep the
  // keyboard out.
  useEffect(() => {
    const bar = document.getElementById(APP_NAV_ID)
    bar?.setAttribute('inert', '')
    return () => bar?.removeAttribute('inert')
  }, [])

  // The focus goes into the sheet, unless what opened it already put it
  // inside (the search field, the quantity of a food).
  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog !== null && !dialog.contains(document.activeElement)) {
      dialog.focus()
    }
  }, [])

  return (
    <>
      <div
        aria-hidden="true"
        className="fixed inset-0 z-40 bg-scrim"
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={MEAL_SHEET_TITLE_ID}
        tabIndex={-1}
        className={`${mealSheetPanel} z-40`}
        onKeyDown={(event) => {
          // Escape inside another dialog (the search) closes only that one.
          if (event.key !== 'Escape') return
          const target = event.target
          if (
            target instanceof Element &&
            target.closest('[role="dialog"]') !== event.currentTarget
          ) {
            return
          }
          onClose()
        }}
      >
        {/* A band that does not scroll, with the handle and the ✕: what
            scrolls passes under it, never under the ✕ (UX-125 check). */}
        <div className="relative h-12 shrink-0">
          <SheetHandle />
          <button
            type="button"
            aria-label="Cerrar"
            className={`absolute top-1 right-2 flex size-11 items-center justify-center rounded-full bg-paper text-ink-soft ${press}`}
            onClick={onClose}
          >
            <X aria-hidden="true" className="size-6" />
          </button>
        </div>
        <div
          id={MEAL_SHEET_SCROLL_ID}
          className="flex flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 pb-[calc(24px+env(safe-area-inset-bottom))]"
        >
          {children}
        </div>
      </div>
    </>
  )
}
