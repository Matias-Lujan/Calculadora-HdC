// The drawing of the glucose chart (spec §6.10), also the one of the card
// of Hoy (UX-54) and the one of a meal (UX-56): which readings and
// meals go in, where each one goes, how the marks of the meals go together,
// which hours and guides are labeled and which reading is under the finger.
// Only drawing, not a calculation: the glucose never goes into the dose
// (CLAUDE.md, rule 7), so none of this is in src/domain/.

import { formatDoseCompact, withUnitsWord } from '../../domain/dose/index.ts'
import type { ChartPeriod } from '../../lib/chartPeriod.ts'
import { insulinDisplayName } from '../../lib/insulins.ts'
import { startOfDayAt } from './eatenAt.ts'
import { clockText } from './glucose.ts'
import { mealFoodsText } from './history.ts'
import type { MealMark } from './types.ts'

const MINUTE_MS = 60 * 1000
export const HOUR_MS = 60 * MINUTE_MS

/** The longest window: only the last 24 hours are kept. */
export const CHART_WINDOW_MS = 24 * HOUR_MS

/**
 * How long the window of a period is at `now`, in ms. The day is at least
 * a minute long, so the chart never divides by 0 right at 00:00.
 */
export function periodWindowMs(period: ChartPeriod, now: number): number {
  if (period === 'day') return Math.max(now - startOfDayAt(now), MINUTE_MS)
  return period * HOUR_MS
}

/**
 * More than this between two readings cuts the line: the sensor gives one
 * every ~15 min, so a longer gap means readings are missing.
 */
export const CHART_GAP_MS = 30 * MINUTE_MS

/** A gap longer than this gets a faint dashed bridge (UX-36). */
export const CHART_BRIDGE_MS = HOUR_MS

/** A meal this close to the reading under the finger is told (UX-29). */
export const CHART_MEAL_NEAR_MS = 15 * MINUTE_MS

/** The bottom of the scale, in mg/dL (the lowest a sensor reports). */
export const CHART_BOTTOM_MGDL = 40

/** The top of the scale when every reading is lower. */
export const CHART_MIN_TOP_MGDL = 300

// The user's range lives in lib/, shared with Configuración (features/
// settings), which draws it before saving it.
export {
  DEFAULT_GLUCOSE_RANGE,
  glucoseRange,
  type GlucoseRange,
} from '../../lib/glucoseRange.ts'

/** Over this, the header of Hoy turns orange (UX-80); fixed for all. */
export const VERY_HIGH_MGDL = 250

/** A reading as the chart reads it: when it was measured (ISO) and mg/dL. */
export type ChartReading = { measured_at: string; mgdl: number }

/** A reading ready to draw: its time in ms and its mg/dL. */
export type ChartPoint = { time: number; mgdl: number }

/** Whether a time is inside the window (from now − window to now). */
export function inChartWindow(
  time: number,
  now: number,
  windowMs: number,
): boolean {
  return time >= now - windowMs && time <= now
}

/**
 * The readings inside the window, oldest first. The table can keep older
 * rows if a save failed, so the window is always applied here.
 */
export function chartPoints(
  readings: readonly ChartReading[],
  now: number,
  windowMs: number,
): ChartPoint[] {
  return readings
    .map((reading) => ({
      time: Date.parse(reading.measured_at),
      mgdl: reading.mgdl,
    }))
    .filter((point) => inChartWindow(point.time, now, windowMs))
    .sort((a, b) => a.time - b.time)
}

/**
 * Whether the saved readings reach the live one of the sensor (M20): the
 * newest saved one is at most CHART_GAP_MS before it (exactly CHART_GAP_MS
 * reaches it, as it does not cut the line). Also true without a live
 * reading, or with one that is not newer or is outside the 24 hours: there
 * is nothing to reach. Without saved readings, false. While false, the app
 * reads the saved ones again: the function saves after it answers.
 */
