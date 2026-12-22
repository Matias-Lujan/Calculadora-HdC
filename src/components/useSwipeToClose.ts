import {
  useLayoutEffect,
  useRef,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react'
import { swipeCloses, type SwipeSample } from './swipeToClose.ts'

/** How long the sheet takes to go back to its place. */
const RETURN_MS = 200

/**
 * How long the sheet waits where it was released after `onClose`. Closing
 * can take a moment (a navigation) and going back up meanwhile would look
 * like it did not close; if it is still here after this, it was not closed
 * ("Editar" asks first) and goes back to its place.
 */
const CLOSE_WAIT_MS = 300

/** What is tapped, not dragged. */
const CONTROLS = 'a, button, input, select, textarea, label'

/**
 * Closes a sheet by swiping it down, as the ones of the iPhone (M14,
 * UX-239). Returns the `onPointerDown` of the part it is dragged from, which
 * needs `touch-action: none`. The sheet follows the finger, written in the
 * style of the panel without a render; released far enough, or with a quick
 * movement (swipeToClose.ts), it calls `onClose`, and if not it goes back.
 * Without `onClose` it does nothing.
 *
 * The `transform` is there only during the gesture: with one, what is
 * `fixed` inside the panel (the search of a meal) would be placed by the
 * panel and not by the screen.
 */
export function useSwipeToClose(
  panelRef: RefObject<HTMLElement | null>,
  onClose: (() => void) | undefined,
) {
  // The one of the last render: the sheet can be drawn again mid-gesture.
  const onCloseRef = useRef(onClose)
  useLayoutEffect(() => {
    onCloseRef.current = onClose
  })

  // Ends whatever is going on (the gesture, the wait or the way back) and
  // leaves the panel in its place.
  const resetRef = useRef<(() => void) | null>(null)
  // `onClose` was called and the sheet may be leaving: a second gesture
  // would close twice (in "Anotar", go back two screens).
  const closingRef = useRef(false)

  // On unmount, and when the sheet stops being closable mid-gesture.
  const closable = onClose !== undefined
  useLayoutEffect(() => {
    return () => resetRef.current?.()
  }, [closable])

  return function startSwipe(event: ReactPointerEvent<HTMLElement>) {
    const panel = panelRef.current
    if (panel === null || !closable || closingRef.current) return
    // Only the first finger, or the main button of the mouse.
    if (!event.isPrimary || event.button !== 0) return
    if (event.target instanceof Element && event.target.closest(CONTROLS)) {
      return
    }
    resetRef.current?.()

    const { pointerId, clientY: startY } = event
    const samples: SwipeSample[] = [{ time: event.timeStamp, y: 0 }]
    const listeners = new AbortController()
    let timer: number | undefined

    function reset() {
      listeners.abort()
      window.clearTimeout(timer)
      closingRef.current = false
      if (panel === null) return
      panel.style.transform = ''
      panel.style.transition = ''
    }
    resetRef.current = reset

    function goBack() {
      const moved = panel !== null && panel.style.transform !== ''
      reset()
      if (
        !moved ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        return
      }
      panel.style.transition = `transform ${RETURN_MS}ms ease-out`
      timer = window.setTimeout(reset, RETURN_MS)
    }

    function follow(move: PointerEvent) {
      if (panel === null) return
      const y = move.clientY - startY
      samples.push({ time: move.timeStamp, y })
      panel.style.transform = y > 0 ? `translateY(${y}px)` : ''
    }

    const { signal } = listeners
    window.addEventListener(
      'pointermove',
      (move) => {
        if (move.pointerId === pointerId) follow(move)
      },
      { signal },
    )
    window.addEventListener(
      'pointerup',
      (up) => {
        if (up.pointerId !== pointerId) return
        follow(up)
        if (!swipeCloses(samples, panel.offsetHeight)) {
          goBack()
          return
        }
        listeners.abort()
        closingRef.current = true
        // Before `onClose`, which can unmount the sheet and clear it.
        timer = window.setTimeout(goBack, CLOSE_WAIT_MS)
        onCloseRef.current?.()
      },
      { signal },
    )
    window.addEventListener(
      'pointercancel',
      (cancel) => {
        if (cancel.pointerId === pointerId) goBack()
      },
      { signal },
    )
    // A second finger, anywhere: it is not a swipe any more.
    window.addEventListener(
      'pointerdown',
      (down) => {
        if (down.pointerId !== pointerId) goBack()
      },
      { signal, capture: true },
    )
    // With a mouse, the browser would select the text it passes over, and
    // drag that selection instead of the sheet the next time.
    for (const type of ['selectstart', 'dragstart']) {
      window.addEventListener(type, (native) => native.preventDefault(), {
        signal,
        capture: true,
      })
    }
    // What was touched can go away mid-gesture (the glucose is refreshed):
    // the part it is dragged from does not, so the end always arrives.
    event.currentTarget.setPointerCapture(pointerId)
  }
}
