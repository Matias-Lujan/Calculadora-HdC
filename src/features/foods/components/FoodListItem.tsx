import { Link } from 'react-router'
import { MissingFactorBadge } from '../../../components/MissingFactorBadge.tsx'
import { needsCookingFactor } from '../../../domain/dose/index.ts'
import type { Food } from '../../../lib/foods.ts'
import { foodKeyFigure } from '../foodDetail.ts'

type Props = {
  food: Food
}

/**
 * A row of Mis alimentos (UX-67): the name and the brand on the left and,
 * on the right, the carbs ("58,0 g", with "cada 100 g" under it) to check a
 * value without opening it. The whole row goes to its detail.
 */
export function FoodListItem({ food }: Props) {
  const { amount, rest } = foodKeyFigure(food)
  return (
    <Link
      to={`/foods/${food.id}`}
      className="flex min-h-14 w-full items-center gap-3 py-2"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-base break-words">{food.name}</span>
        {food.brand !== null && (
          <span className="text-sm break-words text-ink-soft">
            {food.brand}
          </span>
        )}
        {needsCookingFactor(food.state, food.cooking_factor) && (
          <span>
            <MissingFactorBadge />
          </span>
        )}
      </span>
      <span className="flex shrink-0 flex-col items-end">
        <span className="text-base font-semibold tabular-nums">
          {amount}
          {/* Seen, the column says it; heard, "de HC" makes it clear. */}
          <span className="sr-only"> de HC</span>
        </span>
        <span className="text-xs text-ink-soft">{rest}</span>
      </span>
    </Link>
  )
}
