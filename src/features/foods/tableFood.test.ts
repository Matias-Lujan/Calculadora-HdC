import { describe, expect, it } from 'vitest'
import type { Food } from '../../lib/foods.ts'
import type { ReferenceFood } from '../../lib/referenceFoods.ts'
import { tableFoodAsMealFood } from '../../lib/tableFoods.ts'
import { foodPath, tableFoodAt } from './tableFood.ts'

// Invented codes and values.
const usda: ReferenceFood = {
  reference_db: 'usda_fdc',
  reference_code: '1000',
  description_original: 'Invented banana, raw',
  name_es: 'Banana',
  state: 'as_eaten',
  carbs_per_100g: 20.229999999999997,
}
const ciqual: ReferenceFood = {
  ...usda,
  reference_db: 'ciqual',
  name_es: 'Ñoquis',
}
const copy: Food = {
  ...tableFoodAsMealFood(usda),
  id: 'copy',
  name: 'Banana chica',
  unit_weight_g: 90,
}

describe('tableFoodAt', () => {
  it('without a copy, the food of the table, not saved', () => {
    expect(tableFoodAt([], [usda, ciqual], 'ciqual', '1000')).toEqual(
      tableFoodAsMealFood(ciqual),
    )
  })

  it('with a copy, the copy; the same code of another table is not it', () => {
    expect(tableFoodAt([copy], [usda, ciqual], 'usda_fdc', '1000')).toBe(copy)
    expect(tableFoodAt([copy], [usda, ciqual], 'ciqual', '1000')?.id).toBeNull()
  })

  it('an unknown code or table, or one that is not of the app: null', () => {
    const own: Food = { ...copy, reference_db: 'argenfoods' }
    expect(tableFoodAt([own], [usda], 'usda_fdc', '9')).toBeNull()
    expect(tableFoodAt([own], [usda], 'x', '1000')).toBeNull()
    expect(tableFoodAt([own], [usda], 'argenfoods', '1000')).toBeNull()
  })
})

describe('foodPath', () => {
  it('by its id, or by its table and code if it is not saved', () => {
    expect(foodPath(copy)).toBe('/foods/copy')
    expect(foodPath(tableFoodAsMealFood(ciqual))).toBe(
      '/foods/table/ciqual/1000',
    )
  })
})
