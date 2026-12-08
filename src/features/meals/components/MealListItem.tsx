import { Link } from 'react-router'
import { useSettings } from '../../../lib/settings.ts'
import { formatEatenTime } from '../eatenAt.ts'
import {
  appliedDoseParts,
  mealRowLabel,
  mealRowSubtitle,
  mealRowTitle,
} from '../history.ts'
import type { ListedMeal } from '../types.ts'

type Props = {
  meal: ListedMeal
  /** Extra classes for the row (the fade of a meal just saved, UX-59). */
  className?: string
}

/**
 * A record in a day of the history list (UX-11), in three columns: the time;
 * the names of its foods and, under them, its carbs and the calculated dose
 * (for the other kinds, #150: "Insulina" alone, or the description and
 * "Sin conteo"); and the applied dose, big, at the right (nothing without
 * one). VoiceOver reads
 * the whole row at once (mealRowLabel). The state tells the detail it was
 * opened from the list (isFromHistoryList).
 */
export function MealListItem({ meal, className = '' }: Props) {
  const applied = appliedDoseParts(meal.applied_dose_units)
  const subtitle = mealRowSubtitle(meal)
  // The brand of each insulin, if chosen (#193); while it loads, without it.
  const names = useSettings().data
  return (
    <Link
      to={`/history/${meal.id}`}
      state={{ fromHistory: true }}
      aria-label={mealRowLabel(meal, names)}
      className={`flex min-h-14 w-full items-start gap-3 py-3 ${className}`}
    >
      <span className="shrink-0 font-semibold tabular-nums">
        {formatEatenTime(meal.eaten_at)}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        {/* Many foods, or a long description: at most two lines, cut with "…". */}
        <span className="line-clamp-2 break-words">
          {mealRowTitle(meal, names)}
        </span>
        {subtitle !== null && (
          <span className="text-sm text-ink-soft tabular-nums">{subtitle}</span>
        )}
      </span>
      {/* Without an applied dose (a meal, whose insulin is its own record
          since M18, UX-123), the right column stays empty. */}
      {applied !== null && (
        <span className="flex shrink-0 flex-col items-end">
          <span className="font-display text-xl leading-6 font-semibold tabular-nums">
            {applied.number}
          </span>
          <span className="text-xs text-ink-soft">{applied.word}</span>
        </span>
      )}
    </Link>
  )
}
