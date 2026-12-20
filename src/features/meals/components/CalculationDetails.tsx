import { ChevronDown } from 'lucide-react'
import { useId, useRef, useState, type RefObject } from 'react'
import { Bubble } from '../../../components/Bubble.tsx'
import { unbrokenCalculationLine } from '../breakdown.ts'

type Props = {
  /** What the button shows: the carbs of the item ("29,0 g de HC"). */
  label: string
  /**
   * What the calculation is of, for screen readers: the name of the food,
   * or "la dosis" (the ratio in the dose display).
   */
  foodName: string
  /** The lines of the calculation, already formatted (breakdown.ts). */
  lines: readonly string[]
  /** The letter of the number and where it goes in its container. */
  className?: string
  /** Whether the ⌄ shows next to the number (not in the detail, UX-188). */
  chevron?: boolean
  /**
   * The size and color of the ⌄, when accent does not show on its
   * background (the display of the dose: `size-4 text-on-display`).
   */
  chevronClassName?: string
}

/**
 * The carbs of an item as the button of its calculation (spec §6.6, §6.7,
 * UX-60): the number with a ⌄ next to it, which opens the lines in the
 * bubble of #111, pointing to the number, without moving the page. The
 * same button, a tap outside or a scroll close it. VoiceOver reads "29,0 g
 * de HC. Ver la cuenta de Alfajor de chocolate", and the bubble right after.
 * In the detail of a record, without the ⌄ (UX-188): no row looks like it
 * leads somewhere else.
 */
export function CalculationButton({
  label,
  foodName,
  lines,
  className,
  chevron = true,
  chevronClassName,
}: Props) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={`${label}. Ver la cuenta de ${foodName}`}
        aria-expanded={open}
        aria-controls={id}
        popoverTarget={id}
        className={`inline-flex min-h-11 items-center gap-1 whitespace-nowrap tabular-nums${className === undefined ? '' : ` ${className}`}`}
      >
        {label}
        {chevron && <ChevronOpen open={open} className={chevronClassName} />}
      </button>
      <CalculationBubble
        id={id}
        anchorRef={buttonRef}
        open={open}
        onOpenChange={setOpen}
        lines={lines}
      />
    </>
  )
}

/** The ⌄ of a calculation (⌃ while it is open): 16 px and accent by default. */
export function ChevronOpen({
  open,
  className = 'size-4 text-accent',
}: {
  open: boolean
  className?: string
}) {
  return (
    <ChevronDown
      aria-hidden="true"
      className={`shrink-0 motion-safe:transition-transform motion-safe:duration-200 ${open ? 'rotate-180' : ''} ${className}`}
    />
  )
}

/**
 * The lines of a calculation in the bubble (UX-60): 15 px, tabular and
 * balanced. The operation of a line never breaks in the middle (UX-246,
 * `unbrokenCalculationLine`): "Cocido: 78,0 × 100 ÷ 260 = 30,0 g de HC cada
 * 100 g" breaks only in the words before or after it.
 */
export function CalculationBubble({
  id,
  anchorRef,
  open,
  onOpenChange,
  lines,
}: {
  id: string
  anchorRef: RefObject<HTMLElement | null>
  open: boolean
  onOpenChange: (open: boolean) => void
  lines: readonly string[]
}) {
  return (
    <Bubble
      id={id}
      anchorRef={anchorRef}
      open={open}
      onOpenChange={onOpenChange}
      className="px-3 py-2 text-sm text-ink tabular-nums"
    >
      {lines.map((line, index) => (
        <p key={index} className="text-balance">
          {unbrokenCalculationLine(line)}
        </p>
      ))}
    </Bubble>
  )
}
