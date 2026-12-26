import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { FieldMessage } from '../../../components/FieldMessage.tsx'
import { InfoTip } from '../../../components/InfoTip.tsx'
import { NumberInput } from '../../../components/NumberInput.tsx'
import { enter } from '../../../components/styles.ts'
import {
  foodUnitsWord,
  formatUserNumber,
  needsCookingFactor,
  type ItemResult,
  type MealItemInput,
  type PositiveNumberError,
  type QuantityMode,
  type WeighedAs,
} from '../../../domain/dose/index.ts'
import {
  mealItemErrorMessage,
  quantityErrorMessage,
} from '../../../lib/errors.ts'
import { tableOf } from '../../../lib/foodText.ts'
import { REFERENCE_TABLE_TEXTS } from '../../../lib/referenceTables.ts'
import {
  foodLines,
  gramsUnitText,
  itemCalculationLines,
  itemCarbsText,
} from '../breakdown.ts'
import { canUseUnits, foodErrors } from '../mealDraft.ts'
import type { MealItemDraft } from '../types.ts'
import { CalculationButton } from './CalculationDetails.tsx'
import { UnitPicker, type UnitOption } from './UnitPicker.tsx'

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
  /** The other mode was chosen: it empties the field. */
  onModeChange: (mode: QuantityMode) => void
  /** The other weight was chosen: the number stays (UX-255). */
  onWeighedAsChange: (weighedAs: WeighedAs) => void
  onRemove: () => void
}

const WEIGHED_AS_OPTIONS: readonly UnitOption<WeighedAs>[] = [
  { value: 'cooked', label: 'Cocido' },
  { value: 'raw', label: 'Crudo' },
]

/** The label of the quantity, for screen readers: "Gramos cocidos". */
function quantityLabel(item: MealItemDraft): string {
  if (item.quantityMode === 'units') return 'Unidades'
  if (item.food.state === 'as_eaten') return 'Gramos'
  return item.weighedAs === 'raw' ? 'Gramos crudos' : 'Gramos cocidos'
}

/**
 * The unit written inside the field: "g", "g cocidos", "g crudos" or the
 * units, which agree with the typed number ("1 unidad", "2 unidades"; empty
 * or not readable yet, "unidades").
 */
function quantityWord(item: MealItemDraft, quantity: number | null): string {
  if (item.quantityMode === 'units') {
    return quantity === null ? 'unidades' : foodUnitsWord(quantity)
  }
  return gramsUnitText(item.food.state, item.weighedAs)
}

/**
 * An item of the meal (spec §6.6; M14, UX-233 and UX-236), in two rows:
 * the name with its brand and the ✕ to remove it; under them, the quantity
 * field with its unit inside (a button that changes it, if the food can go
 * in units or be weighed cooked or raw) and, at the other end, the carbs it gives, which open its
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
  onWeighedAsChange,
  onRemove,
}: Props) {
  const { food } = item
  const table = tableOf(food)
  const inputId = `meal-item-${item.key}-quantity`
  const errorId = `${inputId}-error`
  const warningId = (index: number) => `${inputId}-warning-${index}`
  const showError = shownError !== null
  // Without how much it yields, the food only goes raw: the unit cannot be
  // changed and a line under the field says why (UX-255).
  const needsYield = needsCookingFactor(food.state, food.cooking_factor)
  const onlyRaw = needsYield && item.weighedAs === 'raw'
  const onlyRawId = `${inputId}-only-raw`
  const describedBy = [
    ...(onlyRaw ? [onlyRawId] : []),
    ...(showError ? [errorId] : []),
    ...warnings.map((_, index) => warningId(index)),
  ].join(' ')
  const errors = result === undefined ? [] : foodErrors(result)
  const valid = result !== undefined && result.ok ? result : null
  const carbsText = valid === null ? null : itemCarbsText(valid.carbsG)
  const lines = [
    ...foodLines(food, item.weighedAs),
    ...(valid === null ? [] : itemCalculationLines(input, valid)),
  ]

  // The unit inside the field: a button that changes it if the food can go
  // in units (UX-236) or be weighed cooked or raw (UX-255), plain text
  // otherwise.
  const word = quantityWord(item, input.quantity)
  const spokenUnit = quantityLabel(item).toLowerCase()
  let unitPicker: ReactNode
  if (canUseUnits(food) && food.unit_weight_g !== null) {
    unitPicker = (
      <UnitPicker<QuantityMode>
        value={item.quantityMode}
        // Units first, as the item starts.
        options={[
          {
            value: 'units',
            label: 'Unidades',
            hint: `1 ${food.unit_label ?? 'unidad'} = ${formatUserNumber(food.unit_weight_g)} g`,
          },
          { value: 'grams', label: 'Gramos' },
        ]}
        word={word}
        spokenUnit={spokenUnit}
        onChange={onModeChange}
      />
    )
  } else if (food.state === 'raw_cooked' && !needsYield) {
    unitPicker = (
      <UnitPicker
        value={item.weighedAs}
        options={WEIGHED_AS_OPTIONS}
        word={word}
        spokenUnit={spokenUnit}
        onChange={onWeighedAsChange}
      />
    )
  }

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
              "1.250,5 g cocidos ⌄" in the letter of the field. */}
          <div className="flex w-52 shrink-0 flex-col gap-1">
            <NumberInput
              id={inputId}
              name={inputId}
              value={item.quantityText}
              onValueChange={onQuantityChange}
              onBlur={onQuantityBlur}
              invalid={showError}
              describedBy={describedBy === '' ? undefined : describedBy}
              suffix={unitPicker === undefined ? word : undefined}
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
        {onlyRaw && (
          <p id={onlyRawId} className="text-sm text-ink-soft">
            Solo en crudo: falta cargar cuánto rinde.
          </p>
        )}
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
