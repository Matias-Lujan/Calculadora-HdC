import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import { useSettings } from '../../../lib/settings.ts'
import { GLUCOSE_CHART_LABEL, clockText, isStaleReading } from '../glucose.ts'
import {
  CHART_HOUR_CLEARANCE,
  MARK_GROUP_PX,
  chartBridges,
  chartDescription,
  chartExtremes,
  chartHours,
  chartMeals,
  chartWorkouts,
  mealMarkName,
  chartPoints,
  chartSegments,
  chartTime,
  chartTop,
  chartX,
  chartY,
  groupMarks,
  groupWorkoutButtons,
  mealNear,
  monotoneY,
  nearestIndex,
  pickAt,
  workoutAt,
  type ChartReading,
  type GlucoseRange,
} from '../glucoseChart.ts'
import { sharedWorkoutIcon } from '../../../lib/workoutIcon.ts'
import { workoutName } from '../../../lib/workoutText.ts'
import type { DetailBack } from '../history.ts'
import type { ChartWorkout, MealMark } from '../types.ts'
import { ChartDots } from './glucoseChart/ChartDots.tsx'
import { ChartHours } from './glucoseChart/ChartHours.tsx'
import { ChartScale } from './glucoseChart/ChartScale.tsx'
import {
  AXIS_X,
  BOTTOM,
  BOTTOM_WITH_ACTIVITY,
  BUBBLE_AIR,
  BUBBLE_EDGE,
  DEFAULT_HEIGHT,
  DEFAULT_WIDTH,
  FONT,
  KEY_STEPS,
  LANE,
  LEFT,
  MARK_R,
  PICK_HOUR_HALF,
  RIBBON_GAP,
  RIBBON_HEIGHT,
  RIGHT,
  TOP,
  WIDE_MARK_EXTRA,
  WORKOUT_TAP,
  isMixedMark,
  type BubbleSpan,
  type LaneMeal,
} from './glucoseChart/chartLayout.ts'
import { GlucoseLine } from './glucoseChart/GlucoseLine.tsx'
import { LaneMark } from './glucoseChart/LaneMark.tsx'
import { MealLines } from './glucoseChart/MealLines.tsx'
import { PickedBubble } from './glucoseChart/PickedBubble.tsx'
import { PickedReadout } from './glucoseChart/PickedReadout.tsx'
import {
  WorkoutCurtain,
  WorkoutMark,
  WorkoutRibbon,
} from './glucoseChart/WorkoutMarks.tsx'
import { useBoxSize } from './glucoseChart/useBoxSize.ts'
import { valueText } from './glucoseChart/valueText.ts'

type Props = {
  /** The readings to draw; only the ones of the window go in. */
  readings: readonly ChartReading[]
  /** The saved meals; one mark for each one in the window (UX-57). */
  meals: readonly MealMark[]
  /**
   * The workouts of the watch (M22, UX-138): behind the curve while each
   * one lasted, and a ribbon under the axis. None by default.
   */
  workouts?: readonly ChartWorkout[]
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
  /**
   * Whether the highest and the lowest get their point and their number
   * (UX-163, a setting of the user): off, neither is drawn, and the
   * description for VoiceOver still says them. The picked reading and the
   * point of the last one do not change.
   */
  showExtremes?: boolean
  /**
   * The user's range (UX-164): the band and the red line. By props, so a
   * range not saved yet can be drawn too.
   */
  range: GlucoseRange
}

