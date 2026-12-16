import { describe, expect, it, vi } from 'vitest'
import { connectLibre } from './connect.ts'
import { EMPTY_STATE, LOGIN_WAIT_MS, type LibreState } from './latest.ts'
import type { LibreConfig, LibreSession } from './provider.ts'

// Invented data only. The fake fetch stands in for LibreLinkUp, so these
// tests go through the real login of provider.ts.

const NOW = Date.UTC(2026, 10, 27, 15, 0, 0)
const CREDENTIALS = { email: 'prueba@example.test', password: 'clave-falsa' }

const LOGIN_OK = {
  status: 0,
  data: {
    user: { id: 'cuenta-inventada-123' },
    authTicket: { token: 'token-nuevo', expires: 1_800_000_000 },
  },
}

const KEPT: LibreSession = {
  apiUrl: 'https://api-eu.libreview.io',
  token: 'token-guardado',
  accountIdHash: 'hash-inventado',
  expiresAt: NOW + 24 * 60 * 60 * 1000,
}

function answer(body: unknown, status = 200, headers = {}): Response {
  return new Response(JSON.stringify(body), { status, headers })
}

function fakeFetch(respond: (url: string) => Response) {
  return vi.fn<typeof fetch>(async (url) => respond(String(url)))
}

function run(
  fetchMock: typeof fetch,
  state: LibreState = EMPTY_STATE,
  now = NOW,
) {
  const config: LibreConfig = { fetch: fetchMock, timeoutMs: 5000 }
  return connectLibre(state, now, CREDENTIALS, config)
}

function waitingState(
  loginError: LibreState['loginError'],
  loginAfter = NOW + 60_000,
): LibreState {
  return { session: null, loginAfter, loginError }
}

