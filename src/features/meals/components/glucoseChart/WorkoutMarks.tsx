import { SportShoe } from 'lucide-react'
import { widenSpan } from '../../glucoseChart.ts'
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

type WorkoutRibbonProps = WorkoutCurtainProps

/**
 * Under the axis, a thin violet ribbon for the same spans (UX-138), with
 * the shoe at the start of its row, in the column of the numbers (like
 * "mg/dL" over the drawing). Only with a workout in the period.
 */
export function WorkoutRibbon({ spans, plotW, plotH }: WorkoutRibbonProps) {
  if (spans.length === 0) return null
  const y = TOP + plotH + RIBBON_GAP
  return (
    <>
      <SportShoe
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
