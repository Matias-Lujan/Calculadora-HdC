import { ChevronRight, Syringe } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useSettings } from '../../../lib/settings.ts'
import { card, pageTitle } from '../../../components/styles.ts'
import { formatDose, unitsWord } from '../../../domain/dose/index.ts'
import {
  itemCarbsText,
  ratioText,
  savedDoseNoteLines,
  savedItemLines,
  savedItemQuantityText,
} from '../breakdown.ts'
import { formatMealDateTime, ofMealDateTime } from '../eatenAt.ts'
import {
  UNCOUNTED_CARBS_TEXT,
  appliedDoseParts,
  appliedDoseText,
  insulinName,
  recordName,
  type DetailBack,
} from '../history.ts'
import { useEntryInsulins } from '../queries.ts'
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
  // The brand of each insulin, if chosen (#174); while it loads, without it.
  const names = useSettings().data
  return (
    <article className="flex flex-col gap-4">
      {/* The date is the title; VoiceOver reads "Comida de hoy, 17:39"
          ("Insulina lenta de hoy, 13:05", "Comida sin conteo de hoy, 13:05"). */}
      <h1
        className={`${pageTitle} tabular-nums`}
        aria-label={`${recordName(meal.kind, meal.kind === 'insulin_only' ? meal.insulin_type : undefined, names)} ${ofMealDateTime(meal.eaten_at, now)}`}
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
                className={`flex size-6 shrink-0 items-center justify-center rounded-md border ${
                  meal.insulin_type === 'basal'
                    ? 'border-on-display bg-on-display text-display'
                    : 'border-on-display-soft text-on-display'
                }`}
              >
                <Syringe className="size-3.5" strokeWidth={2} />
              </span>
              {insulinName(meal.insulin_type, names)}
            </p>
            <DoseFigure units={meal.applied_dose_units} />
          </Summary>
          <MealGlucose meal={meal} />
        </>
      ) : (
        <>
          <Summary>
            <p className="font-display text-2xl font-semibold">
              {UNCOUNTED_CARBS_TEXT}
            </p>
            {/* The applied dose only in an old record: since M18 the
                insulin is its own record (UX-123). */}
            {meal.applied_dose_units !== null && (
              <DoseFigure units={meal.applied_dose_units} />
            )}
            <SummaryNote>No se calculó la dosis.</SummaryNote>
          </Summary>
          {meal.applied_dose_units === null && <EntryInsulins meal={meal} />}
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

      {/* The counted meal shows it inside its body, before its foods. */}
      {meal.kind !== 'counted' && <CopyMealSection meal={meal} />}
      <DeleteMealSection meal={meal} />
    </article>
  )
}

/** The dark summary of the detail, with the look of the dose display. */
function Summary({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 rounded-display border border-transparent bg-display p-4 text-on-display dark:border-line-raised">
      {children}
    </div>
  )
}

function SummaryNote({ children }: { children: string }) {
  return <p className="text-xs text-on-display-soft">{children}</p>
}

/**
 * What the calculation of a meal gave, when it has no applied dose (M18,
 * UX-123, UX-158): "Dosis calculada: **6,93** unidades" and, small, the
 * ratio saved.
 */
function CalculatedDose({ units, ratio }: { units: number; ratio: number }) {
  const dose = formatDose(units)
  return (
    <>
      <p className="text-base tabular-nums">
        Dosis calculada:{' '}
        <strong className="font-display text-2xl font-semibold">{dose}</strong>
        {` ${unitsWord(dose)}`}
      </p>
      <SummaryNote>{ratioText(ratio)}</SummaryNote>
    </>
  )
}

/**
 * The insulins saved in the same entry as the meal (M18, UX-123), under its
 * summary: one row each, "Anotada con esta comida: Insulina rápida · 7
 * unidades ›", which opens its detail; its link back says "‹ Comida de hoy,
 * 13:05". A piece of data, not an action: while it loads, or if the reading
 * fails, nothing shows. Only for a meal without a dose noted: one with it is
 * from before M18, and its insulins at the same time were noted apart.
 */
function EntryInsulins({
  meal,
}: {
  meal: Exclude<SavedMeal, { kind: 'insulin_only' }>
}) {
  const insulins = useEntryInsulins(meal.id, meal.eaten_at)
  const names = useSettings().data
  if (insulins.data === undefined || insulins.data.length === 0) return null
  const back: DetailBack = {
    back: 'meal',
    mealId: meal.id,
    eatenAt: meal.eaten_at,
    kind: meal.kind,
  }
  return (
    <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface">
      {insulins.data.map((insulin) => (
        <li key={insulin.id}>
          <Link
            to={`/history/${insulin.id}`}
            state={back}
            className="flex min-h-11 items-center gap-2 px-4 py-3"
          >
            <span className="flex-1">
              <span className="text-ink-soft">Anotada con esta comida: </span>
              <span className="font-semibold">
                {insulinName(insulin.insulin_type, names)} ·{' '}
                {appliedDoseText(insulin.applied_dose_units)}
              </span>
            </span>
            <ChevronRight
              aria-hidden="true"
              className="size-5 shrink-0 text-ink-soft"
            />
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** A dose without the first person, big: "**4** unidades" (#150). */
function DoseFigure({ units }: { units: number }) {
  const applied = appliedDoseParts(units)
  if (applied === null) return null
  return (
    <p className="text-base">
      <strong className="font-display text-4xl font-semibold tabular-nums">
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
          // Since M18 the insulin is its own record (UX-123): the meal says
          // what the calculation gave, and the ratio under it.
          <CalculatedDose
            units={meal.calculated_dose_units}
            ratio={meal.carb_ratio_g_per_unit}
          />
        ) : (
          // "Te aplicaste" and "unidades" in 17 px, the number in 36 px, on
          // the same baseline (UX-66).
          <p className="flex flex-wrap items-baseline gap-x-2 text-base">
            Te aplicaste
            <span className="whitespace-nowrap">
              <strong className="font-display text-4xl font-semibold tabular-nums">
                {applied.number}
              </strong>
              {` ${applied.word}`}
            </span>
          </p>
        )}
        {applied !== null && (
          <div className="flex flex-col text-xs text-on-display-soft tabular-nums">
            {savedDoseNoteLines(
              meal.calculated_dose_units,
              meal.carb_ratio_g_per_unit,
            ).map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        )}
      </Summary>
      {meal.applied_dose_units === null && <EntryInsulins meal={meal} />}

      <MealGlucose meal={meal} />

      <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface px-4">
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
