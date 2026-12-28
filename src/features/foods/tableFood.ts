import type { Food, MealFood } from '../../lib/foods.ts'
import { isFromTable } from '../../lib/foodText.ts'
import type { ReferenceFood } from '../../lib/referenceFoods.ts'
import { tableFoodAsMealFood } from '../../lib/tableFoods.ts'

// The foods of the tables in the catalog, not saved yet (spec §6.5, UX-257).

/**
 * The path of the detail of a food: by its id, or by its table and code if
 * it is not saved yet. With "/edit" at the end, the one of its edition.
 */
export function foodPath(
  food: Pick<MealFood, 'id' | 'reference_db' | 'reference_code'>,
): string {
  if (food.id !== null) return `/foods/${food.id}`
  const code = encodeURIComponent(food.reference_code ?? '')
  return `/foods/table/${food.reference_db}/${code}`
}

/**
 * The food of the table `db` with that code: the user's copy, if there is
 * one among `foods` (the active ones), or the one of the table, not saved
 * (`id` null). null if there is no such food.
 */
export function tableFoodAt(
  foods: readonly Food[],
  referenceFoods: readonly ReferenceFood[],
  db: string,
  code: string,
): MealFood | null {
  const copy = foods.find(
    (food) =>
      isFromTable(food) &&
      food.reference_db === db &&
      food.reference_code === code,
  )
  if (copy !== undefined) return copy
  const entry = referenceFoods.find(
    (ref) => ref.reference_db === db && ref.reference_code === code,
  )
  return entry === undefined ? null : tableFoodAsMealFood(entry)
}
