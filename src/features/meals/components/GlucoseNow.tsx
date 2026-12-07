import type { ReactNode } from 'react'
import {
  glucoseAgoText,
  glucoseHeaderLabel,
  glucoseStaleLine,
  isStaleReading,
  minutesSince,
} from '../glucose.ts'
import type { GlucoseRange } from '../glucoseChart.ts'
import type { GlucoseReading } from '../types.ts'
import { TREND_ICONS } from './trendIcons.ts'

type Props = {
  reading: GlucoseReading
  /** The time now, in ms, for "hace 3 min". */
  now: number
  /** An old reading is being updated: "Actualizando…" (M20). */
  updating: boolean
  /** The text of "mg/dL" and the time: ink-soft, or white on the low. */
  soft: string
  /** Configuración, on the top right. */
  corner: ReactNode
  /** The user's range, for the level VoiceOver says. */
  range: GlucoseRange
}

/**
 * The current glucose on the header of Hoy and /glucose (spec §6.10,
 * UX-79): the number in 72 px, the arrow over "mg/dL" beside it, and when
 * it was measured on the bottom right; VoiceOver hears it in one sentence.
 * A reading of more than 15 minutes goes in gray, without arrow nor time,
 * with a line that says it may not be the current one (UX-81), or
 * "Actualizando…" while a new one is asked for (M20). Only a reference: it
 * never goes into the calculation.
 */
export function GlucoseNow({
  reading,
  now,
  updating,
  soft,
  corner,
  range,
}: Props) {
  const minutes = minutesSince(reading.measured_at, now)
  const stale = isStaleReading(minutes)
  const Arrow =
    !stale && reading.trend !== null ? TREND_ICONS[reading.trend] : null
  const ago = glucoseAgoText(minutes)

  return (
    <>
      {/* The icons go absolute, on the top right, so the time can go down
          under the number when it does not fit (big letter). */}
      <div className="relative flex min-h-18 flex-wrap items-end gap-x-2.5">
        <p className="sr-only">
          {glucoseHeaderLabel(reading, now, range, updating)}
        </p>
        <span
          aria-hidden="true"
          className={`font-display text-hero leading-none font-semibold tracking-[-0.03em] tabular-nums ${stale ? 'text-ink-soft' : ''}`}
        >
          {reading.mgdl}
        </span>
        {/* The tip of the arrow at the top of the digits, "mg/dL" on the
            baseline of the number. */}
        <span
          aria-hidden="true"
          className="flex flex-col items-start self-stretch pt-[5px] pb-[7px]"
        >
          {Arrow !== null ? (
            <Arrow className="size-8" strokeWidth={2.5} />
          ) : null}
          <span className={`mt-auto text-xs font-medium ${soft}`}>mg/dL</span>
        </span>
        {stale ? null : (
          <span
            aria-hidden="true"
            className={`ml-auto pb-1.5 text-sm tabular-nums ${soft}`}
          >
            {ago}
          </span>
        )}
        {corner}
      </div>
      {stale ? (
        <p className="mt-2 text-sm text-ink-soft">
          {glucoseStaleLine(minutes, updating)}
        </p>
      ) : null}
    </>
  )
}
