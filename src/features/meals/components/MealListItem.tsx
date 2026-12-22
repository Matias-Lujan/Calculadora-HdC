import { Link } from 'react-router'
import { figure } from '../../../components/styles.ts'
import { useSettings } from '../../../lib/settings.ts'
import {
  appliedDoseParts,
  dayRowUnits,
  mealRowLabel,
  mealRowTimeLine,
  mealRowTitle,
  type DayRow,
  type DetailBack,
} from '../history.ts'

type Props = {
  /** The record, and the rapid joined to it (UX-195, dayRows). */
  row: DayRow
  /** The screen it is shown in: the detail goes back to it (UX-190). */
  back: DetailBack
}

/**
 * A row of the screen of a day of the history (UX-191, UX-195), in two
 * columns: at the left, what it was (the foods, the description of a meal
 * not counted or the type of the insulin, at most two lines) and, under it
 * in gray, the time and the carbs ("16:40 · 99 g de HC") or the brand of the
 * insulin ("22:00 · Lantus", #243); at the right, its
 * only number of insulin (the rapid saved with the meal, the insulin alone,
 * or the applied dose of a meal from before M18), with "unidades" after it
 * on the same line (UX-248); nothing without one. With large letter, if the
 * number does not fit next to the names, it goes down whole to its own
 * line, still on the right. VoiceOver reads the whole row at once
 * (mealRowLabel). It opens the detail of the record (of the meal, when the rapid is joined
 * to it), whose state tells the screen it was opened from, to go back to it.
 */
export function MealListItem({ row, back }: Props) {
  const { meal, rapid } = row
  const applied = appliedDoseParts(dayRowUnits(row))
  // The brand of each insulin, if chosen (#243); while it loads, without it.
  const names = useSettings().data
  return (
    <Link
      to={`/history/${meal.id}`}
      state={back}
      aria-label={mealRowLabel(meal, names, rapid)}
      className="flex min-h-16 w-full flex-wrap items-center gap-x-4 gap-y-1 py-3.5"
    >
      {/* At least 8 rem for the names before the number goes down. */}
      <span className="flex min-w-0 grow basis-32 flex-col gap-0.5">
        {/* Many foods, or a long description: at most two lines, cut with "…". */}
        <span className="line-clamp-2 break-words">{mealRowTitle(meal)}</span>
        <span className="text-sm text-ink-soft tabular-nums">
          {mealRowTimeLine(meal, names)}
        </span>
      </span>
      {applied !== null && (
        <span className="ml-auto whitespace-nowrap">
          <span className={figure.row.number}>{applied.number}</span>{' '}
          <span className={figure.row.word}>{applied.word}</span>
        </span>
      )}
    </Link>
  )
}
