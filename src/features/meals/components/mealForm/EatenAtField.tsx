import { FieldMessage } from '../../../../components/FieldMessage.tsx'
import { button, field, fieldLabel } from '../../../../components/styles.ts'
import { EATEN_AT_ERROR_MESSAGE } from '../../../../lib/errors.ts'
import { dateTimeInputValue, eatenAtFromInput } from '../../eatenAt.ts'
import { EATEN_AT_ID } from './formIds.ts'

type Props = {
  /** null: "Ahora", the moment "Guardar" is tapped. */
  text: string | null
  shownError: boolean
  /** A change of the user: what the field says now. */
  onTextChange: (text: string | null) => void
  onShownErrorChange: (shown: boolean) => void
}

/** "¿Cuándo?": "Ahora", or the date and time typed. */
export function EatenAtField({
  text,
  shownError,
  onTextChange,
  onShownErrorChange,
}: Props) {
  return (
    <div className="flex flex-col gap-1">
      {text === null ? (
        // One row of 44 px (UX-63): "¿Cuándo?" and "Ahora" at the
        // left, "Cambiar" at the right.
        <div className="flex min-h-11 flex-wrap items-center gap-x-2">
          <span className={fieldLabel}>¿Cuándo?</span>
          <span>Ahora</span>
          <button
            type="button"
            className={`${button.text} ml-auto`}
            onClick={() => {
              onTextChange(dateTimeInputValue(new Date()))
              onShownErrorChange(false)
            }}
          >
            Cambiar
          </button>
        </div>
      ) : (
        <>
          <label htmlFor={EATEN_AT_ID} className={fieldLabel}>
            ¿Cuándo?
          </label>
          <input
            id={EATEN_AT_ID}
            name={EATEN_AT_ID}
            type="datetime-local"
            className={`${field} appearance-none`}
            value={text}
            onChange={(event) => onTextChange(event.target.value)}
            onBlur={() => onShownErrorChange(eatenAtFromInput(text) === null)}
            aria-invalid={shownError}
            aria-describedby={shownError ? `${EATEN_AT_ID}-error` : undefined}
          />
          {shownError && (
            <FieldMessage id={`${EATEN_AT_ID}-error`}>
              {EATEN_AT_ERROR_MESSAGE}
            </FieldMessage>
          )}
          <button
            type="button"
            className={`${button.text} self-start`}
            onClick={() => {
              onTextChange(null)
              onShownErrorChange(false)
            }}
          >
            Usar ahora
          </button>
        </>
      )}
    </div>
  )
}
