import type { TablesInsert } from './database.types.ts'
import type { Food, MealFood } from './foods.ts'
import { isFromTable } from './foodText.ts'
import type { ReferenceFood } from './referenceFoods.ts'
import { isReferenceTable, type ReferenceTable } from './referenceTables.ts'
import { isExactName, normalizeForSearch, searchFoods } from './search.ts'

// The foods of the reference tables (spec §6.2, §6.5, §14 #51), shared by
// the meal screen and the catalog: they are used and looked at without
// saving anything, and copied to the catalog only when the meal, or an edit
// of the food, is saved. Kept apart from referenceFoods.ts, which imports
// the Supabase client.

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
 * The results of the food search, in one list (spec §6.2, UX-258): first the
 * foods called what was searched, then the saved ones, then the ones of the
 * reference tables; inside each group, the saved ones first and the order of
 * searchFoods. All are searched together, so a food that only has the
 * letters in the middle of a word ("Empanada" for "pan") does not show up if
 * there are better ones. An empty query (or only spaces) gives nothing.
 *
 * The same food is not shown twice. Of the table foods with the same name
 * only the first one stays (`tableFoods` comes in the order of
 * REFERENCE_TABLES), and none if among the results there is a saved copy of
 * one of them, or a saved food with that name, without a brand and eaten as
 * it is: the user already chose that value. One with a brand is told apart
 * by it, and one weighed raw does not replace the cooked one of the table.
 *
 * A table food whose copies are all outside the results (renamed) gives its
 * place to them, after the other saved ones: with its own value it would
 * show one food and open, or note, another.
 */
export function pickerResults(
  foods: readonly Food[],
  tableFoods: readonly MealFood[],
  query: string,
): MealFood[] {
  if (query.trim() === '') return []
  const found = searchFoods<MealFood>([...foods, ...tableFoods], query)
  // Only a table food has no id yet.
  const saved = found.filter((food) => food.id !== null)

  // By table and code: the same code can be in two tables.
  const key = (food: MealFood) => `${food.reference_db}:${food.reference_code}`
  const isCopy = (food: MealFood) =>
    isFromTable(food) &&
    food.reference_code !== null &&
    food.archived_at === null
  const copied = new Set(saved.filter(isCopy).map(key))
  const name = (food: MealFood) => normalizeForSearch(food.name)
  // By name, so a copy also hides the same food of the other tables.
  const shown = new Set([
    ...tableFoods.filter((food) => copied.has(key(food))).map(name),
    ...saved
      .filter((food) => food.brand === null && food.state === 'as_eaten')
      .map(name),
  ])

  // The copies that do not match, in place of an entry that would be shown.
  const copies = foods.filter(isCopy)
  const allCopied = new Set(copies.map(key))
  const replaced = found.filter(
    (food) =>
      food.id === null && !shown.has(name(food)) && allCopied.has(key(food)),
  )
  const replacedKeys = new Set(replaced.map(key))
  const renamed = copies.filter((food) => replacedKeys.has(key(food)))
  for (const food of replaced) shown.add(name(food))

  const table = found.filter((food) => {
    if (food.id !== null || shown.has(name(food))) return false
    shown.add(name(food))
    return true
  })

  const results = [...saved, ...renamed, ...table]
  const exact = new Set(results.filter((food) => isExactName(food, query)))
  return [...exact, ...results.filter((food) => !exact.has(food))]
}

/**
 * The copy of a reference table food that saveEntry looks for in the
 * catalog, or inserts if there is none (spec §6.2). Without user_id (column
 * default, auth.uid()).
 */
export type NewTableFood = Required<
  Pick<
    TablesInsert<'foods'>,
    | 'name'
    | 'brand'
    | 'source'
    | 'state'
    | 'carbs_per_100g'
    | 'reference_db'
    | 'reference_code'
    | 'reference_description'
  >
> & {
  source: 'reference'
  reference_db: ReferenceTable
  reference_code: string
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
