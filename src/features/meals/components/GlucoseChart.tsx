import { ChevronRight, Utensils } from 'lucide-react'
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type Ref,
} from 'react'
import { Link } from 'react-router'
import { Bubble } from '../../../components/Bubble.tsx'
import { press } from '../../../components/styles.ts'
import {
  GLUCOSE_CHART_LABEL,
  chartGapText,
  chartMealText,
  chartReadingValueText,
  clockText,
  isStaleReading,
  mealGroupLabel,
  mealMarkLabel,
  mealMarkText,
} from '../glucose.ts'
import {
  BAND_HIGH_MGDL,
  BAND_LOW_MGDL,
  CHART_HOUR_CLEARANCE,
  LOW_MGDL,
  MARK_GROUP_PX,
  chartBridges,
  chartDescription,
  chartExtremes,
  chartGuides,
  chartHours,
  chartMeals,
  chartPoints,
  chartSegments,
  chartTime,
  chartTop,
  chartX,
  chartY,
  groupMarks,
  mealNear,
  monotonePath,
  monotoneY,
  nearestIndex,
  pickAt,
  type ChartPick,
  type ChartPoint,
  type ChartReading,
} from '../glucoseChart.ts'
import { mealFoodsText, type DetailBack } from '../history.ts'
import type { MealMark } from '../types.ts'

type Props = {
  /** The readings to draw; only the ones of the window go in. */
  readings: readonly ChartReading[]
  /** The saved meals; one mark for each one in the window (UX-57). */
  meals: readonly MealMark[]
  /** The time now, in ms. */
  now: number
  /** How long the window is, in ms (6, 12 or 24 hours, or today, UX-31). */
  windowMs: number
  /** The window is today since 00:00 (the period 'day'). */
  today?: boolean
  /**
   * The end of the window, in ms: now by default. The chart of a meal
   * (UX-56) ends 4 hours after it, maybe after now.
   */
  end?: number
  /**
   * The meal whose detail shows the chart (UX-56): a solid line, and its
   * mark does not open it (the detail is already open).
   */
  currentMealId?: string
  /**
   * The height of the lane and the drawing together, in px. Without it,
   * the chart fills its container, between 260 and 520 px (UX-37).
   */
  height?: number
  /** What a screen reader hears of the chart: by default, its period. */
  description?: string
  /**
   * The small chart of the card of Hoy (UX-54): guides every 100, and only
   * the ones that can carry their number (no line without its number); no
   * numbers on the lowest and the highest, and no "mg/dL" over the axis
   * (the value above says it).
   */
  compact?: boolean
  /** The location state of the detail a mark opens: where it goes back. */
  markState: DetailBack
}

// The drawing, in real px (UX-37): its box grows with the free height of
// the screen (or has the height given), and the viewBox is what it
// measures, so the text never stretches. Edge to edge (UX-38): the axis
// labels and "mg/dL" start at 16, left-aligned in one column (about where
// the text of the page does; "mg/dL" is about 36 px wide at 13 px, so it
// ends before the plot), and the plot ends 16 px before the edge. Over the
// drawing, the lane of meals (UX-57), 32 px, out of the area a finger runs
// over: "mg/dL", the marks and, after a tap, the picked reading.
const LANE = 32
const LEFT = 58
const AXIS_X = 16
const RIGHT = 16
// Air over the plot, for the number of the highest reading.
const TOP = 12
const BOTTOM = 26
const FONT = 13
// The 11 px step of the scale (revision 3, UX-72): 80 and 170, smaller and
// lighter than the other numbers of the axis (#116; the light ink at 70 %
// keeps about 3.4:1 on the light panel and 4.5:1 on the dark one), and the
// numbers of the lowest and the highest, so they do not compete with the
// line.
const SMALL_FONT = 11
const BAND_OPACITY = 0.7
// Half the 28 px circle of a meal mark (UX-57).
const MARK_R = 14
// A guide closer than this to 80 or 170 keeps its line, not its number
// (UX-44): 11 px of air with 13 px text, so they read as two.
const LABEL_CLEARANCE = 24
// The bubble keeps this far from the sides of the drawing.
const BUBBLE_EDGE = 8
// About half the width of the time of the picked reading ("16:40" in 13 px
// semibold), to keep it inside the drawing.
const PICK_HOUR_HALF = 18
// A meal mark closer than this to the bubble is hidden while it shows.
const BUBBLE_AIR = 4

type BubbleSpan = { left: number; width: number }

type BoxSize = { width: number; height: number }