/**
 * The glucose of a window (spec §6.10, and the one of a meal, UX-56),
 * drawn by hand in SVG. Only props, so it can go on any screen; the picked
 * reading is its own state. A light band over the user's range (80 to 170
 * mg/dL for the old accounts), with its own color (not the green of
 * "guardado"); the line red under the user's red line (#119, UX-164); guides every 50 from 100 (UX-44); the line, cut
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
  workouts = [],
  now,
  windowMs,
  today = false,
  end = now,
  currentMealId,
  height,
  description,
  compact = false,
  markState,
  showExtremes = true,
  range,
}: Props) {
  // The brand of each insulin, for the names of the marks (#193).
  const insulinNames = useSettings().data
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
  const windowWorkouts = chartWorkouts(workouts, end, windowMs, plotW)
  const workoutSpans = windowWorkouts.map(({ workout, from, to }) => ({
    key: workout.external_id,
    from,
    to,
  }))
  // The room of the ribbon only with a workout in the period (UX-138).
  const plotH =
    box.height - TOP - (workoutSpans.length > 0 ? BOTTOM_WITH_ACTIVITY : BOTTOM)
  // The tap areas of the ribbons (UX-139), at least 44 px wide: two that
  // would touch go together.
  const workoutButtons = groupWorkoutButtons(workoutSpans, WORKOUT_TAP, plotW)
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
    (meal) => ({
      id: meal.id,
      time: meal.time,
      name: mealMarkName(meal, insulinNames),
      kind: meal.kind,
      basal: meal.kind === 'insulin_only' && meal.insulin_type === 'basal',
    }),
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
  const bandTop = y(range.high)
  const bandBottom = y(range.low)
  // Under the red line it goes red (#119): drawn twice, each cut at it.
  const lowY = y(range.lowLine)
  // Inside the plot, like everything else of the drawing (UX-51).
  const groups = groupMarks(
    marks.map(x),
    MARK_GROUP_PX,
    LEFT + MARK_R,
    LEFT + plotW - MARK_R,
    (members) =>
      isMixedMark(members.flatMap((index) => laneMeals[index] ?? []))
        ? WIDE_MARK_EXTRA
        : 0,
  )
  const spoken =
    description ??
    chartDescription(
      points,
      laneMeals.length,
      windowMs,
      today,
      windowWorkouts.length,
    )

  const pick = picked === null ? null : pickAt(points, picked)
  const pickTime =
    pick === null ? null : pick.kind === 'reading' ? pick.point.time : picked
  const meal = pickTime === null ? null : mealNear(marks, pickTime)
  // The meal or insulin at that time, so its icon is the one of its mark.
  const nearMeal =
    meal === null
      ? null
      : (laneMeals.find((laneMeal) => laneMeal.time === meal) ?? null)
  // The workout the picked reading is in (UX-140): only on a reading.
  const duringWorkout =
    pick?.kind === 'reading'
      ? workoutAt(
          windowWorkouts.map(({ workout }) => workout),
          pick.point.time,
        )
      : null
  const during =
    duringWorkout === null ? null : workoutName(duringWorkout.activity_type)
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
    // `picked`, `meal`, `during`, `readings` and `readout` change what the
    // bubble says, so its width.
  }, [pickX, box.width, picked, meal, during, readings, readout])
  const span = pick !== null ? bubbleSpan : null
  // A mark too close to the bubble is not seen: half covered, it reads as a
  // broken drawing. Its line stays.
  const underBubble = (cx: number, half = MARK_R) =>
    span !== null &&
    cx + half > span.left - BUBBLE_AIR &&
    cx - half < span.left + span.width + BUBBLE_AIR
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
    extremes === null || ofMeal || compact || !showExtremes
      ? []
      : [
          { point: extremes.highest, above: true },
          { point: extremes.lowest, above: false },
        ]
          .map((label) => {
            const at = points.indexOf(label.point)
            return {
              ...label,
              before: points[at - 1]?.mgdl,
              after: points[at + 1]?.mgdl,
            }
          })
          .filter(
            ({ point }) =>
              nowPoint === undefined ||
              !(
                Math.abs(x(point.time) - x(nowPoint.time)) < 24 &&
                Math.abs(y(point.mgdl) - y(nowPoint.mgdl)) < 20
              ),
          )

  // On the chart of a meal, the highest and a lowest under the red line get a
  // point, without number: the text under the chart says them.
  const mealDots =
    !ofMeal || extremes === null || !showExtremes
      ? []
      : [
          extremes.highest,
          ...(extremes.lowest.mgdl < range.lowLine ? [extremes.lowest] : []),
        ]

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
        {groups.map((group) => {
          const groupMeals = group.members.flatMap(
            (index) => laneMeals[index] ?? [],
          )
          const half = isMixedMark(groupMeals)
            ? MARK_R + WIDE_MARK_EXTRA
            : MARK_R
          return (
            <LaneMark
              key={group.members
                .map((index) => laneMeals[index]?.id ?? index)
                .join('-')}
              x={group.x}
              meals={groupMeals}
              currentMealId={currentMealId}
              markState={markState}
              hidden={underBubble(group.x, half)}
            />
          )
        })}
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
        aria-valuetext={valueText(pick, meal, last, during)}
        style={height === undefined ? undefined : { height: height - LANE }}
        className={`relative cursor-crosshair touch-pan-y rounded-control select-none ${height === undefined ? 'max-h-[640px] min-h-[228px] flex-1' : 'shrink-0'}`}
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
          <ChartScale
            plotW={plotW}
            top={top}
            compact={compact}
            y={y}
            bandTop={bandTop}
            bandBottom={bandBottom}
            range={range}
            curtain={
              <WorkoutCurtain
                spans={workoutSpans}
                plotW={plotW}
                plotH={plotH}
              />
            }
          />
          <ChartHours
            hours={hours}
            x={x}
            plotW={plotW}
            plotH={plotH}
            boxHeight={box.height}
            pickHour={pickHour}
            endsNow={endsNow}
            now={now}
          />
          <WorkoutRibbon
            spans={workoutSpans}
            plotW={plotW}
            plotH={plotH}
            Icon={sharedWorkoutIcon(
              windowWorkouts.map(({ workout }) => workout.activity_type),
            )}
          />
          <MealLines
            groups={groups}
            marks={marks}
            laneMeals={laneMeals}
            currentMealId={currentMealId}
            x={x}
            plotH={plotH}
            pickX={pickX}
          />
          <GlucoseLine
            segments={segments}
            bridges={bridges}
            x={x}
            y={y}
            lowY={lowY}
            lowLine={range.lowLine}
            box={box}
            clipId={clipId}
          />
          <ChartDots
            extremeLabels={extremeLabels}
            dots={[...mealDots, ...(lastDot === undefined ? [] : [lastDot])]}
            nowPoint={nowPoint}
            lastStale={lastStale}
            x={x}
            y={y}
            plotW={plotW}
            plotH={plotH}
            lowLine={range.lowLine}
          />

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
      {/* The tap areas of the ribbons (UX-139), over the drawing but out
          of the area a finger runs over, like the marks of the lane. */}
      {workoutButtons.map((button) => {
        const members = button.members.flatMap(
          (index) => windowWorkouts[index]?.workout ?? [],
        )
        return (
          <WorkoutMark
            key={members.map((workout) => workout.external_id).join('-')}
            left={LEFT + button.left}
            width={button.width}
            top={
              LANE +
              TOP +
              plotH +
              RIBBON_GAP +
              RIBBON_HEIGHT / 2 -
              WORKOUT_TAP / 2
            }
            workouts={members}
          />
        )
      })}
      {pick === null ? null : readout ? (
        <PickedReadout
          ref={bubbleRef}
          pick={pick}
          meal={nearMeal}
          during={during}
        />
      ) : (
        <PickedBubble
          ref={bubbleRef}
          pick={pick}
          meal={nearMeal}
          during={during}
        />
      )}
      <p id={descriptionId} className="sr-only">
        {spoken}
      </p>
    </div>
  )
}
