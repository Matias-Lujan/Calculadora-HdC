import { ChevronRight, Settings } from 'lucide-react'
import { Link } from 'react-router'
import { button, pageTitle, segmented } from '../../../components/styles.ts'
import {
  GLUCOSE_READ_ERROR_MESSAGE,
  GLUCOSE_UPDATE_ERROR_MESSAGE,
  GlucoseError,
  glucoseErrorMessage,
} from '../../../lib/errors.ts'
import {
  GLUCOSE_CHART_PERIODS_LABEL,
  GLUCOSE_CHART_TITLE,
  GLUCOSE_DAY_EMPTY_TEXT,
  SENSOR_FROM_TODAY,
  SENSOR_SETTINGS_PATH,
  glucoseFixText,
  glucoseRetryText,
  headerLevel,
  isStaleReading,
  minutesSince,
  type GlucoseLevel,
} from '../glucose.ts'
import {
  CHART_PERIODS,
  chartPeriodText,
  type ChartPeriod,
} from '../../../lib/chartPeriod.ts'
import type { GlucoseRange } from '../glucoseChart.ts'
import type { GlucoseReading } from '../types.ts'
import { GlucoseNow } from './GlucoseNow.tsx'

type Props = {
  /** The last reading: undefined while it never loaded, null if none. */
  reading: GlucoseReading | null | undefined
  error: Error | null
  /** A new reading is being asked for (M20). */
  updating: boolean
  now: number
  /** Where the focus goes when the notice of a saved meal closes. */
  focusId?: string
  period: ChartPeriod
  onPeriodChange: (period: ChartPeriod) => void
  /**
   * The list of the day is under it, not the chart (UX-238): only the
   * title and what there is to say of the sensor, on the page.
   */
  withList: boolean
  /** The user's range: the color of the level follows it (UX-164). */
  range: GlucoseRange
}

const LEVEL_BACKGROUNDS: Record<GlucoseLevel, string> = {
  low: 'bg-glucose-level-low',
  out: 'bg-glucose-level-out',
  in: 'bg-glucose-level-in',
  'very-high': 'bg-glucose-level-very-high',
}

/**
 * The header of Hoy and /glucose (spec §6.10, UX-79): a band from the top
 * of the screen, behind the status bar, in the color of the level of the
 * last reading, with the value, Configuración and the period of the
 * chart. Neutral (sunken) while loading, with an old reading or without
 * one (UX-81); then, the title "Hoy" (UX-178) and, if the sensor fails, its
 * message, with a link to "Sensor de glucosa" when that is where it gets
 * fixed (UX-203). Over the list of the day (UX-238), without the band, the
 * value nor the period: the title as in Historial, and the message or
 * that there are no readings in the 24 hours (UX-249). With a reading,
 * "No se pudo actualizar." under it when the sensor fails, and when it
 * tries again; not while an old one is being updated (M20), which says
 * "Actualizando…". Only a reference: it never goes into the calculation.
 */
