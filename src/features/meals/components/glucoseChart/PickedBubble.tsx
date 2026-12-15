import { Syringe, Utensils } from 'lucide-react'
import { createElement, type Ref } from 'react'
import { workoutIcon } from '../../../../lib/workoutIcon.ts'
import { chartGapText, clockText } from '../../glucose.ts'
import type { ChartPick } from '../../glucoseChart.ts'
import type { LaneMeal } from './chartLayout.ts'

export type PickedBubbleProps = {
  ref: Ref<HTMLDivElement>
  pick: ChartPick
  /** The meal or insulin close to the picked time, if any. */
  meal: LaneMeal | null
  /** The name of the workout the picked reading is in (UX-140), if any. */
  during: string | null
}

type PickedNearProps = {
  meal: LaneMeal | null
  during: string | null
  /** The color of the shoe, by the background it goes on. */
  shoeClassName: string
  /** The color of the name of the workout (UX-140: the common text). */
  duringClassName?: string
}

/**
 * After the value: "· [fork] 13:05" for a meal close to it (the syringe
 * for insulin alone, like its mark) and "· [shoe]
 * Correr" for a workout going on (UX-140), in that order. One line high:
 * if the two do not fit, the workout goes to a second line that is not
 * seen, and the meal stays (it is the one that is tapped and opened).
 */
export function PickedNear({
  meal,
  during,
  shoeClassName,
  duringClassName = '',
}: PickedNearProps) {
  if (meal === null && during === null) return null
  return (
    <span className="flex max-h-[1lh] flex-wrap items-baseline gap-x-1.5 overflow-hidden text-xs tabular-nums">
      {meal !== null ? (
        <span>
          ·{' '}
          {meal.kind === 'insulin_only' ? (
            <Syringe
              aria-hidden="true"
              className="inline size-3.5 align-[-2px]"
            />
          ) : (
            <Utensils
              aria-hidden="true"
              className="inline size-3.5 align-[-2px]"
            />
          )}{' '}
          {clockText(meal.time)}
        </span>
      ) : null}
      {during !== null ? (
        <span className={`whitespace-nowrap ${duringClassName}`}>
          ·{' '}
          {createElement(workoutIcon(during), {
            'aria-hidden': true,
            className: `inline size-3.5 align-[-2px] ${shoeClassName}`,
          })}{' '}
          {during}
        </span>
      ) : null}
    </span>
  )
}

/**
 * The picked reading with its time, or a gap, and a meal close to it or a
 * workout going on, in a bubble on the lane over the drawing (UX-46),
 * joined to the vertical line. HTML, so it grows with the letter size; it
 * takes two lines if it has to, growing down over the drawing without
 * moving anything. Dark on the light chart, so it is never confused with
 * the current value above. Hidden from VoiceOver: the slider already says
 * the same.
 */
export function PickedBubble({ ref, pick, meal, during }: PickedBubbleProps) {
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
      {/* On the dark bubble, the light violet (the dark one would not be
          seen). */}
      <PickedNear
        meal={meal}
        during={during}
        shoeClassName="text-activity-soft"
      />
    </div>
  )
}
