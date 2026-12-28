import { describe, expect, it } from 'vitest'
import type { Food, MealFood } from './foods.ts'
import type { ReferenceFood } from './referenceFoods.ts'
import {
  pickerResults,
  tableFoodAsMealFood,
  tableFoodCopy,
} from './tableFoods.ts'

// Invented data: the codes and values are not the real USDA ones.

function ref(
  code: string,
  name: string,
  carbs = 20,
  description = `Invented ${code}`,
): ReferenceFood {
  return {
    reference_db: 'usda_fdc',
    reference_code: code,
    description_original: description,
    name_es: name,
    state: 'as_eaten',
    carbs_per_100g: carbs,
  }
}

/** An invented entry of the table of France. */
function ciqual(code: string, name: string, carbs = 30): ReferenceFood {
  return { ...ref(code, name, carbs), reference_db: 'ciqual' }
}

const table: MealFood[] = [
  ref('900001', 'Banana'),
  ref('900002', 'Arroz blanco hervido'),
  ref('900003', 'Arroz integral hervido'),
  ref('900004', 'Arroz parboil hervido'),
  ref('900005', 'Puré de papas'),
  ref('900006', 'Manzana con cáscara'),
].map(tableFoodAsMealFood)

const manual: Food = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Banana',
  brand: null,
  source: 'manual',
  state: 'as_eaten',
  carbs_per_100g: 21,
  cooking_factor: null,
  unit_weight_g: null,
  unit_label: null,
  reference_db: null,
  reference_code: null,
  reference_description: null,
  notes: null,
  photo_path: null,
  archived_at: null,
}

/** The user's copy in the catalog of a table food. */
function copyOf(food: MealFood, id: string, change: Partial<Food> = {}): Food {
  return { ...food, id, ...change }
}

const names = (foods: readonly { name: string }[]) =>
  foods.map((food) => food.name)

describe('tableFoodAsMealFood', () => {
  it('copies every column, without id, brand, factor or unit', () => {
    expect(
      tableFoodAsMealFood(ref('900007', 'Papa hervida', 11.459999999999999)),
    ).toEqual({
      id: null,
      name: 'Papa hervida',
      brand: null,
      source: 'reference',
      state: 'as_eaten',
      carbs_per_100g: 11.459999999999999,
      cooking_factor: null,
      unit_weight_g: null,
      unit_label: null,
      reference_db: 'usda_fdc',
      reference_code: '900007',
      reference_description: 'Invented 900007',
      notes: null,
      photo_path: null,
      archived_at: null,
    })
  })

  it('keeps 0 g of HC and the state of the entry', () => {
    const food = tableFoodAsMealFood(ref('900008', 'Huevo duro', 0))
    expect(food.carbs_per_100g).toBe(0)
    expect(food.state).toBe('as_eaten')
    expect(food.cooking_factor).toBeNull()
  })

  it('does not modify the entry', () => {
    const entry = ref('900009', 'Pera')
    const before = structuredClone(entry)
    tableFoodAsMealFood(entry)
    expect(entry).toEqual(before)
  })
})