export function savedReachLatest(
  saved: readonly ChartReading[],
  latest: ChartReading | null | undefined,
  now: number,
): boolean {
  if (latest === null || latest === undefined) return true
  const time = Date.parse(latest.measured_at)
  if (!inChartWindow(time, now, CHART_WINDOW_MS)) return true
  if (saved.length === 0) return false
  const newest = Math.max(
    ...saved.map((reading) => Date.parse(reading.measured_at)),
  )
  return time - newest <= CHART_GAP_MS
}

/**
 * The saved readings plus the live one of the sensor, only if it is newer than
 * the last saved one and inside the 24 hours: the saved ones come every
 * ~15 min, the live one fills the end of the line. Not while the saved ones
 * do not reach it (savedReachLatest, M20): it would only draw the gap up
 * to it, so the line ends at the last saved one until they arrive. Without
 * saved readings it is added: there is no gap to draw.
 */
export function withLatest(
  saved: readonly ChartReading[],
  latest: ChartReading | null | undefined,
  now: number,
): ChartReading[] {
  if (latest === null || latest === undefined) return [...saved]
  const time = Date.parse(latest.measured_at)
  if (!inChartWindow(time, now, CHART_WINDOW_MS)) return [...saved]
  if (saved.length === 0) return [latest]
  const newest = Math.max(
    ...saved.map((reading) => Date.parse(reading.measured_at)),
  )
  return time > newest && savedReachLatest(saved, latest, now)
    ? [...saved, latest]
    : [...saved]
}

/**
 * Whether Hoy is the list of what was noted today instead of the chart
 * (UX-238, UX-249): without a reading in the 24 hours, neither saved nor
 * the live one. It does not wait for the sensor (`latest` undefined): the
 * chart comes if it brings a reading. While the saved ones load, false; if
 * they failed, only when there is no sensor set up.
 */
export function showsDayList(
  readings: {
    saved: readonly ChartReading[] | undefined
    savedFailed: boolean
    latest: ChartReading | null | undefined
    notConfigured: boolean
  },
  now: number,
): boolean {
  const { saved, savedFailed, latest, notConfigured } = readings
  if (saved === undefined) return savedFailed && notConfigured
  return (
    chartPoints(withLatest(saved, latest, now), now, CHART_WINDOW_MS).length ===
    0
  )
}

/**
 * The pieces of the line: a new one starts when more than CHART_GAP_MS
 * passed since the reading before (exactly CHART_GAP_MS does not cut).
 */
export function chartSegments(points: readonly ChartPoint[]): ChartPoint[][] {
  const segments: ChartPoint[][] = []
  let previous: ChartPoint | undefined
  for (const point of points) {
    const current = segments.at(-1)
    if (
      current === undefined ||
      previous === undefined ||
      point.time - previous.time > CHART_GAP_MS
    ) {
      segments.push([point])
    } else {
      current.push(point)
    }
    previous = point
  }
  return segments
}

/** A place on the drawing, in px. */
export type ChartXY = { x: number; y: number }

/**
 * The slope at an inner point (Fritsch–Carlson, as d3's curveMonotoneX):
 * zero where the line turns or goes flat, and never steep enough to go
 * over or under the readings at both sides.
 */
function innerSlope(a: ChartXY, b: ChartXY, c: ChartXY): number {
  const h0 = b.x - a.x
  const h1 = c.x - b.x
  const s0 = (b.y - a.y) / (h0 !== 0 ? h0 : h1 < 0 ? -0 : 0)
  const s1 = (c.y - b.y) / (h1 !== 0 ? h1 : h0 < 0 ? -0 : 0)
  const p = (s0 * h1 + s1 * h0) / (h0 + h1)
  const slope =
    (Math.sign(s0) + Math.sign(s1)) *
    Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(p))
  return Number.isNaN(slope) ? 0 : slope
}

/** The slope at an end, from the one of the point next to it. */
function endSlope(a: ChartXY, b: ChartXY, next: number): number {
  const h = b.x - a.x
  return h !== 0 ? ((3 * (b.y - a.y)) / h - next) / 2 : next
}

