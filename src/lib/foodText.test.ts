import { describe, expect, it } from 'vitest'
import {
  cookedPer100gText,
  foodKeyFigure,
  isFromTable,
  tableOf,
} from './foodText.ts'

describe('cookedPer100gText', () => {
  it.each([
    [2.6, '100 g crudos rinden 260 g cocidos'],
    [1.1, '100 g crudos rinden 110 g cocidos'],
    [10 / 3, '100 g crudos rinden 333,3 g cocidos'],
    [8 / 3, '100 g crudos rinden 266,7 g cocidos'],
    [2.6805, '100 g crudos rinden 268,1 g cocidos'],
    [0.9, '100 g crudos rinden 90 g cocidos'],
    // 1.0045 * 100 is 100.44999999999999: multiplying in binary shows 100,4.
    [1.0045, '100 g crudos rinden 100,5 g cocidos'],
    // 100.35 / 100 is 1.0034999999999998: normalized, it is shown as 100,4.
    [100.35 / 100, '100 g crudos rinden 100,4 g cocidos'],
    [4, '100 g crudos rinden 400 g cocidos'],
    [0.001, '100 g crudos rinden 0,1 g cocidos'],
    // formatGrams follows the "es" locale: no separator with 4 digits.
    [12.5, '100 g crudos rinden 1250 g cocidos'],
  ])('%s → %j', (factor, text) => {
    expect(cookedPer100gText(factor)).toBe(text)
  })

  it.each([0, -1, NaN, Infinity, -Infinity, 1e307, Number.MAX_VALUE])(
    '%s → null',
    (factor) => {
      expect(cookedPer100gText(factor)).toBeNull()
    },
  )
})

describe('isFromTable and tableOf', () => {
  it.each(['usda_fdc', 'ciqual'] as const)(
    'a %s food, picked or copied, is from its table',
    (db) => {
      const food = { source: 'reference', reference_db: db } as const
      expect(isFromTable(food)).toBe(true)
      expect(tableOf(food)).toBe(db)
    },
  )

  it.each([
    ['reference', 'argenfoods'],
    ['reference', null],
    ['manual', null],
    ['label', null],
    ['manual', 'usda_fdc'],
    ['label', 'usda_fdc'],
    ['manual', 'ciqual'],
    ['label', 'ciqual'],
  ] as const)('%s with %s is not', (source, referenceDb) => {
    expect(isFromTable({ source, reference_db: referenceDb })).toBe(false)
    expect(tableOf({ source, reference_db: referenceDb })).toBeNull()
  })
})

describe('cookedPer100gText: more edges', () => {
  it.each([
    [-0, null],
    [4.0004, '100 g crudos rinden 400 g cocidos'],
    [3.999, '100 g crudos rinden 399,9 g cocidos'],
  ])('%s → %j', (factor, text) => {
    expect(cookedPer100gText(factor)).toBe(text)
  })

  it('never says "factor"', () => {
    for (const factor of [0.5, 1, 2.6, 4, 10])
      expect(cookedPer100gText(factor)).not.toMatch(/factor/i)
  })
})

describe('foodKeyFigure', () => {
  it('eaten as it is', () => {
    expect(foodKeyFigure({ state: 'as_eaten', carbs_per_100g: 58 })).toEqual({
      amount: '58,0 g',
      rest: 'cada 100 g',
    })
  })

  it('eaten cooked: in raw', () => {
    expect(foodKeyFigure({ state: 'raw_cooked', carbs_per_100g: 78 })).toEqual({
      amount: '78,0 g',
      rest: 'cada 100 g crudos',
    })
  })

  it('the carbs with 1 decimal, rounded half up', () => {
    expect(
      foodKeyFigure({ state: 'as_eaten', carbs_per_100g: 27.75 }).amount,
    ).toBe('27,8 g')
    expect(foodKeyFigure({ state: 'as_eaten', carbs_per_100g: 0 }).amount).toBe(
      '0,0 g',
    )
  })
})
