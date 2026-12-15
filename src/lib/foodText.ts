import { cookedGramsPer100gRaw, formatGrams } from '../domain/dose/index.ts'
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
