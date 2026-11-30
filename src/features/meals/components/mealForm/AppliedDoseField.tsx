import { useRef } from 'react'
import { FieldMessage } from '../../../../components/FieldMessage.tsx'
import { button } from '../../../../components/styles.ts'
import {
  formatDoseCompact,
  parseNonNegativeUserNumber,
  withUnitsWord,
  type MealResult,
  type NonNegativeNumberError,
} from '../../../../domain/dose/index.ts'
import {
  INVALID_RATIO_MESSAGE,
  MEAL_OUT_OF_RANGE_MESSAGE,
  appliedDoseErrorMessage,
} from '../../../../lib/errors.ts'
import { calculatedDoseText, calculatedFromText } from '../../breakdown.ts'
import { appliedDoseFieldText, errorOnBlur } from '../../mealDraft.ts'
import { APPLIED_DOSE_GROUP_ID, APPLIED_DOSE_ID, errorOf } from './formIds.ts'
import { InsulinUnitsField } from './InsulinUnitsField.tsx'

type Props = {
  /** null: the field follows the calculated dose (spec §14 #46). */
  text: string | null
  shownError: NonNegativeNumberError | null
  result: MealResult
  carbRatioGPerUnit: number
  /** The dose warning, already worded (mealLiveWarningMessage), or null. */
  warning: string | null
  /** A change of the user: what the field says now. */
  onTextChange: (text: string | null) => void
  onShownErrorChange: (error: NonNegativeNumberError | null) => void
}

/**
 * Why there is no calculated dose (spec §8.4, #45): an error of the meal,
 * or items to complete. null with a valid meal.
 */
function problemOf(
  result: MealResult,
): { error: boolean; text: string } | null {
  if (result.ok) return null
  if (result.errors.includes('INVALID_RATIO')) {
    return { error: true, text: INVALID_RATIO_MESSAGE }
  }
  if (result.errors.includes('INVALID_QUANTITY')) {
    return { error: true, text: MEAL_OUT_OF_RANGE_MESSAGE }
  }
  return { error: false, text: 'Se calcula al completar los alimentos.' }
}

/**
 * "Insulina" (M17, spec §6.6): the only place of the dose. It starts with
 * the calculated dose and follows it until the user changes it; under it,
 * how it was calculated or, once changed, the calculated dose with a button
 * to go back to it. Without a valid calculation the field is empty and the
 * line says why. The dose warning goes under it as soon as it appears.
 */
export function AppliedDoseField({
  text,
  shownError,
  result,
  carbRatioGPerUnit,
  warning,
  onTextChange,
  onShownErrorChange,
}: Props) {
  const groupRef = useRef<HTMLDivElement>(null)
  const problem = problemOf(result)

  return (
    // Focusable from code: where "Volver a…" leaves the focus, and where a
    // problem of the meal itself takes the user (never the field, which
    // would open the keyboard).
    <InsulinUnitsField
      id={APPLIED_DOSE_ID}
      groupId={APPLIED_DOSE_GROUP_ID}
      groupRef={groupRef}
      value={appliedDoseFieldText(text, result)}
      onValueChange={onTextChange}
      onBlur={() =>
        onShownErrorChange(
          text === null
            ? null
            : errorOnBlur(
                text,
                shownError,
                errorOf(parseNonNegativeUserNumber(text)),
              ),
        )
      }
      error={shownError === null ? null : appliedDoseErrorMessage(shownError)}
      warning={warning}
    >
      {!result.ok ? (
        problem?.error === true ? (
          <FieldMessage>{problem.text}</FieldMessage>
        ) : (
          <p>{problem?.text}</p>
        )
      ) : text === null ? (
        <p>{calculatedFromText(result.totalCarbsG, carbRatioGPerUnit)}</p>
      ) : (
        <div className="flex flex-wrap items-center gap-x-3">
          <p>{calculatedDoseText(result.doseUnits)}</p>
          <button
            type="button"
            aria-label={`Volver a ${withUnitsWord(formatDoseCompact(result.doseUnits))}, la dosis calculada`}
            className={`${button.text} px-1`}
            onClick={() => {
              onTextChange(null)
              onShownErrorChange(null)
              // This button goes away: the focus stays on the group.
              groupRef.current?.focus()
            }}
          >
            Volver a {formatDoseCompact(result.doseUnits)}
          </button>
        </div>
      )}
    </InsulinUnitsField>
  )
}
