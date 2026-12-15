import { Pencil } from 'lucide-react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { LoadingShapes } from '../../../components/LoadingShapes.tsx'
import { Notice } from '../../../components/Notice.tsx'
import { button } from '../../../components/styles.ts'
import { GlucoseError, LOAD_ERROR_MESSAGE } from '../../../lib/errors.ts'
import { glucoseKeys, useLatestGlucose } from '../../../lib/glucose.ts'
import { useFoods } from '../../../lib/foods.ts'
import { hasMealDraft } from '../../../lib/mealDraftStorage.ts'
import { rememberSheetOpener } from '../../../lib/mealSheetHistory.ts'
import {
  DEFAULT_CHART_PERIOD,
  chartPeriodFromSetting,
  type ChartPeriod,
} from '../../../lib/chartPeriod.ts'
import { useSettings } from '../../../lib/settings.ts'
import { GlucoseChart } from '../components/GlucoseChart.tsx'
import { LatestGlucose } from '../components/LatestGlucose.tsx'
import { SavedMealNotice } from '../components/SavedMealNotice.tsx'
import {
  GLUCOSE_CHART_EMPTY_HINT,
  GLUCOSE_CHART_EMPTY_TEXT,
  GLUCOSE_CHART_PERIOD_EMPTY_HINT,
  GLUCOSE_CONNECT_ACTION,
  GLUCOSE_CONNECT_HINT,
  GLUCOSE_NOT_CONNECTED_TEXT,
  SENSOR_FROM_TODAY,
  SENSOR_SETTINGS_PATH,
  chartPeriodEmptyText,
  isGlucoseAccountError,
} from '../glucose.ts'
import {
  CHART_WINDOW_MS,
  chartPoints,
  glucoseRange,
  periodWindowMs,
  withLatest,
} from '../glucoseChart.ts'
import {
  useGlucoseDay,
  useDayWorkouts,
  useMealMarks,
  useRecentMeals,
  useReferenceFoods,
  useSavedCatchUp,
} from '../queries.ts'
import {
  entrySavedNoticeFromState,
  type EntrySavedNotice,
} from '../savedNotice.ts'
import { useNow } from '../useNow.ts'

/**
 * The glucose of the last hours (spec §6.10): Hoy (`/`), the first tab and
 * the screen the app opens on (#139), with Configuración on top and the
 * notice of a meal just saved; and `/glucose`. At the bottom of both,
 * "Anotar", which opens the sheet over Hoy (M17, M18).
 * Only a reference: it never goes into the calculation (CLAUDE.md, rule
 * 7). On top, the current value (as on Hoy); then the period (6, 12 or 24
 * hours, or the day since 00:00, starting at the one of Configuración,
 * UX-162) and the chart: the
 * saved readings, plus the live one when it is newer and they reach it, and
 * a mark for each meal saved in those hours. When they do not reach it, they
 * are read again a few times (M20).
 */
/** The row of the value on Hoy: the focus goes there when the notice is tapped. */
const TOP_ROW_ID = 'glucose-top-row'