export function LatestGlucose({
  reading,
  error,
  updating,
  now,
  focusId,
  period,
  onPeriodChange,
  withList,
  range,
}: Props) {
  const notConfigured =
    error instanceof GlucoseError && error.code === 'GLUCOSE_NOT_CONFIGURED'
  // Over the list, a value is of more than 24 hours ago: not shown (UX-249).
  const value =
    withList || notConfigured || reading === undefined ? null : reading
  const loading = !withList && reading === undefined && error === null
  const level = value === null ? null : headerLevel(value, now, range)
  // An old reading while a new one is asked for (M20): "Actualizando…",
  // without the error of the last try.
  const updatingOld =
    updating &&
    value !== null &&
    isStaleReading(minutesSince(value.measured_at, now))
  const low = level === 'low'
  const text = low ? 'text-on-glucose-level-low' : 'text-ink'
  const soft = low ? 'text-on-glucose-level-low' : 'text-ink-soft'

  const retryText =
    error instanceof GlucoseError && error.retryAt !== null
      ? glucoseRetryText(error.retryAt)
      : null

  // The gear with a negative margin, so its drawing lines up with the
  // margin of the screen.
  const icons = (
    <div className="-mr-2.5 flex shrink-0">
      <Link
        to="/settings"
        aria-label="Configuración"
        className={`flex size-11 shrink-0 items-center justify-center rounded-full active:brightness-90 ${soft}`}
      >
        <Settings aria-hidden="true" className="size-6" />
      </Link>
    </div>
  )
  const corner = <div className="absolute top-0 right-0">{icons}</div>

  let content
  if (loading) {
    content = (
      <>
        <h1 className="sr-only">{GLUCOSE_CHART_TITLE}</h1>
        <div className="relative min-h-18">
          <div role="status" data-loading="">
            <span className="sr-only">Cargando</span>
            <div
              aria-hidden="true"
              className="mt-2 h-14 w-34 rounded-control bg-line"
            />
          </div>
          {corner}
        </div>
      </>
    )
  } else if (value === null) {
    // Without readings, or the sensor not set up or failing without any
    // reading: the title, as high as in Historial and Alimentos (the 44 px
    // of the gear do not count).
    const message =
      error === null || notConfigured
        ? null
        : error instanceof GlucoseError &&
            error.code !== 'GLUCOSE_NOT_CONFIGURED'
          ? glucoseErrorMessage(error.code, error.source)
          : GLUCOSE_READ_ERROR_MESSAGE
    // The band is neutral here, so the link goes in the accent color.
    const fixText =
      error instanceof GlucoseError ? glucoseFixText(error.code) : null
    content = (
      <>
        <div className="flex items-center justify-between gap-2">
          <h1 className={pageTitle}>{GLUCOSE_CHART_TITLE}</h1>
          <div className="-my-[5px]">{icons}</div>
        </div>
        {message !== null ? (
          <p className="mt-1 text-sm text-ink-soft">{message}</p>
        ) : null}
        {withList && error === null && reading !== undefined ? (
          <p className="mt-1 text-sm text-ink-soft">{GLUCOSE_DAY_EMPTY_TEXT}</p>
        ) : null}
        {message !== null && retryText !== null ? (
          <p className="text-sm text-ink-soft">{retryText}</p>
        ) : null}
        {message !== null && fixText !== null ? (
          <Link
            to={SENSOR_SETTINGS_PATH}
            state={SENSOR_FROM_TODAY}
            className={`${button.text} text-sm`}
          >
            {fixText}
            <ChevronRight aria-hidden="true" className="-ml-1 size-4" />
          </Link>
        ) : null}
      </>
    )
  } else {
    content = (
      <>
        <h1 className="sr-only">{GLUCOSE_CHART_TITLE}</h1>
        <GlucoseNow
          reading={value}
          now={now}
          updating={updatingOld}
          range={range}
          soft={soft}
          corner={corner}
        />
        {error !== null && !updatingOld ? (
          <p className={`mt-2 text-sm ${soft}`}>
            {retryText !== null
              ? `${GLUCOSE_UPDATE_ERROR_MESSAGE} · ${retryText}`
              : GLUCOSE_UPDATE_ERROR_MESSAGE}
          </p>
        ) : null}
      </>
    )
  }

  return (
    // Out of the padding of <main>, up to the top of the screen, and the
    // padding back inside: the text starts 24 px under the safe area
    // (#141). The color changes with a fade; the digits do not move.
    <header
      id={focusId}
      tabIndex={focusId === undefined ? undefined : -1}
      className={
        withList
          ? 'outline-none'
          : `-mx-4 -mt-[calc(24px+env(safe-area-inset-top))] px-4 pt-[calc(24px+env(safe-area-inset-top))] pb-3 outline-none motion-safe:transition-colors motion-safe:duration-[600ms] ease-out ${level === null ? 'bg-sunken' : LEVEL_BACKGROUNDS[level]} ${text}`
      }
    >
      {content}
      {!withList ? (
        <div
          role="group"
          aria-label={GLUCOSE_CHART_PERIODS_LABEL}
          className={`mt-4 ${segmented.bare}`}
        >
          {CHART_PERIODS.map((option) => {
            const periodText = chartPeriodText(option)
            return (
              <button
                key={option}
                type="button"
                aria-pressed={option === period}
                className={`${segmented.bareOption} tabular-nums ${soft} ${
                  low
                    ? 'aria-pressed:bg-on-glucose-level-low aria-pressed:font-semibold aria-pressed:text-glucose-level-low'
                    : segmented.filled
                }`}
                onClick={() => onPeriodChange(option)}
              >
                <span aria-hidden="true">{periodText.short}</span>
                <span className="sr-only">{periodText.spoken}</span>
              </button>
            )
          })}
        </div>
      ) : null}
    </header>
  )
}
