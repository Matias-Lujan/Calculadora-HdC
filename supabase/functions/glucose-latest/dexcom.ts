import { z } from 'zod'
import type { GlucoseReading, GlucoseTrend } from './contract.ts'
import type { GraphReading } from './provider.ts'

// The ONLY file that knows the API of Dexcom Share (M27), the unofficial API
// the Dexcom apps use to share the readings with followers. Like provider.ts
// (docs/spec.md §9.8), it does not read secrets nor log anything: the
// account, the session and fetch come as parameters, so it can be tested
// with Vitest and a fake fetch.

export type DexcomRegion = 'us' | 'ous'

export interface DexcomAccount {
  username: string
  password: string
  region: DexcomRegion
}

export type DexcomError =
  | 'BAD_CREDENTIALS' // wrong user or password, or an account Dexcom does not know
  | 'LOCKED' // too many logins: Dexcom locks the account for a while
  | 'SESSION_EXPIRED' // the session is no longer valid: log in again
  | 'UNAVAILABLE' // network error, timeout, 5xx or a redirect
  | 'BAD_RESPONSE' // another 4xx, or an answer of another shape

/**
 * The code of the HTTP contract (spec §9.8) for an error of Dexcom: wrong
 * credentials are a failed login; anything else, Dexcom is not available.
 */
export function dexcomErrorCode(
  error: DexcomError,
): 'GLUCOSE_LOGIN_FAILED' | 'GLUCOSE_UNAVAILABLE' {
  return error === 'BAD_CREDENTIALS'
    ? 'GLUCOSE_LOGIN_FAILED'
    : 'GLUCOSE_UNAVAILABLE'
}

export interface DexcomConfig {
  fetch: typeof fetch
  timeoutMs: number
}

export type DexcomLoginResult =
  { ok: true; sessionId: string } | { ok: false; error: DexcomError }

export type DexcomReadResult =
  | { ok: true; reading: GlucoseReading | null }
  | { ok: false; error: DexcomError }

export type DexcomHistoryResult =
  { ok: true; readings: GraphReading[] } | { ok: false; error: DexcomError }

const SERVERS: Record<DexcomRegion, string> = {
  us: 'https://share2.dexcom.com/ShareWebServices/Services/',
  ous: 'https://shareous1.dexcom.com/ShareWebServices/Services/',
}

/** The id of the Dexcom app, the same in both servers. */
const APPLICATION_ID = 'd89443d2-327c-4a6f-89e5-496bbb0317db'

const HEADERS = {
  'content-type': 'application/json',
  accept: 'application/json',
}

/** A day, the most Dexcom gives. */
const MAX_MINUTES = 1440

/** A day of readings, one every 5 min. */
const HISTORY_COUNT = 288

/** Under 39 mg/dL the sensors send codes, not a reading. */
const MIN_MGDL = 39

/** Year 10000: beyond it, a date has no ISO form of four digits. */
const MAX_DATE_MS = Date.UTC(10000, 0, 1)

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** What Dexcom gives for an account or a password it does not accept. */
const NO_UUID = '00000000-0000-0000-0000-000000000000'

/** "Date(1691455258000)" or "/Date(1691455258000-0400)/": ms UTC, offset ignored. */
const WT_DATE = /^\/?Date\((\d+)(?:[+-]\d{4})?\)\/?$/

/** The arrows of Dexcom, by name or by number; any other one is no arrow. */
const TRENDS = new Map<string | number, GlucoseTrend>([
  ['DoubleUp', 'rising_fast'],
  [1, 'rising_fast'],
  ['SingleUp', 'rising_fast'],
  [2, 'rising_fast'],
  ['FortyFiveUp', 'rising'],
  [3, 'rising'],
  ['Flat', 'steady'],
  [4, 'steady'],
  ['FortyFiveDown', 'falling'],
  [5, 'falling'],
  ['SingleDown', 'falling_fast'],
  [6, 'falling_fast'],
  ['DoubleDown', 'falling_fast'],
  [7, 'falling_fast'],
])

