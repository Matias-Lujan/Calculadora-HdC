import { Info } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { Bubble } from './Bubble.tsx'

type Props = {
  /** The explanation, in one or two plain sentences (spec §14 #48). */
  text: string
  /** The color of the icon: ink-soft, or white on the red header (UX-79). */
  color?: string
}

/**
 * The ⓘ icon: tapping it opens a short explanation in a bubble over the
 * screen, pointing to the icon, without moving anything (UX-42, the Bubble
 * of #111). No hover: it works the same with a finger on the iPhone. It
 * goes right after a label; the icon takes 20 px, the height of a label
 * line, and its tap area is widened to 44 px by a pseudo-element (UX-24):
 * the row is not taller than one without it. The bubble goes after the
 * button in the page, so VoiceOver reads it right after the ⓘ.
 */
export function InfoTip({ text, color = 'text-ink-soft' }: Props) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label="Más información"
        aria-expanded={open}
        aria-controls={id}
        popoverTarget={id}
        className={`relative inline-flex size-5 items-center justify-center rounded-full ${color} before:absolute before:-inset-3 before:content-['']`}
      >
        <Info aria-hidden="true" className="size-5" />
      </button>
      <Bubble
        id={id}
        anchorRef={buttonRef}
        open={open}
        onOpenChange={setOpen}
        className="px-3 py-2 text-sm text-ink"
      >
        {text}
      </Bubble>
    </>
  )
}
