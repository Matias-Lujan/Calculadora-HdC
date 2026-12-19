import type { GlucoseReading, GlucoseTrend } from './contract.ts'
// The site (its base and its key) is defined once, with its zod schema.
import type { NightscoutAuth, NightscoutSite } from './credentials.ts'
import type { GraphReading } from './provider.ts'

// The ONLY file that knows the API of Nightscout (M27), the user's own
// server that gathers the readings of almost any sensor. API v1, read only.
// Like provider.ts (docs/spec.md §9.8), it does not read secrets nor log
// anything: the site, its key and fetch come as parameters, so it can be
// tested with Vitest and a fake fetch. The address comes already checked by
// siteAddress.ts.

export type NightscoutError =
  | 'BAD_CREDENTIALS' // 401 or 403: the key is wrong or missing
  | 'UNAVAILABLE' // network error, timeout, 5xx or a redirect
  | 'BAD_RESPONSE' // 404 or another 4xx, or an answer of another shape

/**
 * The code of the HTTP contract (spec §9.8) for an error of a site: a key
 * it refuses is a failed login; anything else, the site is not available.
 */
export function nightscoutErrorCode(
  error: NightscoutError,
): 'GLUCOSE_LOGIN_FAILED' | 'GLUCOSE_UNAVAILABLE' {
  return error === 'BAD_CREDENTIALS'
    ? 'GLUCOSE_LOGIN_FAILED'
    : 'GLUCOSE_UNAVAILABLE'
}

export interface NightscoutConfig {
  fetch: typeof fetch
  timeoutMs: number
}

export type CheckResult =
  { ok: true; auth: NightscoutAuth } | { ok: false; error: NightscoutError }

export type NightscoutReadResult =
  | { ok: true; reading: GlucoseReading | null }
  | { ok: false; error: NightscoutError }

export type NightscoutHistoryResult =
  { ok: true; readings: GraphReading[] } | { ok: false; error: NightscoutError }

/** A bigger answer is not a list of readings: it is cut there. */
const MAX_BODY_BYTES = 2 * 1024 * 1024

/** The readings of a day, one every 1 to 5 min, with room to spare. */
const HISTORY_COUNT = 1500

/** Under 39 mg/dL the sensors send codes, not a reading. */
const MIN_MGDL = 39

/** Year 10000: beyond it, a date has no ISO form of four digits. */
const MAX_DATE_MS = Date.UTC(10000, 0, 1)

/** The arrows of Nightscout; any other one (or none) is no arrow. */
const DIRECTIONS = new Map<string, GlucoseTrend>([
  ['TripleUp', 'rising_fast'],
  ['DoubleUp', 'rising_fast'],
  ['SingleUp', 'rising_fast'],
  ['FortyFiveUp', 'rising'],
  ['Flat', 'steady'],
  ['FortyFiveDown', 'falling'],
  ['SingleDown', 'falling_fast'],
  ['DoubleDown', 'falling_fast'],
  ['TripleDown', 'falling_fast'],
])

async function sha1Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-1',
    new TextEncoder().encode(text),
  )
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')
}

/** Drops a body that is not going to be read. */
async function discard(response: Response): Promise<void> {
  try {
    await response.body?.cancel()
  } catch {
    // Nothing to do: the answer is already decided.
  }
}

/**
 * The body as text, reading it piece by piece: null as soon as it goes over
 * MAX_BODY_BYTES (the content-length may lie or be missing).
 */
async function readBody(response: Response): Promise<string | null> {
  if (response.body === null) return ''
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let size = 0
  let text = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > MAX_BODY_BYTES) {
      try {
        await reader.cancel()
      } catch {
        // Already too big: the answer is decided.
      }
      return null
    }
    text += decoder.decode(value, { stream: true })
  }
  return text + decoder.decode()
}

type EntriesAnswer =
  { ok: true; entries: unknown[] } | { ok: false; error: NightscoutError }

/**
 * One GET of the readings, with the key of the site. Only a 2xx whose body
 * is a JSON list is an answer; redirects are not followed.
 */
