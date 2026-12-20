import { X } from 'lucide-react'
import { FieldMessage } from '../../../components/FieldMessage.tsx'
import { InfoTip } from '../../../components/InfoTip.tsx'
import { NumberInput } from '../../../components/NumberInput.tsx'
import { enter } from '../../../components/styles.ts'
import {
  type ItemResult,
  type MealItemInput,
  type PositiveNumberError,
  type QuantityMode,
} from '../../../domain/dose/index.ts'
import {
  mealItemErrorMessage,
  quantityErrorMessage,
} from '../../../lib/errors.ts'
import { tableOf } from '../../../lib/foodText.ts'
import { REFERENCE_TABLE_TEXTS } from '../../../lib/referenceTables.ts'
import { foodLines, itemCalculationLines, itemCarbsText } from '../breakdown.ts'
import { canUseUnits, foodErrors } from '../mealDraft.ts'
import type { MealItemDraft } from '../types.ts'
import { CalculationButton } from './CalculationDetails.tsx'
import { UnitPicker } from './UnitPicker.tsx'

type Props = {
  item: MealItemDraft
  input: MealItemInput
  /** The calculation of this item (undefined only if it is missing). */
  result: ItemResult | undefined
  /** The quantity error found on the last blur, or null. */
  shownError: PositiveNumberError | null
  /**
   * The warnings of the item, already worded (mealLiveWarningMessage). They
   * are shown as soon as the calculation gives them, not on blur.
   */
  warnings: readonly string[]
  onQuantityChange: (text: string) => void
  onQuantityBlur: () => void
  onModeChange: (mode: QuantityMode) => void
  onRemove: () => void
}

/** The label of the quantity, for screen readers: "Gramos cocidos". */
function quantityLabel(item: MealItemDraft): string {
  if (item.quantityMode === 'units') return 'Unidades'
  return item.food.state === 'raw_cooked' ? 'Gramos cocidos' : 'Gramos'
}

/**
 * The unit written inside the field of a food that only goes in grams:
 * "g" or "g cocidos" ("unidades" only for an item in units whose food has
 * no weight per unit, which cannot change its mode).
 */
function quantitySuffix(item: MealItemDraft): string {
  if (item.quantityMode === 'units') return 'unidades'
  return item.food.state === 'raw_cooked' ? 'g cocidos' : 'g'
}

/**
 * An item of the meal (spec §6.6; M14, UX-233 and UX-236), in two rows:
 * the name with its brand and the ✕ to remove it; under them, the quantity
 * field with its unit inside (a button that changes it, if the food can go
 * in units) and, at the other end, the carbs it gives, which open its
 * calculation in a bubble (UX-60). The carbs of all the items make a
 * column on the right, as in a written sum.
 */
