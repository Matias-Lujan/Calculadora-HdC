import { Search, Settings } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useLocation, useNavigate } from 'react-router'
import { APP_NAV_ID } from '../../../components/AppLayout.tsx'
import { LoadingShapes } from '../../../components/LoadingShapes.tsx'
import { Notice } from '../../../components/Notice.tsx'
import { PhotoPickerButton } from '../../../components/PhotoPickerButton.tsx'
import {
  button,
  cardTitle,
  enter,
  field,
  pageTitle,
} from '../../../components/styles.ts'
import {
  CORRECTION_DELETE_ERROR_MESSAGE,
  LOAD_ERROR_MESSAGE,
} from '../../../lib/errors.ts'
import { useFoods } from '../../../lib/foods.ts'
import { holdLabelPhoto } from '../../../lib/labelPhotoHandoff.ts'
import { readMealDraft } from '../../../lib/mealDraftStorage.ts'
import { fromMealState } from '../../../lib/mealHandoff.ts'
import { savedMealDetail, savedMealTitle } from '../breakdown.ts'
import {
  FOOD_SEARCH_INPUT_ID,
  FoodSearchSheet,
} from '../components/FoodSearchSheet.tsx'
import { GlucoseCard } from '../components/GlucoseCard.tsx'
import { MealListItem } from '../components/MealListItem.tsx'
import { eatenDay, formatLongDate } from '../eatenAt.ts'
import { FOOD_SEARCH_STATE, isFoodSearchState } from '../foodSearchState.ts'
import { todayMeals, todaySummaryText } from '../history.ts'
import {
  useGlucoseDay,
  useLatestGlucose,
  useMealList,
  useMealMarks,
  useMealSavePending,
  useRecentMeals,
  useReferenceFoods,
} from '../queries.ts'
import { recentFoods } from '../recentMeals.ts'
import {
  deleteOfReplacedFailed,
  savedElsewhereText,
  savedNoticeFromState,
  type SavedNotice,
} from '../savedNotice.ts'
import { parseStoredMealDraft, pickedFoodState } from '../storedDraft.ts'
import { tableFoodAsMealFood } from '../tableFoods.ts'
import type { MealFood } from '../types.ts'
import { useNow } from '../useNow.ts'

// What opens the search on Hoy; the focus goes back to it when it closes.
const SEARCH_FIELD_ID = 'today-food-search-open'

/**
 * Hoy (`/`, UX-54): how the day goes. Today's date, the glucose of the
 * sensor with its last 6 hours (only a reference: it never goes into the
 * calculation, rule 7), where to start a meal (or go back to the one in
 * progress) and the meals of today. After saving a meal, Comida comes here
 * with its notice (UX-59). Configuración opens from here (UX-53).
 */
