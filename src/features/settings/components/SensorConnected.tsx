import { Check, TriangleAlert } from 'lucide-react'
import { useRef, useState, type RefObject } from 'react'
import { Confirmation } from '../../../components/Confirmation.tsx'
import { Notice } from '../../../components/Notice.tsx'
import {
  button,
  group,
  groupNote,
  groupRow,
  groupRowDanger,
  groupTitle,
  valueRow,
} from '../../../components/styles.ts'
import {
  glucoseErrorMessage,
  LIBRE_ACTION_NEEDED_MESSAGE,
  LIBRE_CONNECTED_MESSAGE,
  LIBRE_DISCONNECT_ERROR_MESSAGE,
  LIBRE_NOT_SHARED_STEPS_MESSAGE,
} from '../../../lib/errors.ts'
import type { GlucoseReading } from '../../../lib/glucose.ts'
import { useDisconnectLibre } from '../queries.ts'
import {
  connectionText,
  emailParts,
  lastReadingText,
  reviewCode,
  type ConnectResult,
} from '../sensor.ts'
import { LibreSteps } from './LibreSteps.tsx'
import { SensorConnectForm } from './SensorConnectForm.tsx'

type Props = {
  /** Null if the account was already connected when the screen opened. */
  justConnected: ConnectResult | null
  /** The read of the last glucose, shared with Hoy. */
  reading: GlucoseReading | null | undefined
  error: unknown
  /** When it was last read, as "now" for "Ayer, 18:02". */
  readAt: number
  /** The email of the account, if the read gave it (UX-205). */
  email: string | null
  /** Changing the account: the same connecting of the page (UX-199). */
  connectPending: boolean
  connectError: unknown
  /** `onSaved` runs if the new account was saved. */
  onConnect: (email: string, password: string, onSaved: () => void) => void
  onConnectEdit: () => void
  onDisconnected: () => void
}

/**
 * "Sensor de glucosa" with an account (UX-199 to UX-201, UX-204 to UX-206):
 * the notice of what connecting gave, which stays until leaving the
 * screen; the rows "Conexión", "Última lectura" and "Cuenta" (if the
 * read gave the email); the notice of a
 * problem of the account; and the rows "Cambiar de cuenta" (the form, in
 * the place of the actions) and "Desconectar" (with a confirmation).
 */
