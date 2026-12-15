// Builds the Ciqual seed migration of reference_foods (spec §5.2) from the
// curated list (selection.json) and the Ciqual 2025 XML files. The XML
// files are public (Licence Ouverte / Etalab 2.0) but are not committed:
// download them from https://ciqual.anses.fr and put alim_2025_11_03.xml
// and compo_2025_11_03.xml into scripts/ciqual-seed/data/.
//
// Run: node scripts/ciqual-seed/build.ts <folder with the XML files> <output .sql>
//
// The output has to be a new migration (`npx supabase migration new
// reference_foods_ciqual_seed`, which creates it empty) or a preview file.
// It never overwrites a file with content: an applied migration is not
// edited (CLAUDE.md, rule 6).

import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  CARBS_CONST_CODE,
  FIBER_CONST_CODE,
  buildRows,
  parseSelection,
  parseXmlRecords,
  toSeedSql,
  type ConstituentAmount,
} from './seed.ts'

const ALIM_FILE = 'alim_2025_11_03.xml'
const COMPO_FILE = 'compo_2025_11_03.xml'

function fail(message: string): never {
  console.error(message)
  process.exit(1)
}

const [xmlDirArg, outputFileArg] = process.argv.slice(2)
if (!xmlDirArg || !outputFileArg) {
  fail(
    'Uso: node scripts/ciqual-seed/build.ts <carpeta con los XML> <archivo .sql de salida>',
  )
}
const xmlDir: string = xmlDirArg
const outputFile: string = outputFileArg
if (existsSync(outputFile) && statSync(outputFile).size > 0) {
  fail(
    `${outputFile} ya existe y no está vacío. Una migración aplicada no se pisa: creá una nueva con npx supabase migration new.`,
  )
}

function readXml(file: string): string {
  const fullPath = path.join(xmlDir, file)
  if (!existsSync(fullPath)) fail(`No se encontró ${fullPath}`)
  return readFileSync(fullPath, 'utf8')
}

function* records(file: string, tag: string): Generator<Map<string, string>> {
  const xml = readXml(file)
  try {
    yield* parseXmlRecords(xml, tag)
  } catch (error) {
    fail(`${file}: ${error instanceof Error ? error.message : String(error)}`)
  }
}

/** The integer value of a field, or a failure naming the file and field. */
function intField(
  file: string,
  record: Map<string, string>,
  field: string,
): number {
  const text = record.get(field)
  if (text === undefined || !/^\d+$/.test(text)) {
    fail(`${file}: un registro tiene "${field}" inválido: "${text ?? ''}"`)
  }
  return Number(text)
}

const selection = (() => {
  const file = path.join(import.meta.dirname, 'selection.json')
  try {
    return parseSelection(JSON.parse(readFileSync(file, 'utf8')))
  } catch (error) {
    return fail(error instanceof Error ? error.message : String(error))
  }
})()
const selectedCodes = new Set(selection.map((entry) => entry.alim_code))

const names = new Map<number, string>()
for (const record of records(ALIM_FILE, 'ALIM')) {
  const code = intField(ALIM_FILE, record, 'alim_code')
  if (selectedCodes.has(code)) names.set(code, record.get('alim_nom_fr') ?? '')
}

const amounts: ConstituentAmount[] = []
for (const record of records(COMPO_FILE, 'COMPO')) {
  const alimCode = intField(COMPO_FILE, record, 'alim_code')
  if (!selectedCodes.has(alimCode)) continue
  const constCode = intField(COMPO_FILE, record, 'const_code')
  if (constCode !== CARBS_CONST_CODE && constCode !== FIBER_CONST_CODE) continue
  amounts.push({ alimCode, constCode, amount: record.get('teneur') ?? '' })
}

const rows = (() => {
  try {
    return buildRows(selection, names, amounts)
  } catch (error) {
    return fail(error instanceof Error ? error.message : String(error))
  }
})()

writeFileSync(outputFile, toSeedSql(rows), 'utf8')

// Public Ciqual values, not user data: printing them is fine.
const width = Math.max(...rows.map((row) => row.nameEs.length))
console.log(`${rows.length} alimentos → ${outputFile}\n`)
console.log(`${'Nombre'.padEnd(width)}     HC  Fibra  Total`)
for (const row of rows) {
  console.log(
    `${row.nameEs.padEnd(width)}  ${String(row.carbsPer100g).padStart(5)}  ${String(row.fiberPer100g).padStart(5)}  ${String(row.totalCarbsPer100g).padStart(5)}`,
  )
}
