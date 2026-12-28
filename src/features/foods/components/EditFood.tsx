import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router'
import { backLink } from '../../../components/styles.ts'
import type { MealFood } from '../../../lib/foods.ts'
import { foodPath } from '../tableFood.ts'
import { FoodForm } from './FoodForm.tsx'

/** The edition of a food, saved or not, with "‹" to its detail. */
export function EditFood({ food }: { food: MealFood }) {
  return (
    <section className="flex flex-col gap-4">
      <Link to={foodPath(food)} className={backLink}>
        <ChevronLeft aria-hidden="true" className="shrink-0" />
        {food.name}
      </Link>
      <FoodForm key={foodPath(food)} mode="edit" food={food} />
    </section>
  )
}
