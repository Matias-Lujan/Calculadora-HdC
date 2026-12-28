import { foodList } from '../../../components/styles.ts'
import type { Food } from '../../../lib/foods.ts'
import { recentFoodDetail, type RecentFood } from '../recentMeals.ts'
import { PickRow } from './PickRow.tsx'

type Props = {
  foods: RecentFood[]
  onPick: (food: Food) => void
}

/**
 * The foods of always (spec §6.6, M17), while nothing is written in the
 * search: a row per food, with how much of it was eaten the last time, to
 * add it with one tap, as if it were picked in the search. Without its
 * carbs: two quantities in grams in a row are easy to mix up (UX-256).
 * Nothing if there are none.
 */
export function RecentFoods({ foods, onPick }: Props) {
  if (foods.length === 0) return null
  return (
    <ul aria-label="Alimentos recientes" className={foodList}>
      {foods.map((recent) => (
        <li key={recent.food.id}>
          <PickRow
            food={recent.food}
            detail={recentFoodDetail(recent)}
            carbs={null}
            onPick={() => onPick(recent.food)}
          />
        </li>
      ))}
    </ul>
  )
}