/**
 * The slope of the line at each point of a piece of three or more points:
 * the same for the drawing and for the point that follows the finger.
 */
function monotoneSlopes(points: readonly ChartXY[]): number[] {
  const slopes: number[] = []
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1]
    const b = points[i]
    const c = points[i + 1]
    if (a !== undefined && b !== undefined && c !== undefined) {
      slopes[i] = innerSlope(a, b, c)
    }
  }
  const last = points.length - 1
  const first = points[0]
  const second = points[1]
  const beforeLast = points[last - 1]
  const lastPoint = points[last]
  if (first !== undefined && second !== undefined) {
    slopes[0] = endSlope(first, second, slopes[1] ?? 0)
  }
  if (beforeLast !== undefined && lastPoint !== undefined) {
    slopes[last] = endSlope(beforeLast, lastPoint, slopes[last - 1] ?? 0)
  }
  return slopes
}

/**
 * The `d` of a piece of the line, smooth but monotone (#116): between
 * two readings it never goes over the higher nor under the lower. One point
 * is only a move (it is drawn as a dot), two are a straight line. The points
 * go left to right.
 */
export function monotonePath(points: readonly ChartXY[]): string {
  const first = points[0]
  if (first === undefined) return ''
  const move = `M${first.x},${first.y}`
  const second = points[1]
  if (second === undefined) return move
  if (points.length === 2) return `${move}L${second.x},${second.y}`
  const slopes = monotoneSlopes(points)
  let d = move
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    if (a === undefined || b === undefined) continue
    const dx = (b.x - a.x) / 3
    const t0 = slopes[i - 1] ?? 0
    const t1 = slopes[i] ?? 0
    d += `C${a.x + dx},${a.y + dx * t0},${b.x - dx},${b.y - dx * t1},${b.x},${b.y}`
  }
  return d
}

/**
 * The y of the line of `monotonePath` at a place across (#116), for the
 * point that follows the finger. null without points or outside the piece
 * (before its first point or after its last). The control points of each
 * curve are evenly spaced across, so the parameter of the curve is the
 * share of the way between the two readings.
 */
export function monotoneY(
  points: readonly ChartXY[],
  x: number,
): number | null {
  const first = points[0]
  const lastPoint = points.at(-1)
  if (first === undefined || lastPoint === undefined) return null
  if (x < first.x || x > lastPoint.x) return null
  const slopes = points.length > 2 ? monotoneSlopes(points) : null
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    if (a === undefined || b === undefined || x > b.x) continue
    const h = b.x - a.x
    if (h === 0) return b.y
    const t = (x - a.x) / h
    if (slopes === null) return a.y + t * (b.y - a.y)
    const dx = h / 3
    const c0 = a.y + dx * (slopes[i - 1] ?? 0)
    const c1 = b.y - dx * (slopes[i] ?? 0)
    const u = 1 - t
    return (
      u * u * u * a.y +
      3 * u * u * t * c0 +
      3 * u * t * t * c1 +
      t * t * t * b.y
    )
  }
  // One point, and x is on it.
  return first.y
}

/** A gap of the line long enough for a bridge: its two ends. */
export type ChartBridge = { from: ChartPoint; to: ChartPoint }

/**
 * The gaps of more than CHART_BRIDGE_MS between two readings (exactly
 * CHART_BRIDGE_MS gets none), oldest first. The bridge is only a hint
 * that readings are missing: it never joins the line (#101).
 */
export function chartBridges(points: readonly ChartPoint[]): ChartBridge[] {
  const bridges: ChartBridge[] = []
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1]
    const to = points[i]
    if (from === undefined || to === undefined) continue
    if (to.time - from.time > CHART_BRIDGE_MS) bridges.push({ from, to })
  }
  return bridges
}

/**
 * The top of the scale: CHART_MIN_TOP_MGDL, or the highest reading rounded
 * up to a multiple of 50 if it is higher.
 */
