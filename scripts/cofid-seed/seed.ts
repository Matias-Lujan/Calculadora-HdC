// Pure functions of the CoFID seed (spec §5.2): amounts, the curated
// selection, the rows of reference_foods and the SQL of the migration.
// xlsx.ts reads the workbook; build.ts does the file reading and writing.

import { z } from 'zod'
import { cofidCarbsInGrams } from '../../src/domain/dose/index.ts'
import type { CofidCarbs } from '../../src/domain/dose/index.ts'
import { normalizeForSearch } from '../../src/lib/search.ts'

/** Most entries of the selection, so the table fits in one Supabase response. */
export const MAX_SELECTION = 999

export const CODE_COLUMN = 'Food Code'
export const NAME_COLUMN = 'Food Name'
export const AOAC_FIBER_COLUMN = 'AOAC fibre (g)'
export const NSP_FIBER_COLUMN = 'NSP (g)'

/** The columns of the carbs conversion, by their header in "1.3 Proximates". */
export const CARBS_COLUMNS: Readonly<Record<keyof CofidCarbs, string>> = {
  carbohydrate: 'Carbohydrate (g)',
  starch: 'Starch (g)',
  totalSugars: 'Total sugars (g)',
  glucose: 'Glucose (g)',
  galactose: 'Galactose (g)',
  fructose: 'Fructose (g)',
  sucrose: 'Sucrose (g)',
  maltose: 'Maltose (g)',
  lactose: 'Lactose (g)',
  oligosaccharide: 'Oligosaccharide (g)',
}

/** Every column the seed reads. */
export const REQUIRED_COLUMNS: readonly string[] = [
  CODE_COLUMN,
  NAME_COLUMN,
  ...Object.values(CARBS_COLUMNS),
  AOAC_FIBER_COLUMN,
  NSP_FIBER_COLUMN,
]

/**
 * A carbs value of a CoFID row. An empty galactose is 0: CoFID leaves it
 * empty when it was not measured, and the check that the six sugars add up
 * to the total sugars fails if it mattered. Empty or "N" oligosaccharides
 * are 0 too: the check that starch, sugars and oligosaccharides add up to
 * the carbohydrate fails if they mattered.
 */
export function parseCarbsValue(
  key: keyof CofidCarbs,
  text: string,
): number | null {
  if (key === 'galactose' && text === '') return 0
  if (key === 'oligosaccharide' && (text === '' || text === 'N')) return 0
  return parseCofidAmount(text)
}

/**
 * A CoFID amount ("12.3", "0") as a number. "Tr" (trace) is 0. Anything
 * else ("N", not measured; empty; values in parentheses, which are
 * estimates; exponents; negatives) is null.
 */
export function parseCofidAmount(text: string): number | null {
  if (text === 'Tr') return 0
  if (!/^\d+(\.\d+)?$/.test(text)) return null
  return Number(text)
}

const selectionSchema = z
  .array(
    z.strictObject({
      food_code: z.string().min(1),
      cofid_name: z.string().min(1),
      name_es: z.string().min(1),
    }),
  )
  .max(MAX_SELECTION)

export type SelectionEntry = z.infer<typeof selectionSchema>[number]

/**
 * Validates the curated list (selection.json). Besides the shape: names
 * without surrounding spaces, and no repeated `food_code` or name (names
 * are compared ignoring case and diacritics). Throws with every problem.
 */
export function parseSelection(raw: unknown): SelectionEntry[] {
  const parsed = selectionSchema.safeParse(raw)
  if (!parsed.success) {
    throw new Error(`La lista no es válida:\n${z.prettifyError(parsed.error)}`)
  }
  const problems: string[] = []
  const codes = new Set<string>()
  const names = new Map<string, string>()
  for (const entry of parsed.data) {
    if (entry.name_es !== entry.name_es.trim()) {
      problems.push(
        `${entry.food_code}: el nombre "${entry.name_es}" tiene espacios al principio o al final`,
      )
    }
    if (codes.has(entry.food_code)) {
      problems.push(`${entry.food_code}: el food_code está repetido`)
    }
    codes.add(entry.food_code)
    const key = normalizeForSearch(entry.name_es.trim())
    const previous = names.get(key)
    if (previous !== undefined) {
      problems.push(
        `${entry.food_code}: el nombre "${entry.name_es}" repite "${previous}"`,
      )
    } else {
      names.set(key, entry.name_es)
    }
  }
  if (problems.length > 0) {
    throw new Error(`La lista no es válida:\n${problems.join('\n')}`)
  }
  return parsed.data
}

/** One row of the sheet, as a map from column header to cell text. */
export type CofidRecord = ReadonlyMap<string, string>

/** One row of `reference_foods` (spec §7.1). */
export type SeedRow = {
  referenceCode: string
  descriptionOriginal: string
  nameEs: string
  state: 'as_eaten'
  carbsPer100g: number
  totalCarbsPer100g: number
  fiberPer100g: number
}

