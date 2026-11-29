import { GlucoseError } from '../../../lib/errors.ts'
import {
  GLUCOSE_ROW_ERROR_TEXT,
  GLUCOSE_ROW_NO_READING_TEXT,
  GLUCOSE_STALE_TEXT,
  glucoseAgoText,
  glucoseRowLabel,
  glucoseRowMessageLabel,
  isStaleReading,
  minutesSince,
} from '../glucose.ts'
import type { GlucoseReading } from '../types.ts'
import { useNow } from '../useNow.ts'
import { TREND_ICONS } from './trendIcons.ts'

type Props = {
  /** undefined while it never loaded; null if the sensor has no reading. */
  reading: GlucoseReading | null | undefined
  error: unknown
  isPending: boolean
}

const row = 'flex min-h-11 items-center gap-2 text-sm text-ink-soft'

/**
 * The glucose on top of Comida (UX-55, spec §6.9): one row, without a box,
 * only to read (it opens nothing, to keep Comida simple). Only a reference,
 * kept apart from the dose: another place (over the title, it goes away
 * scrolling), another letter (17 px of the system, not the rounded one of
 * the dose) and always "Glucosa" and "mg/dL". Without a curve. For a user
 * without the glucose set up, nothing.
 */
export function GlucoseRow({ reading, error, isPending }: Props) {
  const now = useNow()
  if (
    error instanceof GlucoseError &&
    error.code === 'GLUCOSE_NOT_CONFIGURED'
  ) {
    return null
  }
  // First load: the place of the row, so the title does not jump.
  if (isPending) return <div aria-hidden="true" className="min-h-11" />

  if (reading === undefined || reading === null) {
    const message =
      reading === null ? GLUCOSE_ROW_NO_READING_TEXT : GLUCOSE_ROW_ERROR_TEXT
    return (
      <p className={row}>
        <span className="sr-only">{glucoseRowMessageLabel(message)}</span>
        <span aria-hidden="true">{message}</span>
      </p>
    )
  }

  const minutes = minutesSince(reading.measured_at, now)
  const stale = isStaleReading(minutes)
  const Arrow =
    !stale && reading.trend !== null ? TREND_ICONS[reading.trend] : null
  const ago = glucoseAgoText(minutes)

  return (
    <p className={row}>
      <span className="sr-only">{glucoseRowLabel(reading, now)}</span>
      <span
        aria-hidden="true"
        className="flex min-w-0 flex-wrap items-baseline gap-x-1.5"
      >
        <span>Glucosa</span>
        <span
          className={`text-base font-semibold tabular-nums ${stale ? 'text-ink-soft' : 'text-ink'}`}
        >
          {reading.mgdl}
        </span>
        <span>mg/dL</span>
        {Arrow !== null ? (
          <Arrow className="size-4 self-center text-ink" />
        ) : null}
        <span className="whitespace-nowrap">{`· ${ago}`}</span>
        {stale ? (
          <span className="whitespace-nowrap">{`· ${GLUCOSE_STALE_TEXT}`}</span>
        ) : null}
      </span>
    </p>
  )
}
