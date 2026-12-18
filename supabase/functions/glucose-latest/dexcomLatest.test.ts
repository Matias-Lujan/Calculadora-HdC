import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { GlucoseReading } from './contract.ts'
import { login, readLatest, type DexcomAccount } from './dexcom.ts'
import {
  connectDexcom,
  latestDexcom,
  type DexcomState,
} from './dexcomLatest.ts'
import { LOGIN_WAIT_MS } from './latest.ts'

// Invented data only. The calls to Dexcom are replaced (dexcomErrorCode is
// the real one): these tests check when it logs in, when it waits and what
// it keeps.

vi.mock('./dexcom.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./dexcom.ts')>()),
  login: vi.fn(),
  readLatest: vi.fn(),
}))

const loginMock = vi.mocked(login)
const readMock = vi.mocked(readLatest)

const NOW = Date.UTC(2026, 11, 18, 15, 0, 0)
const ACCOUNT: DexcomAccount = {
  username: 'usuario-inventado',
  password: 'clave-inventada',
  region: 'ous',
}
const CONFIG = { fetch: vi.fn<typeof fetch>(), timeoutMs: 10 }

const KEPT = 'sesion-guardada'
const NEW = 'sesion-nueva'

const READING: GlucoseReading = {
  mgdl: 110,
  trend: 'rising',
  measured_at: '2026-12-18T14:59:00.000Z',
}

const withSession: DexcomState = {
  sessionId: KEPT,
  loginAfter: null,
  loginError: null,
}
const empty: DexcomState = {
  sessionId: null,
  loginAfter: null,
  loginError: null,
}

function run(state: DexcomState, now = NOW) {
  return latestDexcom(state, now, ACCOUNT, CONFIG)
}

beforeEach(() => {
  loginMock.mockReset()
  readMock.mockReset()
})

