import { describe, expect, it } from 'vitest'
import {
  CARBS_CONST_CODE,
  FIBER_CONST_CODE,
  MAX_SELECTION,
  buildRows,
  parseCiqualAmount,
  parseSelection,
  parseXmlRecords,
  toSeedSql,
  type ConstituentAmount,
  type SeedRow,
  type SelectionEntry,
} from './seed.ts'

describe('parseCiqualAmount', () => {
  it.each([
    ['2,86', 2.86],
    ['0', 0],
    ['12', 12],
    ['0,05', 0.05],
    ['traces', 0],
  ])('%j → %s', (text, value) => {
    expect(parseCiqualAmount(text)).toBe(value)
  })

  it.each([
    '-',
    '< 0,5',
    '< 2,2',
    '',
    '1.5',
    'abc',
    ' 1',
    '1,',
    ',5',
    'Traces',
  ])('%j → null', (text) => {
    expect(parseCiqualAmount(text)).toBeNull()
  })
})

describe('parseXmlRecords', () => {
  const xml = `<?xml version="1.0" encoding="utf-8" ?>
<TABLE>
   <ALIM>
      <alim_code> 1000 </alim_code>
      <alim_nom_fr> Pâtes d&apos;Italie &amp; sauce &lt;x&gt; &quot;y&quot; </alim_nom_fr>
      <alim_nom_sci missing=" " />
   </ALIM>
   <ALIM>
      <alim_code> 1001 </alim_code>
      <alim_nom_fr> Gin </alim_nom_fr>
   </ALIM>
</TABLE>`

  it('reads each record, trims and decodes entities', () => {
    const records = [...parseXmlRecords(xml, 'ALIM')]
    expect(records).toHaveLength(2)
    expect(records[0]?.get('alim_code')).toBe('1000')
    expect(records[0]?.get('alim_nom_fr')).toBe(
      `Pâtes d'Italie & sauce <x> "y"`,
    )
    expect(records[1]?.get('alim_nom_fr')).toBe('Gin')
  })

  it('skips self-closing fields', () => {
    const [record] = [...parseXmlRecords(xml, 'ALIM')]
    expect(record?.has('alim_nom_sci')).toBe(false)
    expect([...(record?.keys() ?? [])]).toEqual(['alim_code', 'alim_nom_fr'])
  })

  it('reads a field after a self-closing one', () => {
    const [record] = [
      ...parseXmlRecords(
        '<COMPO><teneur> 2,86 </teneur><min missing=" " /><code_confiance> A </code_confiance></COMPO>',
        'COMPO',
      ),
    ]
    expect(record?.get('teneur')).toBe('2,86')
    expect(record?.get('code_confiance')).toBe('A')
  })

  it('decodes &amp;lt; only once', () => {
    const [record] = [...parseXmlRecords('<A><n>&amp;lt;</n></A>', 'A')]
    expect(record?.get('n')).toBe('&lt;')
  })

  it('returns nothing without records and fails on an unclosed one', () => {
    expect([...parseXmlRecords('<TABLE></TABLE>', 'ALIM')]).toEqual([])
    expect(() => [...parseXmlRecords('<ALIM><a>1</a>', 'ALIM')]).toThrow(
      'sin cerrar',
    )
  })
})

describe('parseSelection', () => {
  const entry = (
    alim_code: number,
    name_es: string,
    ciqual_name = 'Nom',
  ): SelectionEntry => ({ alim_code, ciqual_name, name_es })

  it('accepts a valid list', () => {
    const list = [entry(1, 'Arroz'), entry(2, 'Pan')]
    expect(parseSelection(list)).toEqual(list)
  })

  it.each([
    [[{ alim_code: 0, ciqual_name: 'a', name_es: 'b' }]],
    [[{ alim_code: 1.5, ciqual_name: 'a', name_es: 'b' }]],
    [[{ alim_code: 1, ciqual_name: '', name_es: 'b' }]],
    [[{ alim_code: 1, ciqual_name: 'a', name_es: 'b', extra: 1 }]],
    [[{ alim_code: '1', ciqual_name: 'a', name_es: 'b' }]],
    [{}],
  ])('rejects a malformed list %#', (raw) => {
    expect(() => parseSelection(raw)).toThrow('La lista no es válida')
  })

  it('rejects a repeated code', () => {
    expect(() => parseSelection([entry(1, 'Arroz'), entry(1, 'Pan')])).toThrow(
      '1: el alim_code está repetido',
    )
  })

  it('rejects a repeated name, ignoring case and diacritics', () => {
    expect(() =>
      parseSelection([entry(1, 'Ananá'), entry(2, 'ANANA')]),
    ).toThrow('2: el nombre "ANANA" repite "Ananá"')
  })

  it('rejects surrounding spaces', () => {
    expect(() => parseSelection([entry(1, ' Arroz')])).toThrow(
      'espacios al principio o al final',
    )
  })

  it(`accepts ${MAX_SELECTION} entries and rejects one more`, () => {
    const list = Array.from({ length: MAX_SELECTION + 1 }, (_, i) =>
      entry(i + 1, `Alimento ${i + 1}`),
    )
    expect(parseSelection(list.slice(0, MAX_SELECTION))).toHaveLength(
      MAX_SELECTION,
    )
    expect(() => parseSelection(list)).toThrow('La lista no es válida')
  })

  it('lists every problem together', () => {
    try {
      parseSelection([entry(1, 'Arroz '), entry(1, 'arroz')])
      expect.unreachable()
    } catch (error) {
      const message = (error as Error).message
      expect(message).toContain('espacios')
      expect(message).toContain('alim_code está repetido')
      expect(message).toContain('repite')
    }
  })
})

