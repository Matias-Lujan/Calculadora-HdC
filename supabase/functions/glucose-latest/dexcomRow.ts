import type { DexcomOutcome, DexcomState } from './dexcomLatest.ts'
import { LATEST_ERROR_CODES } from './latest.ts'
import { isGraphDue } from './sync.ts'

// The session columns of a dexcom_accounts row and what index.ts does with
// them (M27), without Deno nor the database, so they can be tested.

/** The session columns of a dexcom_accounts row, as the database gives them. */
export interface DexcomSessionRow {
  session_id: string | null
  login_after: string | null
  login_error: string | null
}

function toMs(value: string | null): number | null {
  if (value === null) return null
  const ms = Date.parse(value)
  return Number.isNaN(ms) ? null : ms
}

/**
 * The row as the state of dexcomLatest.ts. An empty session counts as none;
 * an invalid time or an unknown code, as not saved.
 */
export function toDexcomState(row: DexcomSessionRow): DexcomState {
  const loginError = LATEST_ERROR_CODES.find((code) => code === row.login_error)
  return {
    sessionId:
      row.session_id === null || row.session_id === '' ? null : row.session_id,
    loginAfter: toMs(row.login_after),
    loginError: loginError ?? null,
  }
}

/** The session columns to save. */
export function toDexcomSessionRow(state: DexcomState): DexcomSessionRow {
  return {
    session_id: state.sessionId,
    login_after:
      state.loginAfter === null
        ? null
        : new Date(state.loginAfter).toISOString(),
    login_error: state.loginError,
  }
}

/**
 * The session to read the history with, or null if this call must not read
 * it: only after a good read, with a session, when it is due (graph_synced_at,
 * ms), and never in a call that logged in, so a call never makes more than
 * four calls to Dexcom (two to log in, the reading and the history).
 */
export function dexcomHistorySession(
  outcome: Pick<DexcomOutcome, 'result' | 'state' | 'loggedIn'>,
  syncedAt: number | null,
  now: number,
): string | null {
  const { result, state, loggedIn } = outcome
  if (!result.ok || loggedIn || state.sessionId === null) return null
  return isGraphDue(syncedAt, now) ? state.sessionId : null
}
