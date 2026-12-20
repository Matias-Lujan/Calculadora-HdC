import {
  GLUCOSE_SHEET_ERROR_MESSAGE,
  GlucoseError,
} from '../../../lib/errors.ts'
import { useLatestGlucose } from '../../../lib/glucose.ts'
import {
  GLUCOSE_SHEET_EMPTY_TEXT,
  glucoseAgoText,
  glucoseSheetLabel,
  isStaleReading,
  minutesSince,
} from '../glucose.ts'
import { TREND_ICONS } from './trendIcons.ts'

type Props = {
  /** The time now, in ms, for "hace 3 min": the clock of the sheet. */
  now: number
}

const line = 'text-sm text-ink-soft'

/**
 * The glucose of the sensor in the line of the time of "Anotar" (UX-237,
 * spec §6.6 and §6.9): "Glucosa 135 mg/dL → · hace 3 min", in the gray of
 * the notes. Only a reference, kept apart from the dose: small, without
 * the color of the level and without a link. An old reading goes in gray,
 * without the arrow; "puede no ser la actual" is only for VoiceOver, so it
 * fits beside the time (the minutes, the gray and no arrow already say it
 * is old; verification of the tanda 3). Nothing while it loads
 * (the line of the time is already there, so nothing moves) or without a
 * sensor connected. With a reading on screen, an error when reading again
 * keeps it (#131). Never in "Editar": the glucose of now says nothing of
 * another time. It never goes into the calculation (CLAUDE.md, rule 7).
 */
export function MealSheetGlucose({ now }: Props) {
  // The same read as Hoy behind the veil (glucoseKeys.latest): one call a
  // minute between the two.
  const { data: reading, error } = useLatestGlucose()

  if (
    error instanceof GlucoseError &&
    error.code === 'GLUCOSE_NOT_CONFIGURED'
  ) {
    return null
  }

  if (reading === undefined || reading === null) {
    if (reading === undefined && error === null) return null
    return (
      <p className={line}>
        {error !== null
          ? GLUCOSE_SHEET_ERROR_MESSAGE
          : GLUCOSE_SHEET_EMPTY_TEXT}
      </p>
    )
  }

  const minutes = minutesSince(reading.measured_at, now)
  const stale = isStaleReading(minutes)
  const Arrow =
    !stale && reading.trend !== null ? TREND_ICONS[reading.trend] : null

  return (
    <p className={line}>
      <span className="sr-only">{glucoseSheetLabel(reading, now)}</span>
      {/* When it does not fit, it breaks only at the dots. */}
      <span
        aria-hidden="true"
        className="flex flex-wrap items-baseline gap-x-1"
      >
        <span className="flex items-baseline gap-x-1 whitespace-nowrap">
          <span>Glucosa</span>
          <span
            className={`font-semibold tabular-nums ${stale ? '' : 'text-ink'}`}
          >
            {reading.mgdl}
          </span>
          <span>mg/dL</span>
          {Arrow !== null ? (
            <Arrow className="size-4 self-center text-ink" />
          ) : null}
        </span>
        <span className="whitespace-nowrap tabular-nums">
          {`· ${glucoseAgoText(minutes)}`}
        </span>
      </span>
    </p>
  )
}
