import type { Food, MealFood } from './foods.ts'
import { pickerResults } from './tableFoods.ts'

// What the food search shows (spec §6.2, UX-257), the same in Alimentos and
// in "Anotar". Without Supabase: the hook that reads the lists is
// useFoodSearch.ts.

/** One of the lists the search looks in. */
export type SearchedList<T> = {
  /** undefined: not loaded. */
  data: readonly T[] | undefined
  /** It could not be loaded, or there is no connection to load it. */
  failed: boolean
}

export type FoodSearch =
  | { status: 'loading' }
  /** Looked in everything: without results, there are none. */
  | { status: 'done'; results: MealFood[] }
  /** Not everything could be looked in: only what was found in the rest. */
  | { status: 'incomplete'; results: MealFood[] }

/**
 * What was found for `query`, by what is loaded. While a list loads there
 * are no results, not even the ones of the other: the order and what is
 * hidden depend on both. A list that loaded once is used even if reading it
 * again failed.
 */
export function foodSearch(
  foods: SearchedList<Food>,
  tableFoods: SearchedList<MealFood>,
  query: string,
): FoodSearch {
  const missing = [foods, tableFoods].filter((list) => list.data === undefined)
  if (missing.some((list) => !list.failed)) return { status: 'loading' }
  return {
    status: missing.length === 0 ? 'done' : 'incomplete',
    results: pickerResults(foods.data ?? [], tableFoods.data ?? [], query),
  }
}
