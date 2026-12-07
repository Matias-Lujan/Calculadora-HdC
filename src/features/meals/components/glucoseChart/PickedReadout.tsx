import { chartGapText } from '../../glucose.ts'
import { PickedNear, type PickedBubbleProps } from './PickedBubble.tsx'

/**
 * The picked reading while a finger is down (#116): the value as plain
 * text on the lane, the number big, centered on the vertical line (its
 * time goes under the axis). A gap, a meal close to it and a workout going
 * on (UX-140, the shoe in violet) are told in small. Hidden from
 * VoiceOver, like the bubble.
 */
export function PickedReadout({ ref, pick, meal, during }: PickedBubbleProps) {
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
      {meal !== null || during !== null ? (
        <span className="ml-1 text-ink-soft">
          <PickedNear
            meal={meal}
            during={during}
            shoeClassName="text-activity"
            duringClassName="text-ink"
          />
        </span>
      ) : null}
    </div>
  )
}
