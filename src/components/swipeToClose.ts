/** Where the finger was, in px under the point where it touched. */
export type SwipeSample = { time: number; y: number }

/** Released further down than this (or a quarter of the sheet), it closes. */
const CLOSE_DISTANCE = 120

/** A quick movement closes sooner, from this speed (px per ms)… */
const QUICK_SPEED = 0.5

/** …but never this near the start: a tap that trembles does not close. */
const QUICK_MIN_DISTANCE = 30

/** The speed is the one of the end of the gesture: the last ms. */
const SPEED_WINDOW_MS = 100

/**
 * How fast the finger was going down when it was released, in px per ms
 * (negative, going up). A finger that stays still sends no events, so
 * between two samples it is where the first one left it: pausing before the
 * release is speed 0, and holding still before a quick movement does not
 * slow it down.
 */
export function swipeSpeed(samples: readonly SwipeSample[]): number {
  const first = samples[0]
  const last = samples.at(-1)
  if (first === undefined || last === undefined) return 0
  const from =
    samples.findLast((sample) => sample.time <= last.time - SPEED_WINDOW_MS) ??
    first
  const elapsed = Math.min(last.time - from.time, SPEED_WINDOW_MS)
  return elapsed > 0 ? (last.y - from.y) / elapsed : 0
}

/** Whether a sheet of this height closes when it is released, or goes back. */
export function swipeCloses(
  samples: readonly SwipeSample[],
  sheetHeight: number,
): boolean {
  const distance = samples.at(-1)?.y ?? 0
  if (distance <= 0) return false
  if (distance > Math.min(CLOSE_DISTANCE, sheetHeight / 4)) return true
  return distance >= QUICK_MIN_DISTANCE && swipeSpeed(samples) >= QUICK_SPEED
}
