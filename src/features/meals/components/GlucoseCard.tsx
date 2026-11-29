import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { InfoTip } from '../../../components/InfoTip.tsx'
import { card } from '../../../components/styles.ts'
import { FROM_TODAY_STATE } from '../../../lib/appTabs.ts'
import {
  GLUCOSE_READ_ERROR_MESSAGE,
  GLUCOSE_UPDATE_ERROR_MESSAGE,
  GlucoseError,
  glucoseErrorMessage,
} from '../../../lib/errors.ts'
import {
  GLUCOSE_INFO,
  GLUCOSE_NO_READING_TEXT,
  TODAY_GLUCOSE_EMPTY_TEXT,
  glucoseRetryText,
} from '../glucose.ts'
import {
  TODAY_WINDOW_MS,
  chartPoints,
  withLatest,
  type ChartReading,
} from '../glucoseChart.ts'
import type { GlucoseReading, MealMark } from '../types.ts'
import { useNow } from '../useNow.ts'
import { GlucoseChart } from './GlucoseChart.tsx'
import { GlucoseNow } from './GlucoseNow.tsx'

// The drawing of the curve is 160 px; with the lane of meals (32), 192.
const CHART_HEIGHT = 192

type ShellProps = { children: ReactNode }

/**
 * The card, in every state (UX-54): on top, in a row of 44 px, "Glucosa"
 * with its ⓘ and, at the right, "24 h ›", the link to the 24-hour chart
 * (spec §6.10). The rest of the card is not a link: the curve is touched
 * and dragged like the big one.
 */
function GlucoseCardShell({ children }: ShellProps) {
  return (
    <section className={`${card} flex flex-col gap-1`}>
      <div className="flex min-h-11 items-center gap-2">
        <h2 className="text-sm font-medium text-ink-soft">Glucosa</h2>
        <InfoTip text={GLUCOSE_INFO} />
        <Link
          to="/glucose"
          aria-label="Ver las últimas 24 horas"
          className="ml-auto flex min-h-11 items-center gap-0.5 text-sm font-medium text-accent"
        >
          24 h
          <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      </div>
      {children}
    </section>
  )
}

type Props = {
  /** undefined while it never loaded; null if the sensor has no reading. */
  reading: GlucoseReading | null | undefined
  error: unknown
  isPending: boolean
  /**
   * The saved readings of the last 24 hours, for the curve of 6 hours;
   * undefined while they never loaded or if they fail.
   */
  readings: readonly ChartReading[] | undefined
  /** Whether the saved readings failed without data: then no curve. */
  readingsFailed: boolean
  /** The meals of the last 24 hours, for the marks of the curve. */
  meals: readonly MealMark[] | undefined
}

/**
 * The glucose of the sensor on Hoy (spec §6.9, UX-54), only as a reference:
 * it never goes into the calculation. Without range colors on the value.
 * Under it, the curve of the last 6 hours, with the same chart of `/glucose`
 * (the band, the guides every 100, the lane of meals). For a user without
 * the glucose set up, nothing is shown.
 */
export function GlucoseCard({
  reading,
  error,
  isPending,
  readings,
  readingsFailed,
  meals,
}: Props) {
  const now = useNow()
  if (
    error instanceof GlucoseError &&
    error.code === 'GLUCOSE_NOT_CONFIGURED'
  ) {
    return null
  }

  // First load: gray shapes the size of the value and the curve.
  if (isPending) {
    return (
      <GlucoseCardShell>
        <div aria-hidden="true" className="h-10 rounded-lg bg-sunken" />
        <div
          aria-hidden="true"
          className="rounded-lg bg-sunken"
          style={{ height: CHART_HEIGHT }}
        />
      </GlucoseCardShell>
    )
  }

  // While the function waits after a failed login: when it tries again.
  const retryText =
    error instanceof GlucoseError && error.retryAt !== null
      ? glucoseRetryText(error.retryAt)
      : null
  const retry =
    retryText !== null ? (
      <p className="text-sm text-ink-soft">{retryText}</p>
    ) : null

  if (reading === undefined) {
    // Never loaded: only the message.
    const message =
      error instanceof GlucoseError && error.code !== 'GLUCOSE_NOT_CONFIGURED'
        ? glucoseErrorMessage(error.code)
        : GLUCOSE_READ_ERROR_MESSAGE
    return (
      <GlucoseCardShell>
        <p className="text-base text-ink-soft">{message}</p>
        {retry}
      </GlucoseCardShell>
    )
  }

  const updateFailed =
    error !== null && error !== undefined ? (
      <>
        <p className="text-sm text-ink-soft">{GLUCOSE_UPDATE_ERROR_MESSAGE}</p>
        {retry}
      </>
    ) : null

  if (reading === null) {
    return (
      <GlucoseCardShell>
        <p className="text-base text-ink-soft">{GLUCOSE_NO_READING_TEXT}</p>
        {updateFailed}
      </GlucoseCardShell>
    )
  }

  let curve: ReactNode = null
  if (readings !== undefined && meals !== undefined) {
    const all = withLatest(readings, reading, now)
    curve =
      chartPoints(all, now, TODAY_WINDOW_MS).length === 0 ? (
        // The card keeps its height.
        <div
          className="flex items-center justify-center px-4 text-center"
          style={{ height: CHART_HEIGHT }}
        >
          <p className="text-sm text-ink-soft">{TODAY_GLUCOSE_EMPTY_TEXT}</p>
        </div>
      ) : (
        // From edge to edge of the card: the axis starts at its padding.
        <div className="-mx-4">
          <GlucoseChart
            readings={all}
            meals={meals}
            now={now}
            windowMs={TODAY_WINDOW_MS}
            height={CHART_HEIGHT}
            compact
            markState={FROM_TODAY_STATE}
          />
        </div>
      )
  } else if (!readingsFailed) {
    curve = (
      <div
        aria-hidden="true"
        className="rounded-lg bg-sunken"
        style={{ height: CHART_HEIGHT }}
      />
    )
  }

  return (
    <GlucoseCardShell>
      <GlucoseNow reading={reading} now={now} />
      {updateFailed}
      {curve}
    </GlucoseCardShell>
  )
}
