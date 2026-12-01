import { press } from '../../../components/styles.ts'
import type { MealFood } from '../types.ts'

type Props = {
  food: Pick<MealFood, 'name' | 'brand'>
  /** The line under the name: "Propio · última vez: 180 g", "De la tabla · …". */
  detail: string
  onPick: () => void
}

/**
 * A food in the lists of the search (M17): 56 px with a line under it, the
 * name (and the brand, if it has one) and, under it, where it comes from.
 */
export function PickRow({ food, detail, onPick }: Props) {
  return (
    <button
      type="button"
      className={`flex min-h-14 w-full flex-col items-start justify-center border-b border-line py-2 text-left ${press}`}
      onClick={onPick}
    >
      <FoodName food={food} />
      <span className="text-xs text-ink-soft">{detail}</span>
    </button>
  )
}

/** The name of a food, with its brand after it if it has one. */
export function FoodName({ food }: { food: Pick<MealFood, 'name' | 'brand'> }) {
  return (
    <span className="font-medium text-ink">
      {food.name}
      {food.brand !== null && (
        <span className="font-normal text-ink-soft">{` · ${food.brand}`}</span>
      )}
    </span>
  )
}
