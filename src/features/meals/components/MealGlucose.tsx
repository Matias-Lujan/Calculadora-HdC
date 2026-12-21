import { useId } from 'react'
import { InfoTip } from '../../../components/InfoTip.tsx'
import { LoadingShapes } from '../../../components/LoadingShapes.tsx'
import { button, card, groupTitle } from '../../../components/styles.ts'
import { GlucoseError } from '../../../lib/errors.ts'
import { glucoseKeys, useLatestGlucose } from '../../../lib/glucose.ts'
import { useSettings } from '../../../lib/settings.ts'
import {
  INSULIN_GLUCOSE_EMPTY_TEXT,
  INSULIN_GLUCOSE_INFO,
  MEAL_GLUCOSE_EMPTY_TEXT,
  MEAL_GLUCOSE_FUTURE_TEXT,
  MEAL_GLUCOSE_INFO,
  MEAL_GLUCOSE_LOAD_ERROR,
  MEAL_GLUCOSE_TITLE,
  clockText,
  mealGlucoseCompletesText,
  mealWorkoutsText,
  missingReadingsText,
} from '../glucose.ts'
import {
  MEAL_WINDOW_MS,
  chartPoints,
  glucoseRange,
  mealChartDescription,
  mealGlucoseSummary,
  mealGlucoseTiming,
  mealWindow,
  missingStretches,
  withLatest,
  type ChartPoint,
} from '../glucoseChart.ts'
import {
  useMealGlucose,
  useMealMarksAround,
  useMealWorkouts,
  useSavedCatchUp,
} from '../queries.ts'
import type { SavedMeal } from '../types.ts'
import { useNow } from '../useNow.ts'
import { GlucoseChart } from './GlucoseChart.tsx'

/**
 * The height of the chart of a meal, its lane included (UX-56, #127): 280
 * px, as h-70 and min-h-70 below (the drawing, 248).
 */
const CHART_HEIGHT = 280

type Props = { meal: SavedMeal }

/**
 * "Glucosa antes y después" in the detail of a meal (UX-56, #121): the
 * readings saved from 1 hour before it to 4 hours after, on the chart of
 * the glucose (the same scale, band and marks), with one fact per line
 * under it, without opinions. Only a reference: it never goes into the
 * calculation (CLAUDE.md, rule 7), and shows neither carbs nor doses. For a
 * user without the glucose set up, it does not show.
 */
