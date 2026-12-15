import { X } from 'lucide-react'
import { FieldMessage } from '../../../components/FieldMessage.tsx'
import { InfoTip } from '../../../components/InfoTip.tsx'
import { NumberInput } from '../../../components/NumberInput.tsx'
import { enter, segmented } from '../../../components/styles.ts'
import {
  formatUserNumber,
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

// Units first: an item that can be entered in units starts in units.
const MODES: { value: QuantityMode; label: string }[] = [
  { value: 'units', label: 'Unidades' },
  { value: 'grams', label: 'Gramos' },
]

/** The label of the quantity, for screen readers: "Gramos cocidos". */
function quantityLabel(item: MealItemDraft): string {
  if (item.quantityMode === 'units') return 'Unidades'
  return item.food.state === 'raw_cooked' ? 'Gramos cocidos' : 'Gramos'
}

/** The unit written inside the field: "g", "g cocidos" or "unidades". */
function quantitySuffix(item: MealItemDraft): string {
  if (item.quantityMode === 'units') return 'unidades'
  return item.food.state === 'raw_cooked' ? 'g cocidos' : 'g'
}

/**
 * The letter of the quantity: a long number gets a smaller one, so it fits
 * next to "g cocidos" in the narrow field ("1.250,5" lost its last digit).
 */
function quantityLetter(text: string): string {
  if (text.length <= 6) return 'text-xl'
  if (text.length === 7) return 'text-lg'
  return 'text-base'
}

/**
 * An item of the meal (spec §6.6, M17): a row with the name and, under it,
 * the carbs it gives, which open its calculation in a bubble (UX-60); on
 * the right, the quantity in a narrow field with its unit inside, and a ✕
 * to remove it.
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

  return (
    // A row of the list (M17): the name with its carbs under it, and the
    // quantity and the ✕ on the right. tabIndex -1: "Guardar" brings the
    // focus here when the problem is the food and not its quantity (spec
    // §6.6).
    <li
      id={`meal-item-${item.key}`}
      tabIndex={-1}
      className={`flex flex-col gap-2 border-b border-line py-2 ${enter}`}
    >
      <div className="flex min-h-16 items-center gap-2">
        <div className="flex min-w-0 flex-1 flex-col items-start">
          {/* The ⓘ of a table food goes next to its name, always in sight
              (spec §14 #51 (8)). */}
          <div className="flex flex-wrap items-center gap-x-1.5">
            <span className="font-semibold">{food.name}</span>
            {table !== null && (
              <InfoTip text={REFERENCE_TABLE_TEXTS[table].info} />
            )}
          </div>
          {food.brand !== null && (
            <span className="text-sm text-ink-soft">{food.brand}</span>
          )}
          {/* The carbs it gives open its calculation in a bubble (UX-60). */}
          {carbsText !== null && (
            <CalculationButton
              label={carbsText}
              foodName={food.name}
              lines={lines}
              className="-my-1 text-[15px] text-ink-soft"
            />
          )}
        </div>

        {/* Only for screen readers: the unit inside the field is not enough
            ("Gramos cocidos de Arroz largo fino"). */}
        <label htmlFor={inputId} className="sr-only">
          {`${quantityLabel(item)} de ${food.name}`}
        </label>
        {/* Under the field, the notice of NumberInput and the
            "1 alfajor = 50 g" hint. */}
        <div className="flex w-39 shrink-0 flex-col gap-1">
          <NumberInput
            id={inputId}
            name={inputId}
            value={item.quantityText}
            onValueChange={onQuantityChange}
            onBlur={onQuantityBlur}
            invalid={showError}
            describedBy={describedBy === '' ? undefined : describedBy}
            suffix={quantitySuffix(item)}
            className={`font-display font-semibold ${quantityLetter(item.quantityText)}`}
          />
          {canUseUnits(food) && food.unit_weight_g !== null && (
            <p className="text-sm text-ink-soft">
              {`1 ${food.unit_label ?? 'unidad'} = ${formatUserNumber(food.unit_weight_g)} g`}
            </p>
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

      {canUseUnits(food) && (
        <div className={segmented.group}>
          {MODES.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={item.quantityMode === value}
              className={`${segmented.option} ${segmented.pressed}`}
              onClick={() => {
                if (item.quantityMode !== value) onModeChange(value)
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}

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
