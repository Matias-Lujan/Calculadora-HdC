import { Link } from 'react-router'
import { FoodRow } from '../../../components/FoodRow.tsx'
import { MissingFactorBadge } from '../../../components/MissingFactorBadge.tsx'
import { needsCookingFactor } from '../../../domain/dose/index.ts'
import type { MealFood } from '../../../lib/foods.ts'
import { foodKeyFigure } from '../../../lib/foodText.ts'
import { foodPath } from '../tableFood.ts'

type Props = {
  /** Saved, or of the tables and not saved yet (`id` null, UX-257). */
  food: MealFood
}

/**
 * A row of Alimentos (UX-67, UX-256): its carbs show without opening it.
 * The whole row goes to its detail.
 */
export function FoodListItem({ food }: Props) {
  return (
    <Link to={foodPath(food)} className="block">
      <FoodRow
        name={food.name}
        brand={food.brand}
        detail={
          needsCookingFactor(food.state, food.cooking_factor) ? (
            <span className="mt-1 block">
              <MissingFactorBadge />
            </span>
          ) : null
        }
        carbs={foodKeyFigure(food)}
      />
    </Link>
  )
}
