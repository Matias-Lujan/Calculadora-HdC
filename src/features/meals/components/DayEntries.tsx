import { LoadingShapes } from '../../../components/LoadingShapes.tsx'
import { Notice } from '../../../components/Notice.tsx'
import { button } from '../../../components/styles.ts'
import { LOAD_ERROR_MESSAGE } from '../../../lib/errors.ts'
import { dayRows, type DetailBack } from '../history.ts'
import { useDayMeals } from '../queries.ts'
import { MealListItem } from './MealListItem.tsx'

type Props = {
  /** The day of Buenos Aires, "YYYY-MM-DD", already validated (dayRange). */
  day: string
  /** Where the detail of each row goes back to. */
  back: DetailBack
  /** What the card says without anything noted that day. */
  emptyText: string
}

/**
 * What was noted in a day, most recent first, in a white card (spec §6.7,
 * UX-190), with its loading, its error and its empty card (UX-238). It reads
 * the day itself, so nothing is asked for until it is shown.
 */
export function DayEntries({ day, back, emptyText }: Props) {
  const meals = useDayMeals(day)

  if (meals.data !== undefined) {
    return meals.data.length === 0 ? (
      <p className="flex min-h-19 items-center rounded-card border border-line bg-surface px-4 py-3.5 text-ink-soft">
        {emptyText}
      </p>
    ) : (
      <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface px-4">
        {dayRows(meals.data).map((row) => (
          <li key={row.meal.id}>
            <MealListItem row={row} back={back} />
          </li>
        ))}
      </ul>
    )
  }

  if (meals.isError) {
    return (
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
    )
  }

  // A card of three rows.
  return <LoadingShapes shapes={['h-52']} />
}
