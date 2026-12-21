import { Syringe } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { DoseDisplay } from '../../../components/DoseDisplay.tsx'
import { useSettings } from '../../../lib/settings.ts'
import { savedInsulinName, type InsulinNames } from '../../../lib/insulins.ts'
import {
  basalCircle,
  card,
  cardTitle,
  figure,
  markCircle,
  pageTitle,
} from '../../../components/styles.ts'
import {
  formatCarbsWhole,
  formatDoseCompact,
} from '../../../domain/dose/index.ts'
import {
  itemCarbsText,
  savedDoseNoteLines,
  savedItemLines,
  savedItemQuantityText,
} from '../breakdown.ts'
import { formatMealDateTime, ofMealDateTime } from '../eatenAt.ts'
import {
  UNCOUNTED_CARBS_TEXT,
  appliedDoseParts,
  appliedDoseText,
  detailParts,
  recordName,
  type DisplayRapid,
} from '../history.ts'
import type { SavedCountedMeal, SavedEntry, SavedMeal } from '../types.ts'
import { CalculationButton } from './CalculationDetails.tsx'
import { DeleteEntrySection } from './DeleteEntrySection.tsx'
import { MealGlucose } from './MealGlucose.tsx'

type Props = {
  entry: SavedEntry
}

type InsulinRecord = Extract<SavedMeal, { kind: 'insulin_only' }>

/**
 * Everything noted at the same time (spec §6.7, UX-188), the same detail
 * from any of its records: titled with its date and time ("Hoy, 17:39",
 * UX-66); for the meal, the dose display of "Anotar" with what was applied
 * (UX-234): the carbs, the rapid that goes with the meal (the same as in
 * its row of the day, detailParts), and what the calculation gave and the
 * ratio, small; then "Comida", with each food as in "Anotar" (UX-247), how
 * much was eaten and its carbs in sight, which open its calculation in a
 * bubble (UX-60), or the description of a meal not counted; then
 * "Insulina", a card per insulin not in a display, as in "Anotar"; then
 * its glucose before and after (UX-56), and "Borrar". No row leads
 * anywhere else. Everything comes from the values saved in the records,
 * not from the current catalog: nothing is calculated again.
 */
