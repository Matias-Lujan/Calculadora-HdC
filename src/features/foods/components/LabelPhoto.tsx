import { ZoomIn, ZoomOut } from 'lucide-react'
import { useRef, useState, type PointerEvent } from 'react'
import {
  INITIAL_VIEW,
  ZOOMED_SCALE,
  movePhoto,
  type PhotoSizes,
  type Point,
} from '../photoZoom.ts'

const ALT = 'Foto de la etiqueta'

/** From edge to edge of the screen, always as tall. */
const frame = 'relative -mx-4 h-[36svh] shrink-0 overflow-hidden bg-sunken'
/** The photo at scale 1: as wide as the frame, centered. */
const centered = 'flex size-full items-center'
const image = 'pointer-events-none w-full shrink-0 select-none'

/** A finger that moves less than this is a tap. */
const TAP_SLOP = 8

type Props = {
  /** Without a photo yet, the empty frame, just as tall. */
  url: string | null
  /** It can be moved and enlarged. Not in the wait nor in the errors. */
  zoomable?: boolean
  /**
   * The photo scrolls away with the page (the detail of a food): until it is
   * enlarged, a finger going up or down moves the page, not the photo.
   */
  scrollsWithPage?: boolean
  /** A band of light goes over it while it is read (UX-22). */
  scanning?: boolean
}

/**
 * The photo of a label (UX-250), the same piece in the wait, the errors, the
 * confirmation and the detail of a food: as wide as the screen and always as
 * tall, so it does not move from one step to the next.
 */
export function LabelPhoto({
  url,
  zoomable = true,
  scrollsWithPage = false,
  scanning = false,
}: Props) {
  if (url === null) {
    return (
      <div
        aria-hidden="true"
        className={`${frame} motion-safe:animate-pulse`}
      />
    )
  }
  if (zoomable) {
    return <ZoomablePhoto url={url} scrollsWithPage={scrollsWithPage} />
  }
  return (
    <div className={frame}>
      <div className={centered}>
        <img src={url} alt={ALT} className={image} />
      </div>
      {scanning && (
        // Only without "Reducir movimiento".
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 hidden h-1/4 bg-linear-to-b from-transparent via-on-display/45 to-transparent motion-safe:block motion-safe:animate-scan"
        />
      )}
    </div>
  )
}

/** The point between the fingers, and how far apart they are. */
function gripOf(fingers: Point[]): { center: Point; spread: number } | null {
  const [first, second] = fingers
  if (first === undefined) return null
  if (second === undefined) return { center: first, spread: 0 }
  return {
    center: { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 },
    spread: Math.hypot(first.x - second.x, first.y - second.y),
  }
}

/**
 * One finger moves the photo, two enlarge it, and a tap enlarges it there.
 * The magnifier does the same without gestures (WCAG 2.5.1 and 2.5.7).
 */
function ZoomablePhoto({
  url,
  scrollsWithPage,
}: {
  url: string
  scrollsWithPage: boolean
}) {
  const [view, setView] = useState(INITIAL_VIEW)
  const frameRef = useRef<HTMLDivElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  // The fingers on the photo, from the center of the frame.
  const fingersRef = useRef(new Map<number, Point>())
  // Where the only finger went down, while it can still be a tap.
  const tapRef = useRef<Point | null>(null)

  function sizes(): PhotoSizes | null {
    const box = frameRef.current
    const img = imageRef.current
    // Without height, the photo has not loaded yet.
    if (box === null || img === null || img.offsetHeight === 0) return null
    return {
      frame: { width: box.clientWidth, height: box.clientHeight },
      // The size in the layout: the transform does not change it.
      photo: { width: img.offsetWidth, height: img.offsetHeight },
    }
  }

  function zoomTo(scale: number, point: Point) {
    const measured = sizes()
    if (measured === null) return
    setView((current) =>
      movePhoto(current, { from: point, to: point, scale }, measured),
    )
  }

  function pointOf(event: PointerEvent<HTMLDivElement>): Point {
    const box = event.currentTarget.getBoundingClientRect()
    return {
      x: event.clientX - box.left - box.width / 2,
      y: event.clientY - box.top - box.height / 2,
    }
  }

  function press(event: PointerEvent<HTMLDivElement>) {
    // Two fingers are enough; a third one is ignored.
    if (fingersRef.current.size === 2) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const point = pointOf(event)
    fingersRef.current.set(event.pointerId, point)
    tapRef.current = fingersRef.current.size === 1 ? point : null
  }

  function drag(event: PointerEvent<HTMLDivElement>) {
    const fingers = fingersRef.current
    if (!fingers.has(event.pointerId)) return
    const before = gripOf([...fingers.values()])
    const point = pointOf(event)
    fingers.set(event.pointerId, point)
    const after = gripOf([...fingers.values()])

    const tap = tapRef.current
    if (
      tap !== null &&
      Math.hypot(point.x - tap.x, point.y - tap.y) > TAP_SLOP
    ) {
      tapRef.current = null
    }

    const measured = sizes()
    if (before === null || after === null || measured === null) return
    const ratio =
      before.spread > 0 && after.spread > 0 ? after.spread / before.spread : 1
    setView((current) =>
      movePhoto(
        current,
        {
          from: before.center,
          to: after.center,
          scale: current.scale * ratio,
        },
        measured,
      ),
    )
  }

  function lift(event: PointerEvent<HTMLDivElement>) {
    fingersRef.current.delete(event.pointerId)
    const tap = tapRef.current
    tapRef.current = null
    if (event.type === 'pointerup' && tap !== null && view.scale < ZOOMED_SCALE)
      zoomTo(ZOOMED_SCALE, tap)
  }

  const enlarged = view.scale > 1
  const Icon = enlarged ? ZoomOut : ZoomIn
  return (
    <div ref={frameRef} className={frame}>
      <div
        className={`${centered} ${scrollsWithPage && !enlarged ? 'touch-pan-y' : 'touch-none'}`}
        onPointerDown={press}
        onPointerMove={drag}
        onPointerUp={lift}
        onPointerCancel={lift}
      >
        <img
          ref={imageRef}
          src={url}
          alt={ALT}
          className={image}
          style={{
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
          }}
        />
      </div>
      <button
        type="button"
        aria-label={enlarged ? 'Achicar la foto' : 'Agrandar la foto'}
        className="absolute right-3 bottom-3 flex size-11 items-center justify-center rounded-full bg-photo-control text-on-photo-control focus-visible:outline-on-photo-control"
        onClick={() => zoomTo(enlarged ? 1 : ZOOMED_SCALE, { x: 0, y: 0 })}
      >
        <Icon aria-hidden="true" />
      </button>
    </div>
  )
}
