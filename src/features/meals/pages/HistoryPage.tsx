import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { LoadingShapes } from '../../../components/LoadingShapes.tsx'
import { Notice } from '../../../components/Notice.tsx'
import { button, pageTitle } from '../../../components/styles.ts'
import { LOAD_ERROR_MESSAGE } from '../../../lib/errors.ts'
import { MealDayGroup } from '../components/MealDayGroup.tsx'
import { todayAndYesterday } from '../eatenAt.ts'
import {
  groupMealsByDay,
  inEntryOrder,
  openDaysFromState,
  toggledDays,
} from '../history.ts'
import { useMealList } from '../queries.ts'

/**
 * The history (`/history`, spec §6.7): saved meals, most recent first,
 * grouped by day, with "Hoy" and "Ayer" open at first.
 */
export function HistoryPage() {
  const list = useMealList()
  // What was saved together keeps its order (meal, rapid, basal) across
  // the pages: they are put in order once they are joined.
  const pages = list.data?.pages
  const meals =
    pages === undefined
      ? undefined
      : inEntryOrder(pages.flatMap((page) => page.meals))
  const days =
    meals === undefined ? undefined : groupMealsByDay(meals, list.hasNextPage)
  const location = useLocation()
  const navigate = useNavigate()
  // "Hoy" and "Ayer" are relative to when the list was opened.
  const [now] = useState(() => new Date())
  // The open days live in the state of this entry of the browser history:
  // going back from a meal finds them as they were, so the scroll restored
  // by ScrollRestoration lands where it was. From the bar, "Hoy" and "Ayer"
  // open (UX-11).
  const openDays = openDaysFromState(location.state, todayAndYesterday(now))

  function toggle(day: string) {
    void navigate(location.pathname, {
      replace: true,
      state: { openDays: toggledDays(openDays, day) },
      // A new entry would otherwise open at the top.
      preventScrollReset: true,
    })
  }

  return (
    <section className="flex flex-col gap-4">
      <h1 className={pageTitle}>Historial</h1>

      {/* With data, the list stays even if a later refetch fails. */}
      {days !== undefined ? (
        days.length === 0 ? (
          <p>
            Acá van a aparecer tus comidas. La primera se carga desde Comida.
          </p>
        ) : (
          <>
            <ul className="flex flex-col divide-y divide-line">
              {days.map((day) => (
                <li key={day.day}>
                  <MealDayGroup
                    day={day}
                    open={openDays.includes(day.day)}
                    onToggle={() => toggle(day.day)}
                    now={now}
                  />
                </li>
              ))}
            </ul>
            {list.hasNextPage && (
              <div className="flex flex-col gap-3">
                {/* Disabled while any read is running: a page asked for
                    during a refetch would use an offset about to change. */}
                <button
                  type="button"
                  className={button.secondary}
                  disabled={list.isFetching}
                  onClick={() => {
                    if (!list.isFetching) void list.fetchNextPage()
                  }}
                >
                  {list.isFetchingNextPage ? 'Cargando…' : 'Ver más'}
                </button>
                {/* The retry is "Ver más" again. */}
                {list.isFetchNextPageError && (
                  <Notice tone="error" role="alert">
                    <p>{LOAD_ERROR_MESSAGE}</p>
                  </Notice>
                )}
              </div>
            )}
          </>
        )
      ) : list.isError ? (
        <div className="flex flex-col gap-3">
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
        // The days of the list.
        <LoadingShapes shapes={['h-14', 'h-14', 'h-14']} />
      )}
    </section>
  )
}
