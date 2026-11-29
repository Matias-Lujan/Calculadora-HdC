import {
  useEffect,
  useRef,
  type ReactNode,
  type RefObject,
  type ToggleEvent,
} from 'react'
import { APP_NAV_ID } from './AppLayout.tsx'
import { enter } from './styles.ts'

// Space between what opened the bubble and the bubble, and from the bubble
// to the edges of the screen, in px.
const GAP = 10
const EDGE = 16

type Props = {
  /** The id the button that opens it points to (`popoverTarget`). */
  id: string
  /** What opened it: the bubble points to it. */
  anchorRef: RefObject<HTMLElement | null>
  /** Whether it is open, as it changes (for `aria-expanded`). */
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The padding and the text of its content. */
  className: string
  children: ReactNode
}

/**
 * The bubble over the screen of #111 (revision 3, §2.10): `surface`, the
 * raised border, the level 2 shadow and a tip that points to what opened
 * it, under it or over it if it does not fit above the tab bar. It is the
 * browser's popover, so the same button, a tap outside or Escape close it,
 * and it is drawn over everything (no card cuts it); a scroll closes it
 * too, because it does not follow the page. Used by the ⓘ (InfoTip) and by
 * the marks of grouped meals of the glucose chart (UX-57).
 */
export function Bubble({
  id,
  anchorRef,
  open,
  onOpenChange,
  className,
  children,
}: Props) {
  const ref = useRef<HTMLDivElement>(null)

  // With position: fixed it would not follow the page: a scroll closes it.
  useEffect(() => {
    if (!open) return
    const close = () => ref.current?.hidePopover()
    window.addEventListener('scroll', close, { passive: true })
    return () => window.removeEventListener('scroll', close)
  }, [open])

  // Hidden until it is placed, so it is never seen in the middle of the
  // screen (where the browser puts a popover by default).
  const onBeforeToggle = (event: ToggleEvent<HTMLDivElement>) => {
    if (event.newState === 'open') {
      event.currentTarget.style.visibility = 'hidden'
    }
  }

  const onToggle = (event: ToggleEvent<HTMLDivElement>) => {
    const bubble = event.currentTarget
    const isOpen = event.newState === 'open'
    onOpenChange(isOpen)
    if (isOpen && anchorRef.current !== null) {
      place(bubble, anchorRef.current)
    }
    bubble.style.visibility = ''
  }

  return (
    <div
      ref={ref}
      id={id}
      popover="auto"
      onBeforeToggle={onBeforeToggle}
      onToggle={onToggle}
      className={`group fixed inset-auto m-0 w-max max-w-[min(20rem,calc(100vw-32px))] overflow-visible rounded-control border border-line-raised bg-surface shadow-level-2 ${enter} ${className}`}
    >
      {/* The tip that points to the anchor: a square turned 45°, with the
          border only on its two outer sides. */}
      <span
        aria-hidden="true"
        className="absolute left-[calc(var(--tip-x)-5px)] size-2.5 rotate-45 border-line-raised bg-surface group-data-[side=above]:-bottom-1.5 group-data-[side=above]:border-r group-data-[side=above]:border-b group-data-[side=below]:-top-1.5 group-data-[side=below]:border-t group-data-[side=below]:border-l"
      />
      {children}
    </div>
  )
}

/**
 * Puts the bubble under the anchor, centered on it but inside the screen;
 * if it does not fit above the tab bar, over the anchor.
 */
function place(bubble: HTMLElement, anchorElement: HTMLElement) {
  const anchor = anchorElement.getBoundingClientRect()
  const width = bubble.offsetWidth
  const height = bubble.offsetHeight
  const center = anchor.left + anchor.width / 2
  const screenWidth = document.documentElement.clientWidth
  const left = Math.max(
    EDGE,
    Math.min(center - width / 2, screenWidth - EDGE - width),
  )
  // The top of the tab bar (it already counts the safe area), or the
  // bottom of the screen where there is none.
  const bar = document.getElementById(APP_NAV_ID)
  const limit = bar?.getBoundingClientRect().top ?? window.innerHeight
  const below = anchor.bottom + GAP + height <= limit
  const top = below ? anchor.bottom + GAP : anchor.top - GAP - height
  bubble.style.left = `${left}px`
  bubble.style.top = `${top}px`
  bubble.style.setProperty('--tip-x', `${center - left}px`)
  bubble.dataset.side = below ? 'below' : 'above'
}
