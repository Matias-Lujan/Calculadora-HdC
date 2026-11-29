import { useRef } from 'react'
import { FieldMessage } from '../../../../components/FieldMessage.tsx'
import { NumberInput } from '../../../../components/NumberInput.tsx'
import { button, chip, fieldLabel } from '../../../../components/styles.ts'
import {
  appliedDoseShortcuts,
  formatDose,
  formatDoseCompact,
  formatUserNumber,
  parseNonNegativeUserNumber,
  unitsWord,
  withUnitsWord,
  type MealResult,
  type NonNegativeNumberError,
} from '../../../../domain/dose/index.ts'
import { appliedDoseErrorMessage } from '../../../../lib/errors.ts'
import { appliedDoseFieldText, isAppliedDoseShortcut } from '../../mealDraft.ts'
import { APPLIED_DOSE_ID, errorOf } from './formIds.ts'

type Props = {
  /** null: the field follows the calculated dose (spec §14 #46). */
  text: string | null
  shownError: NonNegativeNumberError | null
  result: MealResult
  /** A change of the user: what the field says now. */
  onTextChange: (text: string | null) => void
  onShownErrorChange: (error: NonNegativeNumberError | null) => void
}

/** "Me apliqué": the applied dose, with the pen values around the calculated one. */
export function AppliedDoseField({
  text,
  shownError,
  result,
  onTextChange,
  onShownErrorChange,
}: Props) {
  const penShortcutsRef = useRef<HTMLDivElement>(null)
  const appliedDoseGroupRef = useRef<HTMLDivElement>(null)
  const invalid = shownError !== null
  const shortcuts = appliedDoseShortcuts(
    result.ok ? result.doseUnits : Number.NaN,
  )
  // "Volver a 8,55" (#124): only while the field does not follow the
  // calculated dose, and only when no pen value already says it.
  const backToCalculated =
    text !== null && shortcuts.showCalculated && result.ok
      ? formatDose(result.doseUnits)
      : null

  return (
    // A group named by its label, focusable only from code: where
    // "Volver a…" leaves the focus when there are no pen values.
    <div
      ref={appliedDoseGroupRef}
      role="group"
      aria-labelledby={`${APPLIED_DOSE_ID}-label`}
      tabIndex={-1}
      className="flex flex-col gap-1 outline-none"
    >
      <label
        id={`${APPLIED_DOSE_ID}-label`}
        htmlFor={APPLIED_DOSE_ID}
        className={fieldLabel}
      >
        Me apliqué
        {/* "unidades" is written inside the field, only seen. */}
        <span className="sr-only"> (unidades)</span>
      </label>
      {/* NumberInput writes a value that changes from outside to the
          field, so while it follows the calculated dose it updates
          with each change of the meal. */}
      <NumberInput
        id={APPLIED_DOSE_ID}
        name={APPLIED_DOSE_ID}
        value={appliedDoseFieldText(text, result)}
        onValueChange={onTextChange}
        onBlur={() =>
          onShownErrorChange(
            text === null ? null : errorOf(parseNonNegativeUserNumber(text)),
          )
        }
        invalid={invalid}
        describedBy={invalid ? `${APPLIED_DOSE_ID}-error` : undefined}
        suffix="unidades"
        boxClassName="w-[11rem]"
        className="font-display text-xl font-semibold"
      />
      {shownError !== null && (
        <FieldMessage id={`${APPLIED_DOSE_ID}-error`}>
          {appliedDoseErrorMessage(shownError)}
        </FieldMessage>
      )}
      {/* Only the pen values around the calculated dose (spec §6.6,
          #71, #124). None starts chosen: until one is tapped (or
          something is typed), the field follows the calculated dose,
          exact. When it does not, a text button goes back to it. */}
      {(shortcuts.penUnits.length > 0 || backToCalculated !== null) && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {shortcuts.penUnits.length > 0 && (
            <div
              ref={penShortcutsRef}
              id={`${APPLIED_DOSE_ID}-shortcuts`}
              tabIndex={-1}
              role="group"
              aria-label="Valores de la lapicera"
              className="flex flex-wrap gap-2"
            >
              {shortcuts.penUnits.map((units) => {
                const unitsText = formatDoseCompact(units)
                return (
                  <button
                    key={units}
                    type="button"
                    aria-pressed={isAppliedDoseShortcut(text, units)}
                    className={chip}
                    onClick={() => {
                      onTextChange(formatUserNumber(units))
                      onShownErrorChange(null)
                    }}
                  >
                    {unitsText}
                    <span className="sr-only">{` ${unitsWord(unitsText)}`}</span>
                  </button>
                )
              })}
            </div>
          )}
          {backToCalculated !== null && (
            <button
              type="button"
              aria-label={`Volver a ${withUnitsWord(backToCalculated)}, la dosis calculada`}
              className={`${button.text} px-1 text-sm`}
              onClick={() => {
                onTextChange(null)
                onShownErrorChange(null)
                // This button goes away: keep the focus nearby, on
                // the pen values group or, without pen values, on
                // the group of "Me apliqué" (never the field, which
                // would open the keyboard). Both stay on screen.
                const target =
                  penShortcutsRef.current ?? appliedDoseGroupRef.current
                target?.focus()
              }}
            >
              Volver a {backToCalculated}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
