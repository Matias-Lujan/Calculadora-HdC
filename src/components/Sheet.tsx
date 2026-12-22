import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { APP_NAV_ID } from './AppLayout.tsx'
import { press, sheetTitle } from './styles.ts'
import { useSwipeToClose } from './useSwipeToClose.ts'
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

type Props = {
  /** The id of the title inside, which names the dialog. */
  labelledBy: string
  /** The id of the part that scrolls, for who needs to reach it. */
  scrollId?: string
  /**
   * Almost the whole screen (Anotar, Editar; M14, revisión 19), and inside
   * what can be seen with the keyboard open.
   */
  tall?: boolean
  /**
   * The title, in the band of the ✕, on the left. Without it (a step inside
   * a sheet, with `bar`), the title is the first line of the content.
   */
  title?: string
  /**
   * What stays on top while the rest scrolls, under the band of the ✕: the
   * time of the meal, the progress of the steps.
   */
  header?: ReactNode
  /**
   * The ✕ (or the button of `closeText`), Escape, a tap on the veil or a
   * swipe down. Without it the sheet does not close: no ✕, and the rest do
   * nothing (while a sensor connects, UX-216).
   */
  onClose?: () => void
  /**
   * A text button in the place of the ✕, up and to the right ("Cancelar",
   * in "Editar"; M14, the same band as "Anotar").
   */
  closeText?: string
  /**
   * What goes in the band of the ✕ in a step inside a sheet (connecting a
   * sensor, UX-211; "Otra insulina"), in the place of `title`: the first
   * node on the left ("‹ Atrás"), the second in the middle ("Paso 2 de 4").
   */
  bar?: readonly [ReactNode, ReactNode]
  children: ReactNode
}

/**
 * A sheet over the screen (M17, the one of the meal; also the range of
 * Configuración): fixed at the bottom, over everything (also the tab bar,
 * which is inert while it is open), with its content scrolling inside. The
 * short ones start about 150 px under the top; the tall ones (`tall`),
 * right under the time of the iPhone. All with the same band on top, and
 * without a handle: none changes its size (UX-239). A veil covers the rest,
 * also the band of the glucose, so no color of the glucose is next to the
 * dose (UX-80).
 *
 * It also closes by swiping it down from what stays on top (the band and
 * `header`), never from what scrolls (UX-239). Without transforms, except
 * while it is dragged (useSwipeToClose): the search of a meal opens in its
 * place from inside it.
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
  const startSwipe = useSwipeToClose(dialogRef, onClose)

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
        {/* What stays on top, which is also where it is dragged from. */}
        <div
          className={`shrink-0 ${onClose === undefined ? '' : 'touch-none select-none'}`}
          onPointerDown={startSwipe}
        >
          {/* A band that does not scroll, with the title and the ✕ (or the
              text that closes): what scrolls passes under it, never under the
              ✕ (UX-125 check). With large text the title takes two lines,
              beside the ✕. */}
          <div className="relative flex min-h-13 items-center px-4 py-1">
            {title !== undefined && (
              <h1
                id={labelledBy}
                className={`${sheetTitle} min-w-0 text-pretty ${
                  closeText === undefined ? 'pr-10' : 'pr-24'
                }`}
              >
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
                className={`absolute top-1 right-4 flex min-h-11 items-center text-base font-medium text-accent ${press}`}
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
          {header !== undefined && <div className="px-4 pb-3">{header}</div>}
        </div>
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