export function chartTop(points: readonly ChartPoint[]): number {
  const highest = Math.max(CHART_BOTTOM_MGDL, ...points.map((p) => p.mgdl))
  return Math.max(CHART_MIN_TOP_MGDL, Math.ceil(highest / 50) * 50)
}

/**
 * The horizontal guides (UX-30, UX-44): from 100 up to the top, every 50
 * (every 100 in the small chart of Hoy, UX-54, where the ones of 50 are too
 * close). None at 50: the bottom of the scale is 40, so it would be a
 * second line glued to the axis, and the band and the red line already
 * mark that zone.
 */
export function chartGuides(top: number, step = 50): number[] {
  const guides: number[] = []
  for (let mgdl = 100; mgdl <= top; mgdl += step) guides.push(mgdl)
  return guides
}

/** Where a time goes across: 0 at now − window, `width` at now. */
export function chartX(
  time: number,
  now: number,
  width: number,
  windowMs: number,
): number {
  return ((time - (now - windowMs)) / windowMs) * width
}

/**
 * The other way around: the time at a place across (a tap), kept inside
 * the window.
 */
export function chartTime(
  x: number,
  now: number,
  width: number,
  windowMs: number,
): number {
  const share = Math.min(1, Math.max(0, x / width))
  return now - windowMs + share * windowMs
}

/**
 * Where a value goes up and down: `height` at the bottom of the scale and 0
 * at the top (SVG grows downwards). A value below the bottom stays on it.
 * The bottom is CHART_BOTTOM_MGDL unless another one is given.
 */
export function chartY(
  mgdl: number,
  top: number,
  height: number,
  bottom = CHART_BOTTOM_MGDL,
): number {
  const clamped = Math.max(bottom, mgdl)
  return height - ((clamped - bottom) / (top - bottom)) * height
}

/**
 * Where each workout that crosses the window that ends at `end` goes
 * across (M22, UX-138), in px of a plot `width` wide: from its start to its
 * end, cut at the edges of the window (one that started before it is drawn
 * from the edge). Two that overlap both go (one over the other).
 */
export function chartWorkouts<
  T extends { started_at: string; ended_at: string },
>(
  workouts: readonly T[],
  end: number,
  windowMs: number,
  width: number,
): { workout: T; from: number; to: number }[] {
  const start = end - windowMs
  return workouts.flatMap((workout) => {
    const from = Date.parse(workout.started_at)
    const to = Date.parse(workout.ended_at)
    if (!(to > start && from < end)) return []
    return [
      {
        workout,
        from: chartX(Math.max(from, start), end, width, windowMs),
        to: chartX(Math.min(to, end), end, width, windowMs),
      },
    ]
  })
}

/**
 * A span at least `min` px wide (a short workout stays visible, UX-138):
 * a narrower one grows around its middle, without going out of the plot
 * (`width` px).
 */
export function widenSpan(
  span: { from: number; to: number },
  min: number,
  width: number,
): { from: number; to: number } {
  if (span.to - span.from >= min) return span
  const middle = (span.from + span.to) / 2
  const from = Math.max(0, Math.min(middle - min / 2, width - min))
  return { from, to: from + min }
}

/** The button of one ribbon or more (UX-138): where it goes, in px of the plot. */
export type WorkoutButton = { left: number; width: number; members: number[] }

/**
 * The tap areas of the ribbons (UX-138, UX-139), from their spans (in px
 * of a plot `width` wide): each one as wide as its ribbon, at least `min`,
 * centered on it and inside the plot. Two whose areas would touch (two
 * short ones less than `min` apart) go together in one, from the first to
 * the last, with the indexes of their workouts in order of their start.
 */
