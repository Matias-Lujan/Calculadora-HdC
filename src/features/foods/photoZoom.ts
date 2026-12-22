/*
 * Where the photo of a label is inside its frame (UX-250): how much it is
 * enlarged and how far its center is from the center of the frame. Pure, so
 * the limits can be tested. Everything in px of the screen.
 */

export type Size = { width: number; height: number }
export type Point = { x: number; y: number }

/** Scale 1 is the photo as wide as the frame; x and y, its center. */
export type PhotoView = Point & { scale: number }

/** The frame, and the photo at scale 1. */
export type PhotoSizes = { frame: Size; photo: Size }

/** As wide as the frame, centered. */
export const INITIAL_VIEW: PhotoView = { scale: 1, x: 0, y: 0 }

/** What the magnifier and a tap give. */
export const ZOOMED_SCALE = 2
const MAX_SCALE = 4

/** Without empty space on a side while the photo is bigger than the frame. */
function clampOffset(offset: number, photo: number, frame: number): number {
  const limit = (photo - frame) / 2
  if (limit <= 0) return 0
  return Math.min(limit, Math.max(-limit, offset))
}

/**
 * The view after a gesture: what was under `from` goes to `to`, at the new
 * scale (both points from the center of the frame). It stays between the
 * whole photo and 4 times the width, and inside the frame.
 */
export function movePhoto(
  view: PhotoView,
  change: { from: Point; to: Point; scale: number },
  { frame, photo }: PhotoSizes,
): PhotoView {
  const { from, to } = change
  const wholePhoto =
    photo.height > frame.height ? frame.height / photo.height : 1
  const scale = Math.min(MAX_SCALE, Math.max(wholePhoto, change.scale))
  const ratio = scale / view.scale
  return {
    scale,
    x: clampOffset(
      to.x - (from.x - view.x) * ratio,
      photo.width * scale,
      frame.width,
    ),
    y: clampOffset(
      to.y - (from.y - view.y) * ratio,
      photo.height * scale,
      frame.height,
    ),
  }
}
