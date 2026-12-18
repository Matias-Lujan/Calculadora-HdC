import type { GlucoseReading } from './contract.ts'
import {
  dexcomErrorCode,
  login,
  readLatest,
  type DexcomAccount,
  type DexcomConfig,
} from './dexcom.ts'
import { LOGIN_WAIT_MS, type LatestErrorCode } from './latest.ts'

// What glucose-latest does with a Dexcom account (docs/spec.md §9.8, M27),
// without Deno nor the database, like latest.ts and connect.ts do for
// LibreLinkUp: it reads with the kept session and logs in only when there is
// none or Dexcom rejects it. After a failed login it waits before trying
// again, because Dexcom locks the account after many logins. index.ts reads
// and saves the state in dexcom_accounts.

/** The session part of the row of dexcom_accounts, times in ms since the epoch. */
export interface DexcomState {
  sessionId: string | null
  /** After a failed login, no new login before this time. */
  loginAfter: number | null
  /** The code that failed login gave, answered while waiting. */
  loginError: LatestErrorCode | null
}

export type DexcomResult =
  | { ok: true; reading: GlucoseReading | null }
  /** retryAt: while waiting after a failed login, when it logs in again. */
  | { ok: false; code: LatestErrorCode; retryAt?: number }

export interface DexcomOutcome {
  result: DexcomResult
  /** The state to keep; it only has to be saved if `changed`. */
  state: DexcomState
  changed: boolean
  /**
   * True if this call tried to log in (whether it worked or not): it already
   * made its extra calls to Dexcom, so it does not read the graph.
   */
  loggedIn: boolean
  /** Technical events for the logs: codes only, never the account nor the session. */
  events: string[]
}

/** The answer and the state after a failed login: no session, and a wait. */
function waitingState(
  now: number,
  code: LatestErrorCode,
): { result: DexcomResult; state: DexcomState } {
  const loginAfter = now + LOGIN_WAIT_MS
  return {
    result: { ok: false, code, retryAt: loginAfter },
    state: { sessionId: null, loginAfter, loginError: code },
  }
}

export async function latestDexcom(
  state: DexcomState,
  now: number,
  account: DexcomAccount,
  config: DexcomConfig,
): Promise<DexcomOutcome> {
  const events: string[] = []

  if (state.sessionId !== null) {
    const read = await readLatest(state.sessionId, account.region, config)
    if (read.ok) {
      return { result: read, state, changed: false, loggedIn: false, events }
    }
    events.push(`DX_READ_FAILED ${read.error}`)
    // Any other error keeps the session: it may be momentary.
    if (read.error !== 'SESSION_EXPIRED') {
      return {
        result: { ok: false, code: dexcomErrorCode(read.error) },
        state,
        changed: false,
        loggedIn: false,
        events,
      }
    }
  } else if (state.loginAfter !== null && state.loginAfter > now) {
    // Still waiting after a failed login: no call at all.
    return {
      result: {
        ok: false,
        code: state.loginError ?? 'GLUCOSE_UNAVAILABLE',
        retryAt: state.loginAfter,
      },
      state,
      changed: false,
      loggedIn: false,
      events,
    }
  }

  events.push('DX_LOGIN')
  const logged = await login(account, config)
  if (!logged.ok) {
    events.push(`DX_LOGIN_FAILED ${logged.error}`)
    return {
      ...waitingState(now, dexcomErrorCode(logged.error)),
      changed: true,
      loggedIn: true,
      events,
    }
  }

  const fresh: DexcomState = {
    sessionId: logged.sessionId,
    loginAfter: null,
    loginError: null,
  }
  const read = await readLatest(logged.sessionId, account.region, config)
  if (read.ok) {
    return { result: read, state: fresh, changed: true, loggedIn: true, events }
  }
  events.push(`DX_READ_FAILED ${read.error}`)
  if (read.error === 'SESSION_EXPIRED') {
    // A session just given is rejected: logging in again on every call
    // could lock the account, so it waits as after a failed login.
    return {
      ...waitingState(now, 'GLUCOSE_UNAVAILABLE'),
      changed: true,
      loggedIn: true,
      events,
    }
  }
  return {
    result: { ok: false, code: dexcomErrorCode(read.error) },
    state: fresh,
    changed: true,
    loggedIn: true,
    events,
  }
}

export interface DexcomConnectOutcome {
  result: DexcomResult
  /**
   * The session to save with the account (encrypted), or null: the account
   * was not accepted and nothing is saved.
   */
  sessionId: string | null
  /** Technical events for the logs: codes only, never the account nor the session. */
  events: string[]
}

/**
 * Connects a Dexcom account: one login and one reading. It does not respect
 * the wait of the kept state, because the credentials are new.
 */
export async function connectDexcom(
  now: number,
  account: DexcomAccount,
  config: DexcomConfig,
): Promise<DexcomConnectOutcome> {
  const events: string[] = ['DX_CONNECT']
  const logged = await login(account, config)
  if (!logged.ok) {
    events.push(`DX_CONNECT_FAILED ${logged.error}`)
    if (logged.error === 'LOCKED') {
      return {
        result: waitingState(now, 'GLUCOSE_UNAVAILABLE').result,
        sessionId: null,
        events,
      }
    }
    return {
      result: { ok: false, code: dexcomErrorCode(logged.error) },
      sessionId: null,
      events,
    }
  }

  const read = await readLatest(logged.sessionId, account.region, config)
  if (read.ok) {
    return { result: read, sessionId: logged.sessionId, events }
  }
  // The account is right, as in connect.ts: it is connected and saved, and
  // the next call reads again (or logs in again, if Dexcom rejected it).
  events.push(`DX_READ_FAILED ${read.error}`)
  return {
    result: { ok: true, reading: null },
    sessionId: logged.sessionId,
    events,
  }
}
