import type { Food } from '../../lib/foods.ts'
import { isFromTable } from '../../lib/foodText.ts'
import { isReferenceTable } from '../../lib/referenceTables.ts'
import { searchFoods } from '../../lib/search.ts'
import type { MealFood, NewTableFood, ReferenceFood } from './types.ts'

// The reference table in the meal screen (spec §6.2, §6.6, §14 #51): its
// foods are picked directly, and copied to the catalog only when the meal
// is saved (saveEntry).

/**
 * A reference table food as a food of the meal, not copied yet (`id`
 * null). The values are copied as they are, without rounding.
 */
export function tableFoodAsMealFood(ref: ReferenceFood): MealFood {
  return {
    id: null,
    name: ref.name_es,
    brand: null,
    source: 'reference',
    state: ref.state,
    carbs_per_100g: ref.carbs_per_100g,
    cooking_factor: null,
    unit_weight_g: null,
    unit_label: null,
    reference_db: ref.reference_db,
    reference_code: ref.reference_code,
    reference_description: ref.description_original,
    notes: null,
    photo_path: null,
    archived_at: null,
  }
}

/**
 * The results of the meal food search: first the catalog, then the
 * reference table, each sorted by searchFoods. An empty query (or only
 * spaces) gives nothing. A table food is left out if its copy is among the
 * catalog results, so the same food is not shown twice; a food with the
 * same name that is not its copy does not hide it.
 */
export function pickerResults(
  foods: readonly Food[],
  tableFoods: readonly MealFood[],
  query: string,
): { catalog: Food[]; table: MealFood[] } {
  if (query.trim() === '') return { catalog: [], table: [] }
  const catalog = searchFoods(foods, query)
  // By table and code: the same code can be in two tables.
  const key = (food: Pick<Food, 'reference_db' | 'reference_code'>) =>
    `${food.reference_db}:${food.reference_code}`
  const copied = new Set(
    catalog
      .filter((food) => isFromTable(food) && food.reference_code !== null)
      .map(key),
  )
  const table = searchFoods(
    tableFoods.filter((food) => !copied.has(key(food))),
    query,
  )
  return { catalog, table }
}

/**
 * The table foods of the tables the user has on (M26): an unknown value in
 * `tables` matches nothing.
 */
export function enabledTableFoods(
  refs: readonly ReferenceFood[],
  tables: readonly string[],
): ReferenceFood[] {
  return refs.filter((ref) => tables.includes(ref.reference_db))
}

/**
 * The copy of a reference table food that saveEntry looks for or inserts
 * (spec §6.2): named as in the table, without brand.
 */
export function tableFoodCopy(food: MealFood): NewTableFood {
  if (food.reference_code === null) {
    throw new Error('A reference table food has no code')
  }
  if (!isReferenceTable(food.reference_db)) {
    throw new Error('A reference table food has no table')
  }
  return {
    name: food.name,
    brand: null,
    source: 'reference',
    state: food.state,
    carbs_per_100g: food.carbs_per_100g,
    reference_db: food.reference_db,
    reference_code: food.reference_code,
    reference_description: food.reference_description,
  }
}
