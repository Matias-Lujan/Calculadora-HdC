import { Syringe } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { card, pageTitle } from '../../../components/styles.ts'
import {
  itemCarbsText,
  savedDoseNoteLines,
  savedItemLines,
  savedItemQuantityText,
} from '../breakdown.ts'
import { formatMealDateTime, ofMealDateTime } from '../eatenAt.ts'
import {
  NO_DOSE_TEXT,
  UNCOUNTED_CARBS_TEXT,
  appliedDoseParts,
  insulinName,
  recordName,
} from '../history.ts'
import type { SavedCountedMeal, SavedMeal } from '../types.ts'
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
 * from the current catalog: nothing is calculated again. Insulin alone and
 * a meal not counted (M17, #150) have their own summary, without the
 * calculation, and neither "Repetir" nor "Corregir"; a meal not counted
 * shows its description.
 */
export function MealDetail({ meal }: Props) {
  // "Hoy" and "Ayer" are relative to when the detail was opened.
  const [now] = useState(() => new Date())
  return (
    <article className="flex flex-col gap-4">
      {/* The date is the title; VoiceOver reads "Comida de hoy, 17:39"
          ("Insulina lenta de hoy, 13:05", "Comida sin conteo de hoy, 13:05"). */}
      <h1
        className={`${pageTitle} tabular-nums`}
        aria-label={`${recordName(meal.kind, meal.kind === 'insulin_only' ? meal.insulin_type : undefined)} ${ofMealDateTime(meal.eaten_at, now)}`}
      >
        {formatMealDateTime(meal.eaten_at, now)}
      </h1>

      {meal.kind === 'counted' ? (
        <CountedMealBody meal={meal} />
      ) : meal.kind === 'insulin_only' ? (
        <>
          <Summary>
            {/* Which insulin before how much (UX-108), with the mark of the
                chart, in the colors of the dark card. */}
            <p className="flex items-center gap-2 text-[15px] font-semibold text-on-display-soft">
              <span
                aria-hidden="true"
                className={`flex size-6 shrink-0 items-center justify-center rounded-full border-[1.5px] ${
                  meal.insulin_type === 'basal'
                    ? 'border-on-display bg-on-display text-display'
                    : 'border-on-display-soft text-on-display'
                }`}
              >
                <Syringe className="size-3.5" strokeWidth={2} />
              </span>
              {insulinName(meal.insulin_type)}
            </p>
            <DoseFigure units={meal.applied_dose_units} />
            <p className="text-[13px] text-on-display-soft">Sin comida.</p>
          </Summary>
          <MealGlucose meal={meal} />
        </>
      ) : (
        <>
          <Summary>
            <p className="font-display text-2xl font-semibold">
              {UNCOUNTED_CARBS_TEXT}
            </p>
            {meal.applied_dose_units === null ? (
              <p className="text-base">{NO_DOSE_TEXT}</p>
            ) : (
              <DoseFigure units={meal.applied_dose_units} />
            )}
            <SummaryNote>No se calculó la dosis.</SummaryNote>
          </Summary>
          {meal.notes !== null && (
            <section className={`${card} flex flex-col gap-1`}>
              <h2 className="font-semibold">Descripción</h2>
              {/* As typed: its line breaks kept, as text (never HTML). */}
              <p className="break-words whitespace-pre-line">{meal.notes}</p>
            </section>
          )}
          <MealGlucose meal={meal} />
        </>
      )}

      <DeleteMealSection meal={meal} />
    </article>
  )
}

/** The dark summary of the detail, with the look of the dose display. */
function Summary({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 rounded-display border border-transparent bg-display p-4 text-on-display shadow-level-2 dark:border-accent">
      {children}
    </div>
  )
}

function SummaryNote({ children }: { children: string }) {
  return <p className="text-xs text-on-display-soft">{children}</p>
}

/** A dose without the first person, big: "**4** unidades" (#150). */
function DoseFigure({ units }: { units: number }) {
  const applied = appliedDoseParts(units)
  if (applied === null) return null
  return (
    <p className="text-base">
      <strong className="font-display text-4xl font-bold tabular-nums">
        {applied.number}
      </strong>
      {` ${applied.word}`}
    </p>
  )
}

/**
 * A counted meal: the carbs, the applied dose, and the calculated dose and
 * the ratio, small; its glucose; its foods, and "Repetir" and "Corregir".
 */
function CountedMealBody({ meal }: { meal: SavedCountedMeal }) {
  const applied = appliedDoseParts(meal.applied_dose_units)
  return (
    <>
      <Summary>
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
      </Summary>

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
    </>
  )
}
