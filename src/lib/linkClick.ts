/** The parts of a click that say whether the browser should handle it. */
export type ClickModifiers = {
  button: number
  metaKey: boolean
  ctrlKey: boolean
  shiftKey: boolean
  altKey: boolean
}

/**
 * Whether a click on a link is a plain left click, the only one a "‹" link
 * ("‹ Historial", "‹ Alimentos") turns into going back. With Ctrl, Cmd,
 * Shift or Alt, or another button, the link acts as usual (a new tab or
 * window), as shouldProcessLinkClick of react-router does.
 */
export function isPlainLeftClick(click: ClickModifiers): boolean {
  return (
    click.button === 0 &&
    !click.metaKey &&
    !click.ctrlKey &&
    !click.shiftKey &&
    !click.altKey
  )
}