describe('connectLibre', () => {
  it('con la cuenta correcta (tras la redirección de región) guarda la cuenta y la sesión', async () => {
    const fetchMock = fakeFetch((url) =>
      url.startsWith('https://api.libreview.io')
        ? answer({ status: 0, data: { redirect: true, region: 'eu2' } })
        : answer(LOGIN_OK),
    )
    const outcome = await run(fetchMock)

    expect(outcome).toEqual({
      result: { ok: true },
      saveAccount: true,
      session: {
        kind: 'replace',
        state: {
          session: expect.objectContaining({
            apiUrl: 'https://api-eu2.libreview.io',
            token: 'token-nuevo',
          }),
          loginAfter: null,
          loginError: null,
        },
      },
      events: ['CONNECT'],
    })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('con una sesión vigente igual entra, sin leer la glucosa', async () => {
    const fetchMock = fakeFetch(() => answer(LOGIN_OK))
    const outcome = await run(fetchMock, {
      session: KEPT,
      loginAfter: null,
      loginError: null,
    })

    expect(outcome.result).toEqual({ ok: true })
    expect(outcome.session).toMatchObject({
      kind: 'replace',
      state: { session: { token: 'token-nuevo' } },
    })
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      'https://api.libreview.io/llu/auth/login',
    ])
  })

  it('con un paso pendiente guarda la cuenta y espera 15 minutos', async () => {
    const fetchMock = fakeFetch(() =>
      answer({ status: 4, data: { step: { type: 'tou' } } }),
    )
    const retryAt = NOW + LOGIN_WAIT_MS

    expect(await run(fetchMock)).toEqual({
      result: { ok: false, code: 'GLUCOSE_ACTION_NEEDED', retryAt },
      saveAccount: true,
      session: {
        kind: 'replace',
        state: {
          session: null,
          loginAfter: retryAt,
          loginError: 'GLUCOSE_ACTION_NEEDED',
        },
      },
      events: ['CONNECT', 'CONNECT_FAILED ACCOUNT_ACTION_REQUIRED'],
    })
  })

  it('un 429 con Retry-After espera lo que pide, sin guardar la cuenta', async () => {
    const fetchMock = fakeFetch(() =>
      answer({}, 429, { 'Retry-After': '1800' }),
    )
    const retryAt = NOW + 1800 * 1000

    expect(await run(fetchMock)).toEqual({
      result: { ok: false, code: 'GLUCOSE_UNAVAILABLE', retryAt },
      saveAccount: false,
      session: {
        kind: 'wait',
        loginAfter: retryAt,
        loginError: 'GLUCOSE_UNAVAILABLE',
      },
      events: ['CONNECT', 'CONNECT_FAILED LOCKED'],
    })
  })

  it.each([
    ['un lockout de 60 s', { status: 429, data: { data: { lockout: 60 } } }],
    ['un bloqueo sin tiempo', { status: 429 }],
  ])('%s espera 15 minutos', async (_label, body) => {
    const outcome = await run(fakeFetch(() => answer(body)))
    const retryAt = NOW + LOGIN_WAIT_MS

    expect(outcome.result).toEqual({
      ok: false,
      code: 'GLUCOSE_UNAVAILABLE',
      retryAt,
    })
    expect(outcome.saveAccount).toBe(false)
    expect(outcome.session).toEqual({
      kind: 'wait',
      loginAfter: retryAt,
      loginError: 'GLUCOSE_UNAVAILABLE',
    })
  })

  it('con la cuenta incorrecta no guarda nada ni espera', async () => {
    const fetchMock = fakeFetch(() => answer({ status: 2 }))

    expect(await run(fetchMock)).toEqual({
      result: { ok: false, code: 'GLUCOSE_LOGIN_FAILED' },
      saveAccount: false,
      session: { kind: 'keep' },
      events: ['CONNECT', 'CONNECT_FAILED BAD_CREDENTIALS'],
    })
  })

  it.each([
    ['UNAVAILABLE', () => answer({}, 503)],
    ['CLIENT_REJECTED', () => answer({ status: 920 })],
    ['BAD_RESPONSE', () => answer({ status: 99 })],
  ])(
    '%s da GLUCOSE_UNAVAILABLE sin espera ni guardar',
    async (error, respond) => {
      expect(await run(fakeFetch(respond))).toEqual({
        result: { ok: false, code: 'GLUCOSE_UNAVAILABLE' },
        saveAccount: false,
        session: { kind: 'keep' },
        events: ['CONNECT', `CONNECT_FAILED ${error}`],
      })
    },
  )

  it('con una espera de bloqueo vigente no llama a LibreLinkUp', async () => {
    const fetchMock = fakeFetch(() => answer(LOGIN_OK))
    const state = waitingState('GLUCOSE_UNAVAILABLE')

    expect(await run(fetchMock, state)).toEqual({
      result: {
        ok: false,
        code: 'GLUCOSE_UNAVAILABLE',
        retryAt: state.loginAfter,
      },
      saveAccount: false,
      session: { kind: 'keep' },
      events: [],
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('una espera vigente sin código tampoco llama', async () => {
    const fetchMock = fakeFetch(() => answer(LOGIN_OK))
    const outcome = await run(fetchMock, waitingState(null))

    expect(outcome.result).toEqual({
      ok: false,
      code: 'GLUCOSE_UNAVAILABLE',
      retryAt: NOW + 60_000,
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each(['GLUCOSE_LOGIN_FAILED', 'GLUCOSE_ACTION_NEEDED'] as const)(
    'una espera vigente por %s no frena una cuenta nueva',
    async (loginError) => {
      const fetchMock = fakeFetch(() => answer(LOGIN_OK))
      const outcome = await run(fetchMock, waitingState(loginError))

      expect(outcome.result).toEqual({ ok: true })
      expect(outcome.saveAccount).toBe(true)
      expect(fetchMock).toHaveBeenCalledTimes(1)
    },
  )

  it('una espera que vence justo ahora ya no frena', async () => {
    const fetchMock = fakeFetch(() => answer(LOGIN_OK))
    const outcome = await run(
      fetchMock,
      waitingState('GLUCOSE_UNAVAILABLE', NOW),
    )

    expect(outcome.result).toEqual({ ok: true })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('los eventos nunca llevan el email ni la contraseña', async () => {
    const responses = [
      () => answer(LOGIN_OK),
      () => answer({ status: 2 }),
      () => answer({}, 429),
      () => answer({ status: 4, data: { step: { type: 'pp' } } }),
    ]
    for (const respond of responses) {
      const { events } = await run(fakeFetch(respond))
      const text = events.join(' ')
      expect(text).not.toContain(CREDENTIALS.email)
      expect(text).not.toContain(CREDENTIALS.password)
    }
  })
})
