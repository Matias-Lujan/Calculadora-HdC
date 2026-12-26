import { Check } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { Bubble } from '../../../components/Bubble.tsx'
import { press } from '../../../components/styles.ts'
import { ChevronOpen } from './CalculationDetails.tsx'

export type UnitOption<T extends string> = {
  value: T
  label: string
  /** A second line, smaller: "1 alfajor = 50 g". */
  hint?: string
}

type Props<T extends string> = {
  value: T
  options: readonly UnitOption<T>[]
  /** What the button says: "unidades", "g", "g cocidos". */
  word: string
  /** The unit in the name of the button, for VoiceOver: "gramos crudos". */
  spokenUnit: string
  /** Called only with another option. */
  onChange: (value: T) => void
}

/**
 * The unit inside the quantity field of an item, when it can be changed
 * (M14, UX-236; UX-255): a button ("unidades ⌄", "g cocidos ⌄") that opens
 * the bubble of #111 with the options ("Unidades" and "Gramos", or "Cocido"
 * and "Crudo"), the chosen one with its tick.
 *
 * Choosing closes the bubble; the focus is not moved by hand: the popover
 * gives it back to where it was before opening (this button, with
 * VoiceOver or a keyboard), and a field still typing on the iPhone keeps
 * it, so the keyboard is never opened or closed on its own.
 */
export function UnitPicker<T extends string>({
  value: current,
  options,
  word,
  spokenUnit,
  onChange,
}: Props<T>) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)

  return (
    <>
      {/* Flush with the right border of the field, as tall as it (46 px),
          with a line on its left; open, on accent-soft. */}
      <button
        ref={buttonRef}
        type="button"
        aria-label={`Cantidad en ${spokenUnit}. Cambiar`}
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
        {options.map(({ value, label, hint }, index) => {
          const chosen = current === value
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
                if (!chosen) onChange(value)
              }}
            >
              <Check
                aria-hidden="true"
                className={`size-5 shrink-0 text-accent ${chosen ? '' : 'invisible'}`}
              />
              <span className="flex flex-col">
                <span className={chosen ? 'font-semibold' : ''}>{label}</span>
                {hint !== undefined && (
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
