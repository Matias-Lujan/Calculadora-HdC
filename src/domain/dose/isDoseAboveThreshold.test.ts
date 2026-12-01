import { describe, expect, it } from 'vitest'
import { isDoseAboveThreshold } from './isDoseAboveThreshold.ts'

describe('isDoseAboveThreshold', () => {
  it('is false at exactly the threshold', () => {
    expect(isDoseAboveThreshold(10, 10)).toBe(false)
  })

  it('is true just above the threshold', () => {
    expect(isDoseAboveThreshold(10.01, 10)).toBe(true)
  })

  it('is false under the threshold', () => {
    expect(isDoseAboveThreshold(9.99, 10)).toBe(false)
  })

  it('is never true without an alert', () => {
    expect(isDoseAboveThreshold(1000, null)).toBe(false)
    expect(isDoseAboveThreshold(0, null)).toBe(false)
  })

  it('is false for a dose of 0', () => {
    expect(isDoseAboveThreshold(0, 10)).toBe(false)
  })

  it('with a threshold of 0, is true only above 0', () => {
    expect(isDoseAboveThreshold(0, 0)).toBe(false)
    expect(isDoseAboveThreshold(0.1, 0)).toBe(true)
  })

  it('is false for NaN', () => {
    expect(isDoseAboveThreshold(Number.NaN, 10)).toBe(false)
  })
})
