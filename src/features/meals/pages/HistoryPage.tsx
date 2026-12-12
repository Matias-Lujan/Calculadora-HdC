import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { LoadingShapes } from '../../../components/LoadingShapes.tsx'
import { Notice } from '../../../components/Notice.tsx'
import {
  button,
  group,
  groupRow,
  groupTitle,
  pageTitle,
  valueRow,
} from '../../../components/styles.ts'
import { LOAD_ERROR_MESSAGE } from '../../../lib/errors.ts'
import {
  groupDaysForHistory,
  groupMealsByDay,
  inEntryOrder,
} from '../history.ts'
import { useMealList } from '../queries.ts'

/**
 * The history (`/history`, spec §6.7): the days with something saved, most
 * recent first, in a white card per week or month (UX-189). Each day opens its own
 * screen.
 */
export function HistoryPage() {
  const list = useMealList()
  // What was saved together keeps its order (meal, rapid, basal) across
  // the pages: they are put in order once they are joined.
  const pages = list.data?.pages
  // "Esta semana", "Semana pasada" and the current year are the ones of
  // when the list was opened.
  const [now] = useState(() => new Date())
  const groups =
    pages === undefined
      ? undefined
      : groupDaysForHistory(
          groupMealsByDay(
            inEntryOrder(pages.flatMap((page) => page.meals)),
            list.hasNextPage,
          ).map((day) => day.day),
          now,
        )

  return (
    <section className="flex flex-col gap-4">
      <h1 className={pageTitle}>Historial</h1>

      {/* With data, the list stays even if a later refetch fails. */}
      {groups !== undefined ? (
        groups.length === 0 ? (
          <div className="flex flex-col items-center gap-1 py-12 text-center text-pretty text-ink-soft">
            <p>Todavía no anotaste nada.</p>
            <p>Lo que anotes en Hoy va a aparecer acá.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {groups.map((section, index) => (
              <section
                key={section.key}
                aria-labelledby={`group-${section.key}`}
                className="flex flex-col gap-2"
              >
                <h2 id={`group-${section.key}`} className={groupTitle}>
                  {section.title}
                </h2>
                <ul className={group}>
                  {section.days.map((day) => (
                    <li key={day.day}>
                      <Link
                        to={`/history/day/${day.day}`}
                        // "‹ Historial" of the day goes back (isFromHistoryList).
                        state={{ fromHistory: true }}
                        aria-label={day.label}
                        className={valueRow.row}
                      >
                        <span className={valueRow.label}>{day.weekday}</span>
                        <span className={`${valueRow.value} tabular-nums`}>
                          {day.date}
                        </span>
                        <ChevronRight
                          aria-hidden="true"
                          className={valueRow.chevron}
                        />
                      </Link>
                    </li>
                  ))}
                  {index === groups.length - 1 && list.hasNextPage && (
                    <li>
                      {/* Disabled while any read is running: a page asked
                          for during a refetch would use an offset about to
                          change. It is also the retry after a failure. */}
                      <button
                        type="button"
                        className={groupRow}
                        disabled={list.isFetching}
                        onClick={() => {
                          if (!list.isFetching) void list.fetchNextPage()
                        }}
                      >
                        {list.isFetchingNextPage
                          ? 'Cargando…'
                          : 'Ver días anteriores'}
                      </button>
                    </li>
                  )}
                </ul>
              </section>
            ))}
            {list.isFetchNextPageError && (
              <Notice tone="error" role="alert">
                <p>{LOAD_ERROR_MESSAGE}</p>
              </Notice>
            )}
          </div>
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
        // A group title and a card of six rows, the shape of the list.
        <LoadingShapes shapes={['mx-4 h-4 w-24', 'h-78']} />
      )}
    </section>
  )
}
