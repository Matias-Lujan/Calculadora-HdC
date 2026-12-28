import {
  cookedGramsPer100gRaw,
  formatCarbs,
  formatGrams,
} from '../domain/dose/index.ts'
import type { Food } from './foods.ts'
import { isReferenceTable, type ReferenceTable } from './referenceTables.ts'

// Texts about a food shared by the catalog (features/foods) and the meal
// screen (features/meals): a feature does not import another feature's
// internals (CLAUDE.md). Kept apart from foods.ts, which imports the
// Supabase client, so pure modules and their tests can use them.

/**
 * How much 100 g raw yield cooked, "100 g crudos rinden 260 g cocidos" (spec
 * §6.4), with the grams formatted by formatGrams. Only for display. null
 * when the factor is not valid or its yield overflows.
 */
export function cookedPer100gText(factor: number): string | null {
  const grams = cookedGramsPer100gRaw(factor)
  if (grams === null) return null
  return `100 g crudos rinden ${formatGrams(grams)} g cocidos`
}

/** The carbs of a food in a list: "78,0 g" and "cada 100 g". */
export type FoodKeyFigure = { amount: string; rest: string }

/**
 * The carbs of a food, in the lists of foods (UX-67, UX-256): "78,0 g" and,
 * under it, "cada 100 g", or "cada 100 g crudos" for a food eaten cooked.
 */
export function foodKeyFigure(
  food: Pick<Food, 'state' | 'carbs_per_100g'>,
): FoodKeyFigure {
  return {
    amount: `${formatCarbs(food.carbs_per_100g)} g`,
    rest: food.state === 'raw_cooked' ? 'cada 100 g crudos' : 'cada 100 g',
  }
}

/**
 * The table a food came from (spec §6.2, M26): picked from it, or its copy
 * in the catalog. null for any other food; ARGENFOODS foods were typed by
 * the user, so they do not count.
 */
export function tableOf(
  food: Pick<Food, 'source' | 'reference_db'>,
): ReferenceTable | null {
  return food.source === 'reference' && isReferenceTable(food.reference_db)
    ? food.reference_db
    : null
}

/** Whether a food came from one of the tables (tableOf). */
export function isFromTable(
  food: Pick<Food, 'source' | 'reference_db'>,
): boolean {
  return tableOf(food) !== null
}
