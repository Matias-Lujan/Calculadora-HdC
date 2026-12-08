import { ChevronRight, Syringe, Utensils } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Bubble } from '../../../../components/Bubble.tsx'
import {
  basalCircle,
  markCircle,
  press,
} from '../../../../components/styles.ts'
import { mealGroupLabel, mealMarkLabel, mealMarkText } from '../../glucose.ts'
import type { DetailBack } from '../../history.ts'
import type { LaneMeal } from './chartLayout.ts'

type LaneMarkProps = {
  /** Its center across, in px of the chart. */
  x: number
  /** Its meals, oldest first: one, or several close together. */
  meals: readonly LaneMeal[]
  currentMealId: string | undefined
  markState: DetailBack
  /** Under the bubble of a picked reading: not seen while it shows. */
  hidden: boolean
}

// The 44 × 44 tap area of a mark, centered on its place across (UX-57).
const markArea =
  'absolute top-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-accent'

type MarkKind = 'meal' | 'insulin' | 'basal'

const markKind = (meal: LaneMeal): MarkKind =>
  meal.kind !== 'insulin_only' ? 'meal' : meal.basal ? 'basal' : 'insulin'

/** The icon of one meal: the syringe for insulin alone (M17), as on Hoy. */
function markIcon(meal: LaneMeal, className = '') {
  const kind = markKind(meal)
  const Icon = kind === 'meal' ? Utensils : Syringe
  return (
    <span
      className={`${kind === 'basal' ? basalCircle : markCircle} ${className}`}
    >
      <Icon aria-hidden="true" className="size-4" strokeWidth={2} />
    </span>
  )
}

/**
 * Several meals close together: the icon of each kind there, overlapped
 * like a stack, so it says what happened at a glance. With only one kind,
 * two of its icon, so it still reads as more than one.
 */
function groupIcons(meals: readonly LaneMeal[]) {
  const firstOfKind = new Map<MarkKind, LaneMeal>()
  for (const meal of meals) {
    if (!firstOfKind.has(markKind(meal))) firstOfKind.set(markKind(meal), meal)
  }
  const shown = [...firstOfKind.values()]
  if (shown.length === 1) shown.push(...shown)
  return shown.map((meal, i) => (
    <span key={i}>{markIcon(meal, i > 0 ? '-ml-3' : '')}</span>
  ))
}

/**
 * A mark of the lane of meals (UX-57): the fork and knife in a circle,
 * the syringe for insulin alone (filled for a basal one, M18); several
 * meals close together, the icons of what they were, stacked. A tap opens a
 * bubble (#111) with a row for each meal, which opens it: also with one
 * meal, so it says what it was before leaving the chart. The mark of the
 * meal of the detail opens nothing (UX-56).
 */
export function LaneMark({
  x,
  meals,
  currentMealId,
  markState,
  hidden,
}: LaneMarkProps) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const seen = hidden ? 'pointer-events-none opacity-0' : ''
  const [only] = meals
  if (only === undefined) return null

  const icon = markIcon(only)
  // The meal already open: only the mark, nothing to open.
  if (meals.length === 1 && only.id === currentMealId) {
    return (
      <span
        aria-hidden="true"
        className={`${markArea} ${seen}`}
        style={{ left: x }}
      >
        {icon}
      </span>
    )
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={
          meals.length === 1
            ? mealMarkLabel(only.time, only.name, only.kind)
            : mealGroupLabel(meals.map((meal) => meal.time))
        }
        aria-expanded={open}
        aria-controls={id}
        popoverTarget={id}
        className={`${markArea} ${press} ${seen}`}
        style={{ left: x }}
      >
        {meals.length === 1 ? (
          icon
        ) : (
          <span className="flex">{groupIcons(meals)}</span>
        )}
      </button>
      <Bubble
        id={id}
        anchorRef={buttonRef}
        open={open}
        onOpenChange={setOpen}
        className="py-1 text-sm text-ink"
      >
        <ul className="flex flex-col">
          {meals.map((meal) => {
            const text = mealMarkText(meal.time, meal.name)
            return (
              <li key={meal.id}>
                {meal.id === currentMealId ? (
                  // The meal already open: its row, without a link.
                  <span className="flex min-h-11 items-center px-3 text-ink-soft tabular-nums">
                    <span className="truncate">{text}</span>
                  </span>
                ) : (
                  <Link
                    to={`/history/${meal.id}`}
                    state={markState}
                    className="flex min-h-11 items-center gap-2 px-3 tabular-nums active:bg-sunken"
                  >
                    <span className="min-w-0 flex-1 truncate">{text}</span>
                    <ChevronRight
                      aria-hidden="true"
                      className="size-4 shrink-0 text-ink-soft"
                    />
                  </Link>
                )}
              </li>
            )
          })}
        </ul>
      </Bubble>
    </>
  )
}
