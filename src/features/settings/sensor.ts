import {
  GlucoseError,
  type GlucoseErrorCode,
  type LibreFieldError,
} from '../../lib/errors.ts'
import type { GlucoseReading } from '../../lib/glucose.ts'
import type {
  DexcomRegion,
  GlucoseSource,
} from '../../../supabase/functions/glucose-latest/contract.ts'
import {
  parseSiteAddress,
  type SiteAddressError,
} from '../../../supabase/functions/glucose-latest/siteAddress.ts'

// "Sensor de glucosa" (UX-197 to UX-201, M27): whether the sensor
// (LibreLink, Nightscout or Dexcom) is connected, and the fields to connect it.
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

/** Connected or not, as far as the read of the glucose tells. */
export type Connection = 'connected' | 'disconnected'

export function knownConnection(status: SensorStatus): Connection | null {
  if (status === 'unknown') return null
  return status === 'disconnected' ? 'disconnected' : 'connected'
}

/**
 * What the screen shows: having disconnected in this visit wins over the
 * read of the glucose (which is read again after it); else what the read
 * says now or, while it reloads, the last it said; else the gray shapes.
 */
export function sensorView(
  justDisconnected: boolean,
  known: Connection | null,
  lastKnown: Connection | null,
): Connection | 'loading' {
  if (justDisconnected) return 'disconnected'
  return known ?? lastKnown ?? 'loading'
}

/**
 * The Nightscout site to connect again with a new key (UX-219): its name
 * and the address glucose-latest saved; without the address (the function
 * did not send it), "https://" and the name. Null without the name.
 */
export function siteToReconnect(
  site: string | null,
  address: string | null,
): { address: string; site: string } | null {
  if (site === null) return null
  return { address: address ?? `https://${site}`, site }
}

/**
 * The name of where the glucose is read from, for the group, the row and
 * VoiceOver (M27). Without a source (the function before M27), LibreLink.
 */
export function sourceName(
  source: GlucoseSource | null,
): 'Dexcom' | 'LibreLink' | 'Nightscout' {
  switch (source) {
    case 'dexcom':
      return 'Dexcom'
    case 'nightscout':
      return 'Nightscout'
    default:
      return 'LibreLink'
  }
}

/**
 * The Dexcom account to connect again with a new password (M27, UX-229):
 * only its step, with the region glucose-latest saved, so it is not asked
 * again. Null without the region (the function did not send it).
 */
export function dexcomToReconnect(
  region: DexcomRegion | null,
): { step: 'dexcomAccount'; region: DexcomRegion } | null {
  return region === null ? null : { step: 'dexcomAccount', region }
}

/**
 * The value of the row "Conexión" (UX-205, UX-218, UX-222): "Conectado", or
 * what the user has to fix (shown in the color of the warnings). A refused
 * login is the key with Nightscout and the password with LibreLink and
 * Dexcom (also
 * without a source, the function before M27).
 */
