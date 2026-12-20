import { ChevronLeft } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { LoadingShapes } from '../../../components/LoadingShapes.tsx'
import { Notice } from '../../../components/Notice.tsx'
import { backLink, button, pageTitle } from '../../../components/styles.ts'
import { LOAD_ERROR_MESSAGE } from '../../../lib/errors.ts'
import { MealListItem } from '../components/MealListItem.tsx'
import { dayRange, dayTitleParts } from '../eatenAt.ts'
import {
  dayRows,
  isFromHistoryList,
  isPlainLeftClick,
  type DayBack,
} from '../history.ts'
import { useDayMeals } from '../queries.ts'

/**
 * A day of the history (`/history/day/:day`, spec §6.7, UX-190): its title
 * ("Ayer 19/12", "Viernes 18/12", UX-243) and what was noted that day, most
 * recent first, in a white card. Each row opens its detail, which goes back
 * here. Keyed by the entry of the browser history, like the detail.
 */
export function DayPage() {
  const { key } = useLocation()
  return <DayScreen key={key} />
}

function DayScreen() {
  const { day = '' } = useParams()
  const state: unknown = useLocation().state
  const navigate = useNavigate()
  const meals = useDayMeals(day)
  const valid = dayRange(day) !== null
  // "Hoy", "Ayer" and the current year are those of when the day was opened.
  const [now] = useState(() => new Date())
  const title = dayTitleParts(day, now)
  // Opened from the list, "‹ Historial" goes back in the browser history,
  // so the list recovers its scroll; only once, as in the detail.
  const fromList = isFromHistoryList(state)
  const wentBack = useRef(false)
  const dayBack: DayBack = { back: 'day', fromDay: day, fromList }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center">
        <Link
          to="/history"
          onClick={(event) => {
            if (!fromList || !isPlainLeftClick(event)) return
            event.preventDefault()
            if (wentBack.current) return
            wentBack.current = true
            void navigate(-1)
          }}
          className={backLink}
        >
          <ChevronLeft aria-hidden="true" className="shrink-0" />
          Historial
        </Link>
      </div>

      {!valid ? (
        <p>No encontramos este día.</p>
      ) : (
        <>
          {/* The name as in its row of the list, and the date in gray. */}
          <h1 className={pageTitle}>
            {title.name}{' '}
            <span className="font-normal whitespace-nowrap text-ink-soft">
              {title.date}
            </span>
          </h1>
          {meals.data !== undefined ? (
            meals.data.length === 0 ? (
              <p className="text-ink-soft">No hay nada anotado este día.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface px-4">
                {dayRows(meals.data).map((row) => (
                  <li key={row.meal.id}>
                    <MealListItem row={row} dayBack={dayBack} />
                  </li>
                ))}
              </ul>
            )
          ) : meals.isError ? (
            <div className="flex flex-col gap-3">
              <Notice tone="error" role="alert">
                <p>{LOAD_ERROR_MESSAGE}</p>
              </Notice>
              <button
                type="button"
                className={`${button.secondary} self-start`}
                disabled={meals.isFetching}
                onClick={() => void meals.refetch()}
              >
                Reintentar
              </button>
            </div>
          ) : (
            // A card of three rows.
            <LoadingShapes shapes={['h-52']} />
          )}
        </>
      )}
    </section>
  )
}