describe('latestDexcom', () => {
  it('reads with the kept session, without logging in', async () => {
    readMock.mockResolvedValueOnce({ ok: true, reading: READING })
    const outcome = await run(withSession)
    expect(outcome).toEqual({
      result: { ok: true, reading: READING },
      state: withSession,
      changed: false,
      loggedIn: false,
      events: [],
    })
    expect(readMock).toHaveBeenCalledWith(KEPT, 'ous', CONFIG)
    expect(loginMock).not.toHaveBeenCalled()
  })

  it('keeps the session when the read fails for another reason', async () => {
    readMock.mockResolvedValueOnce({ ok: false, error: 'UNAVAILABLE' })
    const outcome = await run(withSession)
    expect(outcome).toEqual({
      result: { ok: false, code: 'GLUCOSE_UNAVAILABLE' },
      state: withSession,
      changed: false,
      loggedIn: false,
      events: ['DX_READ_FAILED UNAVAILABLE'],
    })
    expect(loginMock).not.toHaveBeenCalled()
  })

  it('logs in once when Dexcom rejects the session, and reads again', async () => {
    readMock
      .mockResolvedValueOnce({ ok: false, error: 'SESSION_EXPIRED' })
      .mockResolvedValueOnce({ ok: true, reading: READING })
    loginMock.mockResolvedValueOnce({ ok: true, sessionId: NEW })
    const outcome = await run(withSession)
    expect(outcome).toEqual({
      result: { ok: true, reading: READING },
      state: { sessionId: NEW, loginAfter: null, loginError: null },
      changed: true,
      loggedIn: true,
      events: ['DX_READ_FAILED SESSION_EXPIRED', 'DX_LOGIN'],
    })
    expect(loginMock).toHaveBeenCalledTimes(1)
    expect(readMock).toHaveBeenLastCalledWith(NEW, 'ous', CONFIG)
  })

  it('waits when the session just given is rejected too', async () => {
    readMock
      .mockResolvedValueOnce({ ok: false, error: 'SESSION_EXPIRED' })
      .mockResolvedValueOnce({ ok: false, error: 'SESSION_EXPIRED' })
    loginMock.mockResolvedValueOnce({ ok: true, sessionId: NEW })
    const outcome = await run(withSession)
    const loginAfter = NOW + LOGIN_WAIT_MS
    expect(outcome).toEqual({
      result: { ok: false, code: 'GLUCOSE_UNAVAILABLE', retryAt: loginAfter },
      state: {
        sessionId: null,
        loginAfter,
        loginError: 'GLUCOSE_UNAVAILABLE',
      },
      changed: true,
      loggedIn: true,
      events: [
        'DX_READ_FAILED SESSION_EXPIRED',
        'DX_LOGIN',
        'DX_READ_FAILED SESSION_EXPIRED',
      ],
    })
    expect(loginMock).toHaveBeenCalledTimes(1)
  })

  it('keeps the new session when its read fails for another reason', async () => {
    loginMock.mockResolvedValueOnce({ ok: true, sessionId: NEW })
    readMock.mockResolvedValueOnce({ ok: false, error: 'BAD_RESPONSE' })
    const outcome = await run(empty)
    expect(outcome).toEqual({
      result: { ok: false, code: 'GLUCOSE_UNAVAILABLE' },
      state: { sessionId: NEW, loginAfter: null, loginError: null },
      changed: true,
      loggedIn: true,
      events: ['DX_LOGIN', 'DX_READ_FAILED BAD_RESPONSE'],
    })
  })

  it('logs in when there is no kept session', async () => {
    loginMock.mockResolvedValueOnce({ ok: true, sessionId: NEW })
    readMock.mockResolvedValueOnce({ ok: true, reading: null })
    const outcome = await run(empty)
    expect(outcome).toEqual({
      result: { ok: true, reading: null },
      state: { sessionId: NEW, loginAfter: null, loginError: null },
      changed: true,
      loggedIn: true,
      events: ['DX_LOGIN'],
    })
    expect(loginMock).toHaveBeenCalledWith(ACCOUNT, CONFIG)
  })

  it('makes no call while waiting, and answers the kept error', async () => {
    const state: DexcomState = {
      sessionId: null,
      loginAfter: NOW + 1,
      loginError: 'GLUCOSE_LOGIN_FAILED',
    }
    const outcome = await run(state)
    expect(outcome).toEqual({
      result: { ok: false, code: 'GLUCOSE_LOGIN_FAILED', retryAt: NOW + 1 },
      state,
      changed: false,
      loggedIn: false,
      events: [],
    })
    expect(loginMock).not.toHaveBeenCalled()
    expect(readMock).not.toHaveBeenCalled()
  })

  it('logs in again once the wait is over', async () => {
    loginMock.mockResolvedValueOnce({ ok: true, sessionId: NEW })
    readMock.mockResolvedValueOnce({ ok: true, reading: READING })
    const outcome = await run({
      sessionId: null,
      loginAfter: NOW,
      loginError: 'GLUCOSE_LOGIN_FAILED',
    })
    expect(outcome.result).toEqual({ ok: true, reading: READING })
    expect(outcome.state).toEqual({
      sessionId: NEW,
      loginAfter: null,
      loginError: null,
    })
  })

  it.each([
    ['BAD_CREDENTIALS', 'GLUCOSE_LOGIN_FAILED'],
    ['LOCKED', 'GLUCOSE_UNAVAILABLE'],
    ['UNAVAILABLE', 'GLUCOSE_UNAVAILABLE'],
  ] as const)(
    'waits 15 min after a login that fails with %s',
    async (error, code) => {
      loginMock.mockResolvedValueOnce({ ok: false, error })
      const outcome = await run(empty)
      const loginAfter = NOW + LOGIN_WAIT_MS
      expect(outcome).toEqual({
        result: { ok: false, code, retryAt: loginAfter },
        state: { sessionId: null, loginAfter, loginError: code },
        changed: true,
        loggedIn: true,
        events: ['DX_LOGIN', `DX_LOGIN_FAILED ${error}`],
      })
      expect(readMock).not.toHaveBeenCalled()
    },
  )

  it('drops the rejected session when the new login fails', async () => {
    readMock.mockResolvedValueOnce({ ok: false, error: 'SESSION_EXPIRED' })
    loginMock.mockResolvedValueOnce({ ok: false, error: 'BAD_CREDENTIALS' })
    const outcome = await run(withSession)
    expect(outcome.state).toEqual({
      sessionId: null,
      loginAfter: NOW + LOGIN_WAIT_MS,
      loginError: 'GLUCOSE_LOGIN_FAILED',
    })
    expect(outcome.events).toEqual([
      'DX_READ_FAILED SESSION_EXPIRED',
      'DX_LOGIN',
      'DX_LOGIN_FAILED BAD_CREDENTIALS',
    ])
  })

  it('never puts the account nor the session in the events', async () => {
    readMock.mockResolvedValueOnce({ ok: false, error: 'SESSION_EXPIRED' })
    loginMock.mockResolvedValueOnce({ ok: true, sessionId: NEW })
    readMock.mockResolvedValueOnce({ ok: false, error: 'UNAVAILABLE' })
    const { events } = await run(withSession)
    const text = events.join(' ')
    for (const secret of [ACCOUNT.username, ACCOUNT.password, KEPT, NEW]) {
      expect(text).not.toContain(secret)
    }
  })
})

