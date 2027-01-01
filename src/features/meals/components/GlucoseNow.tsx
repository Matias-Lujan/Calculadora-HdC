import type { ReactNode } from 'react'
import { GLUCOSE_UPDATE_ERROR_MESSAGE } from '../../../lib/errors.ts'
import {
  glucoseHeaderLabel,
  glucoseHeaderParts,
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
  /** An old reading is being updated: "actualizando…" (M20). */
  updating: boolean
  /** The sensor failed: the reading could not be updated. */
  failed: boolean
  /** When it tries again after a failure, if it is known. */
  retryText: string | null
  /** The color of the line under the number: ink-soft, or white on the low. */
  soft: string
  /** Configuración, on the top right. */
  corner: ReactNode
  /** The user's range, for the level VoiceOver says. */
  range: GlucoseRange
}

/**
 * The current glucose on the header of Hoy and /glucose (spec §6.10,
 * UX-262): the number in the center, as big as the screen lets it, and under
 * it a single line for every case: the arrow, "mg/dL", when it was measured
 * and the warnings, so the chart keeps its height. VoiceOver hears the value
 * in one sentence. A reading of more than 15 minutes goes in gray, without
 * arrow, and says it may not be the current one (UX-81), or "actualizando…"
 * while a new one is asked for (M20). Only a reference: it never goes into
 * the calculation.
 */
export function GlucoseNow({
  reading,
  now,
  updating,
  failed,
  retryText,
  soft,
  corner,
  range,
}: Props) {
  const minutes = minutesSince(reading.measured_at, now)
  const stale = isStaleReading(minutes)
  const Arrow =
    !stale && reading.trend !== null ? TREND_ICONS[reading.trend] : null
  const parts = glucoseHeaderParts(minutes, { updating, failed, retryText })

  return (
    <>
      {/* Configuración goes absolute, on the top right, so the number is in
          the center of the screen. */}
      <div className="relative pt-1 text-center">
        <p className="sr-only">
          {glucoseHeaderLabel(reading, now, range, updating)}
        </p>
        <span
          aria-hidden="true"
          className={`block font-display text-hero leading-[0.8] font-semibold tracking-[-0.03em] tabular-nums ${stale ? 'text-ink-soft' : ''}`}
        >
          {reading.mgdl}
        </span>
        {corner}
      </div>
      {/* Each part is an item of the row, so a long line breaks between two
          of them and the arrow stays next to "mg/dL". */}
      <p
        aria-hidden="true"
        className="mt-3 flex min-h-6 flex-wrap items-center justify-center gap-x-1 text-center text-sm font-medium tabular-nums"
      >
        {Arrow !== null ? (
          <Arrow className="-my-1 -ml-1 size-8 shrink-0" strokeWidth={2.5} />
        ) : null}
        {parts.map((part, index) => (
          <span key={part} className={soft}>
            {index < parts.length - 1 ? `${part} ·` : part}
          </span>
        ))}
      </p>
      {failed ? (
        <p className="sr-only">
          {retryText !== null
            ? `${GLUCOSE_UPDATE_ERROR_MESSAGE} · ${retryText}`
            : GLUCOSE_UPDATE_ERROR_MESSAGE}
        </p>
      ) : null}
    </>
  )
}