describe('pickerResults', () => {
  it.each(['', ' ', '   \t '])('an empty query (%j) gives nothing', (query) => {
    expect(pickerResults([manual], table, query)).toEqual([])
  })

  it('searches without diacritics: "pure" finds "Puré de papas"', () => {
    expect(names(pickerResults([], table, 'pure'))).toEqual(['Puré de papas'])
  })

  it('words in any order: "hervido arroz" gives the three boiled rices, sorted', () => {
    for (const query of ['arroz hervido', 'hervido arroz', 'HERVIDO  Arroz']) {
      expect(names(pickerResults([], table, query))).toEqual([
        'Arroz blanco hervido',
        'Arroz integral hervido',
        'Arroz parboil hervido',
      ])
    }
  })

  it('without an exact name, the saved ones first, then the table, each sorted', () => {
    const other: Food = { ...manual, id: 'x2', name: 'Arroz casero hervido' }
    expect(names(pickerResults([manual, other], table, 'arr'))).toEqual([
      'Arroz casero hervido',
      'Arroz blanco hervido',
      'Arroz integral hervido',
      'Arroz parboil hervido',
    ])
  })

  it('a copy among the results hides its table entry', () => {
    const banana = table[0]
    if (banana === undefined) throw new Error('no banana')
    const copy = copyOf(banana, 'c1', { carbs_per_100g: 25 })
    expect(pickerResults([copy], table, 'banana')).toEqual([copy])
  })

  describe('a renamed copy that does not match', () => {
    const banana = tableFoodAsMealFood(ref('900001', 'Banana', 20.2))
    const chips = tableFoodAsMealFood(ref('900030', 'Banana frita'))
    const yellow = copyOf(banana, 'c1', {
      name: 'Fruta amarilla',
      carbs_per_100g: 25,
    })

    it('is shown in place of its entry, with its name and value', () => {
      expect(pickerResults([yellow], [banana], 'banana')).toEqual([yellow])
    })

    it('goes after the saved ones that match and before the table', () => {
      const cake: Food = { ...manual, id: 'k1', name: 'Torta de banana' }
      expect(pickerResults([yellow, cake], [banana, chips], 'banana')).toEqual([
        cake,
        yellow,
        chips,
      ])
    })

    it('also hides the same name of the other tables, whichever it copies', () => {
      const french = tableFoodAsMealFood(ciqual('77', 'BANANA'))
      const ofFrench = copyOf(french, 'c2', { name: 'Fruta francesa' })
      const both = [banana, french]
      expect(pickerResults([yellow], both, 'banana')).toEqual([yellow])
      expect(pickerResults([ofFrench], both, 'banana')).toEqual([ofFrench])
    })

    it('is not shown if the search does not find its entry', () => {
      expect(pickerResults([yellow], [banana, chips], 'frita')).toEqual([chips])
    })

    it('is not added if another copy, or a food with that name, is there', () => {
      const other = copyOf(banana, 'c3', { name: 'Banana chica' })
      expect(pickerResults([yellow, other], [banana], 'banana')).toEqual([
        other,
      ])
      expect(pickerResults([yellow, manual], [banana], 'banana')).toEqual([
        manual,
      ])
    })

    it('two copies that do not match are both shown', () => {
      const other = copyOf(banana, 'c3', { name: 'Fruta chica' })
      expect(pickerResults([yellow, other], [banana], 'banana')).toEqual([
        yellow,
        other,
      ])
    })

    it('archived, it does not count: the entry is shown', () => {
      const archived = { ...yellow, archived_at: '2026-12-01T12:00:00Z' }
      expect(pickerResults([archived], [banana], 'banana')).toEqual([banana])
    })
  })

  it('a renamed copy that matches hides its entry', () => {
    const banana = table[0]
    if (banana === undefined) throw new Error('no banana')
    const copy = copyOf(banana, 'c1', { name: 'Banana de la feria' })
    expect(pickerResults([copy], table, 'banana')).toEqual([copy])
  })

  it('an ARGENFOODS or manual food with only the same code does not hide it', () => {
    const argenfoods: Food = {
      ...manual,
      id: 'a1',
      name: 'Banana de la feria',
      source: 'reference',
      reference_db: 'argenfoods',
      reference_code: '900001',
    }
    const manualWithCode: Food = {
      ...manual,
      id: 'm2',
      name: 'Banana de casa',
      reference_code: '900001',
    }
    const results = pickerResults([argenfoods, manualWithCode], table, 'banana')
    expect(results).toHaveLength(3)
    expect(results).toContain(table[0])
  })

  it('a copy only hides its own entry', () => {
    const rice = table[1]
    if (rice === undefined) throw new Error('no rice')
    const copy = copyOf(rice, 'c2')
    expect(names(pickerResults([copy], table, 'arroz'))).toEqual([
      'Arroz blanco hervido',
      'Arroz integral hervido',
      'Arroz parboil hervido',
    ])
  })

  it('no matches gives nothing', () => {
    expect(pickerResults([manual], table, 'zzz')).toEqual([])
  })

  it('an empty table only searches the saved foods', () => {
    expect(pickerResults([manual], [], 'banana')).toEqual([manual])
  })

  it('does not modify its inputs', () => {
    const foods = [manual]
    const before = structuredClone({ foods, table })
    pickerResults(foods, table, 'a')
    expect({ foods, table }).toEqual(before)
  })
})

