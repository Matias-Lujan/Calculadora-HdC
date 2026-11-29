import { Utensils } from 'lucide-react'
import type { Ref } from 'react'
import { chartGapText, clockText } from '../../glucose.ts'
import type { ChartPick } from '../../glucoseChart.ts'

export type PickedBubbleProps = {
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
export function PickedBubble({ ref, pick, meal }: PickedBubbleProps) {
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
