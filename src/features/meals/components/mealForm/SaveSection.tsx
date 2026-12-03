import type { RefObject } from 'react'
import { Confirmation } from '../../../../components/Confirmation.tsx'
import { Notice } from '../../../../components/Notice.tsx'
import { button } from '../../../../components/styles.ts'
import {
  SAVE_ERROR_MESSAGE,
  mealProblemMessage,
  mealSaveWarningMessage,
  type MealProblem,
  type MealSaveWarning,
} from '../../../../lib/errors.ts'

type Props = {
  /** The warnings to confirm (spec §8.5); none: "Guardar". */
  warnings: MealSaveWarning[]
  reviewButtonRef: RefObject<HTMLButtonElement | null>
  saveButtonRef: RefObject<HTMLButtonElement | null>
  onReview: () => void
  onSaveAnyway: () => void
  blockedProblem: MealProblem | null
  saveFailed: boolean
  saving: boolean
  onSave: () => void
  /** The text of the button; "Guardar" if not given. */
  saveLabel?: string
}

/**
 * "Guardar", with the problem the last tap found or the error of a
 * failed save; or, in its place, the confirmation of the warnings (spec
 * §8.5), with "Revisar" as the main button.
 */
export function SaveSection({
  warnings,
  reviewButtonRef,
  saveButtonRef,
  onReview,
  onSaveAnyway,
  blockedProblem,
  saveFailed,
  saving,
  onSave,
  saveLabel = 'Guardar',
}: Props) {
  return warnings.length > 0 ? (
    <Confirmation focusRef={reviewButtonRef}>
      <p className="font-semibold">Revisá antes de guardar</p>
      <ul className="flex list-disc flex-col gap-1 pl-5">
        {warnings.map((warning, index) => {
          const { before, strong, after } = mealSaveWarningMessage(warning)
          return (
            <li key={index}>
              {before}
              {strong !== '' && (
                <strong className="font-display font-bold tabular-nums">
                  {strong}
                </strong>
              )}
              {after}
            </li>
          )
        })}
      </ul>
      <div className="flex flex-col gap-3">
        <button
          ref={reviewButtonRef}
          type="button"
          className={`${button.primary} w-full`}
          onClick={onReview}
        >
          Revisar
        </button>
        <button
          type="button"
          className={`${button.secondary} w-full`}
          onClick={onSaveAnyway}
        >
          Guardar igual
        </button>
      </div>
    </Confirmation>
  ) : (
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
      <button
        ref={saveButtonRef}
        type="button"
        className={button.primary}
        onClick={onSave}
      >
        {saving ? 'Guardando…' : saveLabel}
      </button>
    </>
  )
}