const errorSchema = z.object({
  Code: z.string(),
  Message: z.string().nullish(),
})

const rowSchema = z.object({
  WT: z.string(),
  Value: z.number(),
  Trend: z.union([z.string(), z.number()]).nullish(),
})

const CREDENTIAL_CODES = new Set([
  'AccountPasswordInvalid',
  'SSO_AuthenticatePasswordInvalid',
  'SSO_AuthenticateAccountNotFound',
])

const SESSION_CODES = new Set(['SessionIdNotFound', 'SessionNotValid'])

type Answer = { ok: true; body: unknown } | { ok: false; error: DexcomError }

/** The error told by the code Dexcom sends with a failed call, if known. */
function codeError(body: unknown, inLogin: boolean): DexcomError | null {
  const parsed = errorSchema.safeParse(body)
  if (!parsed.success) return null
  const { Code, Message } = parsed.data
  if (CREDENTIAL_CODES.has(Code)) return 'BAD_CREDENTIALS'
  if (inLogin && Code === 'InvalidArgument') return 'BAD_CREDENTIALS'
  if (
    Code === 'SSO_InternalError' &&
    (Message ?? '').startsWith('Cannot Authenticate')
  ) {
    return 'BAD_CREDENTIALS'
  }
  if (Code === 'SSO_AuthenticateMaxAttemptsExceeded') return 'LOCKED'
  if (SESSION_CODES.has(Code)) return 'SESSION_EXPIRED'
  return null
}

/**
 * One POST to Dexcom. Only a 2xx whose body is JSON is an answer; redirects
 * are not followed.
 */
async function post(
  url: string,
  body: Record<string, string> | null,
  inLogin: boolean,
  config: DexcomConfig,
): Promise<Answer> {
  try {
    const response = await config.fetch(url, {
      method: 'POST',
      headers: HEADERS,
      ...(body === null ? {} : { body: JSON.stringify(body) }),
      redirect: 'manual',
      signal: AbortSignal.timeout(config.timeoutMs),
    })
    const { status } = response
    const text = await response.text()
    let parsed: unknown = undefined
    try {
      parsed = JSON.parse(text) as unknown
    } catch {
      // Not JSON: left undefined, so it does not match any shape.
    }
    if (status >= 200 && status < 300) {
      if (parsed === undefined) return { ok: false, error: 'BAD_RESPONSE' }
      return { ok: true, body: parsed }
    }
    const known = codeError(parsed, inLogin)
    if (known !== null) return { ok: false, error: known }
    // A redirect (an opaque one has status 0) or the server failing.
    if (status < 400 || status >= 500)
      return { ok: false, error: 'UNAVAILABLE' }
    return { ok: false, error: 'BAD_RESPONSE' }
  } catch {
    // Network error or timeout.
    return { ok: false, error: 'UNAVAILABLE' }
  }
}

type IdResult = { ok: true; id: string } | { ok: false; error: DexcomError }

/**
 * A step of the login: Dexcom answers with a UUID as a JSON string. The UUID
 * in zeros, or a text that is not a UUID, means the account is not valid.
 */
async function loginStep(
  url: string,
  body: Record<string, string>,
  config: DexcomConfig,
): Promise<IdResult> {
  const answer = await post(url, body, true, config)
  if (!answer.ok) return answer
  if (typeof answer.body !== 'string') {
    return { ok: false, error: 'BAD_RESPONSE' }
  }
  if (!UUID.test(answer.body) || answer.body === NO_UUID) {
    return { ok: false, error: 'BAD_CREDENTIALS' }
  }
  return { ok: true, id: answer.body }
}

/**
 * Logs in in two steps: the account id from the user and the password, and
 * then the session from the account id and the password.
 */
