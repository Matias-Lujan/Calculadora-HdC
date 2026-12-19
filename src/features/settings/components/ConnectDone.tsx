import { Check, TriangleAlert } from 'lucide-react'
import { button, card } from '../../../components/styles.ts'
import {
  ACTION_NEEDED_TITLE,
  DEXCOM_CONNECTED_TITLE,
  DEXCOM_NO_READINGS_HINT,
  LAST_READING_LOADING_MESSAGE,
  LIBRE_ACTION_NEEDED_MESSAGE,
  LIBRE_CONNECTED_TITLE,
  NIGHTSCOUT_CONNECTED_TITLE,
  NO_READINGS_YET_MESSAGE,
  SENSOR_CONNECTED_MESSAGE,
  removedMessage,
} from '../../../lib/errors.ts'
import { useLatestGlucose } from '../../../lib/glucose.ts'
import type { GlucoseSource } from '../../../../supabase/functions/glucose-latest/contract.ts'
import { lastReadingText } from '../sensor.ts'
import type { StepIds } from './ConnectStepParts.tsx'

type Props = Omit<StepIds, 'helpId'> & {
  source: GlucoseSource
  /** LibreLink saved the account, but its terms are not accepted yet. */
  actionNeeded: boolean
  /**
   * The other sensor saved when connecting started, which was deleted
   * (UX-232); null if there was none.
   */
  removed: GlucoseSource | null
  onClose: () => void
}

const CONNECTED_TITLE: Record<GlucoseSource, string> = {
  dexcom: DEXCOM_CONNECTED_TITLE,
  librelink: LIBRE_CONNECTED_TITLE,
  nightscout: NIGHTSCOUT_CONNECTED_TITLE,
}

/**
 * The end of connecting (UX-216, UX-228): "Dexcom conectado", "LibreLink
 * conectado" or "Nightscout conectado", with the last reading as it arrives
 * (the read of the glucose was reset on connecting); or "Falta un paso",
 * with the account saved. With Dexcom and no reading yet, the help of what
 * to check goes under it: sharing may be off, which Dexcom does not tell.
 */
export function ConnectDone({
  titleId,
  titleRef,
  source,
  actionNeeded,
  removed,
  onClose,
}: Props) {
  const latest = useLatestGlucose({ live: false })

  // The box of the last reading: none if the read failed.
  let reading: string | null = null
  if (latest.error === null) {
    if (latest.data === undefined) reading = LAST_READING_LOADING_MESSAGE
    else if (latest.data === null) reading = NO_READINGS_YET_MESSAGE
    else {
      reading = `Última lectura: ${lastReadingText(latest.data, null, latest.dataUpdatedAt) ?? ''}`
    }
  }
  const noReadingsHint =
    source === 'dexcom' && latest.error === null && latest.data === null

  return (
    <>
      <div className="flex flex-col items-center gap-3 pt-4 text-center">
        <div
          aria-hidden="true"
          className={`flex size-16 items-center justify-center rounded-full border-2 ${
            actionNeeded
              ? 'border-warning-line bg-warning-soft text-warning'
              : 'border-success bg-success-soft text-success'
          }`}
        >
          {actionNeeded ? (
            <TriangleAlert className="size-8" />
          ) : (
            <Check className="size-8" />
          )}
        </div>
        <h2
          id={titleId}
          ref={titleRef}
          tabIndex={-1}
          className="text-title font-bold tracking-tight text-pretty outline-none"
        >
          {actionNeeded ? ACTION_NEEDED_TITLE : CONNECTED_TITLE[source]}
        </h2>
        <p className="text-base text-pretty text-ink">
          {actionNeeded
            ? LIBRE_ACTION_NEEDED_MESSAGE
            : SENSOR_CONNECTED_MESSAGE}
        </p>
        {removed !== null && (
          <p className="text-base text-ink">{removedMessage(removed)}</p>
        )}
      </div>
      {!actionNeeded && reading !== null && (
        <div
          aria-live="polite"
          className={`${card} text-center text-base text-ink tabular-nums`}
        >
          {reading}
          {noReadingsHint && (
            <p className="mt-1.5 text-left text-sm text-pretty text-ink-soft">
              {DEXCOM_NO_READINGS_HINT}
            </p>
          )}
        </div>
      )}
      <button
        type="button"
        className={`${button.primary} mt-auto w-full`}
        onClick={onClose}
      >
        Listo
      </button>
    </>
  )
}
