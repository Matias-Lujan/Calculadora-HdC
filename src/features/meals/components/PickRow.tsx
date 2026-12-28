import { FoodRow } from '../../../components/FoodRow.tsx'
import { press } from '../../../components/styles.ts'
import type { MealFood } from '../../../lib/foods.ts'
import type { FoodKeyFigure } from '../../../lib/foodText.ts'

type Props = {
  food: Pick<MealFood, 'name' | 'brand'>
  /** The line under the name: "Última vez: 180 g", "Solo en crudo". */
  detail: string | null
  /** The carbs on the right; null, nothing. */
  carbs: FoodKeyFigure | null
  onPick: () => void
}

/**
 * A food in the lists of the search (M17), as it looks in Alimentos
 * (UX-256): tapping it adds it to the meal.
 */
export function PickRow({ food, detail, carbs, onPick }: Props) {
  return (
    <button type="button" className={`block w-full ${press}`} onClick={onPick}>
      <FoodRow
        name={food.name}
        brand={food.brand}
        detail={detail}
        carbs={carbs}
      />
    </button>
  )
}
