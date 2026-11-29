import { ChevronLeft, Settings } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { LoadingShapes } from '../../../components/LoadingShapes.tsx'
import { InfoTip } from '../../../components/InfoTip.tsx'
import { Notice } from '../../../components/Notice.tsx'
import { backLink, button, segmented } from '../../../components/styles.ts'
import { LOAD_ERROR_MESSAGE } from '../../../lib/errors.ts'
import { isFromMeal } from '../../../lib/mealHandoff.ts'
import { GlucoseChart } from '../components/GlucoseChart.tsx'
import { GlucoseNow } from '../components/GlucoseNow.tsx'
import { LatestGlucose } from '../components/LatestGlucose.tsx'
import { SavedMealNotice } from '../components/SavedMealNotice.tsx'
import {
  GLUCOSE_CHART_EMPTY_HINT,
  GLUCOSE_INFO,
  GLUCOSE_CHART_EMPTY_TEXT,
  GLUCOSE_CHART_PERIODS_LABEL,
  GLUCOSE_CHART_PERIOD_EMPTY_HINT,
  GLUCOSE_CHART_TITLE,
  chartPeriodEmptyText,
  chartPeriodText,
} from '../glucose.ts'
import {
  CHART_PERIODS,
  CHART_WINDOW_MS,
  chartPoints,
  periodWindowMs,
  withLatest,
  type ChartPeriod,
} from '../glucoseChart.ts'
import { useGlucoseDay, useLatestGlucose, useMealMarks } from '../queries.ts'
import { savedNoticeFromState, type SavedNotice } from '../savedNotice.ts'
import { useNow } from '../useNow.ts'

/**
 * The glucose of the last hours (spec §6.10): Hoy (`/`), the first tab and
 * the screen the app opens on (#139), with Configuración on top and the
 * notice of a meal just saved; and `/glucose`, opened from the row of the
 * glucose of Comida (UX-55), with "‹ Comida" to go back.
 * Only a reference: it never goes into the calculation (CLAUDE.md, rule
 * 7). On top, the current value (as on Hoy); then the period (6, 12 or 24
 * hours, or the day since 00:00, always starting at 24) and the chart: the
 * saved readings, plus the live one when it is newer, and a mark for each
 * meal saved in those hours.
 */
/** The row of the value on Hoy: the focus goes there when the notice closes. */
const TOP_ROW_ID = 'glucose-top-row'

