import { KeyRound } from 'lucide-react'
import type { Ref } from 'react'
import { FieldMessage } from '../../../components/FieldMessage.tsx'
import { field, press } from '../../../components/styles.ts'
import {
  EMBEDDED_KEY_ACTION,
  EMBEDDED_KEY_ERROR_MESSAGE,
  EMBEDDED_KEY_NOTICE,
} from '../../../lib/errors.ts'
import { StepHeading, type StepIds } from './ConnectStepParts.tsx'

type Props = StepIds & {
  fieldRef: Ref<HTMLInputElement>
  value: string
  readOnly: boolean
  /** The error under the field (of the address or of the site), or null. */
  error: string | null
  /** What was typed brings a key: the strip replaces the error (UX-213). */
  embedded: boolean
  /** "Seguir" was tapped without moving the key out of the address. */
  embeddedError: boolean
  onChange: (value: string) => void
  onBlur: () => void
  /** "Pasarla a Clave": the address is left clean and the key goes on. */
  onTakeKey: () => void
}

/** Nightscout, step 2: the address of the site (UX-213). */
export function NightscoutAddressStep({
  fieldRef,
  value,
  readOnly,
  error,
  embedded,
  embeddedError,
  onChange,
  onBlur,
  onTakeKey,
  ...ids
}: Props) {
  const errorId = `${ids.titleId}-address-error`
  const shownError = embedded ? null : error
  const invalid = shownError !== null || (embedded && embeddedError)
  return (
    <>
      <StepHeading
        {...ids}
        title="¿Cuál es la dirección de tu Nightscout?"
        help="La que abrís en el navegador para ver tu glucosa, como https://nombre.ejemplo.com"
      />
      <div className="flex flex-col gap-2">
        <input
          ref={fieldRef}
          name="nightscout-url"
          type="url"
          inputMode="url"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          autoComplete="off"
          enterKeyHint="next"
          maxLength={2048}
          className={`${field} min-h-13`}
          value={value}
          readOnly={readOnly}
          aria-labelledby={ids.titleId}
          aria-describedby={invalid ? `${ids.helpId} ${errorId}` : ids.helpId}
          aria-invalid={invalid}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
        />
        <div aria-live="polite" className="flex flex-col gap-2">
          {embedded && (
            <div className="flex items-center gap-2 rounded-control bg-accent-soft px-3 py-1">
              <KeyRound aria-hidden="true" className="shrink-0 text-accent" />
              <p className="min-w-0 flex-1 text-sm text-ink">
                {EMBEDDED_KEY_NOTICE}
              </p>
              <button
                type="button"
                className={`min-h-11 shrink-0 font-semibold text-accent disabled:opacity-60 ${press}`}
                disabled={readOnly}
                onClick={onTakeKey}
              >
                {EMBEDDED_KEY_ACTION}
              </button>
            </div>
          )}
        </div>
        {embedded && embeddedError && (
          <FieldMessage id={errorId}>{EMBEDDED_KEY_ERROR_MESSAGE}</FieldMessage>
        )}
        {shownError !== null && (
          <FieldMessage id={errorId}>{shownError}</FieldMessage>
        )}
      </div>
    </>
  )
}
