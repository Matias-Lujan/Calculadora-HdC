import { TriangleAlert } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { unitsWord, withUnitsWord } from '../domain/dose/index.ts'
import { figure } from './styles.ts'

type Props = {
  /**
   * At the left, under "Hidratos": the carbs, already formatted ("128",
   * followed by "g"); null shows "—"; or a text in their place, of the same
   * size ("Sin conteo", a meal not counted in the history detail).
   */
  carbs: string | { text: string } | null
  /**
   * At the right, the dose, already formatted ("12,83", followed by its
   * word): what the calculation gives, under "La cuenta da" ("Anotar" and
   * "Editar"; null shows "—"), or the rapid noted with the meal, under
   * "Rápida" (the history detail; null says "No anotada", small). null:
   * nothing at the right.
   */
  dose: { of: 'calculation' | 'rapid'; units: string | null } | null
  /**
   * The row under the numbers: what whoever uses the display writes there
   * (in "Anotar", the ratio with the ⌄ of its calculation, or why there is
   * no calculation), or lines of text, one under the other, that VoiceOver
   * reads with the numbers (the history detail). null: no row.
   */
  footer: { content: ReactNode } | { lines: readonly string[] } | null
  /** The warning when the dose is above the alert, already written, or null. */
  warning: string | null
}

const label = 'text-xs text-on-display-soft'

const DOSE_LABELS = { calculation: 'La cuenta da', rapid: 'Rápida' } as const

const NOT_NOTED = 'No anotada'

/**
 * The display of the dose (revision 19, UX-233, UX-240, UX-244; in the
 * history detail, UX-234): the only dark block of the screen. On the left,
 * "Hidratos" and the total; on the right, the dose, big ("La cuenta da" in
 * "Anotar", "Rápida" in the detail); both numbers on the same baseline,
 * and with large text or a narrow screen the dose goes under the carbs.
 * Below, the row of the ratio and, if the calculation is above the alert,
 * the warning, in a status region that is always there.
 *
 * Its height does not change while typing: without a calculation, "—" takes
 * the place of each number. The dose flashes when it changes, never on the
 * first render, without moving its digits. VoiceOver reads "Hidratos 128 g.
 * La cuenta da 12,83 unidades." as one sentence, and nothing for a "—" (the
 * row below says why); in the detail, with the rapid and the lines below:
 * "Hidratos 81 g. Rápida, 8 unidades. La cuenta daba 8,08 unidades. Ratio:
 * 1 unidad cada 10 g de HC.". It does not stick to the top nor fade: that
 * goes with where it is used.
 */
export function DoseDisplay({ carbs, dose, footer, warning }: Props) {
  const units = dose?.units ?? null
  // Counts the changes of the dose, so the flash starts again with each
  // new value (a new key) and not when the display appears.
  const [shown, setShown] = useState({ units, changes: 0 })
  if (shown.units !== units) {
    setShown({ units, changes: shown.changes + 1 })
  }
  const flash = shown.changes > 0 && units !== null
  const lines = footer !== null && 'lines' in footer ? footer.lines : null

  const spoken = [
    carbsSpoken(carbs),
    doseSpoken(dose),
    ...(lines ?? []).map((line) => `${line}.`),
  ].filter((part) => part !== null)

  return (
    <div
      className={`flex flex-col rounded-display bg-display px-4 pt-3 text-on-display shadow-level-2${footer === null ? ' pb-3' : ''}`}
    >
      {spoken.length > 0 && <p className="sr-only">{spoken.join(' ')}</p>}
      <div aria-hidden="true" className="flex flex-wrap items-end gap-x-3">
        <p className="flex min-w-22 flex-col">
          <span className={label}>Hidratos</span>
          {/* The line has the size of the dose, so the carbs sit on its
              baseline and both labels stay at the same height. */}
          <span className={figure.hero.number}>
            {carbs === null ? (
              <span className="text-2xl">—</span>
            ) : typeof carbs === 'string' ? (
              <>
                <span className="text-2xl">{`${carbs} `}</span>
                <span className={figure.hero.word}>g</span>
              </>
            ) : (
              <span className="text-2xl">{carbs.text}</span>
            )}
          </span>
        </p>
        {dose !== null && (
          <p className="ml-auto flex flex-col items-end text-right">
            <span className={label}>{DOSE_LABELS[dose.of]}</span>
            {/* Its own background flashes; the negative margin keeps the
                digits where they are. */}
            <span
              key={shown.changes}
              className={`${figure.hero.number} -mx-1 rounded-control px-1${flash ? ' motion-safe:animate-dose-flash' : ''}`}
            >
              {dose.units !== null ? (
                <>
                  {`${dose.units} `}
                  <span className={figure.hero.word}>
                    {unitsWord(dose.units)}
                  </span>
                </>
              ) : dose.of === 'rapid' ? (
                // Not the size of a number: nobody takes it for one.
                <span className={`${figure.hero.word} text-on-display-soft`}>
                  {NOT_NOTED}
                </span>
              ) : (
                // The same "—" as the carbs, on the same baseline: a big one
                // reads as a separator line, not as "no number yet".
                <span className="text-2xl">—</span>
              )}
            </span>
          </p>
        )}
      </div>
      {footer !== null && (
        <div className="mt-1.5 flex min-h-11 items-center border-t border-on-display/16 text-sm text-on-display-soft tabular-nums">
          {'content' in footer ? (
            footer.content
          ) : (
            // Already read with the numbers.
            <div
              aria-hidden="true"
              className="flex flex-col gap-0.5 pt-2.5 pb-3"
            >
              {footer.lines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          )}
        </div>
      )}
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

/** "Hidratos 128 g.", "Hidratos, sin conteo.", or nothing for a "—". */
function carbsSpoken(carbs: Props['carbs']): string | null {
  if (carbs === null) return null
  return typeof carbs === 'string'
    ? `Hidratos ${carbs} g.`
    : `Hidratos, ${carbs.text.toLocaleLowerCase('es')}.`
}

/**
 * "La cuenta da 12,83 unidades." (nothing for a "—"), "Rápida, 8
 * unidades." or "Rápida, no anotada.".
 */
function doseSpoken(dose: Props['dose']): string | null {
  if (dose === null) return null
  if (dose.of === 'calculation') {
    return dose.units === null
      ? null
      : `${DOSE_LABELS.calculation} ${dose.units} ${unitsWord(dose.units)}.`
  }
  const value =
    dose.units === null
      ? NOT_NOTED.toLocaleLowerCase('es')
      : withUnitsWord(dose.units)
  return `${DOSE_LABELS.rapid}, ${value}.`
}
