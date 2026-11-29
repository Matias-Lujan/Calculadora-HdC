import { useState } from 'react'
import { pageTitle } from '../../../components/styles.ts'
import {
  itemCarbsText,
  savedDoseNoteLines,
  savedItemLines,
  savedItemQuantityText,
} from '../breakdown.ts'
import { formatMealDateTime, ofMealDateTime } from '../eatenAt.ts'
import { appliedDoseParts } from '../history.ts'
import type { SavedMeal } from '../types.ts'
import { CalculationButton } from './CalculationDetails.tsx'
import { CopyMealSection } from './CopyMealSection.tsx'
import { DeleteMealSection } from './DeleteMealSection.tsx'
import { MealGlucose } from './MealGlucose.tsx'

type Props = {
  meal: SavedMeal
}

/**
 * A saved meal (spec §6.7, UX-12), titled with its date and time ("Hoy,
 * 17:39", UX-66): first a summary with the look of the dose
 * display (the carbs, the applied dose, and the calculated dose and the
 * ratio, small), then its glucose before and after (UX-56), then each food
 * with how much was eaten and its carbs in sight, which open its
 * calculation in a bubble (UX-60), and at the end
 * the actions. Everything comes from the values saved in the record, not
 * from the current catalog: nothing is calculated again.
 */
export function MealDetail({ meal }: Props) {
  // "Hoy" and "Ayer" are relative to when the detail was opened.
  const [now] = useState(() => new Date())
  const applied = appliedDoseParts(meal.applied_dose_units)
  return (
    <article className="flex flex-col gap-4">
      {/* The date is the title; VoiceOver reads "Comida de hoy, 17:39". */}
      <h1
        className={`${pageTitle} tabular-nums`}
        aria-label={`Comida ${ofMealDateTime(meal.eaten_at, now)}`}
      >
        {formatMealDateTime(meal.eaten_at, now)}
      </h1>

      <div className="flex flex-col gap-2 rounded-display border border-transparent bg-display p-4 text-on-display shadow-level-2 dark:border-accent">
        <p className="font-display text-2xl font-semibold tabular-nums">
          {itemCarbsText(meal.total_carbs_g)}
        </p>
        {applied === null ? (
          <p className="text-base">No anotaste cuánto te aplicaste.</p>
        ) : (
          // "Te aplicaste" and "unidades" in 17 px, the number in 36 px, on
          // the same baseline (UX-66).
          <p className="flex flex-wrap items-baseline gap-x-2 text-base">
            Te aplicaste
            <span className="whitespace-nowrap">
              <strong className="font-display text-4xl font-bold tabular-nums">
                {applied.number}
              </strong>
              {` ${applied.word}`}
            </span>
          </p>
        )}
        <div className="flex flex-col text-xs text-on-display-soft tabular-nums">
          {savedDoseNoteLines(
            meal.calculated_dose_units,
            meal.carb_ratio_g_per_unit,
          ).map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      </div>

      <MealGlucose meal={meal} />

      <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface px-4 shadow-level-1">
        {meal.meal_items.map((item) => (
          <li key={item.position} className="flex flex-col py-3">
            <span className="font-semibold">{item.food_name}</span>
            {item.food_brand !== null && (
              <span className="text-sm text-ink-soft">{item.food_brand}</span>
            )}
            <div className="flex flex-wrap items-center justify-between gap-x-3">
              <span className="tabular-nums">
                {savedItemQuantityText(item)}
              </span>
              <CalculationButton
                label={itemCarbsText(item.carbs_g)}
                foodName={item.food_name}
                lines={savedItemLines(item)}
                className="ml-auto font-display font-semibold"
              />
            </div>
          </li>
        ))}
      </ul>

      <CopyMealSection meal={meal} />

      <DeleteMealSection meal={meal} />
    </article>
  )
}
