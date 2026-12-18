import {
  GlucoseError,
  type GlucoseErrorCode,
  type LibreFieldError,
} from '../../lib/errors.ts'
import type { GlucoseReading } from '../../lib/glucose.ts'
import {
  parseSiteAddress,
  type SiteAddressError,
} from '../../../supabase/functions/glucose-latest/siteAddress.ts'

// "Sensor de glucosa" (UX-197 to UX-201, M27): whether the sensor
// (LibreLink or Nightscout) is connected, and the fields to connect it.
// Without React nor Supabase.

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
 * The value of the row "Conexión" (UX-205): "Conectado", or what the user
 * has to fix in LibreLink (shown in the color of the warnings).
 */
export function connectionText(review: ReviewCode | null): string {
  switch (review) {
    case 'GLUCOSE_LOGIN_FAILED':
      return 'No entra'
    case 'GLUCOSE_ACTION_NEEDED':
      return 'Falta un paso'
    case 'GLUCOSE_NOT_SHARED':
      return 'No comparte'
    default:
      return 'Conectado'
  }
}

const TIME_ZONE = 'America/Argentina/Buenos_Aires'

// The day in Argentina as "2026-12-15", to count the days between two times.
const dayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const clockFormat = new Intl.DateTimeFormat('es-AR', {
  timeZone: TIME_ZONE,
  numberingSystem: 'latn',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

const dateFormat = new Intl.DateTimeFormat('es-AR', {
  timeZone: TIME_ZONE,
  numberingSystem: 'latn',
  day: '2-digit',
  month: '2-digit',
})

const DAY_MS = 86_400_000

/** Days from the day of `time` to the day of `now`, in Argentina. */
function daysBefore(time: number, now: number): number {
  return Math.round(
    (Date.parse(dayFormat.format(now)) - Date.parse(dayFormat.format(time))) /
      DAY_MS,
  )
}

/**
 * The value of the row "Última lectura" (UX-205), at `now`: the time it
 * was measured, in Argentina ("23:36"; "Ayer, 18:02" or "12/12, 18:02" if
 * it is not of today); "Ninguna todavía" for a sensor without readings;
 * "No se pudo leer" with an error and no reading. Null while loading.
 */
export function lastReadingText(
  data: GlucoseReading | null | undefined,
  error: unknown,
  now: number,
): string | null {
  if (data) {
    const time = Date.parse(data.measured_at)
    const clock = clockFormat.format(time)
    const days = daysBefore(time, now)
    if (days <= 0) return clock
    if (days === 1) return `Ayer, ${clock}`
    return `${dateFormat.format(time)}, ${clock}`
  }
  if (error !== null && error !== undefined) return 'No se pudo leer'
  if (data === null) return 'Ninguna todavía'
  return null
}

/** The end of the email that always shows, at most this long. */
const EMAIL_TAIL_MAX = 16
const EMAIL_TAIL_FALLBACK = 10

/**
 * The email of the row "Cuenta" (UX-205), split to cut it with "…" in the
 * middle: the head is cut when it does not fit, the tail always shows. The
 * tail is "@" and the domain, or its last 10 characters if that is long.
 */
export function emailParts(email: string): { head: string; tail: string } {
  const at = email.lastIndexOf('@')
  const domainLength = at < 0 ? Infinity : email.length - at
  const tailLength =
    at > 0 && domainLength <= EMAIL_TAIL_MAX
      ? domainLength
      : Math.min(EMAIL_TAIL_FALLBACK, email.length)
  const split = email.length - tailLength
  return { head: email.slice(0, split), tail: email.slice(split) }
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

/**
 * The error of the address of the Nightscout site (M27), with the same rules
 * as glucose-latest, so the app does not send one the function rejects;
 * null if it is accepted. The key is optional: it has no error.
 */
export function nightscoutAddressError(url: string): SiteAddressError | null {
  const address = parseSiteAddress(url)
  return address.ok ? null : address.error
}