export function groupWorkoutButtons(
  spans: readonly { from: number; to: number }[],
  min: number,
  width: number,
): WorkoutButton[] {
  const areas = spans
    .map((span, index) => {
      const size = Math.min(width, Math.max(min, span.to - span.from))
      const middle = (span.from + span.to) / 2
      const left = Math.max(0, Math.min(middle - size / 2, width - size))
      return { left, right: left + size, from: span.from, index }
    })
    .sort((a, b) => a.left - b.left || a.from - b.from)
  const groups: { left: number; right: number; members: typeof areas }[] = []
  for (const area of areas) {
    const last = groups.at(-1)
    if (last !== undefined && area.left < last.right) {
      last.right = Math.max(last.right, area.right)
      last.members.push(area)
    } else {
      groups.push({ left: area.left, right: area.right, members: [area] })
    }
  }
  return groups.map((group) => ({
    left: group.left,
    width: group.right - group.left,
    members: group.members
      .sort((a, b) => a.from - b.from)
      .map((member) => member.index),
  }))
}

/**
 * The workout going on at a time (UX-140): the one whose start and end
 * hold it (both included); of two that overlap, the one that started last.
 * null without one.
 */
export function workoutAt<T extends { started_at: string; ended_at: string }>(
  workouts: readonly T[],
  time: number,
): T | null {
  let best: T | null = null
  for (const workout of workouts) {
    const from = Date.parse(workout.started_at)
    if (
      from <= time &&
      time <= Date.parse(workout.ended_at) &&
      (best === null || from >= Date.parse(best.started_at))
    ) {
      best = workout
    }
  }
  return best
}

/**
 * The meals inside the window that ends at `end`, oldest first, each with
 * its time in ms. A meal after `now` is not drawn (spec §6.10), even if the
 * window goes on after now (the chart of a recent meal, UX-56).
 */
export function chartMeals<T extends { eaten_at: string }>(
  meals: readonly T[],
  end: number,
  windowMs: number,
  now: number,
): (T & { time: number })[] {
  return meals
    .map((meal) => ({ ...meal, time: Date.parse(meal.eaten_at) }))
    .filter(
      (meal) => inChartWindow(meal.time, end, windowMs) && meal.time <= now,
    )
    .sort((a, b) => a.time - b.time)
}

/**
 * What names the mark of a record (UX-57), by its kind (M17): the foods of
 * a counted meal ("Milanesa, Puré"), "Insulina rápida, 4 unidades" (or
 * "Insulina lenta", M18), never the brand (#243), for insulin alone, and
 * the description of a meal not counted or, without one, "Comida sin
 * conteo". Never carbs (#102).
 */
export function mealMarkName(mark: MealMark): string {
  switch (mark.kind) {
    case 'counted':
      return mealFoodsText(mark)
    case 'insulin_only':
      return `${insulinDisplayName(mark.insulin_type)}, ${withUnitsWord(formatDoseCompact(mark.applied_dose_units))}`
    case 'unknown_carbs':
      return mark.notes ?? 'Comida sin conteo'
  }
}

/** Meal marks closer than this, in px, go together in one (UX-57). */
export const MARK_GROUP_PX = 32

/** A mark of the lane of meals: where it goes and which meals it holds. */
export type MarkGroup = { x: number; members: number[] }

/**
 * The marks of the lane of meals (UX-57), from the place of each meal
 * across (`xs`, left to right): marks closer than `gap` go together in one,
 * at the average of their places (that is, of their times), with the
 * indexes of their meals in order. Every mark stays between `min` and
 * `max`; two that end up closer than `gap` there go together too. A mark
 * wider than one alone (UX-179, meals with insulin) says by `extra` how
 * many px more it takes on each side: it needs that much more room from
 * the next one, and stays that much further inside.
 */
export function groupMarks(
  xs: readonly number[],
  gap: number,
  min: number,
  max: number,
  extra: (members: readonly number[]) => number = () => 0,
): MarkGroup[] {
  type Pending = { sum: number; members: number[] }
  const groups: Pending[] = xs.map((x, index) => ({ sum: x, members: [index] }))
  const place = (group: Pending) => {
    const more = extra(group.members)
    return Math.min(
      max - more,
      Math.max(min + more, group.sum / group.members.length),
    )
  }
  for (;;) {
    const close = groups.findIndex((group, index) => {
      const next = groups[index + 1]
      return (
        next !== undefined &&
        place(next) - place(group) <
          gap + extra(group.members) + extra(next.members)
      )
    })
    const group = groups[close]
    const next = groups[close + 1]
    if (group === undefined || next === undefined) break
    groups.splice(close, 2, {
      sum: group.sum + next.sum,
      members: [...group.members, ...next.members],
    })
  }
  return groups.map((group) => ({ x: place(group), members: group.members }))
}

