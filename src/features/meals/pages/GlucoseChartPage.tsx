import { Syringe, Utensils } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { LoadingShapes } from '../../../components/LoadingShapes.tsx'
import { Notice } from '../../../components/Notice.tsx'
import { button } from '../../../components/styles.ts'
import { GlucoseError, LOAD_ERROR_MESSAGE } from '../../../lib/errors.ts'
import { useFoods } from '../../../lib/foods.ts'
import { hasMealDraft } from '../../../lib/mealDraftStorage.ts'
import { rememberSheetOpener } from '../../../lib/mealSheetHistory.ts'
import { useSettings } from '../../../lib/settings.ts'
import { FOOD_SEARCH_INPUT_ID } from '../components/FoodSearchSheet.tsx'
import { GlucoseChart } from '../components/GlucoseChart.tsx'
import { LatestGlucose } from '../components/LatestGlucose.tsx'
import { SavedMealNotice } from '../components/SavedMealNotice.tsx'
import {
  GLUCOSE_CHART_EMPTY_HINT,
  GLUCOSE_CHART_EMPTY_TEXT,
  GLUCOSE_CHART_PERIOD_EMPTY_HINT,
  GLUCOSE_NOT_CONNECTED_TEXT,
  chartPeriodEmptyText,
} from '../glucose.ts'
import {
  CHART_WINDOW_MS,
  chartPoints,
  periodWindowMs,
  withLatest,
  type ChartPeriod,
} from '../glucoseChart.ts'
import { FOOD_SEARCH_STATE } from '../foodSearchState.ts'
import { INSULIN_SHEET_STATE } from '../mealSheetState.ts'
import {
  useGlucoseDay,
  useLatestGlucose,
  useMealMarks,
  useRecentMeals,
  useReferenceFoods,
} from '../queries.ts'
import { savedNoticeFromState, type SavedNotice } from '../savedNotice.ts'
import { useNow } from '../useNow.ts'

/**
 * The glucose of the last hours (spec §6.10): Hoy (`/`), the first tab and
 * the screen the app opens on (#139), with Configuración on top and the
 * notice of a meal just saved; and `/glucose`. At the bottom of both, the
 * bar to note a meal or insulin, which opens the sheet over Hoy (M17).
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
  // What the sheet of the meal needs, loaded before it opens: "Buscar
  // alimento" opens the search with the keyboard in the same tap, and the
  // search is there only once they are (#44).
  useFoods()
  useReferenceFoods()
  useSettings()
  useRecentMeals()
  // Read on every render: the sheet stores the meal while it is entered.
  const mealInProgress = hasMealDraft()

  // "Comida": the sheet opens over Hoy with the search open and
  // the focus in its field inside the tap (iOS opens the keyboard only that
  // way, #44), so the route renders right away (flushSync). With a meal
  // half entered, the sheet opens with it, without the search.
  function openMeal() {
    rememberSheetOpener()
    void navigate('/meal', {
      flushSync: true,
      state: mealInProgress ? null : FOOD_SEARCH_STATE,
    })
    if (!mealInProgress) document.getElementById(FOOD_SEARCH_INPUT_ID)?.focus()
  }

  // "Insulina": the sheet of insulin alone, without the keyboard: first
  // "Rápida" or "Lenta", and choosing opens it (#154).
  function openInsulin() {
    rememberSheetOpener()
    void navigate('/meal', { flushSync: true, state: INSULIN_SHEET_STATE })
  }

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
      // Without a sensor set up, only that, without a button: it is not
      // connected from the app yet (UX-84).
      body =
        latest.error instanceof GlucoseError &&
        latest.error.code === 'GLUCOSE_NOT_CONFIGURED' ? (
          <EmptyChart text={GLUCOSE_NOT_CONNECTED_TEXT} />
        ) : (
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
        now={now}
        focusId={TOP_ROW_ID}
        period={period}
        onPeriodChange={setPeriod}
        periodsShown={periodsShown}
      />
      {/* Floating 12 px over the bar to note (72 px) and the tab bar, in
          reach of the thumb (UX-82): it covers the hours of the chart while
          it is there, and nothing moves. It goes only with its ✕ (UX-78). */}
      {saved !== null && (
        <div className="fixed inset-x-0 bottom-[calc(148px+env(safe-area-inset-bottom))] z-20 mx-auto max-w-md px-4 motion-safe:animate-enter">
          <SavedMealNotice
            notice={saved}
            now={new Date(now)}
            onClose={closeNotice}
          />
        </div>
      )}
      {body}
      {/* The bar to note (M17): from edge to edge, on surface like the
          panel of the chart, right over the tab bar. Two buttons of the same
          size, "Comida" and "Insulina" (M18): two equal ways to note. */}
      <div className="-mx-4 flex items-center gap-2 bg-surface px-4 py-3">
        <button
          type="button"
          aria-haspopup="dialog"
          className={`${button.soft} min-w-0 flex-1`}
          onClick={openMeal}
        >
          {mealInProgress ? (
            <>
              {/* The fork and knife with a dot on its corner, like the badge
                  of an iPhone app (UX-110). */}
              <span className="relative shrink-0">
                <Utensils aria-hidden="true" />
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full border-2 border-accent-soft bg-accent"
                />
              </span>
              {/* Only the dot says it is not saved; VoiceOver hears it
                  (#159). */}
              Comida<span className="sr-only"> sin guardar</span>
            </>
          ) : (
            <>
              <Utensils aria-hidden="true" className="shrink-0" />
              Comida
            </>
          )}
        </button>
        <button
          type="button"
          aria-haspopup="dialog"
          className={`${button.soft} min-w-0 flex-1`}
          onClick={openInsulin}
        >
          <Syringe aria-hidden="true" className="shrink-0" />
          Insulina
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

type EmptyChartProps = { text: string; hint?: string }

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
      {hint !== undefined ? (
        <p className="text-sm text-balance text-ink-soft">{hint}</p>
      ) : null}
    </div>
  )
}
