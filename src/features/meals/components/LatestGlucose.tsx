import {
  GLUCOSE_READ_ERROR_MESSAGE,
  GLUCOSE_UPDATE_ERROR_MESSAGE,
  GlucoseError,
  glucoseErrorMessage,
} from '../../../lib/errors.ts'
import { GLUCOSE_NO_READING_TEXT, glucoseRetryText } from '../glucose.ts'
import type { GlucoseReading } from '../types.ts'
import { GlucoseNow } from './GlucoseNow.tsx'

type Props = {
  /** The last reading: undefined while it never loaded, null if none. */
  reading: GlucoseReading | null | undefined
  error: Error | null
  now: number
  /**
   * Whether the value goes here. On Hoy it goes in the row on top (UX-76),
   * so here only the messages.
   */
  withValue?: boolean
}

/**
 * The current value on top of the chart (spec §6.9, §6.10), with what the
 * card of the old Hoy said when the sensor fails (#139): never loaded, the
 * message of the error; loaded, "No se pudo actualizar." under the value;
 * and, while the function waits after a failed login, when it tries again.
 * Nothing while loading or when the glucose is not set up.
 */
export function LatestGlucose({
  reading,
  error,
  now,
  withValue = true,
}: Props) {
  if (
    error instanceof GlucoseError &&
    error.code === 'GLUCOSE_NOT_CONFIGURED'
  ) {
    return null
  }

  const retryText =
    error instanceof GlucoseError && error.retryAt !== null
      ? glucoseRetryText(error.retryAt)
      : null
  const retry =
    retryText !== null ? (
      <p className="text-sm text-ink-soft">{retryText}</p>
    ) : null

  if (reading === undefined) {
    if (error === null) return null
    const message =
      error instanceof GlucoseError && error.code !== 'GLUCOSE_NOT_CONFIGURED'
        ? glucoseErrorMessage(error.code)
        : GLUCOSE_READ_ERROR_MESSAGE
    return (
      <div>
        <p className="text-base text-ink-soft">{message}</p>
        {retry}
      </div>
    )
  }

  const updateFailed =
    error !== null ? (
      <>
        <p className="text-sm text-ink-soft">{GLUCOSE_UPDATE_ERROR_MESSAGE}</p>
        {retry}
      </>
    ) : null

  if (!withValue && reading !== null && updateFailed === null) return null
  return (
    <div>
      {reading === null ? (
        <p className="text-base text-ink-soft">{GLUCOSE_NO_READING_TEXT}</p>
      ) : withValue ? (
        <GlucoseNow reading={reading} now={now} />
      ) : null}
      {updateFailed}
    </div>
  )
}
