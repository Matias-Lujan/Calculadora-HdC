import { Check } from 'lucide-react'
import { useRef, useState, type RefObject } from 'react'
import { Confirmation } from '../../../components/Confirmation.tsx'
import { Notice } from '../../../components/Notice.tsx'
import { button, group, groupTitle } from '../../../components/styles.ts'
import {
  glucoseErrorMessage,
  LIBRE_ACTION_NEEDED_MESSAGE,
  LIBRE_CONNECTED_MESSAGE,
  LIBRE_DISCONNECT_ERROR_MESSAGE,
  LIBRE_NOT_SHARED_STEPS_MESSAGE,
} from '../../../lib/errors.ts'
import type { GlucoseReading } from '../../../lib/glucose.ts'
import { useDisconnectLibre } from '../queries.ts'
import { connectedLine, reviewCode, type ConnectResult } from '../sensor.ts'
import type { ReadingAgo } from '../types.ts'
import { LibreSteps } from './LibreSteps.tsx'
import { SensorConnectForm } from './SensorConnectForm.tsx'

type Props = {
  /** Null if the account was already connected when the screen opened. */
  justConnected: ConnectResult | null
  /** The read of the last glucose, shared with Hoy. */
  reading: GlucoseReading | null | undefined
  error: unknown
  /** When it was read, as "now" for "hace 3 min". */
  readAt: number
  readingAgo: ReadingAgo
  /** Changing the account: the same connecting of the page (UX-199). */
  connectPending: boolean
  connectError: unknown
  /** `onSaved` runs if the new account was saved. */
  onConnect: (email: string, password: string, onSaved: () => void) => void
  onConnectEdit: () => void
  onDisconnected: () => void
}

/**
 * "Sensor de glucosa" with an account (UX-199 to UX-201): the notice of
 * what connecting gave, which stays until leaving the screen; "Conectado"
 * with the time of the last reading; the notice of a problem of the
 * account; and "Cambiar de cuenta" (the form, in the place of the actions)
 * and "Desconectar" (with a confirmation).
 */
export function SensorConnected({
  justConnected,
  reading,
  error,
  readAt,
  readingAgo,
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

  const line = connectedLine(reading, error, (measuredAt) =>
    readingAgo(measuredAt, readAt),
  )
  const review = reviewCode(error)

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
        <div className={group}>
          <div className="flex flex-col gap-0.5 px-4 py-3.5">
            <p className="flex items-center gap-2 font-semibold text-ink">
              <Check aria-hidden="true" className="size-5 text-success" />
              Conectado
            </p>
            {line !== null && <p className="text-sm text-ink-soft">{line}</p>}
          </div>
        </div>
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
        <div className="flex flex-col gap-3">
          {/* Not next to the question of disconnecting (UX-201). */}
          {mode !== 'confirm' && (
            <button
              ref={changeButtonRef}
              type="button"
              className={`${button.secondary} w-full`}
              onClick={openChange}
            >
              {review === 'GLUCOSE_LOGIN_FAILED'
                ? 'Volver a conectar'
                : 'Cambiar de cuenta'}
            </button>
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
                  La app deja de traer tu glucosa y se borran el email y la
                  contraseña guardados. Podés volver a conectarla cuando
                  quieras.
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
            <button
              ref={disconnectButtonRef}
              type="button"
              className={`${button.dangerText} self-center`}
              onClick={openConfirm}
            >
              Desconectar
            </button>
          )}
        </div>
      )}
    </>
  )
}
