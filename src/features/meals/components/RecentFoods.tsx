import type { Food } from '../../../lib/foods.ts'
import { lastQuantityText, type RecentFood } from '../recentMeals.ts'
import { PickRow } from './PickRow.tsx'

type Props = {
  foods: RecentFood[]
  onPick: (food: Food) => void
}

/**
 * The foods of always (spec §6.6, M17), while nothing is written in the
 * search: a row per food, with how much of it was eaten the last time, to
 * add it with one tap, as if it were picked in the search. Nothing if there
 * are none.
 */
export function RecentFoods({ foods, onPick }: Props) {
  if (foods.length === 0) return null
  return (
    <ul aria-label="Alimentos recientes" className="flex flex-col">
      {foods.map((recent) => {
        const last = lastQuantityText(recent)
        return (
          <li key={recent.food.id}>
            <PickRow
              food={recent.food}
              detail={last === null ? 'Propio' : `Propio · última vez: ${last}`}
              onPick={() => onPick(recent.food)}
            />
          </li>
        )
      })}
    </ul>
  )
}
