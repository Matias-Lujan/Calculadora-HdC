import { useId } from 'react'
import { field, fieldLabel } from '../../../../components/styles.ts'
import type { NonNegativeNumberError } from '../../../../domain/dose/index.ts'
import { appliedDoseErrorMessage } from '../../../../lib/errors.ts'
import {
  UNCOUNTED_NOTES_MAX,
  uncountedDoseError,
  type UncountedDraft,
} from '../../mealDraft.ts'
import { APPLIED_DOSE_ID } from './formIds.ts'
import { InsulinUnitsField } from './InsulinUnitsField.tsx'
import { UncountedSwitch } from './UncountedSwitch.tsx'

/** The switch while it is on: where the focus goes when it is turned on. */
export const UNCOUNTED_SWITCH_ID = 'meal-uncounted-switch'

type Props = {
  draft: UncountedDraft
  shownError: NonNegativeNumberError | null
  /** The dose warning, already worded, or null. */
  warning: string | null
  onDraftChange: (draft: UncountedDraft) => void
  onShownErrorChange: (error: NonNegativeNumberError | null) => void
  onTurnOff: () => void
}

/**
 * A meal not counted (M17, spec §6.6): the switch on (to go back to a meal
 * with foods), an optional description and an optional dose, without a
 * calculation.
 */
export function UncountedSection({
  draft,
  shownError,
  warning,
  onDraftChange,
  onShownErrorChange,
  onTurnOff,
}: Props) {
  const notesId = useId()
  return (
    <>
      <UncountedSwitch
        id={UNCOUNTED_SWITCH_ID}
        checked
        withHint={false}
        onChange={onTurnOff}
      />
      <div className="flex flex-col gap-2">
        <label htmlFor={notesId} className={fieldLabel}>
          Descripción (opcional)
        </label>
        <input
          id={notesId}
          type="text"
          autoComplete="off"
          maxLength={UNCOUNTED_NOTES_MAX}
          value={draft.notesText}
          onChange={(event) =>
            onDraftChange({ ...draft, notesText: event.target.value })
          }
          className={field}
        />
      </div>
      <InsulinUnitsField
        id={APPLIED_DOSE_ID}
        value={draft.appliedDoseText}
        onValueChange={(text) =>
          onDraftChange({ ...draft, appliedDoseText: text })
        }
        // Empty is no dose: never an error.
        onBlur={() =>
          onShownErrorChange(uncountedDoseError(draft.appliedDoseText))
        }
        error={shownError === null ? null : appliedDoseErrorMessage(shownError)}
        warning={warning}
      >
        <p>Comida sin conteo. No se calcula la dosis.</p>
      </InsulinUnitsField>
    </>
  )
}