export function GlucoseChartPage() {
  const day = useGlucoseDay()
  const marks = useMealMarks()
  const latest = useLatestGlucose()
  const now = useNow()
  const location = useLocation()
  const navigate = useNavigate()
  // Opened from the row of Comida, "‹ Comida" (the meal in progress is
  // kept); otherwise it is Hoy, with Configuración.
  const fromMeal = isFromMeal(location.state)

  // The notice of a meal just saved (UX-59), read once: the state that
  // carried it is taken out right away, so leaving and coming back, or a
  // reload, do not show it again.
  const [saved, setSaved] = useState<SavedNotice | null>(() =>
    savedNoticeFromState(location.state),
  )
  // Read once: closing the notice must not take the state out again.
  const [hadNotice] = useState(saved !== null)
  useEffect(() => {
    if (hadNotice) {
      void navigate(location.pathname, {
        replace: true,
        state: null,
        preventScrollReset: true,
      })
    }
  }, [hadNotice, navigate, location.pathname])

  // On Hoy the value goes in the row on top, with the ⓘ and Configuración
  // (UX-76); without a value, the title "Glucosa" in its place.
  const value =
    latest.data !== undefined && latest.data !== null ? latest.data : null

  function closeNotice() {
    setSaved(null)
    // The focus goes to the row of the value (UX-78).
    document.getElementById(TOP_ROW_ID)?.focus()
  }
  const [period, setPeriod] = useState<ChartPeriod>(24)
  const windowMs = periodWindowMs(period, now)

  // With data, the chart stays even if a later refetch fails.
  const queries = [day, marks]
  const failed = queries.filter(
    (query) => query.data === undefined && query.isError,
  )

  let body
  // Without a reading in the 24 hours, the period would change nothing: it
  // is not shown (UX-74). While loading or after an error, it stays.
  let periodsShown = true
  if (day.data !== undefined && marks.data !== undefined) {
    const readings = withLatest(day.data, latest.data, now)
    if (chartPoints(readings, now, CHART_WINDOW_MS).length === 0) {
      periodsShown = false
      body = (
        <EmptyChart
          text={GLUCOSE_CHART_EMPTY_TEXT}
          hint={GLUCOSE_CHART_EMPTY_HINT}
        />
      )
    } else if (chartPoints(readings, now, windowMs).length === 0) {
      body = (
        <EmptyChart
          text={chartPeriodEmptyText(period)}
          hint={GLUCOSE_CHART_PERIOD_EMPTY_HINT}
        />
      )
    } else {
      body = (
        // A new period draws the chart again, with a short fade, and takes
        // the picked reading away.
        <div key={period} className={`${panel} motion-safe:animate-fade`}>
          <GlucoseChart
            readings={readings}
            meals={marks.data}
            now={now}
            windowMs={windowMs}
            today={period === 'day'}
            markState={{ back: 'glucose' }}
          />
        </div>
      )
    }
  } else if (failed.length > 0) {
    body = (
      <div className="flex flex-col gap-3">
        <Notice tone="error" role="alert">
          <p>{LOAD_ERROR_MESSAGE}</p>
        </Notice>
        <button
          type="button"
          className={`${button.secondary} self-start`}
          disabled={failed.some((query) => query.isFetching)}
          onClick={() => {
            for (const query of failed) void query.refetch()
          }}
        >
          Reintentar
        </button>
      </div>
    )
  } else {
    // The chart, in its panel.
    body = <LoadingShapes shapes={['min-h-70']} />
  }

  return (
    // Just the visible height (UX-37), down to the tab bar (UX-49). On top,
    // right under the safe area, or 8 px from the edge without one (UX-75):
    // the negative margin takes back the 24 px and the safe area that
    // <main> leaves. The height takes out that top, the 64 of the bar and
    // the safe area at the bottom, and -mb-8 eats the 32 px of margin
    // <main> leaves under the page, only here. svh, so the chart does not
    // change size while Safari hides or shows its bars.
    <section
      data-fixed-screen
      className="mt-[calc(max(8px,env(safe-area-inset-top))-24px-env(safe-area-inset-top))] -mb-8 flex min-h-[calc(100svh-64px-max(8px,env(safe-area-inset-top))-env(safe-area-inset-bottom))] flex-col gap-3"
    >
      {fromMeal ? (
        <>
          {/* Opened from Comida (UX-39): "‹ Comida", and the title small,
              centered on the screen, with the ⓘ that says it does not
              change the dose. */}
          <div className="grid min-h-11 grid-cols-[1fr_auto_1fr] items-center gap-x-2">
            <Link to="/meal" className={`${backLink} justify-self-start`}>
              <ChevronLeft aria-hidden="true" className="shrink-0" />
              Comida
            </Link>
            <div className="flex items-center gap-1">
              <h1 className="font-display text-base font-semibold">
                {GLUCOSE_CHART_TITLE}
              </h1>
              <InfoTip text={GLUCOSE_INFO} />
            </div>
          </div>
          {/* The current value never changes while a reading is picked. */}
          <LatestGlucose reading={latest.data} error={latest.error} now={now} />
        </>
      ) : (
        <>
          {/* Hoy (UX-76): one row, the value (or the title, without one),
              then the ⓘ and Configuración. The title stays for VoiceOver. */}
          <div
            id={TOP_ROW_ID}
            tabIndex={-1}
            className="flex min-h-11 items-center gap-1 outline-none"
          >
            <h1
              className={
                value === null
                  ? 'flex-1 font-display text-base font-semibold'
                  : 'sr-only'
              }
            >
              {GLUCOSE_CHART_TITLE}
            </h1>
            {value !== null && (
              <div className="min-w-0 flex-1">
                <GlucoseNow reading={value} now={now} />
              </div>
            )}
            <span className="flex size-11 shrink-0 items-center justify-center">
              <InfoTip text={GLUCOSE_INFO} />
            </span>
            <Link
              to="/settings"
              aria-label="Configuración"
              className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-full text-ink-soft active:brightness-90"
            >
              <Settings aria-hidden="true" className="size-6" />
            </Link>
          </div>
          <LatestGlucose
            reading={latest.data}
            error={latest.error}
            now={now}
            withValue={false}
          />
          {saved !== null && (
            <SavedMealNotice
              notice={saved}
              now={new Date(now)}
              onClose={closeNotice}
            />
          )}
        </>
      )}
      {periodsShown ? (
        <div
          role="group"
          aria-label={GLUCOSE_CHART_PERIODS_LABEL}
          className={segmented.group}
        >
          {CHART_PERIODS.map((option) => {
            const text = chartPeriodText(option)
            return (
              <button
                key={option}
                type="button"
                aria-pressed={option === period}
                className={`${segmented.option} ${segmented.pressed} tabular-nums`}
                onClick={() => setPeriod(option)}
              >
                <span aria-hidden="true">{text.short}</span>
                <span className="sr-only">{text.spoken}</span>
              </button>
            )
          })}
        </div>
      ) : null}
      {body}
    </section>
  )
}

/**
 * The block of the chart (UX-38): from edge to edge of the screen, without
 * the sides of a card, on surface (the contrasts of the band were measured
 * on it); it grows down to the tab bar (UX-37, UX-49), without a border
 * at the bottom: the bar already has one on top.
 */
const panel =
  '-mx-4 flex flex-1 flex-col border-t border-line bg-surface pt-3 pb-2'

type EmptyChartProps = { text: string; hint: string }

/**
 * Without readings (UX-36): what happens and what to do, inside the panel
 * of the chart and as high as it, so the screen keeps its shape.
 */
function EmptyChart({ text, hint }: EmptyChartProps) {
  return (
    <div
      className={`${panel} min-h-70 items-center justify-center gap-2 px-4 text-center`}
    >
      <p className="text-base text-ink">{text}</p>
      <p className="text-sm text-balance text-ink-soft">{hint}</p>
    </div>
  )
}