export function MealDetail({ entry }: Props) {
  // "Hoy" and "Ayer" are relative to when the detail was opened.
  const [now] = useState(() => new Date())
  // The brand of each insulin, if chosen (#193); while it loads, without it.
  const names = useSettings().data
  const parts = detailParts(entry.records)
  const [first] = parts.meals
  // Without a meal, nothing is in a display: these are all the insulins.
  const [onlyInsulin, ...otherInsulins] = parts.insulins
  // The chart and the title follow the meal; without one, the insulin.
  const main: SavedMeal = first?.meal ?? entry.record
  const titleName =
    first !== undefined
      ? recordName(first.meal.kind)
      : onlyInsulin !== undefined && otherInsulins.length === 0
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

      {parts.meals.map(({ meal, rapid }) =>
        meal.kind === 'counted' ? (
          <CountedMealBody key={meal.id} meal={meal} rapid={rapid} />
        ) : (
          <UncountedMealBody key={meal.id} meal={meal} rapid={rapid} />
        ),
      )}

      {/* What is not in a display: the basal of the same time, or every
          insulin without a meal. Without any, no section. */}
      {parts.insulins.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className={cardTitle}>Insulina</h2>
          <ul className="flex flex-col gap-3">
            {parts.insulins.map((insulin) => (
              <InsulinCard key={insulin.id} insulin={insulin} names={names} />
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
 * An insulin, as its card of "Anotar" without the field (UX-247): its mark
 * (light the rapid, filled the basal), "Rápida" or "Lenta" and, under it,
 * the brand chosen (#193), small; at the right, "**18** unidades" (UX-248).
 * VoiceOver reads it at once: "Insulina lenta, Lantus: 18 unidades".
 */
function InsulinCard({
  insulin,
  names,
}: {
  insulin: InsulinRecord
  names: InsulinNames | undefined
}) {
  const basal = insulin.insulin_type === 'basal'
  const brand =
    names === undefined ? null : savedInsulinName(insulin.insulin_type, names)
  const applied = appliedDoseParts(insulin.applied_dose_units)
  const spoken = `Insulina ${basal ? 'lenta' : 'rápida'}${brand === null ? '' : `, ${brand}`}: ${appliedDoseText(insulin.applied_dose_units)}`
  return (
    <li className="rounded-card border border-line bg-surface px-4">
      <p className="sr-only">{spoken}</p>
      {/* With large letter, the number goes down whole, still on the right. */}
      <div
        aria-hidden="true"
        className="flex min-h-16 flex-wrap items-center gap-x-2.5 gap-y-1 py-2"
      >
        <span className={basal ? basalCircle : markCircle}>
          <Syringe className="size-4" strokeWidth={2} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-semibold">{basal ? 'Lenta' : 'Rápida'}</span>
          {brand !== null && (
            <span className="text-xs break-words text-ink-soft">{brand}</span>
          )}
        </span>
        {applied !== null && (
          <span className="ml-auto whitespace-nowrap">
            <span className={figure.row.number}>{applied.number}</span>{' '}
            <span className={figure.row.word}>{applied.word}</span>
          </span>
        )}
      </div>
    </li>
  )
}

/**
 * The right of the display of a meal (UX-234): its rapid under "Rápida",
 * "No anotada" without one, or nothing if it is only in "Insulina".
 */
function rapidSide(
  rapid: DisplayRapid,
): { of: 'rapid'; units: string | null } | null {
  if (rapid === 'apart') return null
  return {
    of: 'rapid',
    units: rapid === 'none' ? null : formatDoseCompact(rapid),
  }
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
 * A meal not counted (M17, #150): the display with "Sin conteo" in the
 * place of the carbs and its rapid, without a row below (there was no
 * calculation, UX-234); and "Comida" with its description, if it has one.
 */
function UncountedMealBody({
  meal,
  rapid,
}: {
  meal: Extract<SavedMeal, { kind: 'unknown_carbs' }>
  rapid: DisplayRapid
}) {
  return (
    <>
      <DoseDisplay
        carbs={{ text: UNCOUNTED_CARBS_TEXT }}
        dose={rapidSide(rapid)}
        footer={null}
        warning={null}
      />
      {/* "Sin conteo" is already in the display: the card only has the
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
 * A counted meal: the display with the carbs, its rapid, and what the
 * calculation gave and the ratio saved, small (UX-234); and "Comida", with
 * its foods as in "Anotar", without the field nor the ✕ (UX-247): the name
 * and the brand in one line, and under them how much was eaten and its
 * carbs, the button of its calculation, without the ⌄ (UX-188).
 */
function CountedMealBody({
  meal,
  rapid,
}: {
  meal: SavedCountedMeal
  rapid: DisplayRapid
}) {
  return (
    <>
      <DoseDisplay
        carbs={formatCarbsWhole(meal.total_carbs_g)}
        dose={rapidSide(rapid)}
        footer={{
          lines: savedDoseNoteLines(
            meal.calculated_dose_units,
            meal.carb_ratio_g_per_unit,
          ),
        }}
        warning={null}
      />

      <MealSection>
        <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface px-4">
          {meal.meal_items.map((item) => (
            <li key={item.position} className="flex flex-col pt-3">
              <p className="font-semibold break-words">
                {item.food_name}
                {item.food_brand !== null && (
                  <span className="text-sm font-normal text-ink-soft">
                    {` ${item.food_brand}`}
                  </span>
                )}
              </p>
              {/* If the carbs do not fit (large letter), they go down to
                  their own line, still on the right. -mt-2: the 44 px of the
                  button, 4 px under the name. */}
              <div className="-mt-2 flex flex-wrap items-center justify-between gap-x-3">
                <span className="tabular-nums">
                  {savedItemQuantityText(item)}
                </span>
                <CalculationButton
                  label={itemCarbsText(item.carbs_g)}
                  foodName={item.food_name}
                  lines={savedItemLines(item)}
                  className="ml-auto text-[15px] text-ink"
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
