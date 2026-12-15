// The file side of a USDA seed (spec §5.2, §14 #50), shared by the SR Legacy
// seed (scripts/usda-seed/build.ts) and the FNDDS one
// (scripts/fndds-seed/build.ts): reads the command line, the curated list
// and the CSV files of FoodData Central, and writes the SQL of the migration.
//
// The output has to be a new, empty migration (`npx supabase migration new
// <name>`) or a preview file. It never overwrites a file with content: an
// applied migration is not edited (CLAUDE.md, rule 6).

import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  CARBS_NUTRIENT_ID,
  FIBER_NUTRIENT_ID,
  buildRows,
  parseCsvLine,
  parseSelection,
  toSeedSql,
  type NutrientAmount,
  type SeedSource,
} from './seed.ts'

function fail(message: string): never {
  console.error(message)
  process.exit(1)
}

export function runUsdaSeed({
  selectionFile,
  referenceDb,
  header,
  nutrientKey,
}: SeedSource & {
  selectionFile: string
  /**
   * The column of nutrient.csv that `nutrient_id` of food_nutrient.csv
   * refers to: `id` (1005) in SR Legacy, `nutrient_nbr` (205) in FNDDS.
   */
  nutrientKey: 'id' | 'nutrient_nbr'
}) {
  const [csvDirArg, outputFileArg] = process.argv.slice(2)
  if (!csvDirArg || !outputFileArg) {
    const script = path
      .relative(process.cwd(), process.argv[1] ?? 'build.ts')
      .replaceAll('\\', '/')
    fail(`Uso: node ${script} <carpeta con los CSV> <archivo .sql de salida>`)
  }
  const csvDir: string = csvDirArg
  const outputFile: string = outputFileArg
  if (existsSync(outputFile) && statSync(outputFile).size > 0) {
    fail(
      `${outputFile} ya existe y no está vacío. Una migración aplicada no se pisa: creá una nueva con npx supabase migration new.`,
    )
  }

  /**
   * Reads a CSV file and calls `onRow` with each data row, as a function from
   * column name to value. Fails if a column is missing or a line is malformed.
   */
  function readCsv(
    file: string,
    columns: readonly string[],
    onRow: (get: (column: string) => string) => void,
  ) {
    const fullPath = path.join(csvDir, file)
    if (!existsSync(fullPath)) fail(`No se encontró ${fullPath}`)
    const lines = readFileSync(fullPath, 'utf8')
      .replace(/^﻿/, '')
      .split(/\r?\n/)
    const parse = (index: number): string[] => {
      try {
        return parseCsvLine(lines[index] ?? '')
      } catch (error) {
        return fail(
          `${file}, línea ${index + 1}: ${error instanceof Error ? error.message : String(error)}`,
        )
      }
    }
    const csvHeader = parse(0)
    const positions = new Map<string, number>()
    for (const column of columns) {
      const position = csvHeader.indexOf(column)
      if (position === -1) fail(`${file}: falta la columna "${column}"`)
      positions.set(column, position)
    }
    for (let i = 1; i < lines.length; i++) {
      if (lines[i] === '') continue
      const fields = parse(i)
      if (fields.length !== csvHeader.length) {
        fail(
          `${file}, línea ${i + 1}: tiene ${fields.length} campos y el encabezado ${csvHeader.length}`,
        )
      }
      onRow((column) => fields[positions.get(column) ?? -1] ?? '')
    }
  }

  const selection = (() => {
    try {
      return parseSelection(JSON.parse(readFileSync(selectionFile, 'utf8')))
    } catch (error) {
      return fail(error instanceof Error ? error.message : String(error))
    }
  })()
  const selectedIds = new Set(selection.map((entry) => entry.fdc_id))

  const expectedNutrients = new Map([
    [String(CARBS_NUTRIENT_ID), 'Carbohydrate, by difference'],
    [String(FIBER_NUTRIENT_ID), 'Fiber, total dietary'],
  ])
  // Value of `nutrientKey` → nutrient id, for the two nutrients of the seed.
  const idByKey = new Map<string, number>()
  // How many rows of nutrient.csv have each value of `nutrientKey`.
  const keyCount = new Map<string, number>()
  const nutrientColumns = ['id', 'name', 'unit_name']
  if (nutrientKey !== 'id') nutrientColumns.push(nutrientKey)
  readCsv('nutrient.csv', nutrientColumns, (get) => {
    const key = get(nutrientKey)
    keyCount.set(key, (keyCount.get(key) ?? 0) + 1)
    const expected = expectedNutrients.get(get('id'))
    if (expected === undefined) return
    if (get('name') !== expected || get('unit_name') !== 'G') {
      fail(
        `nutrient.csv: el nutriente ${get('id')} es "${get('name')}" (${get('unit_name')}), se esperaba "${expected}" (G)`,
      )
    }
    idByKey.set(key, Number(get('id')))
  })
  for (const id of expectedNutrients.keys()) {
    const key = [...idByKey].find(([, value]) => String(value) === id)?.[0]
    if (key === undefined) fail(`nutrient.csv: falta el nutriente ${id}`)
    if (keyCount.get(key) !== 1) {
      fail(`nutrient.csv: ${nutrientKey} "${key}" no es de un solo nutriente`)
    }
  }

  const foods = new Map<number, string>()
  readCsv('food.csv', ['fdc_id', 'description'], (get) => {
    const id = Number(get('fdc_id'))
    if (selectedIds.has(id)) foods.set(id, get('description'))
  })

  const nutrients: NutrientAmount[] = []
  readCsv('food_nutrient.csv', ['fdc_id', 'nutrient_id', 'amount'], (get) => {
    const fdcId = Number(get('fdc_id'))
    if (!selectedIds.has(fdcId)) return
    const nutrientId = idByKey.get(get('nutrient_id'))
    if (nutrientId === undefined) return
    nutrients.push({ fdcId, nutrientId, amount: get('amount') })
  })

  const rows = (() => {
    try {
      return buildRows(selection, foods, nutrients)
    } catch (error) {
      return fail(error instanceof Error ? error.message : String(error))
    }
  })()

  writeFileSync(outputFile, toSeedSql(rows, { referenceDb, header }), 'utf8')

  // Public USDA values, not user data: printing them is fine.
  const width = Math.max(...rows.map((row) => row.nameEs.length))
  console.log(`${rows.length} alimentos → ${outputFile}\n`)
  console.log(`${'Nombre'.padEnd(width)}  Total  Fibra     HC`)
  for (const row of rows) {
    console.log(
      `${row.nameEs.padEnd(width)}  ${String(row.totalCarbsPer100g).padStart(5)}  ${String(row.fiberPer100g).padStart(5)}  ${row.carbsPer100g.toFixed(2).padStart(5)}`,
    )
  }
}