export function GlucoseChartPage() {
  const day = useGlucoseDay()
  const marks = useMealMarks()
  // Not waited for: without them (or if they fail) the chart goes on.
  const workouts = useDayWorkouts()
  const latest = useLatestGlucose()
  const now = useNow()
  useSavedCatchUp(glucoseKeys.day, day.data, latest.data, now)
  const location = useLocation()
  const navigate = useNavigate()
  // What the sheet needs, loaded before it opens: its "Buscar alimento"
  // opens the search with the keyboard in the same tap, and the search is
  // there only once they are (#44).
  useFoods()
  useReferenceFoods()
  const settings = useSettings()
  // The default range while the settings load (UX-164).
  const range = glucoseRange(settings.data)
  useRecentMeals()
  // Read on every render: the sheet stores the meal while it is entered.
  const mealInProgress = hasMealDraft()

  // "Anotar" (M18, UX-125): the sheet over Hoy, as it was left; opening it
  // focuses nothing and opens no keyboard.
  function openSheet() {
    rememberSheetOpener()
    void navigate('/meal')
  }

  // The notice of a meal just saved (UX-59), read once: the state that
  // carried it is taken out right away, so leaving and coming back, or a
  // reload, do not show it again.
  const [saved, setSaved] = useState<EntrySavedNotice | null>(() =>
    entrySavedNoticeFromState(location.state),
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

  // A tap on the notice: the button tapped goes away, so the focus goes to
  // the row of the value.
  function closeNotice() {
    setSaved(null)
    document.getElementById(TOP_ROW_ID)?.focus()
  }
  // When it goes by itself, the focus does not move (#214).
  const expireNotice = useCallback(() => setSaved(null), [])
  // The period of Configuración (UX-162), or 24 h while it has not arrived;
  // once the user picks one here, that one stays (it does not jump when the
  // settings arrive), and it does not change the setting.
  const [picked, setPeriod] = useState<ChartPeriod | null>(null)
  const period =
    picked ??
    (settings.data === undefined
      ? DEFAULT_CHART_PERIOD
      : chartPeriodFromSetting(settings.data.chart_default_period))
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
      // Without a sensor set up, what it gives and the button to connect
      // it (UX-202). With a problem of the account, the readings are not
      // saved until it is fixed: without the hint (UX-203).
      const code =
        latest.error instanceof GlucoseError ? latest.error.code : null
      body =
        code === 'GLUCOSE_NOT_CONFIGURED' ? (
          <EmptyChart
            text={GLUCOSE_NOT_CONNECTED_TEXT}
            hint={GLUCOSE_CONNECT_HINT}
            action={
              <Link
                to={SENSOR_SETTINGS_PATH}
                state={SENSOR_FROM_TODAY}
                className={`${button.secondary} mt-2 self-center`}
              >
                {GLUCOSE_CONNECT_ACTION}
              </Link>
            }
          />
        ) : (
          <EmptyChart
            text={GLUCOSE_CHART_EMPTY_TEXT}
            hint={
              code !== null && isGlucoseAccountError(code)
                ? undefined
                : GLUCOSE_CHART_EMPTY_HINT
            }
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
            workouts={workouts.data}
            now={now}
            windowMs={windowMs}
            today={period === 'day'}
            markState={{ back: 'glucose' }}
            showExtremes={settings.data?.chart_show_extremes ?? true}
            range={range}
          />
        </div>
      )
    }
  } else if (failed.length > 0) {
    body = (
      <div className="mt-3 flex flex-col gap-3">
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
    body = (
      <div className="mt-3">
        <LoadingShapes shapes={['min-h-70']} />
      </div>
    )
  }

  return (
    // Just the visible height (UX-37), down to the tab bar (UX-49): the 24
    // px that <main> leaves above, the 64 of the bar and the safe areas are
    // taken out, and -mb-8 eats the 32 px of margin <main> leaves under the
    // page, only here. svh, so the chart does not change size while Safari
    // hides or shows its bars. The 24 px on top stay (UX-75 undone, #141):
    // right under the safe area, iOS blurs the top of the page. The header
    // goes up into them with a negative margin, so the height stays.
    <section
      data-fixed-screen
      className="-mb-8 flex min-h-[calc(100svh-88px-env(safe-area-inset-top)-env(safe-area-inset-bottom))] flex-col"
    >
      {/* The value, Configuración and the period, in the band on top (UX-79). The current value never
          changes while a reading is picked. */}
      <LatestGlucose
        reading={latest.data}
        error={latest.error}
        updating={latest.isFetching}
        now={now}
        focusId={TOP_ROW_ID}
        period={period}
        onPeriodChange={setPeriod}
        periodsShown={periodsShown}
        range={range}
      />
      {/* Floating 12 px over the bar to note (72 px) and the tab bar, in
          reach of the thumb (UX-82): it covers the hours of the chart while
          it is there, and nothing moves. A small pill, centered, that goes
          by itself (#214); only the pill takes taps. */}
      {saved !== null && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(148px+env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-md justify-center px-4 motion-safe:animate-fade">
          <SavedMealNotice
            notice={saved}
            now={new Date(now)}
            onClose={closeNotice}
            onExpire={expireNotice}
          />
        </div>
      )}
      {body}
      {/* The bar to note (M17): from edge to edge, on surface like the
          panel of the chart, right over the tab bar. One button, "Anotar"
          (M18, UX-125), for a meal, insulin or both. */}
      <div className="-mx-4 flex items-center bg-surface px-4 py-3">
        <button
          type="button"
          aria-haspopup="dialog"
          className={`${button.primary} min-w-0 flex-1`}
          onClick={openSheet}
        >
          {/* The pencil with a dot on its corner while something is half
              entered, like the badge of an iPhone app (UX-110, #159). */}
          <span className="relative shrink-0">
            <Pencil aria-hidden="true" />
            {mealInProgress && (
              <span
                aria-hidden="true"
                className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full border-2 border-accent bg-on-accent"
              />
            )}
          </span>
          {/* Only the dot says it is not saved; VoiceOver hears it. */}
          Anotar
          {mealInProgress && <span className="sr-only"> sin guardar</span>}
        </button>
      </div>
    </section>
  )
}

/**
 * The block of the chart (UX-38): from edge to edge of the screen, without
 * the sides of a card, on surface (the contrasts of the band were measured
 * on it), joined to the band of the header, without a gap or a border
 * between them (#143); it grows down to the tab bar (UX-37, UX-49),
 * without a border at the bottom: the bar already has one on top.
 */
const panel = '-mx-4 flex flex-1 flex-col bg-surface pt-3 pb-2'

type EmptyChartProps = { text: string; hint?: string; action?: ReactNode }

/**
 * Without readings (UX-36): what happens and what to do, inside the panel
 * of the chart and as high as it, so the screen keeps its shape.
 */
function EmptyChart({ text, hint, action }: EmptyChartProps) {
  return (
    <div
      className={`${panel} min-h-70 items-center justify-center gap-2 px-4 text-center`}
    >
      <p className="text-base text-ink">{text}</p>
      {hint !== undefined ? (
        <p className="text-sm text-balance text-ink-soft">{hint}</p>
      ) : null}
      {action}
    </div>
  )
}