async function getEntries(
  site: NightscoutSite,
  query: Record<string, string>,
  config: NightscoutConfig,
): Promise<EntriesAnswer> {
  const params = new URLSearchParams(query)
  const headers: Record<string, string> = { accept: 'application/json' }
  if (site.auth.kind === 'secret') headers['api-secret'] = site.auth.sha1
  if (site.auth.kind === 'token') params.set('token', site.auth.token)
  const url = `${site.base}/api/v1/entries/sgv.json?${params.toString()}`

  try {
    const response = await config.fetch(url, {
      method: 'GET',
      headers,
      redirect: 'manual',
      signal: AbortSignal.timeout(config.timeoutMs),
    })
    const { status } = response
    if (status < 200 || status >= 300) {
      await discard(response)
      if (status === 401 || status === 403) {
        return { ok: false, error: 'BAD_CREDENTIALS' }
      }
      // A redirect (an opaque one has status 0) or the server failing.
      if (status < 400 || status >= 500) {
        return { ok: false, error: 'UNAVAILABLE' }
      }
      return { ok: false, error: 'BAD_RESPONSE' }
    }
    const text = await readBody(response)
    if (text === null) return { ok: false, error: 'BAD_RESPONSE' }
    let body: unknown
    try {
      body = JSON.parse(text) as unknown
    } catch {
      return { ok: false, error: 'BAD_RESPONSE' }
    }
    if (!Array.isArray(body)) return { ok: false, error: 'BAD_RESPONSE' }
    return { ok: true, entries: body as unknown[] }
  } catch {
    // Network error, timeout or a body cut halfway.
    return { ok: false, error: 'UNAVAILABLE' }
  }
}

interface Entry {
  mgdl: number
  ms: number
  trend: GlucoseTrend | null
}

/**
 * An entry of Nightscout: `sgv` in mg/dL (rounded to a whole number), `date`
 * in ms since 1970 and `direction`, the arrow. Null if its value or its date
 * is not valid: that entry is skipped.
 */
function readEntry(item: unknown): Entry | null {
  if (typeof item !== 'object' || item === null) return null
  const { sgv, date, direction } = item as Record<string, unknown>
  if (typeof sgv !== 'number' || !Number.isFinite(sgv) || sgv < MIN_MGDL) {
    return null
  }
  if (
    typeof date !== 'number' ||
    !Number.isFinite(date) ||
    date <= 0 ||
    date >= MAX_DATE_MS
  ) {
    return null
  }
  return {
    mgdl: Math.round(sgv),
    ms: date,
    trend:
      typeof direction === 'string'
        ? (DIRECTIONS.get(direction) ?? null)
        : null,
  }
}

/**
 * Checks that the site answers and which key it takes. Without a key it
 * reads with none; with one, it tries it as the main key of the site and, if
 * the site refuses it, as an access token (two calls at most). Of the main
 * key only its SHA-1 is returned, never the key.
 */
export async function checkSite(
  base: string,
  secret: string,
  config: NightscoutConfig,
): Promise<CheckResult> {
  const query = { count: '1' }
  if (secret === '') {
    const open = await getEntries(
      { base, auth: { kind: 'none' } },
      query,
      config,
    )
    return open.ok ? { ok: true, auth: { kind: 'none' } } : open
  }

  const asSecret: NightscoutAuth = {
    kind: 'secret',
    sha1: await sha1Hex(secret),
  }
  const first = await getEntries({ base, auth: asSecret }, query, config)
  if (first.ok) return { ok: true, auth: asSecret }
  if (first.error !== 'BAD_CREDENTIALS') return first

  const asToken: NightscoutAuth = { kind: 'token', token: secret }
  const second = await getEntries({ base, auth: asToken }, query, config)
  return second.ok ? { ok: true, auth: asToken } : second
}

/**
 * The last reading of the site, or null if it has none (or only one that is
 * not valid).
 */
export async function readLatest(
  site: NightscoutSite,
  config: NightscoutConfig,
): Promise<NightscoutReadResult> {
  const answer = await getEntries(site, { count: '1' }, config)
  if (!answer.ok) return answer
  let latest: Entry | null = null
  for (const item of answer.entries) {
    const entry = readEntry(item)
    if (entry !== null && (latest === null || entry.ms > latest.ms)) {
      latest = entry
    }
  }
  if (latest === null) return { ok: true, reading: null }
  return {
    ok: true,
    reading: {
      mgdl: latest.mgdl,
      trend: latest.trend,
      measured_at: new Date(latest.ms).toISOString(),
    },
  }
}

/**
 * The readings of the site since `sinceMs` (ms since 1970), as the site
 * gives them; the ones that are not valid are skipped.
 */
export async function readHistory(
  site: NightscoutSite,
  sinceMs: number,
  config: NightscoutConfig,
): Promise<NightscoutHistoryResult> {
  const answer = await getEntries(
    site,
    {
      count: String(HISTORY_COUNT),
      'find[date][$gte]': String(Math.floor(sinceMs)),
    },
    config,
  )
  if (!answer.ok) return answer
  const readings: GraphReading[] = []
  for (const item of answer.entries) {
    const entry = readEntry(item)
    if (entry === null) continue
    readings.push({
      measured_at: new Date(entry.ms).toISOString(),
      mgdl: entry.mgdl,
    })
  }
  return { ok: true, readings }
}
