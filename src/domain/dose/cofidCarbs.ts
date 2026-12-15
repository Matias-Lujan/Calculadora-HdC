import { isValidCarbsPer100g } from './carbsPer100g.ts'

/** Values of a CoFID row, g per 100 g, in monosaccharide equivalents. */
export type CofidCarbs = {
  carbohydrate: number
  starch: number
  totalSugars: number
  glucose: number
  fructose: number
  galactose: number
  sucrose: number
  maltose: number
  lactose: number
  /** Not absorbed (like fiber): only checked against the carbohydrate. */
  oligosaccharide: number
}

/** How far the parts of a row may be from its totals, in g per 100 g. */
export const COFID_TOLERANCE_G = 0.5

/** Margin for binary noise when comparing against the tolerance. */
const EPSILON = 1e-9

/**
 * Carbs of a CoFID row in grams per 100 g (spec §8.1). CoFID gives them as
 * monosaccharide equivalents: starch weighs 110 for each 100 g and
 * disaccharides (sucrose, maltose, lactose) 105 for each 100 g.
 * Oligosaccharides are part of CoFID's carbohydrate but are not absorbed
 * (they behave like fiber), so they are left out of the result. Returns
 * `null` when a value is not a finite non-negative number, when the sugars
 * do not add up to the total sugars or starch, sugars and oligosaccharides
 * do not add up to the carbohydrate (there is another component), or when
 * the result is not a valid carbs-per-100-g value. Not rounded.
 */
export function cofidCarbsInGrams(v: CofidCarbs): number | null {
  const values = Object.values(v)
  if (values.some((x) => !Number.isFinite(x) || x < 0)) return null

  const sugars =
    v.glucose + v.fructose + v.galactose + v.sucrose + v.maltose + v.lactose
  if (!withinTolerance(sugars, v.totalSugars)) return null
  if (
    !withinTolerance(
      v.starch + v.totalSugars + v.oligosaccharide,
      v.carbohydrate,
    )
  ) {
    return null
  }

  const grams =
    (v.starch * 10) / 11 +
    v.glucose +
    v.fructose +
    v.galactose +
    ((v.sucrose + v.maltose + v.lactose) * 20) / 21
  // `+ 0` turns -0 into 0.
  return isValidCarbsPer100g(grams) ? grams + 0 : null
}

function withinTolerance(a: number, b: number): boolean {
  return Math.abs(a - b) <= COFID_TOLERANCE_G + EPSILON
}