// Until the box is measured (or where it cannot be, as in the tests), the
// drawing takes this width, and its height (260 px with the lane, the
// least of UX-37, when it fills its container).
const DEFAULT_WIDTH = 360
const DEFAULT_HEIGHT = 260

/**
 * The size of an element in px, kept up to date with a ResizeObserver. The
 * first measure is taken before the first paint, so the drawing does not
 * jump; without one (no ResizeObserver, or not laid out), the fallback.
 */
function useBoxSize<T extends HTMLElement>(fallback: BoxSize) {
  const ref = useRef<T>(null)
  const [size, setSize] = useState<BoxSize | null>(null)
  useLayoutEffect(() => {
    const element = ref.current
    if (element === null) return
    const update = (width: number, height: number) => {
      if (width <= 0 || height <= 0) return
      setSize((current) =>
        current !== null && current.width === width && current.height === height
          ? current
          : { width, height },
      )
    }
    const rect = element.getBoundingClientRect()
    update(rect.width, rect.height)
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => {
      if (entry !== undefined) {
        update(entry.contentRect.width, entry.contentRect.height)
      }
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return [ref, size ?? fallback] as const
}

/** The keys that move the picked reading, and by how many readings. */
const KEY_STEPS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  // About one hour (a reading every ~15 min), for VoiceOver's swipes.
  ArrowDown: -4,
  ArrowUp: 4,
  PageDown: -4,
  PageUp: 4,
}

/** A meal of the window, ready for its mark. */
type LaneMeal = { id: string; time: number; foods: string }

/**
 * The glucose of a window (spec §6.10, and the one of a meal, UX-56),
 * drawn by hand in SVG. Only props, so it can go on any screen; the picked
 * reading is its own state. A light band from 80 to 170 mg/dL, the same for
 * everybody, with its own color (not the green of "guardado"); the line
 * red under 70 (#119); guides every 50 from 100 (UX-44); the line, cut
 * where readings are missing; the point of now (if the window gets to now)
 * and the lowest and highest values. Over the drawing, the lane of meals
 * (UX-57): a mark for each meal, without carbs nor dose, that opens it;
 * marks too close go together in one that opens a bubble with each meal.
 * Under each mark, a dashed line down to the axis; the meal of the detail,
 * a solid one. Touching or dragging over the drawing shows the closest
 * reading: its value as text on top and its time under the axis while the
 * finger is down, with the vertical line and the point following the
 * finger along the curve (#116); for VoiceOver and the keyboard it is
 * adjustable, one reading at a time, with the value and its time in a
 * bubble on top, joined to the vertical line (UX-29, UX-46). Without
 * `height`, it fills the width and the height of its container (a flex
 * column): made for a panel from edge to edge.
 */
export function GlucoseChart({
  readings,
  meals,
  now,
  windowMs,
  today = false,
  end = now,
  currentMealId,
  height,
  description,
  compact = false,
  markState,
}: Props) {
  const [picked, setPicked] = useState<number | null>(null)
  // Whether the pick comes from a finger still down: then the value goes
  // as plain text on top and its time under the axis (#116); from the
  // keyboard or VoiceOver, in the bubble.
  const [dragging, setDragging] = useState(false)
  const [boxRef, box] = useBoxSize<HTMLDivElement>({
    width: DEFAULT_WIDTH,
    height: (height ?? DEFAULT_HEIGHT) - LANE,
  })
  const plotW = box.width - LEFT - RIGHT
  const plotH = box.height - TOP - BOTTOM
  const descriptionId = useId()
  const clipId = useId()
  // The time of now goes at the end of the axis only when the window ends
  // now (UX-45); the point of now, while the window gets to now.
  const endsNow = end === now
  const showsNow = now <= end

  // Only whether there is a pick: a drag changes it every frame.
  const hasPick = picked !== null
  // Letting go takes the mark away (pointerup and pointercancel); the one
  // of the keyboard or VoiceOver stays until a tap outside the drawing
  // (the lane of meals is outside too).
  useEffect(() => {
    if (!hasPick) return
    const onPointerDown = (event: globalThis.PointerEvent) => {
      const drawing = boxRef.current
      if (
        drawing !== null &&
        event.target instanceof Node &&
        !drawing.contains(event.target)
      ) {
        setPicked(null)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [hasPick, boxRef])

  const points = chartPoints(readings, end, windowMs)
  const segments = chartSegments(points)
  const bridges = chartBridges(points)
  const top = chartTop(points)
  const laneMeals: LaneMeal[] = chartMeals(meals, end, windowMs, now).map(
    (meal) => ({ id: meal.id, time: meal.time, foods: mealFoodsText(meal) }),
  )
  const marks = laneMeals.map((meal) => meal.time)
  const hours = chartHours(
    end,
    windowMs,
    plotW,
    endsNow ? CHART_HOUR_CLEARANCE : 0,
  )
  const extremes = chartExtremes(points)
  const last = points.at(-1)
  const x = (time: number) => LEFT + chartX(time, end, plotW, windowMs)
  const y = (mgdl: number) => TOP + chartY(mgdl, top, plotH)
  const bandTop = y(BAND_HIGH_MGDL)
  const bandBottom = y(BAND_LOW_MGDL)
  // Under 70 the line goes red (#119): drawn twice, each cut at 70.
  const lowY = y(LOW_MGDL)
  const pointFill = (mgdl: number) =>
    mgdl < LOW_MGDL ? 'fill-glucose-low' : 'fill-glucose-line'
  // Inside the plot, like everything else of the drawing (UX-51).
  const groups = groupMarks(
    marks.map(x),
    MARK_GROUP_PX,
    LEFT + MARK_R,
    LEFT + plotW - MARK_R,
  )
  const spoken =
    description ?? chartDescription(points, laneMeals.length, windowMs, today)

  const pick = picked === null ? null : pickAt(points, picked)
  const pickTime =
    pick === null ? null : pick.kind === 'reading' ? pick.point.time : picked
  const meal = pickTime === null ? null : mealNear(marks, pickTime)
  // The vertical line and the point follow the finger (#116), not the
  // reading: on a reading, the line stays between the first and the last
  // reading of its piece and the point goes on the drawn curve; in a gap,
  // the line follows the finger and there is no point.
  const pickSegment =
    pick?.kind === 'reading'
      ? segments.find((segment) => segment.includes(pick.point))
      : undefined
  const lineTime =
    picked === null
      ? null
      : pickSegment === undefined
        ? picked
        : Math.min(
            pickSegment.at(-1)?.time ?? picked,
            Math.max(pickSegment[0]?.time ?? picked, picked),
          )
  const pickX = pick === null || lineTime === null ? null : x(lineTime)
  const pickY =
    pickSegment === undefined || pickX === null
      ? null
      : monotoneY(
          pickSegment.map((point) => ({ x: x(point.time), y: y(point.mgdl) })),
          pickX,
        )
  const readout = pick !== null && dragging
  // The time of the picked reading, in place of the hours of the axis,
  // under the vertical line.
  const pickHour =
    readout && pick.kind === 'reading' && pickX !== null
      ? {
          x: Math.min(
            LEFT + plotW - PICK_HOUR_HALF,
            Math.max(AXIS_X + PICK_HOUR_HALF, pickX),
          ),
          label: clockText(pick.point.time),
        }
      : null

  // The bubble, on the lane, centered on the line of the pick but inside
  // the drawing. Placed before the paint each time what it shows or where
  // it goes changes, so it does not jump when its width changes ("Sin
  // lecturas entre…" is longer than a value).
  const bubbleRef = useRef<HTMLDivElement>(null)
  // Where the bubble is, so the meal marks and "mg/dL" under it step aside.
  const [bubbleSpan, setBubbleSpan] = useState<BubbleSpan | null>(null)
  useLayoutEffect(() => {
    const bubble = bubbleRef.current
    if (bubble === null || pickX === null) return
    const width = bubble.offsetWidth
    const left = Math.max(
      BUBBLE_EDGE,
      Math.min(pickX - width / 2, box.width - BUBBLE_EDGE - width),
    )
    bubble.style.left = `${left}px`
    setBubbleSpan((current) =>
      current !== null && current.left === left && current.width === width
        ? current
        : { left, width },
    )
    // `picked`, `meal`, `readings` and `readout` change what the bubble
    // says, so its width.
  }, [pickX, box.width, picked, meal, readings, readout])
  const span = pick !== null ? bubbleSpan : null
  // A mark too close to the bubble is not seen: half covered, it reads as a
  // broken drawing. Its line stays.
  const underBubble = (cx: number) =>
    span !== null &&
    cx + MARK_R > span.left - BUBBLE_AIR &&
    cx - MARK_R < span.left + span.width + BUBBLE_AIR
  // While a finger is down, "mg/dL" of the axis goes away (#116).
  const unitHidden = compact || dragging || (span !== null && span.left < LEFT)

  const timeAt = (event: PointerEvent<HTMLDivElement>) => {
    // In px of the drawing: the viewBox is the measured box, so the scale
    // is 1 (it only matters while the drawing has the fallback size).
    const rect = event.currentTarget.getBoundingClientRect()
    const scale = rect.width > 0 ? box.width / rect.width : 1
    const across = (event.clientX - rect.left) * scale - LEFT
    return chartTime(across, end, plotW, windowMs)
  }

  // A drag renders at most once a frame (#116): the last place of the
  // finger waits for the next frame.
  const frameRef = useRef<number | null>(null)
  const nextTimeRef = useRef<number | null>(null)
  const cancelFrame = () => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    frameRef.current = null
  }
  useEffect(() => cancelFrame, [])
  const pickOnNextFrame = (time: number) => {
    nextTimeRef.current = time
    if (frameRef.current !== null) return
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = null
      setPicked(nextTimeRef.current)
    })
  }

  // Only one finger picks: the first one down. A second finger is ignored,
  // so lifting one of two does not leave the pick of the other without a
  // finger (it showed the bubble of the keyboard).
  const fingerRef = useRef<number | null>(null)

  const letGo = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== fingerRef.current) return
    fingerRef.current = null
    cancelFrame()
    setDragging(false)
    setPicked(null)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const count = points.length
    if (count === 0) return
    const current =
      picked === null ? count - 1 : (nearestIndex(points, picked) ?? count - 1)
    const step = KEY_STEPS[event.key]
    let next: number
    if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = count - 1
    else if (step !== undefined) next = current + step
    else return
    event.preventDefault()
    setDragging(false)
    const point = points[Math.min(count - 1, Math.max(0, next))]
    if (point !== undefined) setPicked(point.time)
  }

  // An old last reading (more than 15 minutes) gets a hollow point.
  const lastStale =
    last !== undefined && isStaleReading(Math.floor((now - last.time) / 60_000))
  // The chart of a meal (UX-56): its numbers are in the text under it.
  const ofMeal = currentMealId !== undefined
  // The big point of now: only while the window gets to now (a meal whose
  // 4 hours passed has no "now"). On the chart of a meal, only if the last
  // reading is of now (15 minutes or less): an old one there gets a common
  // point, not a hollow "now" at the start of the drawing.
  const nowPoint = !showsNow || (ofMeal && lastStale) ? undefined : last
  const lastDot = showsNow && ofMeal && lastStale ? last : undefined

  // The value labels of the lowest and the highest, unless they are the
  // point of now or too close to it (it is already in big above).
  const extremeLabels =
    extremes === null || ofMeal || compact
      ? []
      : [
          { point: extremes.highest, above: true },
          { point: extremes.lowest, above: false },
        ].filter(
          ({ point }) =>
            nowPoint === undefined ||
            !(
              Math.abs(x(point.time) - x(nowPoint.time)) < 24 &&
              Math.abs(y(point.mgdl) - y(nowPoint.mgdl)) < 20
            ),
        )

  // On the chart of a meal, the highest and a lowest under 70 only get a
  // point, without number: the text under the chart says them.
  const mealDots =
    !ofMeal || extremes === null
      ? []
      : [
          extremes.highest,
          ...(extremes.lowest.mgdl < LOW_MGDL ? [extremes.lowest] : []),
        ]

  // The lines of the other meals first and the one of this meal last, so
  // a dashed line never covers it (also when its mark is grouped).
  const orderedLaneMeals = [
    ...laneMeals.filter((laneMeal) => laneMeal.id !== currentMealId),
    ...laneMeals.filter((laneMeal) => laneMeal.id === currentMealId),
  ]

  // Under a grouped mark, a stroke at the foot of the lane from the first
  // to the last line of its meals (┬), so the mark sits on them; not for
  // lines closer than the circle of the mark (28 px): then the bracket and
  // the two lines would read as a dashed box.
  const brackets = groups.flatMap((group) => {
    const xs = group.members.flatMap((index) => {
      const time = marks[index]
      return time === undefined ? [] : [x(time)]
    })
    const from = Math.min(...xs)
    const to = Math.max(...xs)
    return xs.length > 1 && to - from >= 2 * MARK_R ? [{ from, to }] : []
  })

  // A meal line closer than 32 px to the finger's would read as a double
  // line.
  const lineHidden = (time: number) =>
    pickX !== null && Math.abs(x(time) - pickX) < 32

  return (
    <div
      className={`relative flex flex-col ${height === undefined ? 'flex-1' : ''}`}
    >
      {/* The lane of meals (UX-57), out of the area a finger runs over. */}
      <div className="relative z-10 h-8 shrink-0">
        {unitHidden ? null : (
          <span
            aria-hidden="true"
            className="absolute top-1/2 -translate-y-1/2 leading-none text-ink-soft"
            // Fixed in px like the other texts of the drawing (§6.10, #125).
            style={{ left: AXIS_X, fontSize: FONT }}
          >
            mg/dL
          </span>
        )}
        {groups.map((group) => (
          <LaneMark
            key={group.members
              .map((index) => laneMeals[index]?.id ?? index)
              .join('-')}
            x={group.x}
            meals={group.members.flatMap((index) => laneMeals[index] ?? [])}
            currentMealId={currentMealId}
            markState={markState}
            hidden={underBubble(group.x)}
          />
        ))}
      </div>
      {/* Only the drawing grows, between 228 and 488 px (with the lane, 260
          and 520, UX-37), or has the height given. */}
      <div
        ref={boxRef}
        role={points.length === 0 ? 'img' : 'slider'}
        tabIndex={points.length === 0 ? undefined : 0}
        aria-label={points.length === 0 ? spoken : GLUCOSE_CHART_LABEL}
        aria-describedby={points.length === 0 ? undefined : descriptionId}
        aria-valuemin={points.length === 0 ? undefined : 0}
        aria-valuemax={points.length === 0 ? undefined : points.length - 1}
        aria-valuenow={
          points.length === 0
            ? undefined
            : pick?.kind === 'reading'
              ? pick.index
              : picked !== null
                ? (nearestIndex(points, picked) ?? points.length - 1)
                : points.length - 1
        }
        aria-valuetext={valueText(pick, meal, last)}
        style={height === undefined ? undefined : { height: height - LANE }}
        className={`relative cursor-crosshair touch-pan-y rounded-control select-none ${height === undefined ? 'max-h-[488px] min-h-[228px] flex-1' : 'shrink-0'}`}
        onPointerDown={(event) => {
          if (fingerRef.current !== null) return
          fingerRef.current = event.pointerId
          event.currentTarget.setPointerCapture(event.pointerId)
          cancelFrame()
          setDragging(true)
          setPicked(timeAt(event))
        }}
        onPointerMove={(event) => {
          if (event.pointerId === fingerRef.current) {
            pickOnNextFrame(timeAt(event))
          }
        }}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        onLostPointerCapture={letGo}
        onKeyDown={onKeyDown}
      >
        <svg
          viewBox={`0 0 ${box.width} ${box.height}`}
          aria-hidden="true"
          className="absolute inset-0 block size-full"
        >
          <rect
            x={LEFT}
            y={bandTop}
            width={plotW}
            height={bandBottom - bandTop}
            className="fill-glucose-range"
          />
          {[bandTop, bandBottom].map((at) => (
            <line
              key={at}
              x1={LEFT}
              x2={LEFT + plotW}
              y1={at}
              y2={at}
              strokeWidth={1.5}
              className="stroke-glucose-range-line"
            />
          ))}

          {chartGuides(top, compact ? 100 : 50).map((mgdl) => {
            const at = y(mgdl)
            // A guide too close to 80 or 170 keeps its line, not its label
            // (in the compact one, neither: no line without its number).
            const labeled =
              Math.abs(at - bandTop) >= LABEL_CLEARANCE &&
              Math.abs(at - bandBottom) >= LABEL_CLEARANCE
            if (compact && !labeled) return null
            return (
              <g key={mgdl}>
                <line
                  x1={LEFT}
                  x2={LEFT + plotW}
                  y1={at}
                  y2={at}
                  strokeWidth={1}
                  className="stroke-line"
                />
                {labeled ? <AxisLabel y={at}>{mgdl}</AxisLabel> : null}
              </g>
            )
          })}
          <AxisLabel soft y={bandTop}>
            {BAND_HIGH_MGDL}
          </AxisLabel>
          <AxisLabel soft y={bandBottom}>
            {BAND_LOW_MGDL}
          </AxisLabel>

          {hours.map((hour) => {
            const at = x(hour.time)
            // The ones at the left edge do not go out of the drawing.
            const anchor = at - LEFT < 14 ? 'start' : 'middle'
            return (
              <g key={hour.time}>
                <line
                  x1={at}
                  x2={at}
                  y1={TOP}
                  y2={TOP + plotH}
                  strokeWidth={1}
                  className="stroke-line"
                />
                {hour.label !== null && pickHour === null ? (
                  <text
                    x={at}
                    y={box.height - 7}
                    fontSize={FONT}
                    textAnchor={anchor}
                    className="fill-ink-soft tabular-nums"
                  >
                    {hour.label}
                  </text>
                ) : null}
              </g>
            )
          })}
          {/* The time of now (UX-45), when the window ends now: "ahora" is
              already said above. While a finger is down, only the time of
              the picked reading (#116). */}
          {pickHour !== null ? (
            <text
              x={pickHour.x}
              y={box.height - 7}
              fontSize={FONT}
              textAnchor="middle"
              className="fill-ink font-semibold tabular-nums"
            >
              {pickHour.label}
            </text>
          ) : endsNow ? (
            <text
              x={LEFT + plotW}
              y={box.height - 7}
              fontSize={FONT}
              textAnchor="end"
              className="fill-ink-soft tabular-nums"
            >
              {clockText(now)}
            </text>
          ) : null}
          <line
            x1={LEFT}
            x2={LEFT + plotW}
            y1={TOP + plotH}
            y2={TOP + plotH}
            strokeWidth={1}
            className="stroke-line-strong"
          />

          {/* From the lane down to the axis: dashed for each meal, solid
              in accent for the meal of the detail (UX-56). */}
          {brackets.map(({ from, to }) => (
            <line
              key={from}
              x1={from}
              x2={to}
              y1={0.5}
              y2={0.5}
              strokeWidth={1}
              className="stroke-line-strong"
            />
          ))}
          {orderedLaneMeals.map((laneMeal) =>
            lineHidden(laneMeal.time) ? null : laneMeal.id === currentMealId ? (
              <line
                key={laneMeal.id}
                x1={x(laneMeal.time)}
                x2={x(laneMeal.time)}
                y1={0}
                y2={TOP + plotH}
                strokeWidth={1.5}
                className="stroke-accent"
              />
            ) : (
              <line
                key={laneMeal.id}
                x1={x(laneMeal.time)}
                x2={x(laneMeal.time)}
                y1={0}
                y2={TOP + plotH}
                strokeWidth={1}
                strokeDasharray="3 3"
                className="stroke-line-strong"
              />
            ),
          )}

          {bridges.map(({ from, to }) => (
            <line
              key={from.time}
              x1={x(from.time) + 4}
              x2={x(to.time) - 4}
              y1={y(from.mgdl)}
              y2={y(from.mgdl)}
              strokeWidth={1}
              strokeDasharray="2 4"
              className="stroke-line-strong"
            />
          ))}

          <defs>
            <clipPath id={`${clipId}-above`}>
              <rect x={0} y={0} width={box.width} height={lowY} />
            </clipPath>
            <clipPath id={`${clipId}-below`}>
              <rect
                x={0}
                y={lowY}
                width={box.width}
                height={Math.max(0, box.height - lowY)}
              />
            </clipPath>
          </defs>
          {(['above', 'below'] as const).map((side) => (
            <g key={side} clipPath={`url(#${clipId}-${side})`}>
              {segments.map((segment) =>
                segment.length < 2 ? null : (
                  <path
                    key={segment[0]?.time}
                    d={monotonePath(
                      segment.map((point) => ({
                        x: x(point.time),
                        y: y(point.mgdl),
                      })),
                    )}
                    fill="none"
                    strokeWidth={3}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    className={
                      side === 'above'
                        ? 'stroke-glucose-line'
                        : 'stroke-glucose-low'
                    }
                  />
                ),
              )}
            </g>
          ))}
          {segments.map((segment) =>
            segment.length === 1 && segment[0] !== undefined ? (
              <circle
                key={segment[0].time}
                cx={x(segment[0].time)}
                cy={y(segment[0].mgdl)}
                r={2.5}
                className={pointFill(segment[0].mgdl)}
              />
            ) : null,
          )}

          {extremeLabels.map(({ point, above }) => {
            const at = y(point.mgdl)
            // Above the highest and below the lowest, unless it would go
            // out of the plot.
            const labelAbove = above
              ? at - 8 >= TOP + FONT
              : at + 18 > TOP + plotH
            return (
              <g key={`${above}`}>
                <circle
                  cx={x(point.time)}
                  cy={at}
                  r={2.5}
                  className={pointFill(point.mgdl)}
                />
                <text
                  x={Math.min(
                    LEFT + plotW - 12,
                    Math.max(LEFT + 12, x(point.time)),
                  )}
                  y={labelAbove ? at - 8 : at + 18}
                  fontSize={SMALL_FONT}
                  textAnchor="middle"
                  className="fill-ink-soft tabular-nums"
                >
                  {point.mgdl}
                </text>
              </g>
            )
          })}

          {[...mealDots, ...(lastDot === undefined ? [] : [lastDot])]
            .filter(
              (point, index, all) =>
                all.findIndex((other) => other.time === point.time) === index,
            )
            .map((point) => (
              <circle
                key={point.time}
                cx={x(point.time)}
                cy={y(point.mgdl)}
                r={2.5}
                className={pointFill(point.mgdl)}
              />
            ))}

          {nowPoint !== undefined ? (
            <circle
              cx={x(nowPoint.time)}
              cy={y(nowPoint.mgdl)}
              r={6}
              strokeWidth={2.5}
              className={
                lastStale
                  ? 'fill-surface stroke-ink-soft'
                  : `${pointFill(nowPoint.mgdl)} stroke-surface`
              }
            />
          ) : null}

          {pick !== null && pickX !== null ? (
            <g>
              {/* From the bubble, on the lane, to the axis (UX-46). */}
              <line
                x1={pickX}
                x2={pickX}
                y1={0}
                y2={TOP + plotH}
                strokeWidth={1}
                className="stroke-ink"
              />
              {pickY !== null ? (
                <circle
                  cx={pickX}
                  cy={pickY}
                  r={7}
                  strokeWidth={2}
                  className={`${pickY > lowY ? 'fill-glucose-low' : 'fill-glucose-line'} stroke-surface`}
                />
              ) : null}
            </g>
          ) : null}
        </svg>
      </div>
      {pick === null ? null : readout ? (
        <PickedReadout ref={bubbleRef} pick={pick} meal={meal} />
      ) : (
        <PickedBubble ref={bubbleRef} pick={pick} meal={meal} />
      )}
      <p id={descriptionId} className="sr-only">
        {spoken}
      </p>
    </div>
  )
}

