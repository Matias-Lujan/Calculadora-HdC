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
import { isMixedMark, type LaneMeal } from './chartLayout.ts'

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

// The tap area of a mark, centered on its place across (UX-57): 44 × 44,
// or as wide as the mark of meals with insulin (48 px, UX-158).
const markArea =
  'absolute top-1/2 flex h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-accent'

/**
 * The icon of a mark (UX-158): the fork and knife for meals, the syringe
 * for insulin alone (M17), as on Hoy, filled when all of it is basal (M18).
 * Meals with insulin: both, in one wider frame, the syringe not filled.
 */
function markIcon(meals: readonly LaneMeal[]) {
  if (isMixedMark(meals)) {
    return (
      <span className="flex h-7 w-12 shrink-0 items-center justify-center gap-1 rounded-md border border-accent bg-surface text-accent">
        <Utensils aria-hidden="true" className="size-4" strokeWidth={2} />
        <Syringe aria-hidden="true" className="size-4" strokeWidth={2} />
      </span>
    )
  }
  const insulin = meals.every((meal) => meal.kind === 'insulin_only')
  const basal = insulin && meals.every((meal) => meal.basal)
  const Icon = insulin ? Syringe : Utensils
  return (
    <span className={basal ? basalCircle : markCircle}>
      <Icon aria-hidden="true" className="size-4" strokeWidth={2} />
    </span>
  )
}

/**
 * A mark of the lane of meals (UX-57): the fork and knife in a circle,
 * the syringe for insulin alone (filled for a basal one, M18); several
 * close together, one mark of what they were (UX-158). A tap opens a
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

  const icon = markIcon(meals)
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
            : mealGroupLabel(meals)
        }
        aria-expanded={open}
        aria-controls={id}
        popoverTarget={id}
        className={`${markArea} ${press} ${seen}`}
        style={{ left: x }}
      >
        {icon}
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