export function SensorConnected({
  justConnected,
  reading,
  error,
  readAt,
  email,
  connectPending,
  connectError,
  onConnect,
  onConnectEdit,
  onDisconnected,
}: Props) {
  const disconnect = useDisconnectLibre()
  const [mode, setMode] = useState<'actions' | 'change' | 'confirm'>('actions')
  const changeButtonRef = useRef<HTMLButtonElement>(null)
  const disconnectButtonRef = useRef<HTMLButtonElement>(null)
  const cancelButtonRef = useRef<HTMLButtonElement>(null)

  const review = reviewCode(error)
  const lastReading = lastReadingText(reading, error, readAt)
  const emailShown = email === null ? null : emailParts(email)

  // The box or the form takes the place of the button: once it is back,
  // the focus returns to it.
  function backTo(ref: RefObject<HTMLButtonElement | null>) {
    setMode('actions')
    setTimeout(() => ref.current?.focus())
  }

  function openChange() {
    onConnectEdit()
    setMode('change')
  }

  function openConfirm() {
    disconnect.reset()
    setMode('confirm')
  }

  return (
    <>
      {justConnected === 'connected' && (
        <Notice tone="success" role="status">
          <p>{LIBRE_CONNECTED_MESSAGE}</p>
        </Notice>
      )}
      {justConnected === 'actionNeeded' && (
        <Notice tone="warning" role="status">
          <p>{LIBRE_ACTION_NEEDED_MESSAGE}</p>
        </Notice>
      )}

      <section className="flex flex-col gap-2">
        <h2 className={groupTitle}>LibreLink</h2>
        <dl className={group}>
          <div className={valueRow.info}>
            <dt className={valueRow.label}>Conexión</dt>
            <dd
              className={`flex flex-1 items-center justify-end gap-1.5 text-right text-base ${
                review === null ? 'text-success' : 'font-semibold text-warning'
              }`}
            >
              {review === null ? (
                <Check aria-hidden="true" className="size-5 shrink-0" />
              ) : (
                <TriangleAlert aria-hidden="true" className="size-5 shrink-0" />
              )}
              {connectionText(review)}
            </dd>
          </div>
          {lastReading !== null && (
            <div className={valueRow.info}>
              <dt className={valueRow.label}>Última lectura</dt>
              <dd className={`${valueRow.value} tabular-nums`}>
                {lastReading}
              </dd>
            </div>
          )}
          {emailShown !== null && (
            // With bigger text, the email goes under the name when it does
            // not fit beside it; a long one is cut with "…" in the middle.
            <div className={`${valueRow.info} flex-wrap`}>
              <dt className={valueRow.label}>Cuenta</dt>
              <dd
                className={`${valueRow.value} flex min-w-[12ch] justify-end overflow-hidden`}
              >
                <span className="min-w-0 truncate">{emailShown.head}</span>
                <span className="shrink-0 whitespace-pre">
                  {emailShown.tail}
                </span>
              </dd>
            </div>
          )}
        </dl>
        <p className={groupNote}>
          La glucosa se muestra en Hoy. No se usa para calcular la dosis.
        </p>
      </section>

      {(review === 'GLUCOSE_LOGIN_FAILED' ||
        (review === 'GLUCOSE_ACTION_NEEDED' &&
          justConnected !== 'actionNeeded')) && (
        <Notice tone="warning" role="status">
          <p>{glucoseErrorMessage(review)}</p>
        </Notice>
      )}
      {review === 'GLUCOSE_NOT_SHARED' && (
        <div className="flex flex-col gap-3">
          <Notice tone="warning" role="status">
            <p>{LIBRE_NOT_SHARED_STEPS_MESSAGE}</p>
          </Notice>
          <div className="rounded-card border border-line bg-surface">
            <LibreSteps />
          </div>
        </div>
      )}

      {mode === 'change' ? (
        <SensorConnectForm
          pending={connectPending}
          error={connectError}
          onConnect={(email, password) =>
            onConnect(email, password, () => setMode('actions'))
          }
          onEdit={onConnectEdit}
          onCancel={() => {
            onConnectEdit()
            backTo(changeButtonRef)
          }}
        />
      ) : (
        <div className="flex flex-col gap-4">
          {/* Not next to the question of disconnecting (UX-201). */}
          {mode !== 'confirm' && (
            <div className={group}>
              <button
                ref={changeButtonRef}
                type="button"
                className={groupRow}
                onClick={openChange}
              >
                {review === 'GLUCOSE_LOGIN_FAILED'
                  ? 'Volver a conectar'
                  : 'Cambiar de cuenta'}
              </button>
            </div>
          )}
          {mode === 'confirm' ? (
            <>
              {disconnect.isError && (
                <Notice tone="error" role="alert">
                  <p>{LIBRE_DISCONNECT_ERROR_MESSAGE}</p>
                </Notice>
              )}
              <Confirmation focusRef={cancelButtonRef}>
                <p className="font-semibold">¿Desconectar LibreLink?</p>
                <p>
                  Hoy deja de mostrar la glucosa y se borran el email y la
                  contraseña guardados.
                </p>
                <div className="flex flex-col gap-3">
                  <button
                    type="button"
                    className={`${button.danger} w-full`}
                    disabled={disconnect.isPending}
                    onClick={() =>
                      disconnect.mutate(undefined, {
                        onSuccess: onDisconnected,
                      })
                    }
                  >
                    {disconnect.isPending ? 'Desconectando…' : 'Desconectar'}
                  </button>
                  <button
                    ref={cancelButtonRef}
                    type="button"
                    className={`${button.secondary} w-full`}
                    disabled={disconnect.isPending}
                    onClick={() => backTo(disconnectButtonRef)}
                  >
                    Cancelar
                  </button>
                </div>
              </Confirmation>
            </>
          ) : (
            <div className={group}>
              <button
                ref={disconnectButtonRef}
                type="button"
                className={groupRowDanger}
                onClick={openConfirm}
              >
                Desconectar
              </button>
            </div>
          )}
        </div>
      )}
    </>
  )
}
