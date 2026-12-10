import { Syringe } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useSettings } from '../../../lib/settings.ts'
import { savedInsulinName, type InsulinNames } from '../../../lib/insulins.ts'
import {
  basalCircle,
  card,
  cardTitle,
  markCircle,
  pageTitle,
} from '../../../components/styles.ts'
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
  recordName,
} from '../history.ts'
import type { SavedCountedMeal, SavedEntry, SavedMeal } from '../types.ts'
import { CalculationButton } from './CalculationDetails.tsx'
import { DeleteEntrySection } from './DeleteEntrySection.tsx'
import { MealGlucose } from './MealGlucose.tsx'

type Props = {
  entry: SavedEntry
}

type InsulinRecord = Extract<SavedMeal, { kind: 'insulin_only' }>
type MealRecord = Exclude<SavedMeal, { kind: 'insulin_only' }>

function isInsulin(record: SavedMeal): record is InsulinRecord {
  return record.kind === 'insulin_only'
}

function isMeal(record: SavedMeal): record is MealRecord {
  return record.kind !== 'insulin_only'
}

/**
 * Everything noted at the same time (spec §6.7, UX-188), the same detail
 * from any of its records: titled with its date and time ("Hoy, 17:39",
 * UX-66); for the meal, a summary with the look of the dose display (the
 * carbs, the applied dose of an old meal, and the calculated dose and the
 * ratio, small) and "Comida", with each food, how much was eaten and its
 * carbs in sight, which open its calculation in a bubble (UX-60), or "Sin
 * conteo" and its description; then "Insulina", a row per insulin; then
 * its glucose before and after (UX-56), and "Borrar". No row leads
 * anywhere else. Everything comes from the values saved in the records,
 * not from the current catalog: nothing is calculated again.
 */
export function MealDetail({ entry }: Props) {
  // "Hoy" and "Ayer" are relative to when the detail was opened.
  const [now] = useState(() => new Date())
  // The brand of each insulin, if chosen (#193); while it loads, without it.
  const names = useSettings().data
  const meals = entry.records.filter(isMeal)
  const insulins = entry.records.filter(isInsulin)
  // The chart and the title follow the meal; without one, the insulin.
  const main: SavedMeal = meals[0] ?? entry.record
  const [onlyInsulin] = insulins
  const titleName =
    meals[0] !== undefined
      ? recordName(meals[0].kind)
      : insulins.length === 1 && onlyInsulin !== undefined
        ? recordName('insulin_only', onlyInsulin.insulin_type, names)
        : recordName('insulin_only')
  return (
    <article className="flex flex-col gap-4">
      {/* The date is the title; VoiceOver reads "Comida de hoy, 17:39"
          ("Insulina lenta de hoy, 13:05", "Comida sin conteo de hoy, 13:05"). */}
      <h1
        className={`${pageTitle} tabular-nums`}
        aria-label={`${titleName} ${ofMealDateTime(main.eaten_at, now)}`}
      >
        {formatMealDateTime(main.eaten_at, now)}
      </h1>

      {meals.map((meal) =>
        meal.kind === 'counted' ? (
          <CountedMealBody key={meal.id} meal={meal} />
        ) : (
          <UncountedMealBody key={meal.id} meal={meal} />
        ),
      )}

      {insulins.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className={cardTitle}>Insulina</h2>
          <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface px-4">
            {insulins.map((insulin) => (
              <li
                key={insulin.id}
                className="flex min-h-11 items-center gap-2.5 py-3"
              >
                <span
                  aria-hidden="true"
                  className={
                    insulin.insulin_type === 'basal' ? basalCircle : markCircle
                  }
                >
                  <Syringe className="size-4" strokeWidth={2} />
                </span>
                <span className="font-semibold">
                  {insulinRowName(insulin.insulin_type, names)} ·{' '}
                  {appliedDoseText(insulin.applied_dose_units)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <MealGlucose meal={main} />
      <DeleteEntrySection records={entry.records} />
    </article>
  )
}

/**
 * The name of a row of "Insulina": the one chosen for it (#193), or
 * "Rápida" or "Lenta", as in the sheet "Anotar".
 */
function insulinRowName(
  type: InsulinRecord['insulin_type'],
  names: InsulinNames | undefined,
): string {
  const saved = names === undefined ? null : savedInsulinName(type, names)
  return saved ?? (type === 'basal' ? 'Lenta' : 'Rápida')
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
 * UX-123, UX-178): "Dosis calculada: **6,93** unidades" and, small, the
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

/** "Comida", the title of the part of the meal (UX-188). */
function MealSection({ children }: { children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className={cardTitle}>Comida</h2>
      {children}
    </section>
  )
}

/**
 * A meal not counted (M17, #150): "Sin conteo" in the summary, the applied
 * dose of an old one, and "Comida" with its description, if it has one.
 */
function UncountedMealBody({
  meal,
}: {
  meal: Extract<SavedMeal, { kind: 'unknown_carbs' }>
}) {
  return (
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
      {/* "Sin conteo" is already in the summary: the card only has the
          description, and without one there is no card (UX review 12). */}
      {meal.notes !== null && (
        <MealSection>
          <div className={card}>
            {/* As typed: its line breaks kept, as text (never HTML). */}
            <p className="break-words whitespace-pre-line">{meal.notes}</p>
          </div>
        </MealSection>
      )}
    </>
  )
}

/**
 * A counted meal: the carbs, the applied dose of an old meal, and the
 * calculated dose and the ratio, small; and "Comida", with its foods.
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
              {` ${applied.word}`}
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

      <MealSection>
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
                  chevron={false}
                />
              </div>
            </li>
          ))}
        </ul>
      </MealSection>
    </>
  )
}