export function MealItemCard({
  item,
  input,
  result,
  shownError,
  warnings,
  onQuantityChange,
  onQuantityBlur,
  onModeChange,
  onRemove,
}: Props) {
  const { food } = item
  const table = tableOf(food)
  const inputId = `meal-item-${item.key}-quantity`
  const errorId = `${inputId}-error`
  const warningId = (index: number) => `${inputId}-warning-${index}`
  const showError = shownError !== null
  const describedBy = [
    ...(showError ? [errorId] : []),
    ...warnings.map((_, index) => warningId(index)),
  ].join(' ')
  const errors = result === undefined ? [] : foodErrors(result)
  const valid = result !== undefined && result.ok ? result : null
  const carbsText = valid === null ? null : itemCarbsText(valid.carbsG)
  const lines = [
    ...foodLines(food),
    ...(valid === null ? [] : itemCalculationLines(input, valid)),
  ]

  // The unit inside the field: a button that changes it if the food can go
  // in units (UX-236), plain text otherwise.
  const unitPicker =
    canUseUnits(food) && food.unit_weight_g !== null ? (
      <UnitPicker
        mode={item.quantityMode}
        quantity={input.quantity}
        unitLabel={food.unit_label}
        unitWeightG={food.unit_weight_g}
        onModeChange={onModeChange}
      />
    ) : undefined

  return (
    // A row of the list (M17). tabIndex -1: "Guardar" brings the focus here
    // when the problem is the food and not its quantity (spec §6.6).
    <li
      id={`meal-item-${item.key}`}
      tabIndex={-1}
      className={`flex flex-col gap-2 border-b border-line py-2 ${enter}`}
    >
      <div className="flex flex-col">
        {/* First row: the name, its brand in the same paragraph, and the ✕.
            pt-2.5: one line of name is centered on the ✕. */}
        <div className="flex items-start gap-1">
          {/* A div and not a p: the bubble of the ⓘ is a div. */}
          <div className="min-w-0 flex-1 pt-2.5 font-semibold">
            <span>{food.name}</span>
            {food.brand !== null && (
              <span className="text-sm font-normal text-ink-soft">
                {` ${food.brand}`}
              </span>
            )}
            {/* The ⓘ of a table food goes next to its name, always in
                sight (spec §14 #51 (8)). */}
            {table !== null && (
              <span className="ml-1.5 inline-flex align-text-bottom">
                <InfoTip text={REFERENCE_TABLE_TEXTS[table].info} />
              </span>
            )}
          </div>
          {/* No confirmation: the meal offers "Deshacer" for 5 seconds. */}
          <button
            type="button"
            className="-mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-ink-soft"
            aria-label={`Quitar ${food.name}`}
            onClick={onRemove}
          >
            <X aria-hidden="true" />
          </button>
        </div>

        {/* Second row: the field and, at the other end, its carbs. The
            carbs never break; if they do not fit (large letter), they go
            down to their own line, still on the right. */}
        <div className="flex flex-wrap items-start justify-between gap-x-3">
          {/* Only for screen readers: the unit inside the field is not
              enough ("Gramos cocidos de Arroz largo fino"). */}
          <label htmlFor={inputId} className="sr-only">
            {`${quantityLabel(item)} de ${food.name}`}
          </label>
          {/* Under the field, the notice of NumberInput. Wide enough for
              "1.250,5 g cocidos" in the letter of the field. */}
          <div className="flex w-46 shrink-0 flex-col gap-1">
            <NumberInput
              id={inputId}
              name={inputId}
              value={item.quantityText}
              onValueChange={onQuantityChange}
              onBlur={onQuantityBlur}
              invalid={showError}
              describedBy={describedBy === '' ? undefined : describedBy}
              suffix={
                unitPicker === undefined ? quantitySuffix(item) : undefined
              }
              suffixButton={unitPicker}
              className="font-display text-xl font-semibold"
            />
          </div>
          {/* The carbs it gives open its calculation in a bubble (UX-60),
              centered on the field (48 px). */}
          {carbsText !== null && (
            <div className="ml-auto flex h-12 items-center">
              <CalculationButton
                label={carbsText}
                foodName={food.name}
                lines={lines}
                className="text-[15px] text-ink"
              />
            </div>
          )}
        </div>
      </div>

      {/* -mt-1: 4 px under the field, as before. */}
      <div className="-mt-1 flex flex-col gap-1">
        {shownError !== null && (
          <FieldMessage id={errorId}>
            {quantityErrorMessage(shownError, item.quantityMode)}
          </FieldMessage>
        )}
        {/* Always in the page, so a warning is announced when it shows
            (WCAG 4.1.3); empty, it takes no room. */}
        <div role="status" className="flex flex-col gap-1 empty:-mt-1">
          {warnings.map((warning, index) => (
            <FieldMessage key={index} id={warningId(index)} tone="warning">
              {warning}
            </FieldMessage>
          ))}
        </div>
        {errors.map((code) => (
          <FieldMessage key={code}>{mealItemErrorMessage(code)}</FieldMessage>
        ))}
      </div>
    </li>
  )
}