export function MealGlucose({ meal }: Props) {
  const now = useNow()
  const eatenAt = Date.parse(meal.eaten_at)
  const timing = mealGlucoseTiming(eatenAt, now)
  // The live reading only matters while the meal is recent (#127).
  const latest = useLatestGlucose({ live: timing !== 'complete' })
  const saved = useMealGlucose(meal.eaten_at)
  const marks = useMealMarksAround(meal.eaten_at)
  const settings = useSettings()
  const range = glucoseRange(settings.data)
  // Optional, as on Hoy: without them, the chart shows anyway (UX-141).
  const workouts = useMealWorkouts(meal.eaten_at)
  // While the meal is recent, its readings catch up with the live one (M20).
  useSavedCatchUp(
    glucoseKeys.meal(meal.eaten_at),
    saved.data,
    latest.data,
    now,
    timing === 'recent',
  )
  const titleId = useId()
  // Insulin alone speaks of a dose, not a meal (#150).
  const insulin = meal.kind === 'insulin_only'

  if (
    latest.error instanceof GlucoseError &&
    latest.error.code === 'GLUCOSE_NOT_CONFIGURED'
  ) {
    return null
  }

  const { start, end } = mealWindow(eatenAt)
  const queries = [saved, marks]
  const failed = queries.filter(
    (query) => query.data === undefined && query.isError,
  )
  const loading = <LoadingShapes shapes={['mx-4 h-70']} />

  let body
  if (timing === 'future') {
    body = <Centered>{MEAL_GLUCOSE_FUTURE_TEXT}</Centered>
  } else if (saved.data !== undefined && marks.data !== undefined) {
    // The live reading fills the end of a recent meal.
    const readings =
      timing === 'recent'
        ? withLatest(saved.data, latest.data, now)
        : saved.data
    const points = chartPoints(readings, end, MEAL_WINDOW_MS)
    if (points.length > 0) {
      const summary = mealGlucoseSummary(points, eatenAt, range.lowLine)
      const missing = missingReadingsText(
        missingStretches(
          points,
          start,
          Math.min(now, end),
          timing === 'recent',
        ),
      )
      const exercise = mealWorkoutsText(workouts.data ?? [])
      body = (
        <div className="flex flex-col gap-3">
          <GlucoseChart
            readings={readings}
            meals={marks.data}
            workouts={workouts.data}
            now={now}
            windowMs={MEAL_WINDOW_MS}
            end={end}
            currentMealId={meal.id}
            height={CHART_HEIGHT}
            description={mealChartDescription(
              points,
              start,
              end,
              summary.atMeal,
            )}
            markState={{
              back: 'meal',
              mealId: meal.id,
              eatenAt: meal.eaten_at,
              kind: meal.kind,
            }}
            showExtremes={settings.data?.chart_show_extremes ?? true}
            range={range}
          />
          <div className="flex flex-col gap-1 px-4 text-sm text-ink-soft">
            {summary.only !== null ? (
              <p>
                Una sola lectura: <Reading point={summary.only} />.
              </p>
            ) : (
              <>
                {summary.atMeal !== null ? (
                  <p>
                    Al comer: <Figure>{summary.atMeal.mgdl}</Figure> mg/dL
                  </p>
                ) : null}
                {summary.highest !== null ? (
                  <p>
                    Más alta: <Reading point={summary.highest} />
                  </p>
                ) : null}
                {summary.low !== null ? (
                  <p className="relative">
                    {/* Hung in the margin, so the three lines start together. */}
                    <span
                      aria-hidden="true"
                      className="absolute -left-2.5 text-glucose-low"
                    >
                      ●
                    </span>
                    Más baja: <Reading point={summary.low} />
                  </p>
                ) : null}
              </>
            )}
            {missing !== null ? <p>{missing}</p> : null}
            {timing === 'recent' ? (
              <p>{mealGlucoseCompletesText(end)}</p>
            ) : null}
            {exercise !== null ? (
              <p className="relative">
                {/* Hung in the margin, as the dot of the low one. */}
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 -left-2.5 size-2 rounded-full bg-activity"
                />
                {exercise.map((part, index) =>
                  part.strong ? (
                    <strong
                      key={index}
                      className="font-semibold text-ink tabular-nums"
                    >
                      {part.text}
                    </strong>
                  ) : (
                    part.text
                  ),
                )}
              </p>
            ) : null}
          </div>
        </div>
      )
    } else if (latest.isPending) {
      // Without readings, whether the glucose is set up is not known yet:
      // the shape stays, so a user without it does not see a card that
      // goes away.
      body = loading
    } else {
      body = (
        <Centered>
          {insulin ? INSULIN_GLUCOSE_EMPTY_TEXT : MEAL_GLUCOSE_EMPTY_TEXT}
        </Centered>
      )
    }
  } else if (failed.length > 0) {
    body = (
      <div className="flex min-h-70 flex-col items-center justify-center gap-3 px-4 text-center">
        <p className="text-base text-ink">{MEAL_GLUCOSE_LOAD_ERROR}</p>
        <button
          type="button"
          className={button.secondary}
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
    body = loading
  }

  return (
    <section aria-labelledby={titleId} className="my-2 flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <h2 id={titleId} className={`${groupTitle} pr-0`}>
          {MEAL_GLUCOSE_TITLE}
        </h2>
        <InfoTip text={insulin ? INSULIN_GLUCOSE_INFO : MEAL_GLUCOSE_INFO} />
      </div>
      <div className={`${card} px-0 py-3`}>{body}</div>
    </section>
  )
}

/**
 * "**197** mg/dL a las 14:20" (UX-56): the number in ink, the rest soft,
 * all in one piece, so the time never goes apart from its number.
 */
function Reading({ point }: { point: ChartPoint }) {
  return (
    <span className="whitespace-nowrap">
      <Figure>{point.mgdl}</Figure> mg/dL a las{' '}
      <span className="tabular-nums">{clockText(point.time)}</span>
    </span>
  )
}

function Figure({ children }: { children: number }) {
  return (
    <strong className="font-semibold text-ink tabular-nums">{children}</strong>
  )
}

/** A message in the middle of the card, as high as the chart. */
function Centered({ children }: { children: string }) {
  return (
    <p className="flex min-h-70 items-center justify-center px-4 text-center text-base text-ink">
      {children}
    </p>
  )
}
