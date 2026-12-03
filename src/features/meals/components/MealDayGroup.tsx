import { Fragment, useId } from 'react'
import { DisclosureIcon } from '../../../components/DisclosureIcon.tsx'
import { enter } from '../../../components/styles.ts'
import { formatDayTitle } from '../eatenAt.ts'
import {
  DAY_SUMMARY_SEPARATOR,
  daySummaryText,
  type MealDay,
} from '../history.ts'
import { MealListItem } from './MealListItem.tsx'

type Props = {
  day: MealDay
  open: boolean
  onToggle: () => void
  /** The moment "Hoy" and "Ayer" are relative to. */
  now: Date
}

/**
 * A day of the history list (spec §6.7): a button with the day, how many
 * meals and the carbs of the day, that unfolds its meals (the same pattern
 * as "Más opciones"). A day the next page can still add meals to shows
 * only its name.
 */
export function MealDayGroup({ day, open, onToggle, now }: Props) {
  const id = useId()
  const summary = daySummaryText(day)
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
        <span className="flex flex-col">
          <span className="font-semibold">{formatDayTitle(day.day, now)}</span>
          {summary !== null && (
            // Each part never breaks ("2 solo insulina"): if it does not
            // fit, it goes whole to the next line, with its "·" (UX-110).
            <span className="text-sm text-ink-soft tabular-nums">
              {summary.split(DAY_SUMMARY_SEPARATOR).map((part, index) => (
                <Fragment key={part}>
                  {index > 0 && ' · '}
                  <span className="whitespace-nowrap">{part}</span>
                </Fragment>
              ))}
            </span>
          )}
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