/** What VoiceOver says of the slider: the picked reading, or the last. */
function valueText(
  pick: ChartPick | null,
  meal: number | null,
  last: ChartPoint | undefined,
): string | undefined {
  const withMeal = (text: string) =>
    meal === null ? text : `${text}. ${chartMealText(meal)}`
  if (pick?.kind === 'reading') {
    return withMeal(chartReadingValueText(pick.point.time, pick.point.mgdl))
  }
  if (pick?.kind === 'gap') {
    return withMeal(
      chartGapText(pick.before?.time ?? null, pick.after?.time ?? null),
    )
  }
  return last === undefined
    ? undefined
    : chartReadingValueText(last.time, last.mgdl)
}

type AxisLabelProps = { y: number; children: number; soft?: boolean }

/**
 * A value on the left of the chart, left-aligned with "mg/dL". `soft`, for
 * 80 and 170 (#116): smaller and lighter, so the band does not shout.
 */
function AxisLabel({ y, children, soft = false }: AxisLabelProps) {
  return (
    <text
      x={AXIS_X}
      y={y}
      fontSize={soft ? SMALL_FONT : FONT}
      fillOpacity={soft ? BAND_OPACITY : undefined}
      textAnchor="start"
      dominantBaseline="middle"
      className="fill-ink-soft tabular-nums"
    >
      {children}
    </text>
  )
}

