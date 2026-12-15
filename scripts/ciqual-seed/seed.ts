// Pure functions of the Ciqual seed (spec §5.2): XML parsing, the curated
// selection, the rows of reference_foods and the SQL of the migration.
// build.ts does the file reading and writing.

import { z } from 'zod'
import { isValidCarbsPer100g } from '../../src/domain/dose/index.ts'
import { normalizeForSearch } from '../../src/lib/search.ts'

/** "Glucides (g/100 g)": available carbs, fiber not included. */
export const CARBS_CONST_CODE = 31000
/** "Fibres alimentaires (g/100 g)". */
export const FIBER_CONST_CODE = 34100

/** Most entries of the selection, so the table fits in one Supabase response. */
export const MAX_SELECTION = 999

const ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
}

function decodeEntities(text: string): string {
  return text.replace(
    /&(amp|lt|gt|quot|apos);/g,
    (_, name: string) => ENTITIES[name] ?? '',
  )
}

/**
 * The records `<tag>…</tag>` of a flat Ciqual XML file, one at a time, as a
 * map from field name to its trimmed and decoded text. Self-closing fields
 * (`<min missing=" " />`) are skipped. A generator, so the 69 MB compo file
 * is walked without building every record at once.
 */
export function* parseXmlRecords(
  xml: string,
  tag: string,
): Generator<Map<string, string>> {
  const open = `<${tag}>`
  const close = `</${tag}>`
  const field = /<(\w+)>([^<]*)<\/\1>/g
  let from = 0
  for (;;) {
    const start = xml.indexOf(open, from)
    if (start === -1) return
    const end = xml.indexOf(close, start)
    if (end === -1) throw new Error(`<${tag}> sin cerrar`)
    const body = xml.slice(start + open.length, end)
    const record = new Map<string, string>()
    for (const match of body.matchAll(field)) {
      record.set(match[1] ?? '', decodeEntities((match[2] ?? '').trim()))
    }
    yield record
    from = end + close.length
  }
}

/**
 * A Ciqual amount ("2,86", "0") as a number. "traces" is 0. Anything else
 * ("-", "< 2,2", empty, a dot as decimal separator) is null: the value is
 * missing or not precise enough to use.
 */
export function parseCiqualAmount(text: string): number | null {
  if (text === 'traces') return 0
  if (!/^\d+(,\d+)?$/.test(text)) return null
  return Number(text.replace(',', '.'))
}

const selectionSchema = z
  .array(
    z.strictObject({
      alim_code: z.number().int().positive(),
      ciqual_name: z.string().min(1),
      name_es: z.string().min(1),
    }),
  )
  .max(MAX_SELECTION)

export type SelectionEntry = z.infer<typeof selectionSchema>[number]

/**
 * Validates the curated list (selection.json). Besides the shape: names
 * without surrounding spaces, and no repeated `alim_code` or name (names are
 * compared ignoring case and diacritics). Throws with every problem found.
 */
