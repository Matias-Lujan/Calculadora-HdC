import { ChevronLeft } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router'
import { backLink } from '../../../components/styles.ts'
import {
  addToMealState,
  isFromMeal,
  mealBackTarget,
  nameFromMeal,
} from '../../../lib/mealHandoff.ts'
import { FoodForm } from '../components/FoodForm.tsx'
import { newFoodName } from '../newFoodName.ts'

/**
 * A new food, by hand (spec §6.3). Opened from the search of Comida or of
 * Hoy ("Agregar a mano", spec §6.6, §6.11), it starts with what was
 * searched as the name, "‹ Comida" (or "‹ Hoy") and "Cancelar" go back
 * there, and saving goes to Comida with the food, which Comida adds to the
 * meal (like the photo, src/lib/mealHandoff.ts). Opened from the search of
 * Mis alimentos without matches, it starts with what was searched too
 * (UX-67), and stays in Mis alimentos.
 */
export function NewFoodPage() {
  const state: unknown = useLocation().state
  const navigate = useNavigate()
  const fromMeal = isFromMeal(state)
  const mealBack = mealBackTarget(state)
  return (
    <section className="flex flex-col gap-4">
      <Link to={fromMeal ? mealBack.to : '/foods'} className={backLink}>
        <ChevronLeft aria-hidden="true" className="shrink-0" />
        {fromMeal ? mealBack.label : 'Mis alimentos'}
      </Link>
      {fromMeal ? (
        <FoodForm
          mode="create"
          initialName={nameFromMeal(state)}
          cancelTo={mealBack.to}
          onSaved={(food) =>
            void navigate('/meal', {
              replace: true,
              state: addToMealState(food),
            })
          }
        />
      ) : (
        <FoodForm mode="create" initialName={newFoodName(state)} />
      )}
    </section>
  )
}
