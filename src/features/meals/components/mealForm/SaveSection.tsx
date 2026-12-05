import { Notice } from '../../../../components/Notice.tsx'
import { button } from '../../../../components/styles.ts'
import {
  SAVE_ERROR_MESSAGE,
  mealProblemMessage,
  type MealProblem,
} from '../../../../lib/errors.ts'

type Props = {
  blockedProblem: MealProblem | null
  saveFailed: boolean
  saving: boolean
  onSave: () => void
}

/**
 * "Guardar", with the problem the last tap found or the error of a
 * failed save. The warnings (spec §8.5) are only shown in sight: they do
 * not ask for a confirmation (decisiones #169).
 */
export function SaveSection({
  blockedProblem,
  saveFailed,
  saving,
  onSave,
}: Props) {
  return (
    <>
      {blockedProblem !== null ? (
        <Notice tone="error" role="alert">
          <p>{mealProblemMessage(blockedProblem)}</p>
        </Notice>
      ) : (
        saveFailed && (
          <Notice tone="error" role="alert">
            <p>{SAVE_ERROR_MESSAGE}</p>
          </Notice>
        )
      )}

      {/* type="button" and outside a <form>: the "Ir" key of the
          search keyboard never saves. */}
      <button type="button" className={button.primary} onClick={onSave}>
        {saving ? 'Guardando…' : 'Guardar'}
      </button>
    </>
  )
}
