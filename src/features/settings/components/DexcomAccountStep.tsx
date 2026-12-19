import { useState, type Ref } from 'react'
import type { DexcomRegion } from '../../../../supabase/functions/glucose-latest/contract.ts'
import { FieldMessage } from '../../../components/FieldMessage.tsx'
import { Notice } from '../../../components/Notice.tsx'
import { field, fieldLabel, groupNote } from '../../../components/styles.ts'
import {
  RECONNECT_NOTE,
  REGION_LABEL,
  libreFieldErrorMessage,
} from '../../../lib/errors.ts'
import type { DexcomField, DexcomFieldErrors } from '../sensor.ts'
import { StepHeading, type StepIds } from './ConnectStepParts.tsx'

type Props = StepIds & {
  usernameRef: Ref<HTMLInputElement>
  passwordRef: Ref<HTMLInputElement>
  username: string
  password: string
  /** The region chosen in step 3, named under the help (UX-226). */
  region: DexcomRegion
  /** The errors shown under the fields (on leaving them, or on "Conectar"). */
  errors: DexcomFieldErrors
  /**
   * Connecting again in one step, with the region saved: no line of the
   * region, and a failed try changes nothing (UX-230).
   */
  reconnect: boolean
  onChange: (name: DexcomField, value: string) => void
  onBlur: (name: DexcomField) => void
  /** "Cambiar": back to step 3, with the region marked. */
  onChangeRegion: () => void
}

/**
 * Dexcom, step 4 (UX-226), also the only step of "Volver a conectar"
 * (UX-230): the user and the password of the account. The user can be a
 * name or an email, so the field is text with the keyboard of an email. The
 * autocomplete is off, so the iPhone neither offers the password of this app
 * nor saves the Dexcom one in its place. The sheet keeps what was typed.
 */
export function DexcomAccountStep({
  usernameRef,
  passwordRef,
  username,
  password,
  region,
  errors,
  reconnect,
  onChange,
  onBlur,
  onChangeRegion,
  ...ids
}: Props) {
  const [showPassword, setShowPassword] = useState(false)
  const usernameId = `${ids.titleId}-username`
  const passwordId = `${ids.titleId}-password`
  return (
    <>
      <StepHeading
        {...ids}
        title="Entrá con tu cuenta de Dexcom"
        help="La de la app de Dexcom con tu sensor, no la de un seguidor."
      >
        {reconnect ? undefined : (
          <p className="text-sm text-pretty text-ink-soft">
            Cuenta <span className="text-ink">{REGION_LABEL[region]}</span>{' '}
            <span aria-hidden="true">·</span>{' '}
            <button
              type="button"
              className="-my-3 min-h-11 min-w-11 font-semibold text-accent"
              aria-label="Cambiar la región"
              onClick={onChangeRegion}
            >
              Cambiar
            </button>
          </p>
        )}
      </StepHeading>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={usernameId} className={fieldLabel}>
            Usuario o email
          </label>
          <input
            ref={usernameRef}
            id={usernameId}
            name="dexcom-username"
            type="text"
            inputMode="email"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            maxLength={254}
            enterKeyHint="next"
            className={`${field} min-h-13`}
            value={username}
            aria-invalid={errors.username !== null}
            aria-describedby={
              errors.username !== null
                ? `${ids.helpId} ${usernameId}-error`
                : ids.helpId
            }
            onChange={(event) => onChange('username', event.target.value)}
            onBlur={() => onBlur('username')}
          />
          {errors.username !== null && (
            <FieldMessage id={`${usernameId}-error`}>
              {libreFieldErrorMessage(errors.username)}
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
              name="dexcom-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              maxLength={256}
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

/**
 * Why connecting Dexcom failed (UX-227), in red above "Conectar": the lines
 * of dexcomConnectErrorMessage and, when the region may be wrong, a button
 * back to step 3 with the region marked. The sheet places it where the
 * notice of the other sensors goes and removes it when a field changes.
 */
export function DexcomConnectNotice({
  lines,
  regionAction,
  onChangeRegion,
}: {
  lines: readonly string[]
  regionAction: boolean
  onChangeRegion: () => void
}) {
  return (
    <Notice tone="error" role="alert">
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
      {regionAction && (
        <button
          type="button"
          className="min-h-11 self-start font-semibold text-accent"
          onClick={onChangeRegion}
        >
          Cambiar la región
        </button>
      )}
    </Notice>
  )
}
