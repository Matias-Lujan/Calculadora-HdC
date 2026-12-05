import { Fragment, type RefObject } from 'react'
import { button, card, enter } from '../../../../components/styles.ts'
import type {
  MealItemInput,
  MealResult,
  PositiveNumberError,
  QuantityMode,
} from '../../../../domain/dose/index.ts'
import { mealLiveWarningMessage } from '../../../../lib/errors.ts'
import type { Settings } from '../../../../lib/settings.ts'
import {
  errorOnBlur,
  itemWarnings,
  quantityError,
  toMealItemInput,
  type RemovedItem,
} from '../../mealDraft.ts'
import type { MealItemDraft } from '../../types.ts'
import { MealItemCard } from '../MealItemCard.tsx'

type Props = {
  items: MealItemDraft[]
  inputs: MealItemInput[]
  result: MealResult
  settings: Settings
  shownErrors: Record<number, PositiveNumberError | null>
  removed: RemovedItem | null
  undoButtonRef: RefObject<HTMLButtonElement | null>
  onUndo: () => void
  onQuantityChange: (key: number, text: string) => void
  onShownError: (key: number, error: PositiveNumberError | null) => void
  onModeChange: (key: number, mode: QuantityMode) => void
  onRemove: (key: number) => void
}

/**
 * The items of the meal, with "Quitaste {nombre}." and its "Deshacer" in
 * the place of the one just removed.
 */
export function MealItemList({
  items,
  inputs,
  result,
  settings,
  shownErrors,
  removed,
  undoButtonRef,
  onUndo,
  onQuantityChange,
  onShownError,
  onModeChange,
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

  return (
    // Rows one under the other in a grouped list, like the insulin, each
    // with its line below except the last (M17, UX-132).
    <ul
      className={`${card} flex flex-col p-0 px-4 [&>li:last-child]:border-b-0`}
    >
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
            onRemove={() => onRemove(item.key)}
          />
        </Fragment>
      ))}
      {removed !== null && undoIndex === items.length && undoNotice}
    </ul>
  )
}