type LaneMarkProps = {
  /** Its center across, in px of the chart. */
  x: number
  /** Its meals, oldest first: one, or several close together. */
  meals: readonly LaneMeal[]
  currentMealId: string | undefined
  markState: DetailBack
  /** Under the bubble of a picked reading: not seen while it shows. */
  hidden: boolean
}

// The 44 × 44 tap area of a mark, centered on its place across (UX-57).
const markArea =
  'absolute top-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-accent'

// The 28 px circle of a mark (revision 3, §2.10).
const markCircle =
  'flex size-7 items-center justify-center rounded-full border-[1.5px] border-accent bg-accent-soft text-accent'

/**
 * A mark of the lane of meals (UX-57): the fork and knife in a circle,
 * that opens its meal; the one of the meal of the detail does not (UX-56).
 * Several meals close together: the circle with how many they are, which
 * opens a bubble (#111) with a row for each.
 */
function LaneMark({
  x,
  meals,
  currentMealId,
  markState,
  hidden,
}: LaneMarkProps) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const seen = hidden ? 'pointer-events-none opacity-0' : ''
  const [only] = meals
  if (only === undefined) return null

  if (meals.length === 1) {
    const icon = (
      <span className={markCircle}>
        <Utensils aria-hidden="true" className="size-4" strokeWidth={2} />
      </span>
    )
    // The meal already open: only the mark, nothing to open.
    return only.id === currentMealId ? (
      <span
        aria-hidden="true"
        className={`${markArea} ${seen}`}
        style={{ left: x }}
      >
        {icon}
      </span>
    ) : (
      <Link
        to={`/history/${only.id}`}
        state={markState}
        aria-label={mealMarkLabel(only.time, only.foods)}
        className={`${markArea} ${press} ${seen}`}
        style={{ left: x }}
      >
        {icon}
      </Link>
    )
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={mealGroupLabel(meals.map((meal) => meal.time))}
        aria-expanded={open}
        aria-controls={id}
        popoverTarget={id}
        className={`${markArea} ${press} ${seen}`}
        style={{ left: x }}
      >
        <span className={markCircle}>
          <span className="text-xs font-semibold tabular-nums">
            {meals.length}
          </span>
        </span>
      </button>
      <Bubble
        id={id}
        anchorRef={buttonRef}
        open={open}
        onOpenChange={setOpen}
        className="py-1 text-sm text-ink"
      >
        <ul className="flex flex-col">
          {meals.map((meal) => {
            const text = mealMarkText(meal.time, meal.foods)
            return (
              <li key={meal.id}>
                {meal.id === currentMealId ? (
                  // The meal already open: its row, without a link.
                  <span className="flex min-h-11 items-center px-3 text-ink-soft tabular-nums">
                    <span className="truncate">{text}</span>
                  </span>
                ) : (
                  <Link
                    to={`/history/${meal.id}`}
                    state={markState}
                    className="flex min-h-11 items-center gap-2 px-3 tabular-nums active:bg-sunken"
                  >
                    <span className="min-w-0 flex-1 truncate">{text}</span>
                    <ChevronRight
                      aria-hidden="true"
                      className="size-4 shrink-0 text-ink-soft"
                    />
                  </Link>
                )}
              </li>
            )
          })}
        </ul>
      </Bubble>
    </>
  )
}