export function connectionText(
  review: ReviewCode | null,
  source: GlucoseSource | null,
): string {
  switch (review) {
    case 'GLUCOSE_LOGIN_FAILED':
      return source === 'nightscout'
        ? 'Revisar la clave'
        : 'Revisar la contraseña'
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

/** The end of the text that always shows, at most this long. */
const TAIL_MAX = 16
const TAIL_FALLBACK = 10

/**
 * Where the end that always shows starts: in an email, at the "@" (if
 * something comes before it); in the name of a site, at the second to last
 * dot ("nombre.ejemplo.com" keeps ".ejemplo.com"), or the whole name if it
 * has only one dot or none. Null if there is no such place.
 */
function tailStart(text: string): number | null {
  if (text.includes('@')) {
    const at = text.lastIndexOf('@')
    return at > 0 ? at : null
  }
  const lastDot = text.lastIndexOf('.')
  return lastDot <= 0 ? 0 : Math.max(text.lastIndexOf('.', lastDot - 1), 0)
}

/**
 * The email of the row "Cuenta" or the site of the row "Sitio" (UX-205,
 * UX-218), split to cut it with "…" in the middle: the head is cut when it
 * does not fit, the tail always shows. The tail is "@" and the domain of an
 * email, or the end of a site from its second to last dot; if that is
 * longer than 16 characters (or missing), the last 10 characters.
 */
export function middleCut(text: string): { head: string; tail: string } {
  const start = tailStart(text)
  const tailLength =
    start !== null && text.length - start <= TAIL_MAX
      ? text.length - start
      : Math.min(TAIL_FALLBACK, text.length)
  const split = text.length - tailLength
  return { head: text.slice(0, split), tail: text.slice(split) }
}

/**
 * The steps of the sheet that connects a sensor (UX-211 to UX-215; Dexcom,
 * revision 17 of UX).
 */
export type ConnectStep =
  | 'source'
  | 'address'
  | 'needsKey'
  | 'key'
  | 'share'
  | 'account'
  | 'dexcomShare'
  | 'dexcomRegion'
  | 'dexcomAccount'

/**
 * The steps of the sheet, for "Paso N de M" and its bar: Nightscout asks
 * the address, whether the site asks for a key and, if it does, the key;
 * LibreLink, to share the glucose and the account; Dexcom, to share the
 * glucose, the region and the account. `needsKey` is only for Nightscout;
 * while it is not answered, the caller passes true (four steps).
 */
export function connectSteps(
  source: GlucoseSource,
  needsKey: boolean,
): ConnectStep[] {
  if (source === 'librelink') return ['source', 'share', 'account']
  if (source === 'dexcom') {
    return ['source', 'dexcomShare', 'dexcomRegion', 'dexcomAccount']
  }
  return needsKey
    ? ['source', 'address', 'needsKey', 'key']
    : ['source', 'address', 'needsKey']
}

/** "scheme://" at the start, as glucose-latest reads the address. */
const SCHEME = /^[a-z][a-z0-9+.-]*:\/\//i

/**
 * The key inside an address pasted from Nightscout (UX-213): the parameter
 * `token` of the query or, without it, the user before the name of the site
 * ("clave@sitio"). Read as glucose-latest reads the address ("https://" in
 * front if it has no scheme). `address` is the origin and the path, without
 * the query, the "#", the user nor the last "/". Null if there is no key, or
 * if the user comes with a password (that is not a Nightscout key).
 */
export function embeddedKey(
  text: string,
): { address: string; key: string } | null {
  const trimmed = text.trim()
  if (trimmed === '') return null
  let url: URL
  try {
    url = new URL(SCHEME.test(trimmed) ? trimmed : `https://${trimmed}`)
  } catch {
    return null
  }
  // Other schemes have no origin to keep.
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null

  let key = url.searchParams.get('token') ?? ''
  if (key === '' && url.username !== '' && url.password === '') {
    try {
      key = decodeURIComponent(url.username)
    } catch {
      key = url.username
    }
  }
  if (key === '') return null
  const path = url.pathname.replace(/\/+$/, '')
  return { address: `${url.origin}${path}`, key }
}

/** A reading older than this means the sensor stopped sending (UX-220). */
export const STALE_SENSOR_MS = 60 * 60_000

/**
 * Whether the last reading is more than an hour old at `now` (UX-220): the
 * connection works, but no new readings arrive. No reading (or one without
 * a valid time) is not old.
 */
export function isStale(
  reading: GlucoseReading | null | undefined,
  now: number,
): boolean {
  if (!reading) return false
  return now - Date.parse(reading.measured_at) > STALE_SENSOR_MS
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

export type DexcomField = 'username' | 'password'

export type DexcomFieldErrors = Record<
  DexcomField,
  Extract<LibreFieldError, 'REQUIRED'> | null
>

/**
 * The errors of the fields of the Dexcom account (M27, UX-227): only empty.
 * The user can be a name or an email, so there is no "@" to check: Dexcom
 * checks the account. The password goes as typed (spaces count).
 */
export function dexcomFieldErrors(
  username: string,
  password: string,
): DexcomFieldErrors {
  return {
    username: username.trim() === '' ? 'REQUIRED' : null,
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

/**
 * The step of the sheet a failed connection of Nightscout goes back to
 * (UX-217): the key if the site refused it (or asks for one and none was
 * sent), the address if the site could not be read; null for anything else
 * (the network, an unexpected error), which is shown above the button of
 * the last step.
 */
export function nightscoutErrorStep(error: unknown): 'address' | 'key' | null {
  if (!(error instanceof GlucoseError)) return null
  if (error.code === 'GLUCOSE_LOGIN_FAILED') return 'key'
  if (error.code === 'GLUCOSE_UNAVAILABLE') return 'address'
  return null
}