/**
 * The index of the reading closest in time; on a tie, the newer one. null
 * without readings.
 */
export function nearestIndex(
  points: readonly ChartPoint[],
  time: number,
): number | null {
  let best: number | null = null
  let bestDistance = Infinity
  points.forEach((point, index) => {
    const distance = Math.abs(point.time - time)
    if (distance <= bestDistance) {
      best = index
      bestDistance = distance
    }
  })
  return best
}

/**
 * What a tap at a time shows (UX-29): the closest reading, or the gap
 * around that time when the closest is more than CHART_GAP_MS away (exactly
 * CHART_GAP_MS still shows it). In a gap, `before` and `after` are the
 * readings at its ends (null at the start or the end of the window).
 */
export type ChartPick =
  | { kind: 'reading'; index: number; point: ChartPoint }
  | { kind: 'gap'; before: ChartPoint | null; after: ChartPoint | null }

export function pickAt(
  points: readonly ChartPoint[],
  time: number,
): ChartPick | null {
  const index = nearestIndex(points, time)
  if (index === null) return null
  const point = points[index]
  if (point === undefined) return null
  if (Math.abs(point.time - time) <= CHART_GAP_MS) {
    return { kind: 'reading', index, point }
  }
  const before = points.findLast((p) => p.time < time) ?? null
  const after = points.find((p) => p.time > time) ?? null
  return { kind: 'gap', before, after }
}

/**
 * The meal closest to a time, if it is at most CHART_MEAL_NEAR_MS before
 * or after; null otherwise.
 */
export function mealNear(
  marks: readonly number[],
  time: number,
): number | null {
  let best: number | null = null
  for (const mark of marks) {
    const distance = Math.abs(mark - time)
    if (
      distance <= CHART_MEAL_NEAR_MS &&
      (best === null || distance <= Math.abs(best - time))
    ) {
      best = mark
    }
  }
  return best
}

/**
 * The lowest and the highest reading of the period (UX-32); on a tie, the
 * newer one. null with fewer than two readings or all of them equal:
 * there is nothing to point out.
 */
export function chartExtremes(
  points: readonly ChartPoint[],
): { lowest: ChartPoint; highest: ChartPoint } | null {
  let lowest: ChartPoint | undefined
  let highest: ChartPoint | undefined
  for (const point of points) {
    if (lowest === undefined || point.mgdl <= lowest.mgdl) lowest = point
    if (highest === undefined || point.mgdl >= highest.mgdl) highest = point
  }
  if (
    points.length < 2 ||
    lowest === undefined ||
    highest === undefined ||
    lowest.mgdl === highest.mgdl
  ) {
    return null
  }
  return { lowest, highest }
}

const argentinaHour = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  numberingSystem: 'latn',
  hour: '2-digit',
  hourCycle: 'h23',
})

/**
 * An hour under the chart: its time and its text ("06 h"), or null when
 * the text would go over the time of now at the end (its line stays), and
 * whether it is 00 h in Argentina (its line a bit firmer, UX-142).
 */
export type ChartHour = {
  time: number
  label: string | null
  midnight: boolean
}

/** How many hours between two labeled hours, for each period. */
function hourStep(windowMs: number): number {
  if (windowMs <= 6 * HOUR_MS) return 1
  if (windowMs <= 12 * HOUR_MS) return 3
  return 6
}

/**
 * How close to the right edge the text of an hour can be, in px of the
 * width given to chartHours: the time of now goes there ("16:40", UX-45),
 * about 33 px wide at 13 px, and the text of an hour is centered on it,
 * about 24 wide: 52 leaves about 7 px between them. The chart is drawn in
 * real px (UX-37), so it holds for any width.
 */
