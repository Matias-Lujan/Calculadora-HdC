import { describe, expect, it } from 'vitest'
import { swipeCloses, swipeSpeed, type SwipeSample } from './swipeToClose.ts'

const TALL = 800

/** A slow movement down to `y`, which stops before the release. */
function slowTo(y: number): SwipeSample[] {
  return [
    { time: 0, y: 0 },
    { time: 1000, y },
    { time: 1500, y },
  ]
}

describe('swipeSpeed', () => {
  it('is 0 without movement or without time', () => {
    expect(swipeSpeed([])).toBe(0)
    expect(swipeSpeed([{ time: 5, y: 0 }])).toBe(0)
    expect(
      swipeSpeed([
        { time: 5, y: 0 },
        { time: 5, y: 40 },
      ]),
    ).toBe(0)
  })

  it('measures a gesture shorter than the window from its start', () => {
    expect(
      swipeSpeed([
        { time: 0, y: 0 },
        { time: 50, y: 40 },
      ]),
    ).toBeCloseTo(0.8)
  })

  it('only looks at the end of the gesture', () => {
    expect(swipeSpeed(slowTo(100))).toBe(0)
    expect(
      swipeSpeed([
        { time: 0, y: 0 },
        { time: 50, y: 100 },
        { time: 400, y: 101 },
        { time: 401, y: 102 },
      ]),
    ).toBeCloseTo(0.02)
  })

  it('is not slowed down by holding still before', () => {
    expect(
      swipeSpeed([
        { time: 0, y: 0 },
        { time: 1010, y: 20 },
        { time: 1050, y: 60 },
      ]),
    ).toBeCloseTo(0.6)
  })

  it('is negative going up', () => {
    expect(
      swipeSpeed([
        { time: 0, y: 100 },
        { time: 100, y: 50 },
      ]),
    ).toBeCloseTo(-0.5)
  })
})

describe('swipeCloses', () => {
  it('closes past 120 px in a tall sheet, however slow', () => {
    expect(swipeCloses(slowTo(120), TALL)).toBe(false)
    expect(swipeCloses(slowTo(121), TALL)).toBe(true)
  })

  it('closes past a quarter of a sheet that is not tall', () => {
    expect(swipeCloses(slowTo(80), 320)).toBe(false)
    expect(swipeCloses(slowTo(81), 320)).toBe(true)
  })

  it('closes with a quick movement', () => {
    expect(
      swipeCloses(
        [
          { time: 0, y: 0 },
          { time: 60, y: 30 },
        ],
        TALL,
      ),
    ).toBe(true)
  })

  it('goes back after a short movement that is not quick', () => {
    expect(
      swipeCloses(
        [
          { time: 0, y: 0 },
          { time: 100, y: 49 },
        ],
        TALL,
      ),
    ).toBe(false)
  })

  it('does not close with a tap, nor with one that trembles', () => {
    expect(swipeCloses([{ time: 0, y: 0 }], TALL)).toBe(false)
    expect(
      swipeCloses(
        [
          { time: 0, y: 0 },
          { time: 10, y: 29 },
        ],
        TALL,
      ),
    ).toBe(false)
  })

  it('does not close with a movement up', () => {
    expect(
      swipeCloses(
        [
          { time: 0, y: 0 },
          { time: 50, y: -200 },
        ],
        TALL,
      ),
    ).toBe(false)
  })
})
