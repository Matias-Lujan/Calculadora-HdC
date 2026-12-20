import { TriangleAlert } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { unitsWord } from '../domain/dose/index.ts'
import { figure } from './styles.ts'

type Props = {
  /** The carbs of the meal, already formatted ("128"); null shows "—". */
  carbs: string | null
  /** The dose of the calculation, already formatted ("12,83"); null shows "—". */
  dose: string | null
  /**
   * The row under the numbers: the ratio with the ⌄ of its calculation, or
   * why there is no calculation. Whoever uses the display writes it.
   */
  footer: ReactNode
  /** The warning when the dose is above the alert, already written, or null. */
  warning: string | null
}

const label = 'text-xs text-on-display-soft'

/**
 * The display of the dose (revision 19, UX-233, UX-240, UX-244): the only
 * dark block of the screen. On the left, "Hidratos" and the total; on the
 * right, "La cuenta da" and the dose, big; both numbers on the same
 * baseline, and with large text or a narrow screen the dose goes under the
 * carbs. Below, the row of the ratio and, if the calculation is above the
 * alert, the warning, in a status region that is always there.
 *
 * Its height does not change while typing: without a calculation, "—" takes
 * the place of each number. The dose flashes when it changes, never on the
 * first render, without moving its digits. VoiceOver reads "Hidratos 128 g.
 * La cuenta da 12,83 unidades." as one sentence, and nothing for a "—" (the
 * row below says why). It does not stick to the top nor fade: that goes
 * with where it is used.
 */
export function DoseDisplay({ carbs, dose, footer, warning }: Props) {
  // Counts the changes of the dose, so the flash starts again with each
  // new value (a new key) and not when the display appears.
  const [shown, setShown] = useState({ dose, changes: 0 })
  if (shown.dose !== dose) {
    setShown({ dose, changes: shown.changes + 1 })
  }
  const flash = shown.changes > 0 && dose !== null

  const spoken = [
    carbs === null ? null : `Hidratos ${carbs} g.`,
    dose === null ? null : `La cuenta da ${dose} ${unitsWord(dose)}.`,
  ].filter((part) => part !== null)

  return (
    <div className="flex flex-col rounded-display bg-display px-4 pt-3 text-on-display shadow-level-2">
      {spoken.length > 0 && <p className="sr-only">{spoken.join(' ')}</p>}
      <div aria-hidden="true" className="flex flex-wrap items-end gap-x-3">
        <p className="flex min-w-22 flex-col">
          <span className={label}>Hidratos</span>
          {/* The line has the size of the dose, so the carbs sit on its
              baseline and both labels stay at the same height. */}
          <span className={figure.hero.number}>
            {carbs === null ? (
              <span className="text-2xl">—</span>
            ) : (
              <>
                <span className="text-2xl">{`${carbs} `}</span>
                <span className={figure.hero.word}>g</span>
              </>
            )}
          </span>
        </p>
        <p className="ml-auto flex flex-col items-end text-right">
          <span className={label}>La cuenta da</span>
          {/* Its own background flashes; the negative margin keeps the
              digits where they are. */}
          <span
            key={shown.changes}
            className={`${figure.hero.number} -mx-1 rounded-control px-1${flash ? ' motion-safe:animate-dose-flash' : ''}`}
          >
            {dose === null ? (
              // The same "—" as the carbs, on the same baseline: a big one
              // reads as a separator line, not as "no number yet".
              <span className="text-2xl">—</span>
            ) : (
              <>
                {`${dose} `}
                <span className={figure.hero.word}>{unitsWord(dose)}</span>
              </>
            )}
          </span>
        </p>
      </div>
      <div className="mt-1.5 flex min-h-11 items-center border-t border-on-display/16 text-sm text-on-display-soft tabular-nums">
        {footer}
      </div>
      <div role="status">
        {warning !== null && (
          <p className="flex items-center gap-2 pb-3 text-sm font-medium text-on-display-warning">
            <TriangleAlert aria-hidden="true" className="size-4.5 shrink-0" />
            {warning}
          </p>
        )}
      </div>
    </div>
  )
}