export function TodayPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const now = useNow()
  const nowDate = new Date(now)
  const today = eatenDay(nowDate.toISOString())

  const glucose = useLatestGlucose()
  const glucoseDay = useGlucoseDay()
  const marks = useMealMarks()
  const list = useMealList()
  const foods = useFoods()
  const referenceFoods = useReferenceFoods()
  const recentMeals = useRecentMeals()

  // The notice of a meal just saved, read once: the state that carried it
  // is taken out right away (below), so leaving Hoy and coming back, or a
  // reload, do not show it again.
  const [saved] = useState<SavedNotice | null>(() =>
    savedNoticeFromState(location.state),
  )
  const [hadState] = useState(() => location.state !== null)
  useEffect(() => {
    // Also the mark of a search left open by a reload: Hoy starts with it
    // closed.
    if (hadState) {
      void navigate('/', {
        replace: true,
        state: null,
        preventScrollReset: true,
      })
    }
  }, [hadState, navigate])

  // The meal in progress, if any (read on every render: it is small).
  const draft = parseStoredMealDraft(readMealDraft())
  // A save of it still going (the user left Comida while it was saving).
  const draftSaving = useMealSavePending(draft?.clientKey ?? null)

  // The search over the whole screen, as in Comida (spec §6.6): its own
  // entry in the browser history, so "atrás" closes it.
  const searchInHistory = isFoodSearchState(location.state)
  const [searchOpen, setSearchOpen] = useState(false)
  const wasInHistoryRef = useRef(false)
  const leavingSearchRef = useRef(false)
  useEffect(() => {
    const was = wasInHistoryRef.current
    wasInHistoryRef.current = searchInHistory
    if (!was || searchInHistory) return
    leavingSearchRef.current = false
    setSearchOpen(false)
  }, [searchInHistory])
  useEffect(() => {
    if (!searchOpen) return
    const bar = document.getElementById(APP_NAV_ID)
    bar?.setAttribute('inert', '')
    return () => bar?.removeAttribute('inert')
  }, [searchOpen])

  const tableFoods = useMemo(
    () => referenceFoods.data?.map(tableFoodAsMealFood),
    [referenceFoods.data],
  )
  const recents = useMemo(
    () =>
      foods.data === undefined
        ? []
        : recentFoods(recentMeals.data ?? [], foods.data),
    [recentMeals.data, foods.data],
  )

  // With the focus in the field of the panel inside the tap (iOS opens the
  // keyboard only that way, #44). Without the foods yet, Comida opens.
  function openSearch() {
    if (leavingSearchRef.current) return
    if (foods.data === undefined || tableFoods === undefined) {
      void navigate('/meal')
      return
    }
    flushSync(() => setSearchOpen(true))
    document.getElementById(FOOD_SEARCH_INPUT_ID)?.focus()
    if (!searchInHistory) {
      void navigate('/', { state: FOOD_SEARCH_STATE, preventScrollReset: true })
    }
  }

  function closeSearch() {
    flushSync(() => setSearchOpen(false))
    document.getElementById(SEARCH_FIELD_ID)?.focus()
    if (searchInHistory) {
      leavingSearchRef.current = true
      void navigate(-1)
    }
  }

  // The picked food goes to Comida, which adds it and puts the focus in its
  // quantity. It replaces the entry of the search: "atrás" from Comida
  // lands on Hoy.
  function pick(food: MealFood) {
    void navigate('/meal', {
      replace: searchInHistory,
      state: pickedFoodState(food),
    })
  }

  const meals = list.data?.pages.flatMap((page) => page.meals)
  const day =
    meals === undefined ? undefined : todayMeals(meals, list.hasNextPage, today)
  const summary = day === undefined ? null : todaySummaryText(day)

  return (
    <>
      <section className="flex flex-col gap-6" inert={searchOpen}>
        <header className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <h1 className={pageTitle}>Hoy</h1>
            <Link
              to="/settings"
              aria-label="Configuración"
              className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-full text-ink-soft active:brightness-90"
            >
              <Settings aria-hidden="true" className="size-6" />
            </Link>
          </div>
          <p className="text-sm text-ink-soft">{formatLongDate(nowDate)}</p>
        </header>

        {/* First, with or without the glucose (UX-59): what was just saved. */}
        {saved !== null && <SavedMealNotice notice={saved} now={nowDate} />}

        <GlucoseCard
          reading={glucose.data}
          error={glucose.error}
          isPending={glucose.isPending}
          readings={glucoseDay.data}
          readingsFailed={
            (glucoseDay.data === undefined && glucoseDay.isError) ||
            (marks.data === undefined && marks.isError)
          }
          meals={marks.data}
        />

        {/* Without a title (UX-54): the field and "Con foto" say it. */}
        <div>
          {draft !== null && draftSaving ? (
            <p
              role="status"
              className="flex min-h-12 items-center text-ink-soft"
            >
              Guardando…
            </p>
          ) : draft !== null ? (
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p>Tenés una comida sin guardar</p>
                <p className="text-sm text-ink-soft">
                  {draft.items.length === 1
                    ? '1 alimento'
                    : `${draft.items.length} alimentos`}
                </p>
              </div>
              <Link to="/meal" className={`${button.secondary} shrink-0`}>
                Seguir
              </Link>
            </div>
          ) : (
            <div className="flex gap-3">
              <button
                id={SEARCH_FIELD_ID}
                type="button"
                aria-haspopup="dialog"
                className={`${field} flex min-w-0 flex-1 items-center gap-2 text-left`}
                onClick={openSearch}
              >
                <Search aria-hidden="true" className="shrink-0 text-ink-soft" />
                <span className="truncate text-ink-soft">Buscar alimento</span>
              </button>
              {/* Like in Comida: saved, the food is added to the meal. */}
              <PhotoPickerButton
                label="Con foto"
                accessibleName="Agregar con foto"
                variant="secondary"
                className="shrink-0"
                onFile={(file) =>
                  void navigate('/foods/label', {
                    state: {
                      ...fromMealState(undefined, 'today'),
                      ...holdLabelPhoto(file),
                    },
                  })
                }
              />
            </div>
          )}
        </div>

        <section className="flex flex-col gap-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h2 className={cardTitle}>Comidas de hoy</h2>
            {summary !== null && day !== undefined && day.meals.length > 0 ? (
              <p className="text-sm text-ink-soft tabular-nums">{summary}</p>
            ) : null}
          </div>
          {/* With data, the list stays even if a later refetch fails. */}
          {day !== undefined ? (
            day.meals.length === 0 ? (
              <p className="pt-2 text-sm text-ink-soft">
                Todavía no guardaste comidas hoy.
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {day.meals.map((meal) => (
                  <li key={meal.id}>
                    <MealListItem
                      meal={meal}
                      from="today"
                      className={meal.id === saved?.id ? enter : ''}
                    />
                  </li>
                ))}
              </ul>
            )
          ) : list.isError ? (
            <div className="flex flex-col gap-3 pt-2">
              <Notice tone="error" role="alert">
                <p>{LOAD_ERROR_MESSAGE}</p>
              </Notice>
              <button
                type="button"
                className={`${button.secondary} self-start`}
                disabled={list.isFetching}
                onClick={() => void list.refetch()}
              >
                Reintentar
              </button>
            </div>
          ) : (
            <LoadingShapes shapes={['h-14', 'h-14']} />
          )}
        </section>
      </section>

      {searchOpen && foods.data !== undefined && tableFoods !== undefined && (
        <FoodSearchSheet
          foods={foods.data}
          tableFoods={tableFoods}
          recents={recents}
          onPick={pick}
          onClose={closeSearch}
          fromToday
        />
      )}
    </>
  )
}