export const CHART_HOUR_CLEARANCE = 52

/**
 * The hours under the chart, in Argentina time, inside the window and
 * before now, oldest first: every hour for 6 hours (and a day of up to 6), every 3 for 12
 * and 00, 06, 12 and 18 for 24 (every hour in the 5 hours of a meal,
 * UX-56). The time of now goes at the end, so an hour less than `clearance`
 * from the right edge of a drawing `width` wide keeps its line but not its
 * text; the chart of a meal has no time at the end, and passes 0. They are
 * looked for among the whole UTC hours, so they stay right if the offset of
 * Argentina ever changes. `now` is the end of the window.
 */
export function chartHours(
  now: number,
  windowMs: number,
  width: number,
  clearance = CHART_HOUR_CLEARANCE,
): ChartHour[] {
  const step = hourStep(windowMs)
  const hours: ChartHour[] = []
  const first = Math.ceil((now - windowMs) / HOUR_MS) * HOUR_MS
  for (let time = first; time < now; time += HOUR_MS) {
    const hour = argentinaHour.format(time)
    if (Number(hour) % step !== 0) continue
    const clear = width - chartX(time, now, width, windowMs) >= clearance
    hours.push({
      time,
      label: clear ? `${hour} h` : null,
      midnight: hour === '00',
    })
  }
  return hours
}

/**
 * What a screen reader hears of the chart, in plain words: the period
 * (`today`, for the period 'day'), how many readings, the lowest and the highest, how many meals
 * and, if there is any, how many workouts (UX-140).
 */
export function chartDescription(
  points: readonly ChartPoint[],
  marks: number,
  windowMs: number,
  today = false,
  workouts = 0,
): string {
  const period = today
    ? 'Glucosa de hoy'
    : `Glucosa de las últimas ${windowMs / HOUR_MS} horas`
  const meals =
    marks === 0
      ? 'sin comidas guardadas'
      : marks === 1
        ? '1 comida guardada'
        : `${marks} comidas guardadas`
  const activity =
    workouts === 0
      ? ''
      : workouts === 1
        ? ', 1 ejercicio'
        : `, ${workouts} ejercicios`
  if (points.length === 0) {
    return `${period}: sin lecturas, ${meals}${activity}.`
  }
  const values = points.map((point) => point.mgdl)
  const readings =
    points.length === 1 ? '1 lectura' : `${points.length} lecturas`
  const lowest = Math.min(...values)
  const highest = Math.max(...values)
  const range =
    lowest === highest
      ? `de ${lowest} mg/dL`
      : `entre ${lowest} y ${highest} mg/dL`
  return `${period}: ${readings}, ${range}, ${meals}${activity}.`
}

// "Glucosa antes y después" in the detail of a meal (UX-56, #121): the
// saved readings from 1 hour before to 4 hours after it, on the same chart.

/** How far before and after a meal its glucose goes (#121, #123). */
export const MEAL_BEFORE_MS = HOUR_MS
export const MEAL_AFTER_MS = 4 * HOUR_MS
export const MEAL_WINDOW_MS = MEAL_BEFORE_MS + MEAL_AFTER_MS

/** The window of a meal: from 1 hour before it to 4 hours after (ms). */
export function mealWindow(eatenAt: number): { start: number; end: number } {
  return { start: eatenAt - MEAL_BEFORE_MS, end: eatenAt + MEAL_AFTER_MS }
}

/**
 * Where a meal is in time: `future` while its time did not come (a meal
 * can be saved with a later time, spec §6.6), `recent` while its 4 hours
 * after did not pass (the chart goes on filling), and `complete` after.
 */
export type MealGlucoseTiming = 'future' | 'recent' | 'complete'

export function mealGlucoseTiming(
  eatenAt: number,
  now: number,
): MealGlucoseTiming {
  if (eatenAt > now) return 'future'
  return now < mealWindow(eatenAt).end ? 'recent' : 'complete'
}