describe('tableFoodCopy', () => {
  it('the columns of the copy, exactly', () => {
    const food = tableFoodAsMealFood(ref('900010', 'Polenta cocida', 13.16))
    expect(tableFoodCopy(food)).toEqual({
      name: 'Polenta cocida',
      brand: null,
      source: 'reference',
      state: 'as_eaten',
      carbs_per_100g: 13.16,
      reference_db: 'usda_fdc',
      reference_code: '900010',
      reference_description: 'Invented 900010',
    })
  })

  it('has no id or user_id', () => {
    const copy = tableFoodCopy(tableFoodAsMealFood(ref('900011', 'Kiwi')))
    expect(Object.keys(copy)).not.toContain('id')
    expect(Object.keys(copy)).not.toContain('user_id')
  })

  it('throws without a code', () => {
    const food: MealFood = {
      ...tableFoodAsMealFood(ref('900012', 'Uva')),
      reference_code: null,
    }
    expect(() => tableFoodCopy(food)).toThrow()
  })

  it('a Ciqual entry gives a Ciqual copy', () => {
    const food = tableFoodAsMealFood(ciqual('1000', 'Ñoquis'))
    expect(food.reference_db).toBe('ciqual')
    expect(tableFoodCopy(food)).toMatchObject({
      reference_db: 'ciqual',
      reference_code: '1000',
    })
  })

  it.each([null, 'argenfoods'] as const)(
    'throws with reference_db %j',
    (db) => {
      const food: MealFood = {
        ...tableFoodAsMealFood(ref('900013', 'Pera')),
        reference_db: db,
      }
      expect(() => tableFoodCopy(food)).toThrow()
    },
  )
})

describe('two tables (M26)', () => {
  const usda1000 = tableFoodAsMealFood(ref('1000', 'Ñoquis de papa'))
  const ciqual1000 = tableFoodAsMealFood(ciqual('1000', 'Ñoquis de sémola'))

  it('a USDA copy with code 1000 does not hide the Ciqual entry 1000', () => {
    const copy = copyOf(usda1000, '00000000-0000-4000-8000-0000000000e1')
    expect(pickerResults([copy], [usda1000, ciqual1000], 'ñoquis')).toEqual([
      copy,
      ciqual1000,
    ])
  })

  it('a Ciqual copy hides only the Ciqual entry', () => {
    const copy = copyOf(ciqual1000, '00000000-0000-4000-8000-0000000000e2')
    expect(pickerResults([copy], [usda1000, ciqual1000], 'ñoquis')).toEqual([
      copy,
      usda1000,
    ])
  })

  const usdaBagel = tableFoodAsMealFood(ref('2000', 'Bagel'))
  const ciqualBagel = tableFoodAsMealFood(ciqual('2001', 'BÁGEL'))

  it('of two tables with the same name, only the first one stays (M32)', () => {
    const bagels = [usdaBagel, ciqualBagel]
    expect(pickerResults([], bagels, 'bagel')).toEqual([usdaBagel])
  })

  it('a copy of either one hides both', () => {
    for (const food of [usdaBagel, ciqualBagel]) {
      const copy = copyOf(food, 'c1', { name: 'Bagel de la esquina' })
      expect(pickerResults([copy], [usdaBagel, ciqualBagel], 'bagel')).toEqual([
        copy,
      ])
    }
  })

  it('a food of the user with the letters in the middle of a word does not show up if a table food matches better', () => {
    const own: Food = { ...manual, name: 'Empanada' }
    const bread = tableFoodAsMealFood(ref('2002', 'Pan árabe'))
    expect(pickerResults([own], [bread], 'pan')).toEqual([bread])
  })
})

describe('the exact name first, and no two alike (UX-258)', () => {
  const saved = (name: string, change: Partial<Food> = {}): Food => ({
    ...manual,
    id: `saved-${name}`,
    name,
    ...change,
  })
  const banana = tableFoodAsMealFood(ref('3000', 'Banana'))
  const chips = tableFoodAsMealFood(ref('3001', 'Banana frita'))
  const cake = saved('Torta de banana')

  it.each(['banana', 'Bananas', 'plátano'])(
    '%j: the banana, then the saved cake, then the rest of the table',
    (query) => {
      expect(pickerResults([cake], [chips, banana], query)).toEqual([
        banana,
        cake,
        chips,
      ])
    },
  )

  it('without the whole name yet, the saved ones first', () => {
    expect(pickerResults([cake], [banana], 'banan')).toEqual([cake, banana])
  })

  it('a saved food without brand hides the one of the table, also with other accents', () => {
    const own = saved('BANÁNA', { carbs_per_100g: 25 })
    expect(pickerResults([own], [banana, chips], 'banana')).toEqual([
      own,
      chips,
    ])
  })

  it('it hides the same name of every table', () => {
    const own = saved('Bagel')
    const usdaBagel = tableFoodAsMealFood(ref('3002', 'Bagel'))
    const ciqualBagel = tableFoodAsMealFood(ciqual('3003', 'Bagel'))
    expect(pickerResults([own], [usdaBagel, ciqualBagel], 'bagel')).toEqual([
      own,
    ])
  })

  it('with a brand, both are shown, the saved one first', () => {
    const own = saved('Banana', { brand: 'Marca inventada' })
    expect(pickerResults([own], [banana], 'banana')).toEqual([own, banana])
  })

  it('one weighed raw does not hide it, with or without how much it yields', () => {
    for (const cooking_factor of [null, 2.5]) {
      const own = saved('Banana', { state: 'raw_cooked', cooking_factor })
      expect(pickerResults([own], [banana], 'banana')).toEqual([own, banana])
    }
  })

  it('a saved food with another name does not hide it', () => {
    const own = saved('Banana chica')
    expect(pickerResults([own], [banana], 'banana')).toEqual([banana, own])
  })

  it('two saved foods with the same name are both shown', () => {
    const one = saved('Banana', { id: 's1' })
    const two = saved('Banana', { id: 's2', carbs_per_100g: 23 })
    expect(pickerResults([one, two], [banana], 'banana')).toEqual([one, two])
  })
})

