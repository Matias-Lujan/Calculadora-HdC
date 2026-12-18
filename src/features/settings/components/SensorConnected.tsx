import { Check, TriangleAlert } from 'lucide-react'
import { useRef, useState } from 'react'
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
  DEXCOM_DISCONNECT_QUESTION,
  DEXCOM_DISCONNECT_WARNING,
  DEXCOM_NO_READINGS_MESSAGE,
  glucoseErrorMessage,
  LIBRE_DISCONNECT_ERROR_MESSAGE,
  LIBRE_NOT_SHARED_STEPS_MESSAGE,
  NIGHTSCOUT_DISCONNECT_QUESTION,
  NIGHTSCOUT_DISCONNECT_WARNING,
  staleSensorMessage,
} from '../../../lib/errors.ts'
import type { GlucoseReading } from '../../../lib/glucose.ts'
import type {
  DexcomRegion,
  GlucoseSource,
} from '../../../../supabase/functions/glucose-latest/contract.ts'
import { useDisconnectLibre } from '../queries.ts'
import {
  connectionText,
  dexcomToReconnect,
  isStale,
  lastReadingText,
  middleCut,
  reviewCode,
  siteToReconnect,
  sourceName,
} from '../sensor.ts'
import { DexcomShareSteps } from './DexcomShareSteps.tsx'
import { LibreSteps } from './LibreSteps.tsx'
import type { SensorSheetStart } from './SensorConnectSheet.tsx'

type Props = {
  /** Where the glucose is read from; null (the function before M27) is LibreLink. */
  source: GlucoseSource | null
  /** The read of the last glucose, shared with Hoy. */
  reading: GlucoseReading | null | undefined
  error: unknown
  /** When it was last read, as "now" for "Ayer, 18:02" and an old reading. */
  readAt: number
  /**
   * The email of the LibreLink account or the user of the Dexcom one, if the
   * read gave it (UX-205, UX-229).
   */
  email: string | null
  /** The name of the Nightscout site and its saved address, if the read gave them. */
  site: string | null
  address: string | null
  /** The server of the Dexcom account, if the read gave it. */
  region: DexcomRegion | null
  /** Opens the sheet that connects a sensor, where it starts (UX-219). */
  onOpen: (start: SensorSheetStart) => void
  onDisconnected: (source: GlucoseSource) => void
}

/** The question and the warning of disconnecting, by sensor (UX-219, UX-229). */
function disconnectTexts(sensor: GlucoseSource): {
  question: string
  warning: string
} {
  switch (sensor) {
    case 'nightscout':
      return {
        question: NIGHTSCOUT_DISCONNECT_QUESTION,
        warning: NIGHTSCOUT_DISCONNECT_WARNING,
      }
    case 'dexcom':
      return {
        question: DEXCOM_DISCONNECT_QUESTION,
        warning: DEXCOM_DISCONNECT_WARNING,
      }
    case 'librelink':
      return {
        question: '¿Desconectar LibreLink?',
        warning:
          'Hoy deja de mostrar la glucosa y se borran el email y la contraseña guardados.',
      }
  }
}

/**
 * "Sensor de glucosa" with a sensor (UX-218 to UX-220, UX-229): the group
 * named after the sensor, with "Conexión", "Última lectura" and "Sitio" or
 * "Cuenta"; the notice of something to fix, of a sensor that stopped
 * sending readings or of Dexcom without any reading (with the steps to
 * share); and the rows "Volver a conectar" (only after a refused key or
 * password), "Cambiar de sensor…" and "Desconectar" (with a confirmation in
 * its place).
 */
