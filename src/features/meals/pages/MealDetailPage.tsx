import { ChevronLeft } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { LoadingShapes } from '../../../components/LoadingShapes.tsx'
import { Notice } from '../../../components/Notice.tsx'
import { backLink, button } from '../../../components/styles.ts'
import { LOAD_ERROR_MESSAGE } from '../../../lib/errors.ts'

import { MealDetail } from '../components/MealDetail.tsx'
import { ofMealDateTime } from '../eatenAt.ts'
import {
  detailBackFromState,
  isFromHistoryList,
  isPlainLeftClick,
  recordName,
  type DetailBack,
} from '../history.ts'
import { useEntry } from '../queries.ts'
import type { SavedMeal } from '../types.ts'

/**
 * Everything noted at the time of a saved record (`/history/:mealId`, spec
 * §6.7, UX-188): the same detail from any of its records. A record opened
 * from a mark of the chart of another meal (UX-56) is a new entry of the
 * same route: keyed by the entry, each one starts from scratch (its
 * "back", its time for "Hoy" and its confirmations).
 */
export function MealDetailPage() {
  const { key } = useLocation()
  return <MealDetailScreen key={key} />
}

/** The link back: its path and its text. */
function backTarget(
  back: DetailBack | null,
  now: Date,
): { to: string; label: string } {
  if (back?.back === 'glucose') return { to: '/glucose', label: 'Hoy' }
  if (back?.back === 'meal') {
    return {
      to: `/history/${back.mealId}`,
      label: `${recordName(back.kind ?? 'counted')} ${ofMealDateTime(back.eatenAt, now)}`,
    }
  }
  return { to: '/history', label: 'Historial' }
}

/** "Editar comida", "Editar insulina", "Editar comida sin conteo" (UX-181). */
function editLabel(record: SavedMeal): string {
  return `Editar ${recordName(record.kind).toLowerCase()}`
}

function MealDetailScreen() {
  const { mealId = '' } = useParams()
  const entry = useEntry(mealId)
  const navigate = useNavigate()
  const state: unknown = useLocation().state
  const back = detailBackFromState(state)
  // Opened from the list or from a mark of a glucose chart
  // (UX-57), the link goes back in the browser history.
  const goesBack = isFromHistoryList(state) || back !== null
  const [now] = useState(() => new Date())
  const target = backTarget(back, now)
  // React-router applies the POP inside startTransition: until the list is
  // drawn, this page stays mounted with goesBack, and a second tap would go
  // back two entries (to another tab of the app, or out of the site).
  const wentBack = useRef(false)
  const record = entry.data?.record ?? null

  // "Editar" (UX-181, UX-182) opens the sheet "Editar" over this detail,
  // always from the saved entry (`editStart`), with the way back of the
  // detail, so the tab marked does not change. What is being entered in
  // "Anotar" is not touched.
  function edit() {
    void navigate(`/history/${mealId}/edit`, {
      state: { editStart: true, ...back },
    })
  }

  return (
    <section className="flex flex-col gap-4">
      {/* Opened from the list, "← Historial" goes back in the browser
          history, so ScrollRestoration puts the list where it was (the
          installed app has no back button); opened from a mark of a glucose
          chart, "‹ Glucosa" or "‹ Comida de hoy, 13:05" too (UX-57).
          Otherwise (from "Ver" after saving, a "Ir a la comida anterior", a
          typed URL or a reopened app), or with a modifier key or another
          button (a new tab), the link acts as usual and opens its screen at
          the top. */}
      <div className="flex items-center justify-between gap-3">
        <Link
          to={target.to}
          onClick={(event) => {
            if (!goesBack || !isPlainLeftClick(event)) return
            event.preventDefault()
            if (wentBack.current) return
            wentBack.current = true
            void navigate(-1)
          }}
          className={backLink}
        >
          <ChevronLeft aria-hidden="true" className="shrink-0" />
          {target.label}
        </Link>
        {/* "Editar", up and to the right, like Calendar or Contacts (UX-181). */}
        {record !== null && (
          <button
            type="button"
            aria-label={editLabel(record)}
            className={`${button.text} min-h-11 shrink-0 font-semibold`}
            onClick={edit}
          >
            Editar
          </button>
        )}
      </div>

      {entry.data === null ? (
        <div className="flex flex-col gap-3">
          <p>No encontramos esta comida.</p>
          <Link to="/history" className={`${button.secondary} self-start`}>
            Ir al historial
          </Link>
        </div>
      ) : entry.data !== undefined ? (
        <MealDetail entry={entry.data} />
      ) : entry.isError ? (
        <div className="flex flex-col gap-3">
          <Notice tone="error" role="alert">
            <p>{LOAD_ERROR_MESSAGE}</p>
          </Notice>
          <button
            type="button"
            className={`${button.secondary} self-start`}
            disabled={entry.isFetching}
            onClick={() => void entry.refetch()}
          >
            Reintentar
          </button>
        </div>
      ) : (
        // The summary and the foods of the meal.
        <LoadingShapes shapes={['h-9 w-2/3', 'h-28', 'h-20', 'h-20']} />
      )}
    </section>
  )
}