describe('pickerResults, more edge cases (tester)', () => {
  const extra: MealFood[] = [
    ref('900020', 'Ñoquis de papa hervidos'),
    ref('900021', 'Piña en almíbar'),
    ref('900022', 'Arroz blanco de grano largo hervido sin sal'),
  ].map(tableFoodAsMealFood)
  const all = [...table, ...extra]

  it('many words must all match, in any order', () => {
    expect(
      names(pickerResults([], all, 'sin largo hervido arroz grano')),
    ).toEqual(['Arroz blanco de grano largo hervido sin sal'])
    expect(
      names(pickerResults([], all, 'arroz hervido blanco largo xyz')),
    ).toEqual([])
  })

  it('ñ and diacritics are ignored both ways', () => {
    for (const query of ['noquis', 'ÑOQUIS', 'ñoquis']) {
      expect(names(pickerResults([], all, query))).toEqual([
        'Ñoquis de papa hervidos',
      ])
    }
    expect(names(pickerResults([], all, 'PINA ALMIBAR'))).toEqual([
      'Piña en almíbar',
    ])
    expect(names(pickerResults([], all, 'puré'))).toEqual(['Puré de papas'])
  })

  it('leading, trailing and repeated spaces do not change the results', () => {
    expect(pickerResults([], all, '  arroz    blanco  ')).toEqual(
      pickerResults([], all, 'arroz blanco'),
    )
  })

  it('two copies of the same code: both shown, the entry hidden', () => {
    const banana = table[0]
    if (banana === undefined) throw new Error('no banana')
    const first = copyOf(banana, 'c1')
    const second = copyOf(banana, 'c2', { carbs_per_100g: 22 })
    const results = pickerResults([first, second], table, 'banana')
    expect(results.map((food) => food.id).toSorted()).toEqual(['c1', 'c2'])
  })

  it('a copy hides its entry even with a different name, if both match', () => {
    const rice = table[1]
    if (rice === undefined) throw new Error('no rice')
    const copy = copyOf(rice, 'c3', { name: 'Arroz de casa' })
    expect(names(pickerResults([copy], table, 'arroz'))).toEqual([
      'Arroz de casa',
      'Arroz integral hervido',
      'Arroz parboil hervido',
    ])
  })

  it('a label food with a USDA code does not hide the entry', () => {
    const label: Food = {
      ...manual,
      id: 'l1',
      name: 'Banana en caja',
      source: 'label',
      reference_db: 'usda_fdc',
      reference_code: '900001',
    }
    expect(names(pickerResults([label], table, 'banana'))).toEqual([
      'Banana',
      'Banana en caja',
    ])
  })

  it('a renamed USDA copy without a code hides nothing', () => {
    const banana = table[0]
    if (banana === undefined) throw new Error('no banana')
    const noCode = copyOf(banana, 'c4', {
      name: 'Banana de la feria',
      reference_code: null,
    })
    expect(names(pickerResults([noCode], table, 'banana'))).toEqual([
      'Banana',
      'Banana de la feria',
    ])
  })
})

describe('same name in two tables that are not the simple one (tester)', () => {
  // Their HC differ, so which one stays changes the dose: the one that comes
  // first in the order of REFERENCE_TABLES, not the lower or higher value.
  it('keeps the one that comes first in the input', () => {
    const fndds = tableFoodAsMealFood({
      ...ref('4000', 'Lasaña', 15),
      reference_db: 'usda_fndds',
    })
    const france = tableFoodAsMealFood(ciqual('4001', 'LASAÑA', 11))
    const uk = tableFoodAsMealFood({
      ...ref('4002', 'Lasaña', 13),
      reference_db: 'cofid',
    })
    expect(pickerResults([], [fndds, france, uk], 'lasaña')).toEqual([fndds])
    expect(pickerResults([], [france, uk], 'lasaña')).toEqual([france])
  })
})