/**
 * The reference_foods rows of the selection, in its order. Carbs are
 * converted from monosaccharide equivalents to grams (`cofidCarbsInGrams`);
 * fiber is AOAC fibre or, when it is missing, NSP. Every problem of every
 * food is collected before failing, so a single run lists them all.
 */
export function buildRows(
  selection: readonly SelectionEntry[],
  records: readonly CofidRecord[],
): SeedRow[] {
  const selected = new Set(selection.map((entry) => entry.food_code))
  const problems: string[] = []
  const byCode = new Map<string, CofidRecord>()
  for (const record of records) {
    const code = record.get(CODE_COLUMN) ?? ''
    if (!selected.has(code)) continue
    if (byCode.has(code)) problems.push(`${code}: está repetido en la hoja`)
    else byCode.set(code, record)
  }

  const rows: SeedRow[] = []
  for (const entry of selection) {
    const code = entry.food_code
    const record = byCode.get(code)
    if (record === undefined) {
      problems.push(`${code}: no está en la hoja`)
      continue
    }
    const name = record.get(NAME_COLUMN) ?? ''
    if (name !== entry.cofid_name) {
      problems.push(
        `${code}: el nombre no coincide (lista: "${entry.cofid_name}", hoja: "${name}")`,
      )
      continue
    }
    const text = (column: string): string => record.get(column) ?? ''

    const values: Partial<CofidCarbs> = {}
    const missing: string[] = []
    for (const [key, column] of Object.entries(CARBS_COLUMNS) as [
      keyof CofidCarbs,
      string,
    ][]) {
      const value = parseCarbsValue(key, text(column))
      if (value === null) missing.push(`${column} = "${text(column)}"`)
      else values[key] = value
    }
    if (missing.length > 0) {
      problems.push(`${code}: falta ${missing.join(', ')}`)
      continue
    }
    const carbsValues = values as CofidCarbs
    const carbs = cofidCarbsInGrams(carbsValues)
    if (carbs === null) {
      const shown = Object.entries(CARBS_COLUMNS)
        .map(
          ([key, column]) =>
            `${column} ${carbsValues[key as keyof CofidCarbs]}`,
        )
        .join(', ')
      problems.push(`${code}: los HC no cierran (${shown})`)
      continue
    }
    const fiber =
      parseCofidAmount(text(AOAC_FIBER_COLUMN)) ??
      parseCofidAmount(text(NSP_FIBER_COLUMN))
    if (fiber === null) {
      problems.push(
        `${code}: no informa fibra (AOAC "${text(AOAC_FIBER_COLUMN)}", NSP "${text(NSP_FIBER_COLUMN)}")`,
      )
      continue
    }
    rows.push({
      referenceCode: code,
      descriptionOriginal: name,
      nameEs: entry.name_es,
      state: 'as_eaten',
      carbsPer100g: carbs,
      // Only to satisfy the table's CHECK (total = carbs + fiber); the app
      // uses carbs_per_100g. toPrecision drops binary noise.
      totalCarbsPer100g: Number((carbs + fiber).toPrecision(15)),
      fiberPer100g: fiber,
    })
  }
  if (problems.length > 0) {
    throw new Error(
      `Hay ${problems.length} problema(s) en la lista:\n${problems.join('\n')}`,
    )
  }
  return rows
}

function sqlText(text: string): string {
  return `'${text.replaceAll("'", "''")}'`
}

function sqlNumber(value: number): string {
  if (!Number.isFinite(value)) throw new Error(`número inválido: ${value}`)
  return String(value)
}

/** The SQL of the seed migration: replaces every CoFID row of the table. */
export function toSeedSql(rows: readonly SeedRow[]): string {
  if (rows.length === 0) throw new Error('No hay filas para el seed')
  const values = rows.map(
    (row) =>
      `  ('cofid', ${sqlText(row.referenceCode)}, ${sqlText(row.descriptionOriginal)}, ` +
      `${sqlText(row.nameEs)}, ${sqlText(row.state)}, ${sqlNumber(row.carbsPer100g)}, ` +
      `${sqlNumber(row.totalCarbsPer100g)}, ${sqlNumber(row.fiberPer100g)})`,
  )
  return `-- CoFID seed for reference_foods (spec §5.2, §7.1).
-- Generated by scripts/cofid-seed/build.ts from scripts/cofid-seed/selection.json
-- and the CoFID 2021 workbook. Do not edit: change the selection and
-- generate a new migration (CLAUDE.md, rule 6).
-- Source: Public Health England (2021). McCance and Widdowson's The
-- Composition of Foods Integrated Dataset 2021. Contains public sector
-- information licensed under the Open Government Licence v3.0.
delete from public.reference_foods where reference_db = 'cofid';
insert into public.reference_foods
  (reference_db, reference_code, description_original, name_es, state,
   carbs_per_100g, total_carbs_per_100g, fiber_per_100g)
values
${values.join(',\n')};
`
}