describe('connectDexcom', () => {
  it('logs in and reads, and gives the session to save', async () => {
    loginMock.mockResolvedValueOnce({ ok: true, sessionId: NEW })
    readMock.mockResolvedValueOnce({ ok: true, reading: READING })
    const outcome = await connectDexcom(NOW, ACCOUNT, CONFIG)
    expect(outcome).toEqual({
      result: { ok: true, reading: READING },
      sessionId: NEW,
      events: ['DX_CONNECT'],
    })
    expect(loginMock).toHaveBeenCalledWith(ACCOUNT, CONFIG)
    expect(readMock).toHaveBeenCalledWith(NEW, 'ous', CONFIG)
  })

  it('connects with no reading in the last day', async () => {
    loginMock.mockResolvedValueOnce({ ok: true, sessionId: NEW })
    readMock.mockResolvedValueOnce({ ok: true, reading: null })
    const outcome = await connectDexcom(NOW, ACCOUNT, CONFIG)
    expect(outcome.result).toEqual({ ok: true, reading: null })
    expect(outcome.sessionId).toBe(NEW)
  })

  it('logs in even if the kept state was waiting (new credentials)', async () => {
    // connectDexcom does not get the state: a wait never stops it.
    loginMock.mockResolvedValueOnce({ ok: true, sessionId: NEW })
    readMock.mockResolvedValueOnce({ ok: true, reading: READING })
    const outcome = await connectDexcom(NOW, ACCOUNT, CONFIG)
    expect(loginMock).toHaveBeenCalledTimes(1)
    expect(outcome.sessionId).toBe(NEW)
  })

  it('is connected when the login works but the read fails', async () => {
    loginMock.mockResolvedValueOnce({ ok: true, sessionId: NEW })
    readMock.mockResolvedValueOnce({ ok: false, error: 'UNAVAILABLE' })
    const outcome = await connectDexcom(NOW, ACCOUNT, CONFIG)
    expect(outcome).toEqual({
      result: { ok: true, reading: null },
      sessionId: NEW,
      events: ['DX_CONNECT', 'DX_READ_FAILED UNAVAILABLE'],
    })
  })

  it('saves nothing with wrong credentials', async () => {
    loginMock.mockResolvedValueOnce({ ok: false, error: 'BAD_CREDENTIALS' })
    const outcome = await connectDexcom(NOW, ACCOUNT, CONFIG)
    expect(outcome).toEqual({
      result: { ok: false, code: 'GLUCOSE_LOGIN_FAILED' },
      sessionId: null,
      events: ['DX_CONNECT', 'DX_CONNECT_FAILED BAD_CREDENTIALS'],
    })
    expect(readMock).not.toHaveBeenCalled()
  })

  it('says when to try again if Dexcom locked the account', async () => {
    loginMock.mockResolvedValueOnce({ ok: false, error: 'LOCKED' })
    const outcome = await connectDexcom(NOW, ACCOUNT, CONFIG)
    expect(outcome).toEqual({
      result: {
        ok: false,
        code: 'GLUCOSE_UNAVAILABLE',
        retryAt: NOW + LOGIN_WAIT_MS,
      },
      sessionId: null,
      events: ['DX_CONNECT', 'DX_CONNECT_FAILED LOCKED'],
    })
  })

  it('saves nothing when Dexcom is not available', async () => {
    loginMock.mockResolvedValueOnce({ ok: false, error: 'UNAVAILABLE' })
    const outcome = await connectDexcom(NOW, ACCOUNT, CONFIG)
    expect(outcome.result).toEqual({ ok: false, code: 'GLUCOSE_UNAVAILABLE' })
    expect(outcome.sessionId).toBeNull()
  })
})
