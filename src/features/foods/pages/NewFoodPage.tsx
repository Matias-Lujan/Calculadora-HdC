import { ChevronLeft } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router'
import { backLink } from '../../../components/styles.ts'
import {
  MEAL_PATH,
  addToMealState,
  isFromMeal,
  mealReturnPath,
  nameFromMeal,
} from '../../../lib/mealHandoff.ts'
import { FoodForm } from '../components/FoodForm.tsx'
import { newFoodName } from '../newFoodName.ts'

/**
 * A new food, by hand (spec §6.3). Opened from the search of Comida
 * ("Agregar a mano", spec §6.6), it starts with what was searched as the
 * name, "‹ Comida" and "Cancelar" go back there, and saving goes to
 * Comida with the food, which Comida adds to the meal (like the photo,
 * src/lib/mealHandoff.ts). Opened from the search of "Editar" (M24), the
 * same, back to "Editar" ("‹ Editar"). Opened from the search of
 * Alimentos without matches, it starts with what was searched too
 * (UX-67), and stays in Alimentos.
 */
export function NewFoodPage() {
  const state: unknown = useLocation().state
  const navigate = useNavigate()
  const fromMeal = isFromMeal(state)
  const returnTo = mealReturnPath(state)
  return (
    <section className="flex flex-col gap-4">
      <Link to={fromMeal ? returnTo : '/foods'} className={backLink}>
        <ChevronLeft aria-hidden="true" className="shrink-0" />
        {fromMeal
          ? returnTo === MEAL_PATH
            ? 'Comida'
            : 'Editar'
          : 'Alimentos'}
      </Link>
      {fromMeal ? (
        <FoodForm
          mode="create"
          initialName={nameFromMeal(state)}
          cancelTo={returnTo}
          onSaved={(food) =>
            void navigate(returnTo, {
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
