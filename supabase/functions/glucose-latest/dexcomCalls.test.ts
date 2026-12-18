import { describe, expect, it, vi } from 'vitest'
import { latestDexcom, type DexcomState } from './dexcomLatest.ts'
import { LOGIN_WAIT_MS } from './latest.ts'
import type { DexcomAccount } from './dexcom.ts'

// Invented data only. Real dexcom.ts with a fake fetch: counts the requests
// that reach Dexcom (four at most per call, spec §9.8).

const NOW = Date.UTC(2026, 11, 18, 15, 0, 0)
const ACCOUNT: DexcomAccount = {
  username: 'usuario-inventado',
  password: 'clave-inventada',
  region: 'ous',
}
const SESSION_ID = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
const ACCOUNT_ID = '11111111-2222-4333-8444-555555555555'

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status })
}
const rejected = () =>
  json({ Code: 'SessionNotValid', Message: 'x', SubCode: null }, 500)

function fakeFetch(...answers: Array<() => Response>) {
  const mock = vi.fn<typeof fetch>()
  for (const next of answers) mock.mockImplementationOnce(async () => next())
  return mock
}

describe('latestDexcom requests to Dexcom', () => {
  it('makes four requests at most: rejected session, two to log in, one read', async () => {
    const fetchMock = fakeFetch(
      rejected,
      () => json(ACCOUNT_ID),
      () => json(SESSION_ID),
      rejected, // the new session is rejected too: no fifth request
    )
    const outcome = await latestDexcom(
      { sessionId: 'vieja', loginAfter: null, loginError: null },
      NOW,
      ACCOUNT,
      { fetch: fetchMock, timeoutMs: 1000 },
    )
    expect(fetchMock).toHaveBeenCalledTimes(4)
    expect(outcome.result).toMatchObject({ ok: false })
    expect(outcome.state.loginAfter).toBe(NOW + LOGIN_WAIT_MS)
  })

  it('makes no request while waiting after a failed login', async () => {
    const fetchMock = fakeFetch()
    const state: DexcomState = {
      sessionId: null,
      loginAfter: NOW + 1000,
      loginError: 'GLUCOSE_LOGIN_FAILED',
    }
    await latestDexcom(state, NOW, ACCOUNT, {
      fetch: fetchMock,
      timeoutMs: 1000,
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