type SavedMealNoticeProps = { notice: SavedNotice; now: Date }

/**
 * The notice of a meal just saved (UX-59), under the date: in
 * amber if it was a correction whose corrected meal could not be deleted;
 * otherwise "Listo, guardada." and what was saved, and if it is not of
 * today, where it is in the history.
 */
function SavedMealNotice({ notice, now }: SavedMealNoticeProps) {
  if (deleteOfReplacedFailed(notice) && notice.replaced !== null) {
    return (
      <Notice tone="warning">
        <p role="status">{CORRECTION_DELETE_ERROR_MESSAGE}</p>
        <Link
          to={`/history/${notice.replaced}`}
          className={`${button.text} self-start`}
        >
          Ir a la comida anterior
        </Link>
      </Notice>
    )
  }
  const detail = savedMealDetail(notice.totalCarbsG, notice.appliedDoseUnits)
  const elsewhere = savedElsewhereText(notice, now)
  return (
    <Notice tone="success">
      <div role="status" className="flex flex-col gap-0.5">
        <p className="font-semibold">
          {savedMealTitle(notice.replaced !== null)}
        </p>
        {/* One line each (UX-59): the dose first, it is what was applied. */}
        <p className="text-sm">
          Te aplicaste{' '}
          <strong className="font-display font-bold whitespace-nowrap tabular-nums">
            {detail.applied}
          </strong>
        </p>
        <p className="font-display text-sm whitespace-nowrap tabular-nums">
          {detail.carbs}
        </p>
        {elsewhere !== null && <p>{elsewhere}</p>}
      </div>
      {elsewhere !== null && (
        <Link
          to={`/history/${notice.id}`}
          aria-label="Ver la comida en el historial"
          className={`${button.text} self-start`}
        >
          Ver
        </Link>
      )}
    </Notice>
  )
}