export async function login(
  account: DexcomAccount,
  config: DexcomConfig,
): Promise<DexcomLoginResult> {
  const server = SERVERS[account.region]
  const accountId = await loginStep(
    `${server}General/AuthenticatePublisherAccount`,
    {
      accountName: account.username,
      password: account.password,
      applicationId: APPLICATION_ID,
    },
    config,
  )
  if (!accountId.ok) return accountId
  const session = await loginStep(
    `${server}General/LoginPublisherAccountById`,
    {
      accountId: accountId.id,
      password: account.password,
      applicationId: APPLICATION_ID,
    },
    config,
  )
  if (!session.ok) return session
  return { ok: true, sessionId: session.id }
}

interface Row {
  mgdl: number
  ms: number
  trend: GlucoseTrend | null
}

/**
 * A row of Dexcom: `WT`, when it was measured; `Value`, mg/dL (rounded to a
 * whole number); `Trend`, the arrow. Null if it has another shape, or its
 * value or its date are not valid: that row is skipped.
 */
function readRow(item: unknown): Row | null {
  const parsed = rowSchema.safeParse(item)
  if (!parsed.success) return null
  const { WT, Value, Trend } = parsed.data
  if (!Number.isFinite(Value) || Value < MIN_MGDL) return null
  const match = WT_DATE.exec(WT)
  if (match === null) return null
  const ms = Number(match[1])
  if (!Number.isFinite(ms) || ms <= 0 || ms >= MAX_DATE_MS) return null
  return {
    mgdl: Math.round(Value),
    ms,
    trend:
      Trend === null || Trend === undefined
        ? null
        : (TRENDS.get(Trend) ?? null),
  }
}

type RowsAnswer = { ok: true; rows: Row[] } | { ok: false; error: DexcomError }

/** The readings of the last `minutes`, at most `maxCount`. */
async function readRows(
  sessionId: string,
  region: DexcomRegion,
  minutes: number,
  maxCount: number,
  config: DexcomConfig,
): Promise<RowsAnswer> {
  const params = new URLSearchParams({
    sessionId,
    minutes: String(minutes),
    maxCount: String(maxCount),
  })
  const answer = await post(
    `${SERVERS[region]}Publisher/ReadPublisherLatestGlucoseValues?${params.toString()}`,
    null,
    false,
    config,
  )
  if (!answer.ok) return answer
  if (!Array.isArray(answer.body)) return { ok: false, error: 'BAD_RESPONSE' }
  const rows: Row[] = []
  for (const item of answer.body as unknown[]) {
    const row = readRow(item)
    if (row !== null) rows.push(row)
  }
  return { ok: true, rows }
}

/**
 * The last reading of the account, or null if it has none in the last day
 * (or only one that is not valid).
 */
export async function readLatest(
  sessionId: string,
  region: DexcomRegion,
  config: DexcomConfig,
): Promise<DexcomReadResult> {
  const answer = await readRows(sessionId, region, MAX_MINUTES, 1, config)
  if (!answer.ok) return answer
  let latest: Row | null = null
  for (const row of answer.rows) {
    if (latest === null || row.ms > latest.ms) latest = row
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
 * The readings since `sinceMs` (ms since 1970) up to `now`, as Dexcom gives
 * them (the newest first), at most a day; the ones that are not valid are
 * skipped.
 */
export async function readHistory(
  sessionId: string,
  region: DexcomRegion,
  sinceMs: number,
  now: number,
  config: DexcomConfig,
): Promise<DexcomHistoryResult> {
  const wanted = Math.ceil((now - sinceMs) / 60000)
  const minutes = Number.isFinite(wanted)
    ? Math.min(MAX_MINUTES, Math.max(1, wanted))
    : MAX_MINUTES
  const answer = await readRows(
    sessionId,
    region,
    minutes,
    HISTORY_COUNT,
    config,
  )
  if (!answer.ok) return answer
  return {
    ok: true,
    readings: answer.rows.map((row) => ({
      measured_at: new Date(row.ms).toISOString(),
      mgdl: row.mgdl,
    })),
  }
}
