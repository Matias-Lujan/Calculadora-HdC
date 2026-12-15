import { describe, expect, it } from 'vitest'
import {
  COFID_TOLERANCE_G,
  cofidCarbsInGrams,
  type CofidCarbs,
} from './cofidCarbs.ts'
import * as dose from './index.ts'

const zero: CofidCarbs = {
  carbohydrate: 0,
  starch: 0,
  totalSugars: 0,
  glucose: 0,
  fructose: 0,
  galactose: 0,
  sucrose: 0,
  maltose: 0,
  lactose: 0,
  oligosaccharide: 0,
}

function row(values: Partial<CofidCarbs>): CofidCarbs {
  return { ...zero, ...values }
}

describe('cofidCarbsInGrams', () => {
  it('converts starch: 11 → 10 and 110 → exactly 100', () => {
    expect(cofidCarbsInGrams(row({ starch: 11, carbohydrate: 11 }))).toBe(10)
    expect(cofidCarbsInGrams(row({ starch: 110, carbohydrate: 110 }))).toBe(100)
  })

  it('converts sucrose: 10,5 → 10 and 105 → exactly 100', () => {
    expect(
      cofidCarbsInGrams(
        row({ sucrose: 10.5, totalSugars: 10.5, carbohydrate: 10.5 }),
      ),
    ).toBe(10)
    expect(
      cofidCarbsInGrams(
        row({ sucrose: 105, totalSugars: 105, carbohydrate: 105 }),
      ),
    ).toBe(100)
  })

  it('converts maltose and lactose like sucrose', () => {
    expect(
      cofidCarbsInGrams(
        row({ maltose: 10.5, totalSugars: 10.5, carbohydrate: 10.5 }),
      ),
    ).toBe(10)
    expect(
      cofidCarbsInGrams(
        row({ lactose: 10.5, totalSugars: 10.5, carbohydrate: 10.5 }),
      ),
    ).toBe(10)
  })

  it('keeps monosaccharides as they are', () => {
    expect(
      cofidCarbsInGrams(
        row({
          glucose: 3,
          fructose: 4,
          galactose: 1,
          totalSugars: 8,
          carbohydrate: 8,
        }),
      ),
    ).toBe(8)
  })

  it('converts a mixed row', () => {
    // 22 × 10/11 = 20; 1,1 + 0,9 = 2; (2,1 + 0,4) × 20/21 = 50/21 ≈ 2,380952
    const result = cofidCarbsInGrams({
      carbohydrate: 26.5,
      starch: 22,
      totalSugars: 4.5,
      glucose: 1.1,
      fructose: 0.9,
      galactose: 0,
      sucrose: 2.1,
      maltose: 0.4,
      lactose: 0,
      oligosaccharide: 0,
    })
    expect(result).toBeCloseTo(24.380952, 6)
  })

  it('all zero → 0, and all -0 → 0', () => {
    expect(cofidCarbsInGrams(zero)).toBe(0)
    const negativeZero = Object.fromEntries(
      Object.keys(zero).map((key) => [key, -0]),
    ) as CofidCarbs
    expect(cofidCarbsInGrams(negativeZero)).toBe(0)
  })

  it('accepts differences within the tolerance', () => {
    // Sugars 0,3 below the total; carbohydrate 0,4 above starch + sugars.
    const result = cofidCarbsInGrams(
      row({ starch: 11, glucose: 5, totalSugars: 5.3, carbohydrate: 16.7 }),
    )
    expect(result).toBeCloseTo(15, 10)
  })

  it('accepts a difference of exactly the tolerance, despite binary noise', () => {
    expect(COFID_TOLERANCE_G).toBe(0.5)
    // 1,6 − 1,1 is 0,5000000000000002 in binary.
    expect(
      cofidCarbsInGrams(
        row({ glucose: 1.1, totalSugars: 1.6, carbohydrate: 1.6 }),
      ),
    ).toBeCloseTo(1.1, 10)
    expect(
      cofidCarbsInGrams(
        row({ glucose: 1.1, totalSugars: 1.1, carbohydrate: 1.6 }),
      ),
    ).toBeCloseTo(1.1, 10)
  })

  it('rejects sugars that differ from the total by more than the tolerance', () => {
    expect(
      cofidCarbsInGrams(
        row({ glucose: 5, totalSugars: 5.6, carbohydrate: 5.6 }),
      ),
    ).toBeNull()
  })

  it('rejects carbohydrate that differs from starch + sugars by more than the tolerance', () => {
    expect(
      cofidCarbsInGrams(
        row({ starch: 10, glucose: 5, totalSugars: 5, carbohydrate: 15.6 }),
      ),
    ).toBeNull()
  })

  it('checks oligosaccharides against the carbohydrate but does not add them', () => {
    // 11 × 10/11 = 10; glucose 5; the 2 g of oligosaccharides are left out.
    expect(
      cofidCarbsInGrams(
        row({
          starch: 11,
          glucose: 5,
          totalSugars: 5,
          oligosaccharide: 2,
          carbohydrate: 18,
        }),
      ),
    ).toBeCloseTo(15, 10)
  })

  it('rejects a row whose oligosaccharides do not close the carbohydrate', () => {
    expect(
      cofidCarbsInGrams(
        row({
          starch: 10,
          glucose: 5,
          totalSugars: 5,
          oligosaccharide: 1,
          carbohydrate: 17,
        }),
      ),
    ).toBeNull()
  })

  it('rejects a row with 1 g of an unreported component', () => {
    expect(
      cofidCarbsInGrams(
        row({ starch: 10, glucose: 5, totalSugars: 5, carbohydrate: 16 }),
      ),
    ).toBeNull()
  })

  it.each(Object.keys(zero) as (keyof CofidCarbs)[])(
    'rejects NaN, Infinity or a negative value in %s',
    (key) => {
      for (const bad of [Number.NaN, Infinity, -Infinity, -0.1]) {
        expect(cofidCarbsInGrams({ ...zero, [key]: bad })).toBeNull()
      }
    },
  )

  it('rejects a coherent row whose result is above 100', () => {
    expect(
      cofidCarbsInGrams(
        row({ glucose: 101, totalSugars: 101, carbohydrate: 101 }),
      ),
    ).toBeNull()
  })

  it('is exported by index.ts', () => {
    expect(dose.cofidCarbsInGrams).toBe(cofidCarbsInGrams)
    expect(dose.COFID_TOLERANCE_G).toBe(COFID_TOLERANCE_G)
  })
})
