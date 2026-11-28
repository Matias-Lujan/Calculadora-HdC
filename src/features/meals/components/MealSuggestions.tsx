import { useId } from 'react'
import { button, card } from '../../../components/styles.ts'
import { itemCarbsText } from '../breakdown.ts'
import { formatMealMoment, ofMealMoment } from '../eatenAt.ts'
import { mealFoodsText } from '../history.ts'
import type { SuggestedMeals } from '../recentMeals.ts'
import type { RecentMeal } from '../types.ts'

type Props = {
  suggestions: SuggestedMeals
  now: Date
  onRepeat: (meal: RecentMeal) => void
}

/**
 * "A esta hora comiste" or "Tus últimas comidas" (spec §6.6, UX-09): a card
 * per meal in two lines (UX-65), "Ayer 08:30" with "45,5 g de HC" at its
 * right (under it when both do not fit) and, under them, "Yogur, Pan lactal" cut with "…" in one line, with
 * the carbs and names as they were saved, and "Repetir" at the right.
 */
export function MealSuggestions({ suggestions, now, onRepeat }: Props) {
  const titleId = useId()
  return (
    <section className="flex flex-col gap-2" aria-labelledby={titleId}>
      <h2 id={titleId} className="text-sm font-medium text-ink-soft">
        {suggestions.title}
      </h2>
      <ul className="flex flex-col gap-2">
        {suggestions.meals.map((meal) => {
          const moment = formatMealMoment(meal.eaten_at, now)
          return (
            <li
              key={meal.id}
              className={`flex items-center justify-between gap-3 ${card}`}
            >
              <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-sm">
                {/* The moment never splits: if it does not fit with the
                    carbs, the carbs go whole to a line of their own. */}
                <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="font-semibold whitespace-nowrap tabular-nums">
                    {moment}
                  </span>
                  <span className="shrink-0 whitespace-nowrap text-ink-soft tabular-nums">
                    {itemCarbsText(meal.total_carbs_g)}
                  </span>
                </p>
                <p className="truncate text-ink">{mealFoodsText(meal)}</p>
              </div>
              <button
                type="button"
                className={`${button.secondary} shrink-0`}
                aria-label={`Repetir la comida ${ofMealMoment(meal.eaten_at, now)}`}
                onClick={() => onRepeat(meal)}
              >
                Repetir
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
