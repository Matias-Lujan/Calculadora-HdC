import { useLayoutEffect, type RefObject } from 'react'

/**
 * Keeps a tall sheet (Anotar, Editar, the search of a food) inside what can
 * be seen while the keyboard of the iPhone is open. WebKit does not make
 * the page smaller with the keyboard: a fixed sheet stays as tall as the
 * screen and Safari moves it up, so its top goes out of sight (revisión 19
 * §6). The visible part (`window.visualViewport`) is written in the panel as
 * `--vv-top` and `--vv-height`, without a render, and the class of the tall
 * sheet uses them. Without `visualViewport`, the sheet stays as the class
 * draws it (the whole screen).
 */
export function useVisualViewportFit(
  ref: RefObject<HTMLElement | null>,
  enabled: boolean,
) {
  useLayoutEffect(() => {
    const panel = ref.current
    const viewport = window.visualViewport
    if (!enabled || panel === null || !viewport) return
    const fit = () => {
      panel.style.setProperty('--vv-top', `${viewport.offsetTop}px`)
      panel.style.setProperty('--vv-height', `${viewport.height}px`)
    }
    fit()
    viewport.addEventListener('resize', fit)
    viewport.addEventListener('scroll', fit)
    return () => {
      viewport.removeEventListener('resize', fit)
      viewport.removeEventListener('scroll', fit)
    }
  }, [ref, enabled])
}