export function SensorConnected({
  source,
  reading,
  error,
  readAt,
  email,
  site,
  address,
  region,
  onOpen,
  onDisconnected,
}: Props) {
  const disconnect = useDisconnectLibre()
  const [confirming, setConfirming] = useState(false)
  const disconnectButtonRef = useRef<HTMLButtonElement>(null)
  const cancelButtonRef = useRef<HTMLButtonElement>(null)

  const sensor: GlucoseSource = source ?? 'librelink'
  const nightscout = sensor === 'nightscout'
  const review = reviewCode(error)
  const lastReading = lastReadingText(reading, error, readAt)
  // A problem of the account wins over an old reading (UX-220).
  const stale = review === null && isStale(reading, readAt)
  const detail = nightscout ? site : email
  const detailShown = detail === null ? null : middleCut(detail)
  // Dexcom does not tell when sharing is off: the login works and no reading
  // arrives (UX-229). Not while loading (undefined) nor with an error.
  const dexcomWithoutReadings =
    sensor === 'dexcom' &&
    reading === null &&
    (error === null || error === undefined)
  const disconnectText = disconnectTexts(sensor)

  // With Nightscout, only the key (if the name of the site is known); with
  // LibreLink, only the account; with Dexcom, only the account (if the
  // region is known). Else, the first step.
  function reconnectFrom(): SensorSheetStart {
    switch (sensor) {
      case 'librelink':
        return { step: 'account' }
      case 'nightscout': {
        const reconnectSite = siteToReconnect(site, address)
        return reconnectSite === null
          ? { step: 'source', current: sensor }
          : { step: 'key', ...reconnectSite }
      }
      case 'dexcom':
        return dexcomToReconnect(region) ?? { step: 'source', current: sensor }
    }
  }
  const reconnectStart: SensorSheetStart | null =
    review === 'GLUCOSE_LOGIN_FAILED' ? reconnectFrom() : null

  function cancelConfirm() {
    setConfirming(false)
    // The box takes the place of the button: once it is back, the focus
    // returns to it.
    setTimeout(() => disconnectButtonRef.current?.focus())
  }

  return (
    <>
      <section className="flex flex-col gap-2">
        <h2 className={groupTitle}>{sourceName(source)}</h2>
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
              {connectionText(review, source)}
            </dd>
          </div>
          {lastReading !== null && (
            <div className={valueRow.info}>
              <dt className={valueRow.label}>Última lectura</dt>
              {stale ? (
                <dd className="flex flex-1 items-center justify-end gap-1.5 text-right text-base font-semibold text-warning tabular-nums">
                  <TriangleAlert
                    aria-hidden="true"
                    className="size-5 shrink-0"
                  />
                  {lastReading}
                </dd>
              ) : (
                <dd className={`${valueRow.value} tabular-nums`}>
                  {lastReading}
                </dd>
              )}
            </div>
          )}
          {detailShown !== null && (
            // With bigger text, the value goes under the name when it does
            // not fit beside it; a long one is cut with "…" in the middle.
            <div className={`${valueRow.info} flex-wrap`}>
              <dt className={valueRow.label}>
                {nightscout ? 'Sitio' : 'Cuenta'}
              </dt>
              <dd
                className={`${valueRow.value} flex min-w-[12ch] justify-end overflow-hidden`}
              >
                <span className="min-w-0 truncate">{detailShown.head}</span>
                <span className="shrink-0 whitespace-pre">
                  {detailShown.tail}
                </span>
              </dd>
            </div>
          )}
        </dl>
        <p className={groupNote}>
          La glucosa se muestra en Hoy. No se usa para calcular la dosis.
        </p>
      </section>

      {review !== null &&
        (review === 'GLUCOSE_NOT_SHARED' && sensor === 'librelink' ? (
          <div className="flex flex-col gap-3">
            <Notice tone="warning" role="status">
              <p>{LIBRE_NOT_SHARED_STEPS_MESSAGE}</p>
            </Notice>
            <div className="rounded-card border border-line bg-surface">
              <LibreSteps />
            </div>
          </div>
        ) : (
          <Notice tone="warning" role="status">
            <p>{glucoseErrorMessage(review, source)}</p>
          </Notice>
        ))}
      {stale && (
        <Notice tone="warning" role="status">
          <p>{staleSensorMessage(source)}</p>
        </Notice>
      )}
      {dexcomWithoutReadings && (
        <div className="flex flex-col gap-3">
          <Notice tone="warning" role="status">
            <p>{DEXCOM_NO_READINGS_MESSAGE}</p>
          </Notice>
          <div className="rounded-card border border-line bg-surface">
            <DexcomShareSteps />
          </div>
        </div>
      )}

      <div className="flex flex-col gap-4">
        {/* Not next to the question of disconnecting (UX-201). */}
        {!confirming && (
          <>
            {reconnectStart !== null && (
              <div className={group}>
                <button
                  type="button"
                  className={groupRow}
                  onClick={() => onOpen(reconnectStart)}
                >
                  Volver a conectar
                </button>
              </div>
            )}
            <div className={group}>
              <button
                type="button"
                className={groupRow}
                onClick={() => onOpen({ step: 'source', current: sensor })}
              >
                {nightscout
                  ? 'Cambiar de sensor o de sitio'
                  : 'Cambiar de sensor o de cuenta'}
              </button>
            </div>
          </>
        )}
        {confirming ? (
          <>
            {disconnect.isError && (
              <Notice tone="error" role="alert">
                <p>{LIBRE_DISCONNECT_ERROR_MESSAGE}</p>
              </Notice>
            )}
            <Confirmation focusRef={cancelButtonRef}>
              <p className="font-semibold">{disconnectText.question}</p>
              <p>{disconnectText.warning}</p>
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  className={`${button.danger} w-full`}
                  disabled={disconnect.isPending}
                  onClick={() =>
                    disconnect.mutate(undefined, {
                      onSuccess: () => onDisconnected(sensor),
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
                  onClick={cancelConfirm}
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
              onClick={() => {
                disconnect.reset()
                setConfirming(true)
              }}
            >
              Desconectar
            </button>
          </div>
        )}
      </div>
    </>
  )
}
