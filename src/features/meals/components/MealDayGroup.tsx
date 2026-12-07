import { useId } from 'react'
import { DisclosureIcon } from '../../../components/DisclosureIcon.tsx'
import { enter } from '../../../components/styles.ts'
import { formatHistoryDayTitle } from '../eatenAt.ts'
import type { MealDay } from '../history.ts'
import { MealListItem } from './MealListItem.tsx'

type Props = {
  day: MealDay
  open: boolean
  onToggle: () => void
  /** The moment the current year is taken from. */
  now: Date
}

/**
 * A day of the history list (spec §6.7): a button with only the date and
 * the day of the week (#182), that unfolds its meals (the same pattern as
 * "Más opciones").
 */
export function MealDayGroup({ day, open, onToggle, now }: Props) {
  const id = useId()
  return (
    <div className="flex flex-col">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        className="flex min-h-14 items-center gap-2 py-2 text-left"
        onClick={onToggle}
      >
        <span className="text-ink-soft">
          <DisclosureIcon open={open} />
        </span>
        <span className="tabular-nums">
          {formatHistoryDayTitle(day.day, now)}
        </span>
      </button>
      {open && (
        <ul
          id={id}
          className={`flex flex-col divide-y divide-line pl-7 ${enter}`}
        >
          {day.meals.map((meal) => (
            <li key={meal.id}>
              <MealListItem meal={meal} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
