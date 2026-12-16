import { waiting, type LatestErrorCode, type LibreState } from './latest.ts'
import { login, type LibreConfig, type LibreCredentials } from './provider.ts'

// What glucose-latest does when a user connects their LibreLinkUp account
// (docs/spec.md §9.8), without Deno nor the database: one login to check
// the account, without reading the glucose. index.ts saves the account and
// the session as the outcome says.

export interface ConnectOutcome {
  /** retryAt: while waiting after a failed login, when it logs in again. */
  result: { ok: true } | { ok: false; code: LatestErrorCode; retryAt?: number }
  /** True if the account is right and has to be saved (encrypted). */
  saveAccount: boolean
  session:
    | { kind: 'replace'; state: LibreState } // the whole row is replaced
    | { kind: 'wait'; loginAfter: number; loginError: LatestErrorCode } // only these columns
    | { kind: 'keep' }
  /** Technical events for the logs: codes only, never the account. */
  events: string[]
}

export async function connectLibre(
  state: LibreState,
  now: number,
  credentials: LibreCredentials,
  config: LibreConfig,
): Promise<ConnectOutcome> {
  const events: string[] = []
  // Abbott asked to wait (or the service was failing): no call at all, so
  // trying another account does not lock it. A wait for a wrong account or
  // a pending step does not stop a new account.
  if (
    state.loginAfter !== null &&
    state.loginAfter > now &&
    (state.loginError ?? 'GLUCOSE_UNAVAILABLE') === 'GLUCOSE_UNAVAILABLE'
  ) {
    return {
      result: {
        ok: false,
        code: 'GLUCOSE_UNAVAILABLE',
        retryAt: state.loginAfter,
      },
      saveAccount: false,
      session: { kind: 'keep' },
      events,
    }
  }

  events.push('CONNECT')
  const logged = await login(credentials, config)
  if (logged.ok) {
    return {
      result: { ok: true },
      saveAccount: true,
      session: {
        kind: 'replace',
        state: { session: logged.session, loginAfter: null, loginError: null },
      },
      events,
    }
  }

  events.push(`CONNECT_FAILED ${logged.error}`)
  switch (logged.error) {
    case 'ACCOUNT_ACTION_REQUIRED': {
      // The account is right: it is kept, and the user finishes the step
      // in the LibreLinkUp app.
      const wait = waiting(now, 'GLUCOSE_ACTION_NEEDED')
      return {
        result: wait.result,
        saveAccount: true,
        session: { kind: 'replace', state: wait.state },
        events,
      }
    }
    case 'LOCKED': {
      const wait = waiting(now, 'GLUCOSE_UNAVAILABLE', logged.retryAfterSeconds)
      return {
        result: wait.result,
        saveAccount: false,
        session: {
          kind: 'wait',
          loginAfter: wait.state.loginAfter,
          loginError: wait.state.loginError,
        },
        events,
      }
    }
    default:
      return {
        result: {
          ok: false,
          code:
            logged.error === 'BAD_CREDENTIALS'
              ? 'GLUCOSE_LOGIN_FAILED'
              : 'GLUCOSE_UNAVAILABLE',
        },
        saveAccount: false,
        session: { kind: 'keep' },
        events,
      }
  }
}