type PickedBubbleProps = {
  ref: Ref<HTMLDivElement>
  pick: ChartPick
  meal: number | null
}

/**
 * The picked reading with its time, or a gap, and a meal close to it, in a
 * bubble on the lane over the drawing (UX-46), joined to the vertical
 * line. HTML, so it grows with the letter size; it takes two lines if it
 * has to, growing down over the drawing without moving anything. Dark on
 * the light chart, so it is never confused with the current value above.
 * Hidden from VoiceOver: the slider already says the same.
 */
function PickedBubble({ ref, pick, meal }: PickedBubbleProps) {
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute top-0 z-20 flex min-h-8 w-max max-w-[calc(100%-16px)] flex-wrap items-baseline gap-x-1.5 rounded-full bg-ink px-3 py-1 text-surface shadow-level-1"
    >
      {pick.kind === 'reading' ? (
        <>
          <span className="font-display text-base font-semibold tabular-nums">
            {pick.point.mgdl}
          </span>
          <span className="text-xs">mg/dL</span>
          <span className="text-xs tabular-nums">
            · {clockText(pick.point.time)}
          </span>
        </>
      ) : (
        <span className="text-xs">
          {chartGapText(pick.before?.time ?? null, pick.after?.time ?? null)}
        </span>
      )}
      {meal !== null ? (
        <span className="text-xs tabular-nums">
          ·{' '}
          <Utensils
            aria-hidden="true"
            className="inline size-3.5 align-[-2px]"
          />{' '}
          {clockText(meal)}
        </span>
      ) : null}
    </div>
  )
}

/**
 * The picked reading while a finger is down (#116): the value as plain
 * text on the lane, the number big, centered on the vertical line (its
 * time goes under the axis). A gap and a meal close to it are told in
 * small. Hidden from VoiceOver, like the bubble.
 */
function PickedReadout({ ref, pick, meal }: PickedBubbleProps) {
  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-testid="chart-readout"
      className="pointer-events-none absolute top-1 z-20 flex w-max max-w-[calc(100%-16px)] flex-wrap items-baseline gap-x-1 leading-none"
    >
      {pick.kind === 'reading' ? (
        <>
          <span className="font-display text-2xl font-semibold text-ink tabular-nums">
            {pick.point.mgdl}
          </span>
          <span className="text-xs text-ink-soft">mg/dL</span>
        </>
      ) : (
        <span className="text-xs font-semibold text-ink">
          {chartGapText(pick.before?.time ?? null, pick.after?.time ?? null)}
        </span>
      )}
      {meal !== null ? (
        <span className="ml-1 text-xs text-ink-soft tabular-nums">
          ·{' '}
          <Utensils
            aria-hidden="true"
            className="inline size-3.5 align-[-2px]"
          />{' '}
          {clockText(meal)}
        </span>
      ) : null}
    </div>
  )
}