describe('buildRows', () => {
  const selection: SelectionEntry[] = [
    { alim_code: 9100, ciqual_name: 'Riz blanc, cuit', name_es: 'Arroz' },
  ]
  const names = new Map([[9100, 'Riz blanc, cuit']])
  const amounts = (carbs: string, fiber: string): ConstituentAmount[] => [
    { alimCode: 9100, constCode: CARBS_CONST_CODE, amount: carbs },
    { alimCode: 9100, constCode: FIBER_CONST_CODE, amount: fiber },
  ]

  it('builds a row with carbs as given and total = carbs + fiber', () => {
    expect(buildRows(selection, names, amounts('28,2', '1,4'))).toEqual([
      {
        referenceCode: '9100',
        descriptionOriginal: 'Riz blanc, cuit',
        nameEs: 'Arroz',
        state: 'as_eaten',
        carbsPer100g: 28.2,
        totalCarbsPer100g: 29.6,
        fiberPer100g: 1.4,
      },
    ])
  })

  it('keeps the total free of binary noise', () => {
    expect(2.86 + 0.63).not.toBe(3.49)
    const [row] = buildRows(selection, names, amounts('2,86', '0,63'))
    expect(row?.totalCarbsPer100g).toBe(3.49)
  })

  it('reads traces as 0', () => {
    const [row] = buildRows(selection, names, amounts('traces', 'traces'))
    expect(row).toMatchObject({
      carbsPer100g: 0,
      fiberPer100g: 0,
      totalCarbsPer100g: 0,
    })
  })

  it('ignores other foods and constituents', () => {
    const rows = buildRows(selection, names, [
      ...amounts('10', '1'),
      { alimCode: 1, constCode: CARBS_CONST_CODE, amount: '-' },
      { alimCode: 9100, constCode: 400, amount: '-' },
    ])
    expect(rows).toHaveLength(1)
  })

  it('fails on a code that is not in alim', () => {
    expect(() => buildRows(selection, new Map(), amounts('1', '1'))).toThrow(
      '9100: no está en alim',
    )
  })

  it('fails on a French name that does not match', () => {
    expect(() =>
      buildRows(selection, new Map([[9100, 'Riz brun']]), amounts('1', '1')),
    ).toThrow('9100: el nombre no coincide')
  })

  it('fails on missing fiber', () => {
    expect(() =>
      buildRows(selection, names, amounts('1', '1').slice(0, 1)),
    ).toThrow('9100: no informa fibra (34100)')
  })

  it('fails on repeated carbs', () => {
    expect(() =>
      buildRows(selection, names, [
        ...amounts('1', '1'),
        { alimCode: 9100, constCode: CARBS_CONST_CODE, amount: '1' },
      ]),
    ).toThrow('9100: HC (31000) está repetido')
  })

  it.each(['-', '< 0,5'])('fails on the value %j', (value) => {
    expect(() => buildRows(selection, names, amounts(value, '1'))).toThrow(
      `9100: HC (31000) no es un número válido: "${value}"`,
    )
  })

  it('fails on carbs above 100', () => {
    expect(() => buildRows(selection, names, amounts('100,5', '0'))).toThrow(
      '9100: HC 100.5 no es un valor válido',
    )
  })

  it('accepts carbs of exactly 100', () => {
    expect(buildRows(selection, names, amounts('100', '0'))).toHaveLength(1)
  })

  it('lists every problem together', () => {
    const many: SelectionEntry[] = [
      ...selection,
      { alim_code: 1, ciqual_name: 'x', name_es: 'Uno' },
      { alim_code: 2, ciqual_name: 'Deux', name_es: 'Dos' },
    ]
    const allNames = new Map([...names, [2, 'Deux']])
    try {
      buildRows(many, allNames, [
        { alimCode: 9100, constCode: CARBS_CONST_CODE, amount: '-' },
        { alimCode: 9100, constCode: FIBER_CONST_CODE, amount: '1' },
      ])
      expect.unreachable()
    } catch (error) {
      const message = (error as Error).message
      expect(message).toContain('Hay 4 problema(s)')
      expect(message).toContain('9100: HC (31000) no es un número válido')
      expect(message).toContain('1: no está en alim')
      expect(message).toContain('2: no informa HC (31000)')
      expect(message).toContain('2: no informa fibra (34100)')
    }
  })
})

describe('toSeedSql', () => {
  const row: SeedRow = {
    referenceCode: '9100',
    descriptionOriginal: "Pâtes d'Italie",
    nameEs: "D'Ana",
    state: 'as_eaten',
    carbsPer100g: 2.86,
    totalCarbsPer100g: 3.49,
    fiberPer100g: 0.63,
  }

  it('writes the delete, then the insert with ciqual and the source', () => {
    const sql = toSeedSql([row])
    expect(sql).toContain('Licence Ouverte / Etalab 2.0')
    const del = sql.indexOf(
      "delete from public.reference_foods where reference_db = 'ciqual';",
    )
    expect(del).toBeGreaterThan(-1)
    expect(sql.indexOf('insert into public.reference_foods')).toBeGreaterThan(
      del,
    )
    expect(sql).toContain(
      "  ('ciqual', '9100', 'Pâtes d''Italie', 'D''Ana', 'as_eaten', 2.86, 3.49, 0.63);\n",
    )
  })

  it('fails without rows', () => {
    expect(() => toSeedSql([])).toThrow('No hay filas')
  })

  it('fails with a number that SQL would not read', () => {
    expect(() => toSeedSql([{ ...row, fiberPer100g: Number.NaN }])).toThrow(
      'número inválido',
    )
  })
})
