import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import type { Tables } from './database.types.ts'
import { REFERENCE_TABLES, type ReferenceTable } from './referenceTables.ts'
import { supabase } from './supabase.ts'

// The reading of the reference tables (spec §5.2, §6.2) and of the user's
// copies of their foods, shared by the meal screen (features/meals) and the
// catalog (features/foods). What is done with them, without Supabase, is in
// tableFoods.ts.

type ReferenceFoodRow = Pick<
  Tables<'reference_foods'>,
  | 'reference_db'
  | 'reference_code'
  | 'description_original'
  | 'name_es'
  | 'state'
  | 'carbs_per_100g'
>

/**
 * A food of the reference tables (spec §5.2), as the meal screen reads it.
 * Only the rows of the tables the app brings (M26) of foods eaten as they
 * are (`as_eaten`) are read: a
 * `raw_cooked` one would need a cooking factor the table does not have
 * (spec §6.2, §14 #51).
 */
export const referenceFoodSchema = z.object({
  reference_db: z.enum(REFERENCE_TABLES),
  reference_code: z.string(),
  description_original: z.string(),
  name_es: z.string(),
  state: z.literal('as_eaten'),
  carbs_per_100g: z.number(),
}) satisfies z.ZodType<ReferenceFoodRow>

export type ReferenceFood = z.infer<typeof referenceFoodSchema>

/**
 * The foods of every table the app brings (spec §5.2, §6.2), in the order
 * of REFERENCE_TABLES, that are eaten as they are (`as_eaten`, spec §14
 * #51). One request per table, at the same time, so each one stays under
 * the 1000 rows a Supabase response is cut at. If one fails, it throws. Any
 * signed-in user can read them (spec §7.3).
 */
export async function fetchReferenceFoods(): Promise<ReferenceFood[]> {
  const rows = await Promise.all(
    REFERENCE_TABLES.map(async (db) => {
      const { data, error } = await supabase
        .from('reference_foods')
        .select(
          'reference_db, reference_code, description_original, name_es, state, carbs_per_100g',
        )
        .eq('reference_db', db)
        .eq('state', 'as_eaten')
      if (error) throw error
      return z.array(referenceFoodSchema).parse(data as unknown)
    }),
  )
  return rows.flat()
}

const copyIdSchema = z.object({ id: z.string() })

/**
 * The id of the user's copy of a reference table food (spec §6.2, §14 #51):
 * the oldest active one with that table and code, or null. Read from the
 * server (not the cache) before creating one, in case another screen did.
 */
export async function findTableFoodCopy(entry: {
  reference_db: ReferenceTable
  reference_code: string
}): Promise<string | null> {
  const { data, error } = await supabase
    .from('foods')
    .select('id')
    .eq('source', 'reference')
    .eq('reference_db', entry.reference_db)
    .eq('reference_code', entry.reference_code)
    .is('archived_at', null)
    .order('created_at')
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return data === null ? null : copyIdSchema.parse(data as unknown).id
}

// Outside the prefixes of the meals and the foods on purpose: saving one
// invalidates them, and the tables do not change with that.
export const referenceFoodsKey = ['reference-foods'] as const

/**
 * The foods of every table (spec §6.2), read once: they only change with a
 * migration, so they are never stale while the app is open.
 */
export function useReferenceFoods() {
  return useQuery({
    queryKey: referenceFoodsKey,
    queryFn: fetchReferenceFoods,
    staleTime: Infinity,
  })
}
