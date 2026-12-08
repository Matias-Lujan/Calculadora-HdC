import { describe, expect, it } from 'vitest'
import { rangeErrorMessage } from './errors.ts'
import {
  checkRange,
  parseRangeNumber,
  shownRangeErrors,
  type RangeField,
} from './glucoseRange.ts'

describe('parseRangeNumber', () => {
  it.each([
    ['40', 40],
    ['300', 300],
    ['80', 80],
    [' 170 ', 170],
  ])('"%s" is %d', (text, value) => {
    expect(parseRangeNumber(text)).toEqual({ value })
  })

  it.each(['39', '301', '0', '1.500', '-80', '8.5'])(
    '"%s" is out of bounds',
    (text) => {
      expect(parseRangeNumber(text)).toEqual({
        error: { code: 'OUT_OF_BOUNDS' },
      })
    },
  )

  it.each(['80,5', '80,', ',5', '80,0'])('"%s" has a comma', (text) => {
    expect(parseRangeNumber(text)).toEqual({ error: { code: 'HAS_COMMA' } })
  })

  it.each(['', '   ', ' '])('"%s" is required', (text) => {
    expect(parseRangeNumber(text)).toEqual({ error: { code: 'REQUIRED' } })
  })
})

describe('checkRange', () => {
  it('a valid range is returned as numbers, with the red line at 70', () => {
    expect(checkRange({ low: '80', high: '170' })).toEqual({
      range: { low: 80, high: 170, lowLine: 70 },
      errors: { low: null, high: null },
    })
  })

  it('the edges are valid: the start of the band at 70 and the end at 300', () => {
    expect(checkRange({ low: '70', high: '300' }).range).toEqual({
      low: 70,
      high: 300,
      lowLine: 70,
    })
  })

  it('the start of the band equal to its end goes on the end, with the start', () => {
    expect(checkRange({ low: '120', high: '120' })).toEqual({
      range: null,
      errors: {
        low: null,
        high: { code: 'LOW_NOT_BELOW_HIGH', low: 120 },
      },
    })
  })

  it('a start of the band under 70 goes on the start', () => {
    expect(checkRange({ low: '69', high: '170' })).toEqual({
      range: null,
      errors: { low: { code: 'LOW_UNDER_LINE' }, high: null },
    })
    expect(checkRange({ low: '40', high: '170' }).errors.low).toEqual({
      code: 'LOW_UNDER_LINE',
    })
  })

  it('the order is not checked against a field with an error of its own', () => {
    expect(checkRange({ low: '', high: '170' })).toEqual({
      range: null,
      errors: { low: { code: 'REQUIRED' }, high: null },
    })
    expect(checkRange({ low: '80,5', high: '301' }).errors).toEqual({
      low: { code: 'HAS_COMMA' },
      high: { code: 'OUT_OF_BOUNDS' },
    })
  })
})

describe('shownRangeErrors', () => {
  const left = (...fields: RangeField[]) => new Set(fields)

  it('the error of a field shows only once it was left', () => {
    const check = checkRange({ low: '39', high: '' })
    expect(shownRangeErrors(check, left())).toEqual({ low: null, high: null })
    expect(shownRangeErrors(check, left('low'))).toEqual({
      low: { code: 'OUT_OF_BOUNDS' },
      high: null,
    })
  })

  it('leaving the start of the band shows the order of the band on the end', () => {
    const check = checkRange({ low: '200', high: '170' })
    expect(shownRangeErrors(check, left('low')).high).toEqual({
      code: 'LOW_NOT_BELOW_HIGH',
      low: 200,
    })
  })

  it('leaving the start does not show what is wrong in the end alone', () => {
    const check = checkRange({ low: '80', high: '' })
    expect(shownRangeErrors(check, left('low'))).toEqual({
      low: null,
      high: null,
    })
  })
})

describe('rangeErrorMessage', () => {
  it('says the number to compare with', () => {
    expect(rangeErrorMessage({ code: 'LOW_UNDER_LINE' })).toBe(
      'No puede ser menor que 70.',
    )
    expect(rangeErrorMessage({ code: 'LOW_NOT_BELOW_HIGH', low: 80 })).toBe(
      'Tiene que ser mayor que el mínimo, 80.',
    )
  })
})
