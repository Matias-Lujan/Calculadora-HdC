import { Check } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { Bubble } from '../../../components/Bubble.tsx'
import { press } from '../../../components/styles.ts'
import {
  foodUnitsWord,
  formatUserNumber,
  type QuantityMode,
} from '../../../domain/dose/index.ts'
import { ChevronOpen } from './CalculationDetails.tsx'

type Props = {
  mode: QuantityMode
  /**
   * The typed quantity as the calculation reads it: null if the field is
   * empty or the number cannot be read yet.
   */
  quantity: number | null
  /** The name of one unit ("alfajor"), or null. */
  unitLabel: string | null
  unitWeightG: number
  /** Called only with the other mode: it empties the field. */
  onModeChange: (mode: QuantityMode) => void
}

// Units first, as the item starts.
const OPTIONS: { value: QuantityMode; label: string }[] = [
  { value: 'units', label: 'Unidades' },
  { value: 'grams', label: 'Gramos' },
]

/**
 * The unit inside the quantity field of an item that can be entered in
 * units (M14, UX-236): a button ("unidad ⌄", "unidades ⌄", "g ⌄") that
 * opens the bubble of #111 with "Unidades · 1 alfajor = 50 g" and
 * "Gramos", the chosen one with its tick. The word agrees with the typed
 * number ("1 unidad", "2 unidades"); empty or not readable yet, "unidades".
 *
 * Choosing closes the bubble; the focus is not moved by hand: the popover
 * gives it back to where it was before opening (this button, with
 * VoiceOver or a keyboard), and a field still typing on the iPhone keeps
 * it, so the keyboard is never opened or closed on its own.
 */
export function UnitPicker({
  mode,
  quantity,
  unitLabel,
  unitWeightG,
  onModeChange,
}: Props) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const word =
    mode === 'grams'
      ? 'g'
      : quantity === null
        ? 'unidades'
        : foodUnitsWord(quantity)
  const hint = `1 ${unitLabel ?? 'unidad'} = ${formatUserNumber(unitWeightG)} g`

  return (
    <>
      {/* Flush with the right border of the field, as tall as it (46 px),
          with a line on its left; open, on accent-soft. */}
      <button
        ref={buttonRef}
        type="button"
        aria-label={`Cantidad en ${mode === 'units' ? 'unidades' : 'gramos'}. Cambiar`}
        aria-expanded={open}
        aria-controls={id}
        popoverTarget={id}
        className="flex h-full items-center gap-0.5 rounded-r-[calc(var(--radius-control)-1px)] border-l border-line pr-2 pl-3 text-sm font-medium whitespace-nowrap text-accent aria-expanded:bg-accent-soft"
      >
        {word}
        <ChevronOpen open={open} />
      </button>
      <Bubble
        id={id}
        anchorRef={buttonRef}
        open={open}
        onOpenChange={setOpen}
        className="min-w-56 text-base text-ink"
      >
        {OPTIONS.map(({ value, label }, index) => {
          const chosen = mode === value
          return (
            <button
              key={value}
              type="button"
              aria-pressed={chosen}
              // The button itself closes the bubble, after its onClick.
              popoverTarget={id}
              popoverTargetAction="hide"
              className={`flex min-h-13 w-full items-center gap-2.5 px-3.5 py-1.5 text-left ${index > 0 ? 'border-t border-line' : ''} ${press}`}
              onClick={() => {
                if (!chosen) onModeChange(value)
              }}
            >
              <Check
                aria-hidden="true"
                className={`size-5 shrink-0 text-accent ${chosen ? '' : 'invisible'}`}
              />
              <span className="flex flex-col">
                <span className={chosen ? 'font-semibold' : ''}>{label}</span>
                {value === 'units' && (
                  <span className="text-sm text-ink-soft tabular-nums">
                    {hint}
                  </span>
                )}
              </span>
            </button>
          )
        })}
      </Bubble>
    </>
  )
}
