import { Check, TriangleAlert } from 'lucide-react'
import { button, card } from '../../../components/styles.ts'
import {
  ACTION_NEEDED_TITLE,
  LAST_READING_LOADING_MESSAGE,
  LIBRE_ACTION_NEEDED_MESSAGE,
  LIBRE_CONNECTED_TITLE,
  LIBRE_REMOVED_MESSAGE,
  NIGHTSCOUT_CONNECTED_TITLE,
  NIGHTSCOUT_REMOVED_MESSAGE,
  NO_READINGS_YET_MESSAGE,
  SENSOR_CONNECTED_MESSAGE,
} from '../../../lib/errors.ts'
import { useLatestGlucose } from '../../../lib/glucose.ts'
import type { GlucoseSource } from '../../../../supabase/functions/glucose-latest/contract.ts'
import { lastReadingText } from '../sensor.ts'
import type { StepIds } from './ConnectStepParts.tsx'

type Props = Omit<StepIds, 'helpId'> & {
  source: GlucoseSource
  /** LibreLink saved the account, but its terms are not accepted yet. */
  actionNeeded: boolean
  /** The other sensor was saved when connecting started: it was deleted. */
  removed: boolean
  onClose: () => void
}

/**
 * The end of connecting (UX-216): "Nightscout conectado" or "LibreLink
 * conectado", with the last reading as it arrives (the read of the glucose
 * was reset on connecting); or "Falta un paso", with the account saved.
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
  const removedMessage =
    source === 'nightscout' ? LIBRE_REMOVED_MESSAGE : NIGHTSCOUT_REMOVED_MESSAGE

  // The box of the last reading: none if the read failed.
  let reading: string | null = null
  if (latest.error === null) {
    if (latest.data === undefined) reading = LAST_READING_LOADING_MESSAGE
    else if (latest.data === null) reading = NO_READINGS_YET_MESSAGE
    else {
      reading = `Última lectura: ${lastReadingText(latest.data, null, latest.dataUpdatedAt) ?? ''}`
    }
  }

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
          {actionNeeded
            ? ACTION_NEEDED_TITLE
            : source === 'nightscout'
              ? NIGHTSCOUT_CONNECTED_TITLE
              : LIBRE_CONNECTED_TITLE}
        </h2>
        <p className="text-base text-pretty text-ink">
          {actionNeeded
            ? LIBRE_ACTION_NEEDED_MESSAGE
            : SENSOR_CONNECTED_MESSAGE}
        </p>
        {removed && <p className="text-base text-ink">{removedMessage}</p>}
      </div>
      {!actionNeeded && reading !== null && (
        <div
          aria-live="polite"
          className={`${card} text-center text-base text-ink tabular-nums`}
        >
          {reading}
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
