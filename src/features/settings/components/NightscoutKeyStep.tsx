import { useState, type Ref } from 'react'
import { FieldMessage } from '../../../components/FieldMessage.tsx'
import { field, groupNote } from '../../../components/styles.ts'
import {
  EMBEDDED_KEY_TAKEN_MESSAGE,
  RECONNECT_NOTE,
} from '../../../lib/errors.ts'
import { StepHeading, type StepIds } from './ConnectStepParts.tsx'

type Props = StepIds & {
  fieldRef: Ref<HTMLInputElement>
  /** "Pegá la clave", or "Pegá la clave nueva" to connect again (UX-219). */
  title: string
  help: string
  value: string
  readOnly: boolean
  /** The error under the field (empty, or refused by the site), or null. */
  error: string | null
  /** The key came from the address (UX-213). */
  taken: boolean
  /** Connecting again in one step: a failed try changes nothing (UX-219). */
  reconnect: boolean
  onChange: (value: string) => void
  onBlur: () => void
}

/**
 * Nightscout, step 4: the key of the site (UX-214), also the only step of
 * "Volver a conectar" (UX-219). Like the password of LibreLink: hidden,
 * with "Mostrar", and without autocomplete, so the iPhone neither offers
 * the password of this app nor saves the key in its place.
 */
export function NightscoutKeyStep({
  fieldRef,
  title,
  help,
  value,
  readOnly,
  error,
  taken,
  reconnect,
  onChange,
  onBlur,
  ...ids
}: Props) {
  const [showKey, setShowKey] = useState(false)
  const errorId = `${ids.titleId}-key-error`
  return (
    <>
      <StepHeading {...ids} title={title} help={help} />
      <div className="flex flex-col gap-2">
        <div className="relative">
          <input
            ref={fieldRef}
            name="nightscout-key"
            type={showKey ? 'text' : 'password'}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            maxLength={256}
            className={`${field} min-h-13 pr-24`}
            value={value}
            readOnly={readOnly}
            aria-labelledby={ids.titleId}
            aria-describedby={
              error !== null ? `${ids.helpId} ${errorId}` : ids.helpId
            }
            aria-invalid={error !== null}
            onChange={(event) => onChange(event.target.value)}
            onBlur={onBlur}
          />
          <button
            type="button"
            className="absolute inset-y-0 right-0 flex min-h-11 min-w-11 items-center justify-center px-3 font-medium text-accent disabled:opacity-60"
            aria-pressed={showKey}
            aria-label="Mostrar la clave"
            disabled={readOnly}
            onClick={() => setShowKey(!showKey)}
          >
            {showKey ? 'Ocultar' : 'Mostrar'}
          </button>
        </div>
        {error !== null && <FieldMessage id={errorId}>{error}</FieldMessage>}
        {taken && error === null && (
          <p className="text-sm text-ink-soft">{EMBEDDED_KEY_TAKEN_MESSAGE}</p>
        )}
        <p className={groupNote}>
          Se guarda cifrada y solo se usa para traer la glucosa.
        </p>
        {reconnect && <p className={groupNote}>{RECONNECT_NOTE}</p>}
      </div>
    </>
  )
}
