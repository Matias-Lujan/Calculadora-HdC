import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { APP_NAV_ID } from './AppLayout.tsx'
import { press } from './styles.ts'
import { useVisualViewportFit } from './useVisualViewportFit.ts'

/** Where a short sheet is drawn (Configuración), without its z-index. */
const sheetPanel =
  'fixed inset-x-0 top-[calc(150px+env(safe-area-inset-top))] bottom-0 mx-auto flex max-w-md flex-col rounded-t-display bg-paper shadow-level-2 outline-none'

/**
 * Where a tall sheet is drawn (Anotar, Editar), without its z-index: right
 * under the time of the iPhone, down to the keyboard if it is open
 * (useVisualViewportFit), with a strip of the veil on top (M14, revisión 19
 * §2). The search of a meal (FoodSearchSheet) takes the same place over the
 * sheet of the meal.
 */
export const tallSheetPanel =
  'fixed inset-x-0 top-[calc(var(--vv-top,0px)+8px+env(safe-area-inset-top))] mx-auto flex h-[calc(var(--vv-height,100dvh)-8px-env(safe-area-inset-top))] max-w-md flex-col rounded-t-display bg-paper shadow-level-2 outline-none'

/** The handle on top of a short sheet (only drawn: it does not drag). */
function SheetHandle() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto mt-2 h-1.25 w-9 shrink-0 rounded-full bg-line-strong/50"
    />
  )
}

type Props = {
  /** The id of the title inside, which names the dialog. */
  labelledBy: string
  /** The id of the part that scrolls, for who needs to reach it. */
  scrollId?: string
  /**
   * Almost the whole screen, without the handle (Anotar, Editar; M14,
   * revisión 19), and inside what can be seen with the keyboard open.
   */
  tall?: boolean
  /**
   * The title, in the band of the ✕ (the tall sheets): on the left, or in
   * the middle when `closeText` is on the left. Without it, the title goes
   * in `header` or in the content.
   */
  title?: string
  /**
   * What stays on top while the rest scrolls, under the band of the ✕: the
   * title of a list (UX-177), the time of the meal. Without it, the title
   * scrolls with the content.
   */
  header?: ReactNode
  /**
   * The ✕ (or the button of `closeText`), Escape or a tap on the veil.
   * Without it the sheet does not close: no ✕, and Escape and a tap outside
   * do nothing (while a sensor connects, UX-216).
   */
  onClose?: () => void
  /**
   * A text button up and to the left ("Cancelar", in "Editar") instead of
   * the ✕.
   */
  closeText?: string
  /**
   * What goes in the band of the ✕ (the steps of connecting a sensor,
   * UX-211): the first node on the left ("‹ Atrás"), the second in the
   * middle ("Paso 2 de 4").
   */
  bar?: readonly [ReactNode, ReactNode]
  children: ReactNode
}

/**
 * A sheet over the screen (M17, the one of the meal; also the range of
 * Configuración): fixed at the bottom, over everything (also the tab bar,
 * which is inert while it is open), with its content scrolling inside. The
 * short ones start about 150 px under the top, with a handle; the tall ones
 * (`tall`), right under the time of the iPhone. A veil covers the rest,
 * also the band of the glucose, so no color of the glucose is next to the
 * dose (UX-80). Without transforms: the search of a meal opens in its place
 * from inside it.
 */
export function Sheet({
  labelledBy,
  scrollId,
  tall = false,
  title,
  header,
  onClose,
  closeText,
  bar,
  children,
}: Props) {
  const dialogRef = useRef<HTMLDivElement>(null)
  useVisualViewportFit(dialogRef, tall)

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
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={`${tall ? tallSheetPanel : sheetPanel} z-40`}
        onKeyDown={(event) => {
          // Escape inside another dialog (the search) closes only that one.
          if (event.key !== 'Escape' || onClose === undefined) return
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
        {/* A band that does not scroll, with the handle (or the title, in a
            tall sheet) and the ✕ (or the text that closes): what scrolls
            passes under it, never under the ✕ (UX-125 check). */}
        <div
          className={
            tall
              ? `relative flex h-13 shrink-0 items-center px-4 ${closeText !== undefined ? 'justify-center' : ''}`
              : 'relative h-12 shrink-0'
          }
        >
          {!tall && <SheetHandle />}
          {title !== undefined && (
            <h1 id={labelledBy} className="font-display text-xl font-semibold">
              {title}
            </h1>
          )}
          {bar !== undefined && (
            <div className="absolute inset-0 grid grid-cols-[1fr_auto_1fr] items-center px-4">
              <div className="justify-self-start">{bar[0]}</div>
              <div>{bar[1]}</div>
            </div>
          )}
          {onClose === undefined ? null : closeText !== undefined ? (
            <button
              type="button"
              className={`absolute top-1 left-4 flex min-h-11 items-center text-base text-accent ${press}`}
              onClick={onClose}
            >
              {closeText}
            </button>
          ) : (
            <button
              type="button"
              aria-label="Cerrar"
              className={`absolute top-1 right-2 flex size-11 items-center justify-center text-ink-soft ${press}`}
              onClick={onClose}
            >
              <X aria-hidden="true" className="size-6" />
            </button>
          )}
        </div>
        {header !== undefined && (
          <div className="shrink-0 px-4 pb-3">{header}</div>
        )}
        <div
          id={scrollId}
          className="flex flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 pb-[calc(24px+env(safe-area-inset-bottom))]"
        >
          {children}
        </div>
      </div>
    </>
  )
}
