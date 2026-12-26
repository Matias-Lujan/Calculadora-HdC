import { Fragment, type RefObject } from 'react'
import { button, card, enter } from '../../../../components/styles.ts'
import type {
  MealItemInput,
  MealResult,
  PositiveNumberError,
  QuantityMode,
  WeighedAs,
} from '../../../../domain/dose/index.ts'
import {
  editSkippedMessage,
  mealLiveWarningMessage,
} from '../../../../lib/errors.ts'
import type { Settings } from '../../../../lib/settings.ts'
import {
  errorOnBlur,
  itemWarnings,
  quantityError,
  toMealItemInput,
  type RemovedItem,
} from '../../mealDraft.ts'
import { skippedSlots, type EditSkippedItem } from '../../mealCopy.ts'
import type { MealItemDraft } from '../../types.ts'
import { MealItemCard } from '../MealItemCard.tsx'

type Props = {
  items: MealItemDraft[]
  inputs: MealItemInput[]
  result: MealResult
  settings: Settings
  shownErrors: Record<number, PositiveNumberError | null>
  removed: RemovedItem | null
  /** The items "Editar" could not bring, each one in its place. */
  skipped: readonly EditSkippedItem[]
  undoButtonRef: RefObject<HTMLButtonElement | null>
  onUndo: () => void
  onQuantityChange: (key: number, text: string) => void
  onShownError: (key: number, error: PositiveNumberError | null) => void
  onModeChange: (key: number, mode: QuantityMode) => void
  onWeighedAsChange: (key: number, weighedAs: WeighedAs) => void
  onRemove: (key: number) => void
}

/**
 * The items of the meal, with "Quitaste {nombre}." and its "Deshacer" in
 * the place of the one just removed. In "Editar", each food that could not
 * be brought sits in its place, in gray and without a field (UX-183).
 */
export function MealItemList({
  items,
  inputs,
  result,
  settings,
  shownErrors,
  removed,
  skipped,
  undoButtonRef,
  onUndo,
  onQuantityChange,
  onShownError,
  onModeChange,
  onWeighedAsChange,
  onRemove,
}: Props) {
  // "Quitaste {nombre}." with "Deshacer", for a while, in the place of the
  // removed card (at the end at most), so it never covers "Guardar"
  // (spec §6.6). Announced when it shows; the focus goes to "Deshacer".
  const undoIndex =
    removed === null ? -1 : Math.min(removed.index, items.length)
  const undoNotice =
    removed === null ? null : (
      <li
        key={`removed-${removed.item.key}`}
        role="status"
        className={`my-2 flex items-center justify-between gap-3 rounded-card border border-dashed border-line-strong bg-sunken py-1 pr-2 pl-4 ${enter}`}
      >
        <p className="min-w-0">{`Quitaste ${removed.item.food.name}.`}</p>
        <button
          ref={undoButtonRef}
          type="button"
          className={`${button.text} shrink-0 px-2`}
          onClick={onUndo}
        >
          Deshacer
        </button>
      </li>
    )
  const slots = skippedSlots(
    items.map((item) => item.key),
    skipped,
  )
  const skippedRows = (slot: number) =>
    (slots[slot] ?? []).map((item, index) => (
      <li
        key={`skipped-${slot}-${index}`}
        className="flex min-h-16 flex-col justify-center gap-0.5 border-b border-line py-2 text-ink-soft"
      >
        <span className="font-semibold">{item.foodName}</span>
        <p className="text-sm text-pretty">{editSkippedMessage(item.reason)}</p>
      </li>
    ))

  return (
    // Rows one under the other in a grouped list, like the insulin, each
    // with its line below except the last (M17, UX-132).
    <ul className={`${card} flex flex-col py-0 [&>li:last-child]:border-b-0`}>
      {skippedRows(0)}
      {items.map((item, index) => (
        <Fragment key={item.key}>
          {removed !== null && undoIndex === index && undoNotice}
          <MealItemCard
            key={item.key}
            item={item}
            input={inputs[index] ?? toMealItemInput(item)}
            result={result.items[index]}
            shownError={shownErrors[item.key] ?? null}
            warnings={itemWarnings(item, result.items[index], settings).map(
              mealLiveWarningMessage,
            )}
            onQuantityChange={(text) => onQuantityChange(item.key, text)}
            onQuantityBlur={() =>
              onShownError(
                item.key,
                errorOnBlur(
                  item.quantityText,
                  shownErrors[item.key] ?? null,
                  quantityError(item.quantityText, result.items[index]),
                ),
              )
            }
            onModeChange={(mode) => onModeChange(item.key, mode)}
            onWeighedAsChange={(weighedAs) =>
              onWeighedAsChange(item.key, weighedAs)
            }
            onRemove={() => onRemove(item.key)}
          />
          {index < items.length - 1 && skippedRows(index + 1)}
        </Fragment>
      ))}
      {removed !== null && undoIndex === items.length && undoNotice}
      {items.length > 0 && skippedRows(items.length)}
    </ul>
  )
}
