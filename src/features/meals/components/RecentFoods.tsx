import { useId } from 'react'
import { press } from '../../../components/styles.ts'
import type { Food } from '../../../lib/foods.ts'

type Props = {
  foods: Food[]
  onPick: (food: Food) => void
}

/**
 * "Recientes" (spec §6.6, UX-08): a chip per food, to add it with one tap,
 * as if it were picked in the search. Nothing if there are none.
 */
export function RecentFoods({ foods, onPick }: Props) {
  const titleId = useId()
  if (foods.length === 0) return null
  return (
    <section className="flex flex-col gap-2" aria-labelledby={titleId}>
      <h2 id={titleId} className="text-sm font-medium text-ink-soft">
        Recientes
      </h2>
      {/* Lighter than the other chips (UX-65): 15 px, medium weight and
          40 px seen, inside a 44 px tap area (the 2 px above and below are
          the button, not the chip), so 4 px between rows look like 8. */}
      <ul className="flex flex-wrap gap-x-2 gap-y-1">
        {foods.map((food) => (
          <li key={food.id} className="max-w-full">
            <button
              type="button"
              className={`flex min-h-11 max-w-full items-center ${press}`}
              onClick={() => onPick(food)}
            >
              <span className="flex h-10 max-w-full items-center rounded-full border-[1.5px] border-line-strong bg-surface px-4 text-sm font-medium text-ink">
                <span className="truncate">{food.name}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
