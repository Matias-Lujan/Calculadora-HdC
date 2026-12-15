import {
  GLUCOSE_READ_ERROR_MESSAGE,
  GlucoseError,
  type GlucoseErrorCode,
  type LibreFieldError,
} from '../../lib/errors.ts'
import type { GlucoseReading } from '../../lib/glucose.ts'

// "Sensor de glucosa" (UX-197 to UX-201): whether the LibreLink account is
// connected, and the fields to connect it. Without React nor Supabase.

/**
 * How the account is, from the read of the last glucose (shared with Hoy):
 * not connected (GLUCOSE_NOT_CONFIGURED); connected but with something the
 * user has to fix in LibreLink ('review'); connected (a reading, a sensor
 * without readings, or another error, momentary or unexpected); or not
 * known yet (loading).
 */
export type SensorStatus = 'unknown' | 'disconnected' | 'connected' | 'review'

/** The errors of the account that the user has to fix (UX-197, UX-200). */
export type ReviewCode = Extract<
  GlucoseErrorCode,
  'GLUCOSE_LOGIN_FAILED' | 'GLUCOSE_ACTION_NEEDED' | 'GLUCOSE_NOT_SHARED'
>

/** The code of the error, if it is one the user has to fix; else null. */
export function reviewCode(error: unknown): ReviewCode | null {
  if (!(error instanceof GlucoseError)) return null
  switch (error.code) {
    case 'GLUCOSE_LOGIN_FAILED':
    case 'GLUCOSE_ACTION_NEEDED':
    case 'GLUCOSE_NOT_SHARED':
      return error.code
    default:
      return null
  }
}

export function sensorStatus(
  data: GlucoseReading | null | undefined,
  error: unknown,
): SensorStatus {
  if (error instanceof GlucoseError) {
    if (error.code === 'GLUCOSE_NOT_CONFIGURED') return 'disconnected'
    if (reviewCode(error) !== null) return 'review'
    return 'connected'
  }
  if (error !== null && error !== undefined) return 'connected'
  return data === undefined ? 'unknown' : 'connected'
}

/** What connecting gave in this visit to the screen (UX-199). */
export type ConnectResult = 'connected' | 'actionNeeded'

/** What connecting or disconnecting gave in this visit (UX-199, UX-201). */
export type VisitResult = ConnectResult | 'disconnected'

/** Connected or not, as far as the read of the glucose tells. */
export type Connection = 'connected' | 'disconnected'

export function knownConnection(status: SensorStatus): Connection | null {
  if (status === 'unknown') return null
  return status === 'disconnected' ? 'disconnected' : 'connected'
}

/**
 * What the screen shows: what connecting or disconnecting gave in this
 * visit wins over the read of the glucose (which is read again after
 * both); else what the read says now or, while it reloads, the last it
 * said; else the gray shapes.
 */
export function sensorView(
  result: VisitResult | null,
  known: Connection | null,
  lastKnown: Connection | null,
): Connection | 'loading' {
  if (result === 'disconnected') return 'disconnected'
  if (result !== null) return 'connected'
  return known ?? lastKnown ?? 'loading'
}

/**
 * The gray line under "Conectado" (UX-200): when the last reading was
 * measured (`ago` gives "hace 3 min"), that the sensor has none, or that
 * the glucose could not be read. Nothing while loading, nor with an error
 * of the account (its notice says it).
 */
export function connectedLine(
  data: GlucoseReading | null | undefined,
  error: unknown,
  ago: (measuredAt: string) => string,
): string | null {
  if (data) return `Última lectura: ${ago(data.measured_at)}`
  if (sensorStatus(data, error) !== 'connected') return null
  if (error !== null && error !== undefined) return GLUCOSE_READ_ERROR_MESSAGE
  return 'El sensor no tiene lecturas por ahora.'
}

export type LibreField = 'email' | 'password'

export type LibreFieldErrors = Record<LibreField, LibreFieldError | null>

/**
 * The errors of the fields of the account (UX-198): empty, or an email
 * without "@" or without anything after it. Nothing else is checked: the
 * function checks the account with LibreLink.
 */
export function libreFieldErrors(
  email: string,
  password: string,
): LibreFieldErrors {
  const trimmed = email.trim()
  const at = trimmed.lastIndexOf('@')
  return {
    email:
      trimmed === ''
        ? 'REQUIRED'
        : at === -1 || at === trimmed.length - 1
          ? 'INCOMPLETE_EMAIL'
          : null,
    password: password === '' ? 'REQUIRED' : null,
  }
}
