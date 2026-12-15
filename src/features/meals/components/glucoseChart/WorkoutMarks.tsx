import type { LucideIcon } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { Bubble } from '../../../../components/Bubble.tsx'
import { workoutIcon } from '../../../../lib/workoutIcon.ts'
import { workoutExtraText, workoutName } from '../../../../lib/workoutText.ts'
import { workoutMarkLabel, workoutSpanText } from '../../glucose.ts'
import { widenSpan } from '../../glucoseChart.ts'
import type { ChartWorkout } from '../../types.ts'
import {
  AXIS_X,
  CURTAIN_MIN,
  CURTAIN_OVER,
  LEFT,
  RIBBON_GAP,
  RIBBON_HEIGHT,
  RIBBON_MIN,
  SHOE,
  TOP,
} from './chartLayout.ts'

/** A workout across the plot, in px from its left edge (chartWorkouts). */
export type WorkoutSpan = { key: string; from: number; to: number }

type WorkoutCurtainProps = {
  spans: readonly WorkoutSpan[]
  plotW: number
  plotH: number
}

/**
 * Behind the curve, while each workout lasted (UX-138): the background in
 * light violet, from a bit over the top of the plot down to the axis.
 * Without borders; two that overlap, one over the other. It fades in like
 * the chart, so one that arrives late too.
 */
export function WorkoutCurtain({ spans, plotW, plotH }: WorkoutCurtainProps) {
  return spans.map((span) => {
    const { from, to } = widenSpan(span, CURTAIN_MIN, plotW)
    return (
      <rect
        key={span.key}
        x={LEFT + from}
        y={TOP - CURTAIN_OVER}
        width={to - from}
        height={plotH + CURTAIN_OVER}
        className="fill-activity-soft motion-safe:animate-fade"
      />
    )
  })
}

type WorkoutRibbonProps = WorkoutCurtainProps & {
  /** The icon at the start of the row: the one of its sport, or the shoe. */
  Icon: LucideIcon
}

/**
 * Under the axis, a thin violet ribbon for the same spans (UX-138), with
 * the icon of the sport (or the shoe) at the start of its row, in the
 * column of the numbers (like "mg/dL" over the drawing). Only with a
 * workout in the period.
 */
export function WorkoutRibbon({
  spans,
  plotW,
  plotH,
  Icon,
}: WorkoutRibbonProps) {
  if (spans.length === 0) return null
  const y = TOP + plotH + RIBBON_GAP
  return (
    <>
      <Icon
        x={AXIS_X}
        y={y + RIBBON_HEIGHT / 2 - SHOE / 2}
        width={SHOE}
        height={SHOE}
        strokeWidth={1.75}
        className="text-activity"
      />
      {spans.map((span) => {
        const { from, to } = widenSpan(span, RIBBON_MIN, plotW)
        return (
          <rect
            key={span.key}
            x={LEFT + from}
            y={y}
            width={to - from}
            height={RIBBON_HEIGHT}
            rx={RIBBON_HEIGHT / 2}
            className="fill-activity motion-safe:animate-fade"
          />
        )
      })}
    </>
  )
}

type WorkoutMarkProps = {
  /** Its left edge and width, in px of the chart. */
  left: number
  width: number
  /** Its top edge, in px of the chart (with the lane). */
  top: number
  /** Its workouts, by their start: one, or several close together. */
  workouts: readonly ChartWorkout[]
}

/**
 * The tap area of a ribbon (UX-138, UX-139): 44 px high, as wide as the
 * ribbon (at least 44), out of the area a finger runs over, like the marks
 * of the lane. A tap opens the bubble of the grouped meals (#111), with a
 * row for each workout: what it was, from when to when and how long, and
 * its calories and distance if they arrived. It opens nothing else.
 */
export function WorkoutMark({ left, width, top, workouts }: WorkoutMarkProps) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  if (workouts.length === 0) return null
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={workoutMarkLabel(workouts)}
        aria-expanded={open}
        aria-controls={id}
        popoverTarget={id}
        className="absolute z-10 h-11 rounded-control focus-visible:outline-2 focus-visible:outline-accent"
        style={{ left, width, top }}
      />
      <Bubble
        id={id}
        anchorRef={buttonRef}
        open={open}
        onOpenChange={setOpen}
        className="py-1 text-sm text-ink"
      >
        <ul className="flex flex-col">
          {workouts.map((workout) => {
            const extra = workoutExtraText(workout.active_kcal, workout.details)
            const Icon = workoutIcon(workout.activity_type)
            return (
              <li
                key={workout.external_id}
                className="flex flex-col gap-0.5 px-3 py-2 tabular-nums"
              >
                <span className="flex items-center gap-1.5 font-semibold">
                  <Icon
                    aria-hidden="true"
                    className="size-4 shrink-0 text-activity"
                    strokeWidth={1.75}
                  />
                  {workoutName(workout.activity_type)}
                </span>
                <span>{workoutSpanText(workout)}</span>
                {extra === null ? null : (
                  <span className="text-ink-soft">{extra}</span>
                )}
              </li>
            )
          })}
        </ul>
      </Bubble>
    </>
  )
}
