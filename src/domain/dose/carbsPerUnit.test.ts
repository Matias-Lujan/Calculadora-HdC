import { describe, expect, it } from 'vitest'
import { calculateMeal } from './calculate.ts'
import { carbsPerUnit } from './carbsPerUnit.ts'
import { formatCarbs } from './format.ts'

describe('carbsPerUnit', () => {
  it('unit weight × carbs every 100 g ÷ 100', () => {
    expect(carbsPerUnit(50, 58)).toBe(29)
    expect(carbsPerUnit(100, 78)).toBe(78)
  })

  it('decimals are not rounded', () => {
    expect(carbsPerUnit(9.25, 27.77)).toBeCloseTo(2.568725, 12)
    expect(carbsPerUnit(0.1, 0.1)).toBeCloseTo(0.0001, 15)
    expect(formatCarbs(carbsPerUnit(33.3, 61.5) ?? NaN)).toBe('20,5')
  })

  it('no carbs: 0', () => {
    expect(carbsPerUnit(50, 0)).toBe(0)
  })

  it('the bound of 100 g of carbs every 100 g is valid', () => {
    expect(carbsPerUnit(45, 100)).toBe(45)
  })

  it('a unit weight that is 0, negative or not a number: null', () => {
    for (const weight of [0, -0, -50, NaN, Infinity, -Infinity]) {
      expect(carbsPerUnit(weight, 58)).toBeNull()
    }
  })

  it('carbs out of 0 to 100 or not a number: null', () => {
    for (const carbs of [-1, 100.01, NaN, Infinity]) {
      expect(carbsPerUnit(50, carbs)).toBeNull()
    }
  })

  it('big values stay finite; an overflow is null', () => {
    expect(carbsPerUnit(1e6, 58)).toBe(580000)
    expect(carbsPerUnit(1e300, 58)).toBeCloseTo(5.8e299, -290)
    // Weight × carbs overflows before ÷ 100, as in calculateMeal.
    expect(carbsPerUnit(Number.MAX_VALUE, 100)).toBeNull()
  })

  it('the same as 1 unit in a meal', () => {
    const pairs: [number, number][] = [
      [9.25, 27.77],
      [33.3, 61.5],
      [0.1, 0.1],
      [1e300, 58],
    ]
    for (const [unitWeightG, carbsPer100g] of pairs) {
      const meal = calculateMeal(
        [
          {
            quantity: 1,
            quantityMode: 'units',
            foodState: 'as_eaten',
            carbsPer100g,
            weighedAs: 'cooked',
            cookingFactor: null,
            unitWeightG,
          },
        ],
        {
          carbRatioGPerUnit: 10,
          maxDoseWarningUnits: 20,
          maxItemGramsWarning: 2000,
        },
      )
      const item = meal.items[0]
      expect(item?.ok === true ? item.carbsG : null).toBe(
        carbsPerUnit(unitWeightG, carbsPer100g),
      )
    }
  })
})
