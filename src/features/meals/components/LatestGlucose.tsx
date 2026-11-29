import { ChevronLeft, Settings } from 'lucide-react'
import { Link } from 'react-router'
import { InfoTip } from '../../../components/InfoTip.tsx'
import { backLink, segmented } from '../../../components/styles.ts'
import {
  GLUCOSE_READ_ERROR_MESSAGE,
  GLUCOSE_UPDATE_ERROR_MESSAGE,
  GlucoseError,
  glucoseErrorMessage,
} from '../../../lib/errors.ts'
import {
  GLUCOSE_CHART_PERIODS_LABEL,
  GLUCOSE_CHART_TITLE,
  GLUCOSE_INFO,
  chartPeriodText,
  glucoseRetryText,
  headerLevel,
  type GlucoseLevel,
} from '../glucose.ts'
import { CHART_PERIODS, type ChartPeriod } from '../glucoseChart.ts'
import type { GlucoseReading } from '../types.ts'
import { GlucoseNow } from './GlucoseNow.tsx'

type Props = {
  /** The last reading: undefined while it never loaded, null if none. */
  reading: GlucoseReading | null | undefined
  error: Error | null
  now: number
  /** Opened from Comida: "‹ Comida" on top, and no Configuración. */
  fromMeal: boolean
  /** On Hoy, where the focus goes when the notice of a saved meal closes. */
  focusId?: string
  period: ChartPeriod
  onPeriodChange: (period: ChartPeriod) => void
  /** Without readings in the 24 hours the period changes nothing (UX-74). */
  periodsShown: boolean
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
 * last reading, with the value, the ⓘ, Configuración and the period of the
 * chart. Neutral (sunken) while loading, with an old reading, without
 * readings or when the sensor is not set up (UX-81, UX-84); then, the
 * title "Glucosa" and, if the sensor fails, its message. With a reading,
 * "No se pudo actualizar." under it when the sensor fails, and when it
 * tries again. Only a reference: it never goes into the calculation.
 */
export function LatestGlucose({
  reading,
  error,
  now,
  fromMeal,
  focusId,
  period,
  onPeriodChange,
  periodsShown,
}: Props) {
  const notConfigured =
    error instanceof GlucoseError && error.code === 'GLUCOSE_NOT_CONFIGURED'
  const value = notConfigured || reading === undefined ? null : reading
  const loading = reading === undefined && error === null
  const level = value === null ? null : headerLevel(value, now)
  const low = level === 'low'
  const text = low ? 'text-on-glucose-level-low' : 'text-ink'
  const soft = low ? 'text-on-glucose-level-low' : 'text-ink-soft'

  const retryText =
    error instanceof GlucoseError && error.retryAt !== null
      ? glucoseRetryText(error.retryAt)
      : null

  const info = (
    <span className="flex size-11 shrink-0 items-center justify-center">
      <InfoTip text={GLUCOSE_INFO} color={soft} />
    </span>
  )
  // The gear with a negative margin, so its drawing lines up with the
  // margin of the screen.
  const icons = fromMeal ? null : (
    <div className="-mr-2.5 flex shrink-0">
      {info}
      <Link
        to="/settings"
        aria-label="Configuración"
        className={`flex size-11 shrink-0 items-center justify-center rounded-full active:brightness-90 ${soft}`}
      >
        <Settings aria-hidden="true" className="size-6" />
      </Link>
    </div>
  )
  const corner =
    icons === null ? null : (
      <div className="absolute top-0 right-0">{icons}</div>
    )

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
    // reading: the title, low.
    const message =
      error === null || notConfigured
        ? null
        : error instanceof GlucoseError &&
            error.code !== 'GLUCOSE_NOT_CONFIGURED'
          ? glucoseErrorMessage(error.code)
          : GLUCOSE_READ_ERROR_MESSAGE
    content = (
      <>
        <div className="flex min-h-11 items-center justify-between gap-2">
          <h1 className="font-display text-2xl font-semibold">
            {GLUCOSE_CHART_TITLE}
          </h1>
          {icons}
        </div>
        {message !== null ? (
          <p className="text-sm text-ink-soft">{message}</p>
        ) : null}
        {message !== null && retryText !== null ? (
          <p className="text-sm text-ink-soft">{retryText}</p>
        ) : null}
      </>
    )
  } else {
    content = (
      <>
        <h1 className="sr-only">{GLUCOSE_CHART_TITLE}</h1>
        <GlucoseNow reading={value} now={now} soft={soft} corner={corner} />
        {error !== null ? (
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
      className={`-mx-4 -mt-[calc(24px+env(safe-area-inset-top))] rounded-b-display px-4 pt-[calc(24px+env(safe-area-inset-top))] pb-3 outline-none motion-safe:transition-colors motion-safe:duration-[600ms] ease-out ${level === null ? 'bg-sunken' : LEVEL_BACKGROUNDS[level]} ${text}`}
    >
      {fromMeal ? (
        // Opened from Comida (UX-39): "‹ Comida" and the ⓘ, over the value.
        <div className="-mr-2.5 flex min-h-11 items-center justify-between">
          <Link
            to="/meal"
            className={`${backLink} ${low ? 'text-on-glucose-level-low!' : ''}`}
          >
            <ChevronLeft aria-hidden="true" className="shrink-0" />
            Comida
          </Link>
          {info}
        </div>
      ) : null}
      {content}
      {periodsShown ? (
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
                className={`${segmented.bareOption} ${segmented.pressed} tabular-nums ${soft}`}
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
