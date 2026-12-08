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
  it('a valid range is returned as numbers', () => {
    expect(
      checkRange({ low: '80', high: '170', lowLine: '70' }, 'range'),
    ).toEqual({
      range: { low: 80, high: 170, lowLine: 70 },
      errors: { low: null, high: null, lowLine: null },
    })
  })

  it('the edges are valid: 40 and 300, and the red line at the start of the band', () => {
    for (const part of ['range', 'lowLine'] as const) {
      expect(
        checkRange({ low: '40', high: '300', lowLine: '40' }, part).range,
      ).toEqual({ low: 40, high: 300, lowLine: 40 })
    }
  })

  it('the start of the band equal to its end goes on the end, with the start', () => {
    expect(
      checkRange({ low: '120', high: '120', lowLine: '70' }, 'range'),
    ).toEqual({
      range: null,
      errors: {
        low: null,
        high: { code: 'LOW_NOT_BELOW_HIGH', low: 120 },
        lowLine: null,
      },
    })
  })

  it('in "Glucosa baja", a red line above the start of the band goes on the line', () => {
    expect(
      checkRange({ low: '80', high: '170', lowLine: '81' }, 'lowLine'),
    ).toEqual({
      range: null,
      errors: {
        low: null,
        high: null,
        lowLine: { code: 'LINE_ABOVE_LOW', low: 80 },
      },
    })
  })

  it('in "Rango objetivo", a start of the band under the red line goes on the start', () => {
    expect(
      checkRange({ low: '69', high: '170', lowLine: '70' }, 'range'),
    ).toEqual({
      range: null,
      errors: {
        low: { code: 'LOW_UNDER_LINE', lowLine: 70 },
        high: null,
        lowLine: null,
      },
    })
  })

  it('the order is not checked against a field with an error of its own', () => {
    expect(
      checkRange({ low: '', high: '170', lowLine: '200' }, 'lowLine'),
    ).toEqual({
      range: null,
      errors: {
        low: { code: 'REQUIRED' },
        high: null,
        lowLine: null,
      },
    })
    expect(
      checkRange({ low: '200', high: '301', lowLine: '80,5' }, 'range').errors,
    ).toEqual({
      low: null,
      high: { code: 'OUT_OF_BOUNDS' },
      lowLine: { code: 'HAS_COMMA' },
    })
  })
})

describe('shownRangeErrors', () => {
  const left = (...fields: RangeField[]) => new Set(fields)

  it('the error of a field shows only once it was left', () => {
    const check = checkRange({ low: '39', high: '', lowLine: '70' }, 'range')
    expect(shownRangeErrors(check, left())).toEqual({
      low: null,
      high: null,
      lowLine: null,
    })
    expect(shownRangeErrors(check, left('low'))).toEqual({
      low: { code: 'OUT_OF_BOUNDS' },
      high: null,
      lowLine: null,
    })
  })

  it('leaving the start of the band shows the order of the band on the end', () => {
    const check = checkRange(
      { low: '200', high: '170', lowLine: '70' },
      'range',
    )
    expect(shownRangeErrors(check, left('low')).high).toEqual({
      code: 'LOW_NOT_BELOW_HIGH',
      low: 200,
    })
  })

  it('leaving the start does not show what is wrong in the others alone', () => {
    const check = checkRange({ low: '80', high: '', lowLine: '30' }, 'range')
    expect(shownRangeErrors(check, left('low'))).toEqual({
      low: null,
      high: null,
      lowLine: null,
    })
  })
})

describe('rangeErrorMessage', () => {
  it('says the number of the other sheet in the crossed errors', () => {
    expect(rangeErrorMessage({ code: 'LINE_ABOVE_LOW', low: 80 })).toBe(
      'No puede ser mayor que el mínimo del rango, 80.',
    )
    expect(rangeErrorMessage({ code: 'LOW_UNDER_LINE', lowLine: 70 })).toBe(
      'No puede ser menor que la glucosa baja, 70.',
    )
    expect(rangeErrorMessage({ code: 'LOW_NOT_BELOW_HIGH', low: 80 })).toBe(
      'Tiene que ser mayor que el mínimo, 80.',
    )
  })
})