export function parseSelection(raw: unknown): SelectionEntry[] {
  const parsed = selectionSchema.safeParse(raw)
  if (!parsed.success) {
    throw new Error(`La lista no es válida:\n${z.prettifyError(parsed.error)}`)
  }
  const problems: string[] = []
  const codes = new Set<number>()
  const names = new Map<string, string>()
  for (const entry of parsed.data) {
    if (entry.name_es !== entry.name_es.trim()) {
      problems.push(
        `${entry.alim_code}: el nombre "${entry.name_es}" tiene espacios al principio o al final`,
      )
    }
    if (codes.has(entry.alim_code)) {
      problems.push(`${entry.alim_code}: el alim_code está repetido`)
    }
    codes.add(entry.alim_code)
    const key = normalizeForSearch(entry.name_es.trim())
    const previous = names.get(key)
    if (previous !== undefined) {
      problems.push(
        `${entry.alim_code}: el nombre "${entry.name_es}" repite "${previous}"`,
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

/** One `<COMPO>` record, already reduced to what the seed uses. */
export type ConstituentAmount = {
  alimCode: number
  constCode: number
  amount: string
}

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
 * The reference_foods rows of the selection, in its order. `names` maps
 * each `alim_code` to its `alim_nom_fr`. Every problem of every food is
 * collected before failing, so a single run lists them all.
 */
export function buildRows(
  selection: readonly SelectionEntry[],
  names: ReadonlyMap<number, string>,
  amounts: readonly ConstituentAmount[],
): SeedRow[] {
  const byKey = new Map<string, string[]>()
  for (const a of amounts) {
    const key = `${a.alimCode}:${a.constCode}`
    const list = byKey.get(key)
    if (list) list.push(a.amount)
    else byKey.set(key, [a.amount])
  }

  const problems: string[] = []
  const rows: SeedRow[] = []
  for (const entry of selection) {
    const code = entry.alim_code
    const name = names.get(code)
    if (name === undefined) {
      problems.push(`${code}: no está en alim`)
      continue
    }
    if (name !== entry.ciqual_name) {
      problems.push(
        `${code}: el nombre no coincide (lista: "${entry.ciqual_name}", alim: "${name}")`,
      )
      continue
    }
    const amount = (constCode: number, label: string): number | null => {
      const list = byKey.get(`${code}:${constCode}`)
      if (!list) {
        problems.push(`${code}: no informa ${label} (${constCode})`)
        return null
      }
      if (list.length > 1) {
        problems.push(`${code}: ${label} (${constCode}) está repetido`)
        return null
      }
      const value = parseCiqualAmount(list[0] ?? '')
      if (value === null) {
        problems.push(
          `${code}: ${label} (${constCode}) no es un número válido: "${list[0]}"`,
        )
      }
      return value
    }
    const carbs = amount(CARBS_CONST_CODE, 'HC')
    const fiber = amount(FIBER_CONST_CODE, 'fibra')
    if (carbs === null || fiber === null) continue
    if (!isValidCarbsPer100g(carbs)) {
      problems.push(`${code}: HC ${carbs} no es un valor válido`)
      continue
    }
    rows.push({
      referenceCode: String(code),
      descriptionOriginal: name,
      nameEs: entry.name_es,
      state: 'as_eaten',
      carbsPer100g: carbs,
      // Only to satisfy the table's CHECK (total = carbs + fiber); the app
      // uses carbs_per_100g. toPrecision drops binary noise (2.86 + 0.63).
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

/** The SQL of the seed migration: replaces every Ciqual row of the table. */
export function toSeedSql(rows: readonly SeedRow[]): string {
  if (rows.length === 0) throw new Error('No hay filas para el seed')
  const values = rows.map(
    (row) =>
      `  ('ciqual', ${sqlText(row.referenceCode)}, ${sqlText(row.descriptionOriginal)}, ` +
      `${sqlText(row.nameEs)}, ${sqlText(row.state)}, ${sqlNumber(row.carbsPer100g)}, ` +
      `${sqlNumber(row.totalCarbsPer100g)}, ${sqlNumber(row.fiberPer100g)})`,
  )
  return `-- Ciqual seed for reference_foods (spec §5.2, §7.1).
-- Generated by scripts/ciqual-seed/build.ts from scripts/ciqual-seed/selection.json
-- and the Ciqual 2025 XML files. Do not edit: change the selection and
-- generate a new migration (CLAUDE.md, rule 6).
-- Source: Anses. 2025. Table de composition nutritionnelle des aliments
-- Ciqual. Licence Ouverte / Etalab 2.0.
delete from public.reference_foods where reference_db = 'ciqual';
insert into public.reference_foods
  (reference_db, reference_code, description_original, name_es, state,
   carbs_per_100g, total_carbs_per_100g, fiber_per_100g)
values
${values.join(',\n')};
`
}
