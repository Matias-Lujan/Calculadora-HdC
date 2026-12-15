// Builds the CoFID seed migration of reference_foods (spec §5.2) from the
// curated list (selection.json) and the CoFID 2021 workbook. The workbook
// is public (Open Government Licence v3.0) but is not committed: download
// it from https://www.gov.uk/government/publications/composition-of-foods-integrated-dataset-cofid
// and put it into scripts/cofid-seed/data/.
//
// Run: node scripts/cofid-seed/build.ts <workbook .xlsx> <output .sql>
//
// The output has to be a new migration (`npx supabase migration new
// reference_foods_cofid_seed`, which creates it empty) or a preview file.
// It never overwrites a file with content: an applied migration is not
// edited (CLAUDE.md, rule 6).

import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  CODE_COLUMN,
  REQUIRED_COLUMNS,
  buildRows,
  parseSelection,
  toSeedSql,
  type CofidRecord,
} from './seed.ts'
import {
  parseSharedStrings,
  parseSheet,
  readZipEntry,
  sheetPath,
} from './xlsx.ts'

function fail(message: string): never {
  console.error(message)
  process.exit(1)
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

const [xlsxArg, outputFileArg] = process.argv.slice(2)
if (!xlsxArg || !outputFileArg) {
  fail(
    'Uso: node scripts/cofid-seed/build.ts <archivo .xlsx de CoFID> <archivo .sql de salida>',
  )
}
const outputFile: string = outputFileArg
if (existsSync(outputFile) && statSync(outputFile).size > 0) {
  fail(
    `${outputFile} ya existe y no está vacío. Una migración aplicada no se pisa: creá una nueva con npx supabase migration new.`,
  )
}
if (!existsSync(xlsxArg)) fail(`No se encontró ${xlsxArg}`)

const sheet = (() => {
  try {
    const zip = readFileSync(xlsxArg)
    const entry = (name: string): string =>
      readZipEntry(zip, name).toString('utf8')
    const shared = parseSharedStrings(entry('xl/sharedStrings.xml'))
    const file = sheetPath(
      entry('xl/workbook.xml'),
      entry('xl/_rels/workbook.xml.rels'),
      'Proximates',
    )
    return parseSheet(entry(file), shared)
  } catch (error) {
    return fail(`${xlsxArg}: ${message(error)}`)
  }
})()

const headerIndex = sheet.findIndex((row) => row[0] === CODE_COLUMN)
if (headerIndex === -1) fail(`No hay una fila de encabezados "${CODE_COLUMN}"`)
const headers = sheet[headerIndex] ?? []
const missingColumns = REQUIRED_COLUMNS.filter((c) => !headers.includes(c))
if (missingColumns.length > 0) {
  fail(
    `Faltan las columnas ${missingColumns.join(', ')}. Encabezados:\n${headers.join(' | ')}`,
  )
}

const records: CofidRecord[] = []
for (const row of sheet.slice(headerIndex + 1)) {
  if ((row[0] ?? '') === '') continue
  records.push(
    new Map(REQUIRED_COLUMNS.map((c) => [c, row[headers.indexOf(c)] ?? ''])),
  )
}

const selection = (() => {
  const file = path.join(import.meta.dirname, 'selection.json')
  try {
    return parseSelection(JSON.parse(readFileSync(file, 'utf8')))
  } catch (error) {
    return fail(message(error))
  }
})()

const rows = (() => {
  try {
    return buildRows(selection, records)
  } catch (error) {
    return fail(message(error))
  }
})()

writeFileSync(outputFile, toSeedSql(rows), 'utf8')

// Public CoFID values, not user data: printing them is fine.
const carbsColumn = 'Carbohydrate (g)'
const byCode = new Map(records.map((r) => [r.get(CODE_COLUMN) ?? '', r]))
const width = Math.max(...rows.map((row) => row.nameEs.length))
console.log(`${rows.length} alimentos → ${outputFile}\n`)
console.log(`${'Nombre'.padEnd(width)}  HC mono   HC g  Fibra`)
for (const row of rows) {
  const mono = byCode.get(row.referenceCode)?.get(carbsColumn) ?? ''
  console.log(
    `${row.nameEs.padEnd(width)}  ${mono.padStart(7)}  ${String(Number(row.carbsPer100g.toFixed(2))).padStart(5)}  ${String(row.fiberPer100g).padStart(5)}`,
  )
}
