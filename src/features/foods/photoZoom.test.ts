import { describe, expect, it } from 'vitest'
import { INITIAL_VIEW, movePhoto, type PhotoSizes } from './photoZoom.ts'

const CENTER = { x: 0, y: 0 }
/** A tall photo: at scale 1, 100 px are left out above and below. */
const TALL: PhotoSizes = {
  frame: { width: 400, height: 300 },
  photo: { width: 400, height: 500 },
}
/** A wide photo: at scale 1 it is already whole. */
const WIDE: PhotoSizes = {
  frame: { width: 400, height: 300 },
  photo: { width: 400, height: 200 },
}

const drag = (x: number, y: number, scale = 1) => ({
  from: CENTER,
  to: { x, y },
  scale,
})
const zoom = (scale: number, point = CENTER) => ({
  from: point,
  to: point,
  scale,
})

describe('movePhoto', () => {
  it('moves the photo only up to its edges', () => {
    expect(movePhoto(INITIAL_VIEW, drag(30, 40), TALL)).toEqual({
      scale: 1,
      x: 0,
      y: 40,
    })
    expect(movePhoto(INITIAL_VIEW, drag(0, -900), TALL).y).toBe(-100)
    expect(movePhoto(INITIAL_VIEW, drag(0, 50), WIDE).y).toBe(0)
  })

  it('keeps the point that was touched in its place when enlarging', () => {
    expect(movePhoto(INITIAL_VIEW, zoom(2, { x: 100, y: -50 }), TALL)).toEqual({
      scale: 2,
      x: -100,
      y: 50,
    })
  })

  it('stops at the edge when enlarging next to a corner', () => {
    expect(movePhoto(INITIAL_VIEW, zoom(2, { x: 300, y: 0 }), TALL).x).toBe(
      -200,
    )
  })

  it('goes from the whole photo to 4 times the width', () => {
    expect(movePhoto(INITIAL_VIEW, zoom(0.1), TALL).scale).toBe(0.6)
    expect(movePhoto(INITIAL_VIEW, zoom(0.1), WIDE).scale).toBe(1)
    expect(movePhoto(INITIAL_VIEW, zoom(9), TALL).scale).toBe(4)
  })

  it('goes back inside the frame when it is made smaller', () => {
    const corner = { scale: 2, x: -200, y: 350 }
    expect(movePhoto(corner, zoom(1), TALL)).toEqual({ scale: 1, x: 0, y: 100 })
  })
})
