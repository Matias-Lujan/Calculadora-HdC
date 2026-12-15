import { describe, expect, it } from 'vitest'
import {
  AOAC_FIBER_COLUMN,
  CARBS_COLUMNS,
  CODE_COLUMN,
  NAME_COLUMN,
  NSP_FIBER_COLUMN,
  buildRows,
  parseCofidAmount,
  parseSelection,
  toSeedSql,
  type CofidRecord,
  type SeedRow,
  type SelectionEntry,
} from './seed.ts'
import { parseSharedStrings, parseSheet } from './xlsx.ts'

describe('parseCofidAmount', () => {
  it.each([
    ['12.3', 12.3],
    ['0', 0],
    ['Tr', 0],
  ])('%j → %s', (text, value) => {
    expect(parseCofidAmount(text)).toBe(value)
  })

  it.each(['N', '', '(0.5)', '1e-2', '-1'])('%j → null', (text) => {
    expect(parseCofidAmount(text)).toBeNull()
  })
})

describe('parseSharedStrings', () => {
  it('joins text split in runs, decodes entities and ignores phonetic text', () => {
    const xml =
      '<sst><si><t>Plain</t></si>' +
      '<si><r><t>Fish </t></r><r><t xml:space="preserve">&amp; chips</t></r></si>' +
      '<si><t>A&#10;B &lt;1&gt;</t><rPh><t>ignored</t></rPh></si></sst>'
    expect(parseSharedStrings(xml)).toEqual([
      'Plain',
      'Fish & chips',
      'A\nB <1>',
    ])
  })
})

describe('parseSheet', () => {
  it('puts each cell in its column and reads every text type', () => {
    const xml =
      '<sheetData><row r="1">' +
      '<c r="A1" t="s"><v>1</v></c>' +
      '<c r="C1" t="inlineStr"><is><t>inline</t></is></c>' +
      '<c r="D1" t="str"><v>formula</v></c>' +
      '<c r="E1"><v>2.5</v></c>' +
      '</row></sheetData>'
    expect(parseSheet(xml, ['zero', 'one'])).toEqual([
      ['one', '', 'inline', 'formula', '2.5'],
    ])
  })

  it('fails on an error cell', () => {
    const xml = '<row r="1"><c r="A1" t="e"><v>#N/A</v></c></row>'
    expect(() => parseSheet(xml, [])).toThrow('A1')
  })
})

const breadEntry: SelectionEntry = {
  food_code: '11-1145',
  cofid_name: 'Bread, white, average',
  name_es: 'Pan blanco',
}

/** A record with every carbs value at "0" and the given overrides. */
function record(
  code: string,
  name: string,
  overrides: Record<string, string> = {},
): CofidRecord {
  const cells: [string, string][] = [
    [CODE_COLUMN, code],
    [NAME_COLUMN, name],
    ...Object.values(CARBS_COLUMNS).map((c): [string, string] => [c, '0']),
    [AOAC_FIBER_COLUMN, '0'],
    [NSP_FIBER_COLUMN, '0'],
  ]
  const map = new Map(cells)
  for (const [column, text] of Object.entries(overrides)) map.set(column, text)
  return map
}

const bread = record('11-1145', 'Bread, white, average', {
  [CARBS_COLUMNS.carbohydrate]: '48.7',
  [CARBS_COLUMNS.starch]: '45.8',
  [CARBS_COLUMNS.totalSugars]: '3.0',
  [CARBS_COLUMNS.glucose]: 'Tr',
  [CARBS_COLUMNS.galactose]: '',
  [CARBS_COLUMNS.fructose]: '0.2',
  [CARBS_COLUMNS.sucrose]: 'Tr',
  [CARBS_COLUMNS.maltose]: '2.8',
  [CARBS_COLUMNS.oligosaccharide]: '',
  [AOAC_FIBER_COLUMN]: '2.9',
  [NSP_FIBER_COLUMN]: '2.1',
})

function only(entry: SelectionEntry, rec: CofidRecord): SeedRow {
  const rows = buildRows([entry], [rec])
  expect(rows).toHaveLength(1)
  return rows[0] as SeedRow
}

