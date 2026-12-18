import { useState, type Ref } from 'react'
import { FieldMessage } from '../../../components/FieldMessage.tsx'
import { field, fieldLabel, groupNote } from '../../../components/styles.ts'
import { RECONNECT_NOTE, libreFieldErrorMessage } from '../../../lib/errors.ts'
import type { LibreField, LibreFieldErrors } from '../sensor.ts'
import { StepHeading, type StepIds } from './ConnectStepParts.tsx'

type Props = StepIds & {
  emailRef: Ref<HTMLInputElement>
  passwordRef: Ref<HTMLInputElement>
  email: string
  password: string
  /** The errors shown under the fields (on leaving them, or on "Conectar"). */
  errors: LibreFieldErrors
  /** Connecting again in one step: a failed try changes nothing (UX-219). */
  reconnect: boolean
  onChange: (name: LibreField, value: string) => void
  onBlur: (name: LibreField) => void
}

/**
 * LibreLink, step 3 (UX-215), also the only step of "Volver a conectar"
 * (UX-219): the email and the password of the account. Their autocomplete
 * is off, so the iPhone neither offers the password of this app nor saves
 * the LibreLink one in its place. The sheet keeps what was typed.
 */
export function LibreAccountStep({
  emailRef,
  passwordRef,
  email,
  password,
  errors,
  reconnect,
  onChange,
  onBlur,
  ...ids
}: Props) {
  const [showPassword, setShowPassword] = useState(false)
  const emailId = `${ids.titleId}-email`
  const passwordId = `${ids.titleId}-password`
  return (
    <>
      <StepHeading
        {...ids}
        title="Entrá con tu cuenta de LibreLink"
        help="La misma que usás en la app LibreLink."
      />
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={emailId} className={fieldLabel}>
            Email
          </label>
          <input
            ref={emailRef}
            id={emailId}
            name="librelink-email"
            type="email"
            inputMode="email"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            className={`${field} min-h-13`}
            value={email}
            aria-invalid={errors.email !== null}
            aria-describedby={
              errors.email !== null
                ? `${ids.helpId} ${emailId}-error`
                : ids.helpId
            }
            onChange={(event) => onChange('email', event.target.value)}
            onBlur={() => onBlur('email')}
          />
          {errors.email !== null && (
            <FieldMessage id={`${emailId}-error`}>
              {libreFieldErrorMessage(errors.email)}
            </FieldMessage>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={passwordId} className={fieldLabel}>
            Contraseña
          </label>
          <div className="relative">
            <input
              ref={passwordRef}
              id={passwordId}
              name="librelink-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              className={`${field} min-h-13 pr-24`}
              value={password}
              aria-invalid={errors.password !== null}
              aria-describedby={
                errors.password !== null ? `${passwordId}-error` : undefined
              }
              onChange={(event) => onChange('password', event.target.value)}
              onBlur={() => onBlur('password')}
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 flex min-h-11 min-w-11 items-center justify-center px-3 font-medium text-accent"
              aria-pressed={showPassword}
              aria-label="Mostrar la contraseña"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>
          {errors.password !== null && (
            <FieldMessage id={`${passwordId}-error`}>
              {libreFieldErrorMessage(errors.password)}
            </FieldMessage>
          )}
        </div>
        <p className={groupNote}>
          Se guardan cifrados y solo se usan para traer la glucosa.
        </p>
        {reconnect && <p className={groupNote}>{RECONNECT_NOTE}</p>}
      </div>
    </>
  )
}
