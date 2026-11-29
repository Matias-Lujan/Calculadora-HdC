import { useLayoutEffect, useRef, useState } from 'react'

export type BoxSize = { width: number; height: number }

/**
 * The size of an element in px, kept up to date with a ResizeObserver. The
 * first measure is taken before the first paint, so the drawing does not
 * jump; without one (no ResizeObserver, or not laid out), the fallback.
 */
export function useBoxSize<T extends HTMLElement>(fallback: BoxSize) {
  const ref = useRef<T>(null)
  const [size, setSize] = useState<BoxSize | null>(null)
  useLayoutEffect(() => {
    const element = ref.current
    if (element === null) return
    const update = (width: number, height: number) => {
      if (width <= 0 || height <= 0) return
      setSize((current) =>
        current !== null && current.width === width && current.height === height
          ? current
          : { width, height },
      )
    }
    const rect = element.getBoundingClientRect()
    update(rect.width, rect.height)
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => {
      if (entry !== undefined) {
        update(entry.contentRect.width, entry.contentRect.height)
      }
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return [ref, size ?? fallback] as const
}
