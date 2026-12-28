import { describe, expect, it } from 'vitest'
import type { Food, MealFood } from './foods.ts'
import { foodSearch } from './foodSearch.ts'
import { tableFoodAsMealFood } from './tableFoods.ts'

// Invented data. What is found and in which order is in tableFoods.test.ts;
// here, what is shown by what could be loaded (UX-257).

const banana: MealFood = tableFoodAsMealFood({
  reference_db: 'usda_fdc',
  reference_code: '900001',
  description_original: 'Invented',
  name_es: 'Banana',
  state: 'as_eaten',
  carbs_per_100g: 20,
})
const cake: Food = {
  ...banana,
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Torta de banana',
  source: 'manual',
  reference_db: null,
  reference_code: null,
  reference_description: null,
}

const loaded = <T>(data: T[]) => ({ data, failed: false })
const loading = { data: undefined, failed: false }
const failed = { data: undefined, failed: true }

describe('foodSearch', () => {
  it('with everything loaded, looks in the saved foods and the tables', () => {
    expect(foodSearch(loaded([cake]), loaded([banana]), 'banana')).toEqual({
      status: 'done',
      results: [banana, cake],
    })
    expect(foodSearch(loaded([cake]), loaded([banana]), 'locro')).toEqual({
      status: 'done',
      results: [],
    })
  })

  it('without saved foods, looks in the tables', () => {
    expect(foodSearch(loaded<Food>([]), loaded([banana]), 'banana')).toEqual({
      status: 'done',
      results: [banana],
    })
  })

  it('while something loads, never says there are no results', () => {
    const states = [
      foodSearch(loaded([cake]), loading, 'locro'),
      foodSearch(loading, loaded([banana]), 'locro'),
      foodSearch(loading, loading, 'locro'),
      // One failed and the other one still loads.
      foodSearch(failed, loading, 'banana'),
      foodSearch(loading, failed, 'banana'),
    ]
    for (const state of states) expect(state).toEqual({ status: 'loading' })
  })

  it('if the tables failed, gives the saved ones that match, as incomplete', () => {
    expect(foodSearch(loaded([cake]), failed, 'banana')).toEqual({
      status: 'incomplete',
      results: [cake],
    })
    expect(foodSearch(loaded([cake]), failed, 'locro')).toEqual({
      status: 'incomplete',
      results: [],
    })
  })

  it('if the saved ones failed, gives the ones of the tables, as incomplete', () => {
    expect(foodSearch(failed, loaded([banana]), 'banana')).toEqual({
      status: 'incomplete',
      results: [banana],
    })
  })

  it('a list that loaded and failed later still counts', () => {
    expect(
      foodSearch(
        { data: [cake], failed: true },
        { data: [banana], failed: true },
        'banana',
      ),
    ).toEqual({ status: 'done', results: [banana, cake] })
  })
})