describe('buildRows', () => {
  it('converts a row: "Tr" = 0, empty galactose and oligosaccharides = 0, AOAC fiber', () => {
    const row = only(breadEntry, bread)
    // 45.8 × 10/11 + 0.2 + 2.8 × 20/21 ≈ 44.50
    expect(row.carbsPer100g).toBeCloseTo(44.503, 3)
    expect(row).toMatchObject({
      referenceCode: '11-1145',
      descriptionOriginal: 'Bread, white, average',
      nameEs: 'Pan blanco',
      state: 'as_eaten',
      fiberPer100g: 2.9,
    })
    expect(row.totalCarbsPer100g).toBe(
      Number((row.carbsPer100g + 2.9).toPrecision(15)),
    )
  })

  it('uses NSP fiber when AOAC is missing', () => {
    const rec = new Map(bread)
    rec.set(AOAC_FIBER_COLUMN, 'N')
    expect(only(breadEntry, rec).fiberPer100g).toBe(2.1)
  })

  it('fails without AOAC or NSP fiber', () => {
    const rec = new Map(bread)
    rec.set(AOAC_FIBER_COLUMN, 'N')
    rec.set(NSP_FIBER_COLUMN, '')
    expect(() => buildRows([breadEntry], [rec])).toThrow('no informa fibra')
  })

  it('accepts oligosaccharides that close the carbohydrate, without adding them', () => {
    const rec = new Map(bread)
    rec.set(CARBS_COLUMNS.carbohydrate, '50.7')
    rec.set(CARBS_COLUMNS.oligosaccharide, '2.0')
    expect(only(breadEntry, rec).carbsPer100g).toBeCloseTo(44.503, 3)
  })

  it('fails when the carbohydrate does not close (unreported oligosaccharides)', () => {
    const rec = new Map(bread)
    rec.set(CARBS_COLUMNS.carbohydrate, '50.7')
    expect(() => buildRows([breadEntry], [rec])).toThrow('los HC no cierran')
  })

  it('fails when an empty galactose would matter', () => {
    const rec = new Map(bread)
    rec.set(CARBS_COLUMNS.totalSugars, '4.0')
    rec.set(CARBS_COLUMNS.carbohydrate, '49.7')
    expect(() => buildRows([breadEntry], [rec])).toThrow('los HC no cierran')
  })

  it('fails on a sugar marked "N", naming it', () => {
    const rec = new Map(bread)
    rec.set(CARBS_COLUMNS.sucrose, 'N')
    expect(() => buildRows([breadEntry], [rec])).toThrow(
      'falta Sucrose (g) = "N"',
    )
  })

  it('fails on an empty sugar other than galactose', () => {
    const rec = new Map(bread)
    rec.set(CARBS_COLUMNS.glucose, '')
    expect(() => buildRows([breadEntry], [rec])).toThrow('Glucose (g)')
  })

  it('fails when the name does not match', () => {
    expect(() =>
      buildRows([{ ...breadEntry, cofid_name: 'Bread, brown' }], [bread]),
    ).toThrow('el nombre no coincide')
  })

  it('fails on a code repeated in the sheet and on a missing code', () => {
    expect(() => buildRows([breadEntry], [bread, bread])).toThrow(
      'está repetido en la hoja',
    )
    expect(() => buildRows([breadEntry], [])).toThrow('no está en la hoja')
  })

  it('lists every problem before failing', () => {
    const other: SelectionEntry = {
      food_code: '1',
      cofid_name: 'Other',
      name_es: 'Otro',
    }
    expect(() =>
      buildRows(
        [{ ...breadEntry, cofid_name: 'X' }, other],
        [
          bread,
          record('1', 'Other', {
            [AOAC_FIBER_COLUMN]: 'N',
            [NSP_FIBER_COLUMN]: 'N',
          }),
        ],
      ),
    ).toThrow('Hay 2 problema(s)')
  })
})

describe('parseSelection', () => {
  it('rejects repeated codes and names', () => {
    expect(() =>
      parseSelection([breadEntry, { ...breadEntry, name_es: 'Pán Blanco' }]),
    ).toThrow(/food_code está repetido[\s\S]*repite/)
  })
})

describe('toSeedSql', () => {
  it('escapes quotes and replaces the CoFID rows', () => {
    const sql = toSeedSql([{ ...only(breadEntry, bread), nameEs: "Pan d'oro" }])
    expect(sql).toContain(
      "delete from public.reference_foods where reference_db = 'cofid';",
    )
    expect(sql).toContain("'Pan d''oro'")
    expect(sql).toContain('Open Government Licence v3.0')
  })

  it('fails with no rows', () => {
    expect(() => toSeedSql([])).toThrow()
  })
})
