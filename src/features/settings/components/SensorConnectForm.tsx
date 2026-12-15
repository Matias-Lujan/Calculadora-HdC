import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { FieldMessage } from '../../../components/FieldMessage.tsx'
import { focusFirstInvalid } from '../../../components/focusProblem.ts'
import { Notice } from '../../../components/Notice.tsx'
import {
  button,
  card,
  field,
  fieldLabel,
  groupNote,
  groupTitle,
} from '../../../components/styles.ts'
import {
  GlucoseError,
  libreConnectErrorMessage,
  libreFieldErrorMessage,
} from '../../../lib/errors.ts'
import {
  libreFieldErrors,
  type LibreField,
  type LibreFieldErrors,
} from '../sensor.ts'
import { LibreSteps } from './LibreSteps.tsx'

const NO_ERRORS: LibreFieldErrors = { email: null, password: null }

type Props = {
  /** While the function checks the account. */
  pending: boolean
  /** Why the last try failed (nothing was saved), or null. */
  error: unknown
  onConnect: (email: string, password: string) => void
  /** Any change in a field: the notice of the failed try goes. */
  onEdit: () => void
  /**
   * Only to change the account connected (UX-200): without the steps of
   * before, with "Cancelar", and the focus on "Email" when it opens (the
   * user asked for it with a tap).
   */
  onCancel?: () => void
}

/**
 * "Sensor de glucosa" without an account (UX-198 and UX-199): the steps to
 * do before in LibreLink and the form of the account. The fields keep what
 * was typed after an error. Their autocomplete is off, so the iPhone
 * neither offers the password of this app nor saves the LibreLink one in
 * its place. With `onCancel`, the same form changes the account connected.
 */
export function SensorConnectForm({
  pending,
  error,
  onConnect,
  onEdit,
  onCancel,
}: Props) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  // The fields left at least once; the errors shown are the ones found the
  // last time a field was left (or on "Conectar"), not while typing.
  const [left, setLeft] = useState<ReadonlySet<LibreField>>(new Set())
  const [shown, setShown] = useState(NO_ERRORS)
  const formRef = useRef<HTMLFormElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const replacing = onCancel !== undefined
  useEffect(() => {
    if (replacing) emailRef.current?.focus()
  }, [replacing])
  const id = useId()
  const emailId = `${id}-email`
  const passwordId = `${id}-password`

  const errors = libreFieldErrors(email, password)

  function leave(name: LibreField) {
    const nextLeft = new Set(left).add(name)
    setLeft(nextLeft)
    setShown({
      email: nextLeft.has('email') ? errors.email : null,
      password: nextLeft.has('password') ? errors.password : null,
    })
  }

  function edit(name: LibreField, value: string) {
    if (name === 'email') setEmail(value)
    else setPassword(value)
    onEdit()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    if (errors.email !== null || errors.password !== null) {
      setLeft(new Set<LibreField>(['email', 'password']))
      setShown(errors)
      // After the render that marks the fields.
      requestAnimationFrame(() => focusFirstInvalid(formRef.current))
      return
    }
    onConnect(email, password)
  }

  // GLUCOSE_ACTION_NEEDED saved the account: the screen says it in its own
  // notice, not here.
  const failed =
    error !== null &&
    error !== undefined &&
    !(error instanceof GlucoseError && error.code === 'GLUCOSE_ACTION_NEEDED')

  return (
    <>
      {onCancel === undefined && (
        <section className="flex flex-col gap-2">
          <h2 className={groupTitle}>Antes de conectar</h2>
          <div className="rounded-card border border-line bg-surface">
            <p className="px-4 pt-4 text-base text-ink">
              LibreLink comparte tu glucosa solo con quien invitás. Para que
              esta app la vea, invitate a vos mismo, una sola vez:
            </p>
            <LibreSteps />
          </div>
        </section>
      )}

      <form
        ref={formRef}
        className="flex flex-col gap-6"
        onSubmit={handleSubmit}
        noValidate
        autoComplete="off"
      >
        <section className="flex flex-col gap-2">
          <h2 className={groupTitle}>Tu cuenta de LibreLink</h2>
          <div className={`${card} flex flex-col gap-4`}>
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
                className={field}
                value={email}
                readOnly={pending}
                onChange={(event) => edit('email', event.target.value)}
                onBlur={() => leave('email')}
                aria-invalid={shown.email !== null}
                aria-describedby={
                  shown.email !== null ? `${emailId}-error` : undefined
                }
              />
              {shown.email !== null && (
                <FieldMessage id={`${emailId}-error`}>
                  {libreFieldErrorMessage(shown.email)}
                </FieldMessage>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor={passwordId} className={fieldLabel}>
                Contraseña
              </label>
              <div className="relative">
                <input
                  id={passwordId}
                  name="librelink-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="off"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  className={`${field} pr-24`}
                  value={password}
                  readOnly={pending}
                  onChange={(event) => edit('password', event.target.value)}
                  onBlur={() => leave('password')}
                  aria-invalid={shown.password !== null}
                  aria-describedby={
                    shown.password !== null ? `${passwordId}-error` : undefined
                  }
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 flex min-h-11 min-w-11 items-center justify-center px-3 font-medium text-accent disabled:opacity-60"
                  aria-pressed={showPassword}
                  aria-label="Mostrar la contraseña"
                  disabled={pending}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>
              {shown.password !== null && (
                <FieldMessage id={`${passwordId}-error`}>
                  {libreFieldErrorMessage(shown.password)}
                </FieldMessage>
              )}
            </div>
          </div>
          <p className={groupNote}>
            Se guarda cifrada y solo se usa para leer tu glucosa. La app no te
            la vuelve a mostrar.
          </p>
          {replacing && (
            <p className={groupNote}>
              Si no entra, queda conectada la que estaba.
            </p>
          )}
        </section>

        <div className="flex flex-col">
          {failed && (
            <div className="mb-4">
              <Notice tone="error" role="alert">
                <p>{libreConnectErrorMessage(error)}</p>
              </Notice>
            </div>
          )}
          <button
            type="submit"
            className={`${button.primary} w-full`}
            disabled={pending}
          >
            {pending ? 'Conectando…' : 'Conectar'}
          </button>
          <p role="status" className="mt-2 text-center text-sm text-ink-soft">
            {pending &&
              'Comprobando tu cuenta con LibreLink. Puede tardar hasta 20 segundos.'}
          </p>
          {replacing && (
            <button
              type="button"
              className={`${button.text} self-center`}
              disabled={pending}
              onClick={onCancel}
            >
              Cancelar
            </button>
          )}
        </div>
      </form>
    </>
  )
}