/**
 * What the lines under the chart of a meal say (UX-56): the reading
 * closest to the meal, at most CHART_MEAL_NEAR_MS before or after (on a
 * tie, the newer one); the highest; and the lowest, only if it is under
 * the user's red line (`lowLine`). On a tie, the newer one, as the points on the chart
 * (chartExtremes). null where there is none. With one reading in the
 * window, `only` is it, and the text says only that one.
 */
export type MealGlucoseSummary = {
  only: ChartPoint | null
  atMeal: ChartPoint | null
  highest: ChartPoint | null
  low: ChartPoint | null
}

export function mealGlucoseSummary(
  points: readonly ChartPoint[],
  eatenAt: number,
  lowLine: number,
): MealGlucoseSummary {
  const index = nearestIndex(points, eatenAt)
  const nearest = index === null ? undefined : points[index]
  const atMeal =
    nearest !== undefined &&
    Math.abs(nearest.time - eatenAt) <= CHART_MEAL_NEAR_MS
      ? nearest
      : null
  let highest: ChartPoint | null = null
  let lowest: ChartPoint | null = null
  for (const point of points) {
    if (highest === null || point.mgdl >= highest.mgdl) highest = point
    if (lowest === null || point.mgdl <= lowest.mgdl) lowest = point
  }
  return {
    only: points.length === 1 ? (points[0] ?? null) : null,
    atMeal,
    highest,
    low: lowest !== null && lowest.mgdl < lowLine ? lowest : null,
  }
}

/**
 * A stretch of time without readings: from one time to another (ms).
 * `open` when it goes on until now: its end is not a reading.
 */
export type MissingStretch = { from: number; to: number; open: boolean }

/**
 * The stretches of more than CHART_GAP_MS without readings between `start`
 * and `end` (exactly CHART_GAP_MS is not one, as the cuts of the line,
 * #101), oldest first: between two readings, and also from `start` to the
 * first one and from the last one to `end`. For a recent meal, `end` is
 * now (`endIsNow`), and the last stretch, if it gets there, is open.
 * Without readings, none: the chart is not shown.
 */
export function missingStretches(
  points: readonly ChartPoint[],
  start: number,
  end: number,
  endIsNow = false,
): MissingStretch[] {
  const first = points[0]
  const last = points.at(-1)
  if (first === undefined || last === undefined) return []
  const stretches: MissingStretch[] = []
  if (first.time - start > CHART_GAP_MS) {
    stretches.push({ from: start, to: first.time, open: false })
  }
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1]
    const to = points[i]
    if (from === undefined || to === undefined) continue
    if (to.time - from.time > CHART_GAP_MS) {
      stretches.push({ from: from.time, to: to.time, open: false })
    }
  }
  if (end - last.time > CHART_GAP_MS) {
    stretches.push({ from: last.time, to: end, open: endIsNow })
  }
  return stretches
}

/**
 * What a screen reader hears of the chart of a meal (UX-56): "Glucosa de
 * 12:05 a 17:05: 20 lecturas, entre 98 y 197 mg/dL. Al comer, 112.". The
 * times are the window; without a reading near the meal, the last sentence
 * does not go.
 */
export function mealChartDescription(
  points: readonly ChartPoint[],
  start: number,
  end: number,
  atMeal: ChartPoint | null,
): string {
  const period = `Glucosa de ${clockText(start)} a ${clockText(end)}`
  const meal = atMeal === null ? '' : ` Al comer, ${atMeal.mgdl}.`
  if (points.length === 0) return `${period}: sin lecturas.${meal}`
  const values = points.map((point) => point.mgdl)
  const readings =
    points.length === 1 ? '1 lectura' : `${points.length} lecturas`
  const lowest = Math.min(...values)
  const highest = Math.max(...values)
  const range =
    lowest === highest
      ? `de ${lowest} mg/dL`
      : `entre ${lowest} y ${highest} mg/dL`
  return `${period}: ${readings}, ${range}.${meal}`
}
