import { describe, expect, it, vi } from 'vitest'
import {
  dexcomErrorCode,
  login,
  readHistory,
  readLatest,
  type DexcomAccount,
  type DexcomConfig,
} from './dexcom.ts'

// Invented data only. The fake fetch stands in for Dexcom Share.

const US = 'https://share2.dexcom.com/ShareWebServices/Services/'
const OUS = 'https://shareous1.dexcom.com/ShareWebServices/Services/'
const APP_ID = 'd89443d2-327c-4a6f-89e5-496bbb0317db'
const ACCOUNT_ID = '11111111-2222-4333-8444-555555555555'
const SESSION_ID = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
const ZEROS = '00000000-0000-0000-0000-000000000000'
const MEASURED_MS = Date.UTC(2026, 11, 18, 15, 5, 0)
const MEASURED_AT = '2026-12-18T15:05:00.000Z'
const NOW = Date.UTC(2026, 11, 18, 16, 0, 0)

const ACCOUNT: DexcomAccount = {
  username: 'usuario-inventado',
  password: 'clave-inventada',
  region: 'ous',
}

type FetchMock = ReturnType<typeof vi.fn<typeof fetch>>

function config(fetchMock: typeof fetch, timeoutMs = 5000): DexcomConfig {
  return { fetch: fetchMock, timeoutMs }
}

/** An answer whose body is JSON (a UUID comes as a JSON string). */
function answer(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status })
}

/** An answer whose body is not JSON. */
function raw(text: string, status: number): Response {
  return new Response(text, { status })
}

/** Dexcom's error: a 500 with its code and message. */
function failure(Code: string, Message = 'Mensaje inventado'): Response {
  return answer(
    { Code, Message, SubCode: null, TypeName: 'FaultException' },
    500,
  )
}

/** A fake fetch that answers each call with a new Response. */
function fetching(...answers: Array<() => Response>): FetchMock {
  const fetchMock = vi.fn<typeof fetch>()
  for (const next of answers) {
    fetchMock.mockImplementationOnce(async () => next())
  }
  return fetchMock
}

function requestOf(fetchMock: FetchMock, index = 0) {
  const call = fetchMock.mock.calls[index]
  if (call === undefined) throw new Error(`No call ${index}`)
  const [input, init] = call
  return {
    url: String(input),
    init: init ?? {},
    headers: new Headers(init?.headers),
  }
}

/** A row of Dexcom as it comes, with what each test changes. */
function row(changes: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    WT: `Date(${MEASURED_MS})`,
    ST: `Date(${MEASURED_MS})`,
    DT: `Date(${MEASURED_MS}-0300)`,
    Value: 120,
    Trend: 'Flat',
    ...changes,
  }
}

/** A fetch that never answers and rejects when its signal aborts. */
const hangingFetch: typeof fetch = (_url, init) =>
  new Promise((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () =>
      reject(new DOMException('aborted', 'AbortError')),
    )
  })

describe('login', () => {
  it('hace las dos llamadas, con su cuerpo y el servidor de la región, y devuelve la sesión', async () => {
    const fetchMock = fetching(
      () => answer(ACCOUNT_ID),
      () => answer(SESSION_ID),
    )
    const result = await login(ACCOUNT, config(fetchMock))
    expect(result).toEqual({ ok: true, sessionId: SESSION_ID })
    expect(fetchMock).toHaveBeenCalledTimes(2)

    const first = requestOf(fetchMock, 0)
    expect(first.url).toBe(`${OUS}General/AuthenticatePublisherAccount`)
    expect(first.init.method).toBe('POST')
    expect(first.init.redirect).toBe('manual')
    expect(first.headers.get('content-type')).toBe('application/json')
    expect(first.headers.get('accept')).toBe('application/json')
    expect(JSON.parse(String(first.init.body))).toEqual({
      accountName: ACCOUNT.username,
      password: ACCOUNT.password,
      applicationId: APP_ID,
    })

    const second = requestOf(fetchMock, 1)
    expect(second.url).toBe(`${OUS}General/LoginPublisherAccountById`)
    expect(JSON.parse(String(second.init.body))).toEqual({
      accountId: ACCOUNT_ID,
      password: ACCOUNT.password,
      applicationId: APP_ID,
    })
  })

  it('con la región us usa el servidor de Estados Unidos', async () => {
    const fetchMock = fetching(
      () => answer(ACCOUNT_ID),
      () => answer(SESSION_ID),
    )
    await login({ ...ACCOUNT, region: 'us' }, config(fetchMock))
    expect(requestOf(fetchMock, 0).url).toBe(
      `${US}General/AuthenticatePublisherAccount`,
    )
    expect(requestOf(fetchMock, 1).url).toBe(
      `${US}General/LoginPublisherAccountById`,
    )
  })

  it('el UUID en ceros en el primer paso es BAD_CREDENTIALS, sin segundo paso', async () => {
    const fetchMock = fetching(() => answer(ZEROS))
    expect(await login(ACCOUNT, config(fetchMock))).toEqual({
      ok: false,
      error: 'BAD_CREDENTIALS',
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('el UUID en ceros en el segundo paso es BAD_CREDENTIALS', async () => {
    const fetchMock = fetching(
      () => answer(ACCOUNT_ID),
      () => answer(ZEROS),
    )
    expect(await login(ACCOUNT, config(fetchMock))).toEqual({
      ok: false,
      error: 'BAD_CREDENTIALS',
    })
  })

  it('un texto que no es un UUID es BAD_CREDENTIALS', async () => {
    const fetchMock = fetching(() => answer('no-es-un-uuid'))
    expect(await login(ACCOUNT, config(fetchMock))).toEqual({
      ok: false,
      error: 'BAD_CREDENTIALS',
    })
  })

  it.each([
    ['un objeto', { id: ACCOUNT_ID }],
    ['un número', 123],
  ])(
    'un 200 con %s en vez de un texto es BAD_RESPONSE',
    async (_name, body) => {
      const fetchMock = fetching(() => answer(body))
      expect(await login(ACCOUNT, config(fetchMock))).toEqual({
        ok: false,
        error: 'BAD_RESPONSE',
      })
    },
  )

  it('un 200 que no es JSON es BAD_RESPONSE', async () => {
    const fetchMock = fetching(() => raw('<html>', 200))
    expect(await login(ACCOUNT, config(fetchMock))).toEqual({
      ok: false,
      error: 'BAD_RESPONSE',
    })
  })

  it.each([
    ['AccountPasswordInvalid', 'BAD_CREDENTIALS'],
    ['SSO_AuthenticatePasswordInvalid', 'BAD_CREDENTIALS'],
    ['SSO_AuthenticateAccountNotFound', 'BAD_CREDENTIALS'],
    ['InvalidArgument', 'BAD_CREDENTIALS'],
    ['SSO_AuthenticateMaxAttemptsExceeded', 'LOCKED'],
    ['OtroCodigoInventado', 'UNAVAILABLE'],
  ] as const)('el código %s da %s', async (code, error) => {
    const fetchMock = fetching(() => failure(code))
    expect(await login(ACCOUNT, config(fetchMock))).toEqual({
      ok: false,
      error,
    })
  })

  it('SSO_InternalError con "Cannot Authenticate…" es BAD_CREDENTIALS; con otro mensaje, UNAVAILABLE', async () => {
    const bad = fetching(() =>
      failure('SSO_InternalError', 'Cannot Authenticate by AccountName'),
    )
    expect(await login(ACCOUNT, config(bad))).toEqual({
      ok: false,
      error: 'BAD_CREDENTIALS',
    })
    const other = fetching(() => failure('SSO_InternalError', 'Otra cosa'))
    expect(await login(ACCOUNT, config(other))).toEqual({
      ok: false,
      error: 'UNAVAILABLE',
    })
  })

  it('un 500 sin JSON es UNAVAILABLE', async () => {
    const fetchMock = fetching(() => raw('Internal Server Error', 500))
    expect(await login(ACCOUNT, config(fetchMock))).toEqual({
      ok: false,
      error: 'UNAVAILABLE',
    })
  })

  it('un 4xx sin código conocido es BAD_RESPONSE', async () => {
    const fetchMock = fetching(() => raw('Not Found', 404))
    expect(await login(ACCOUNT, config(fetchMock))).toEqual({
      ok: false,
      error: 'BAD_RESPONSE',
    })
  })

  it('una redirección es UNAVAILABLE', async () => {
    const fetchMock = fetching(
      () =>
        new Response(null, {
          status: 302,
          headers: { location: 'https://otro.example.com/' },
        }),
    )
    expect(await login(ACCOUNT, config(fetchMock))).toEqual({
      ok: false,
      error: 'UNAVAILABLE',
    })
  })

  it('un error de red es UNAVAILABLE', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockRejectedValue(new TypeError())
    expect(await login(ACCOUNT, config(fetchMock))).toEqual({
      ok: false,
      error: 'UNAVAILABLE',
    })
  })

  it('el timeout es UNAVAILABLE', async () => {
    expect(await login(ACCOUNT, config(hangingFetch, 10))).toEqual({
      ok: false,
      error: 'UNAVAILABLE',
    })
  })
})

describe('readLatest', () => {
  it('pide la última lectura del día, sin cuerpo, al servidor de la región', async () => {
    const fetchMock = fetching(() => answer([row()]))
    const result = await readLatest(SESSION_ID, 'us', config(fetchMock))
    expect(result).toEqual({
      ok: true,
      reading: { mgdl: 120, trend: 'steady', measured_at: MEASURED_AT },
    })
    const request = requestOf(fetchMock)
    const url = new URL(request.url)
    expect(`${url.origin}${url.pathname}`).toBe(
      `${US}Publisher/ReadPublisherLatestGlucoseValues`,
    )
    expect(url.searchParams.get('sessionId')).toBe(SESSION_ID)
    expect(url.searchParams.get('minutes')).toBe('1440')
    expect(url.searchParams.get('maxCount')).toBe('1')
    expect(request.init.method).toBe('POST')
    expect(request.init.body).toBeUndefined()
    expect(request.init.redirect).toBe('manual')
  })

  it('una lista vacía es null', async () => {
    const fetchMock = fetching(() => answer([]))
    expect(await readLatest(SESSION_ID, 'ous', config(fetchMock))).toEqual({
      ok: true,
      reading: null,
    })
  })

  it.each([
    ['DoubleUp', 'rising_fast'],
    ['SingleUp', 'rising_fast'],
    ['FortyFiveUp', 'rising'],
    ['Flat', 'steady'],
    ['FortyFiveDown', 'falling'],
    ['SingleDown', 'falling_fast'],
    ['DoubleDown', 'falling_fast'],
    [1, 'rising_fast'],
    [2, 'rising_fast'],
    [3, 'rising'],
    [4, 'steady'],
    [5, 'falling'],
    [6, 'falling_fast'],
    [7, 'falling_fast'],
    ['None', null],
    ['NotComputable', null],
    ['RateOutOfRange', null],
    ['Inventada', null],
    [0, null],
    [8, null],
    [9, null],
    [null, null],
  ] as const)('la flecha %s es %s', async (trend, expected) => {
    const fetchMock = fetching(() => answer([row({ Trend: trend })]))
    const result = await readLatest(SESSION_ID, 'ous', config(fetchMock))
    expect(result).toEqual({
      ok: true,
      reading: { mgdl: 120, trend: expected, measured_at: MEASURED_AT },
    })
  })

  it('sin Trend no hay flecha', async () => {
    const { Trend: _omit, ...withoutTrend } = row()
    const fetchMock = fetching(() => answer([withoutTrend]))
    const result = await readLatest(SESSION_ID, 'ous', config(fetchMock))
    expect(result).toEqual({
      ok: true,
      reading: { mgdl: 120, trend: null, measured_at: MEASURED_AT },
    })
  })

  it('redondea el valor al entero', async () => {
    const fetchMock = fetching(() => answer([row({ Value: 120.6 })]))
    const result = await readLatest(SESSION_ID, 'ous', config(fetchMock))
    expect(result).toMatchObject({ ok: true, reading: { mgdl: 121 } })
  })

  it.each([38.4, 0, -5, '120'])('el valor %s se saltea', async (value) => {
    const fetchMock = fetching(() => answer([row({ Value: value })]))
    expect(await readLatest(SESSION_ID, 'ous', config(fetchMock))).toEqual({
      ok: true,
      reading: null,
    })
  })

  it('el valor 39 entra', async () => {
    const fetchMock = fetching(() => answer([row({ Value: 39 })]))
    expect(
      await readLatest(SESSION_ID, 'ous', config(fetchMock)),
    ).toMatchObject({ ok: true, reading: { mgdl: 39 } })
  })

  it.each([
    `Date(${MEASURED_MS})`,
    `/Date(${MEASURED_MS})/`,
    `Date(${MEASURED_MS}-0400)`,
    `/Date(${MEASURED_MS}+0100)/`,
  ])('la hora %s se lee como UTC, sin el desfase', async (wt) => {
    const fetchMock = fetching(() => answer([row({ WT: wt })]))
    expect(
      await readLatest(SESSION_ID, 'ous', config(fetchMock)),
    ).toMatchObject({ ok: true, reading: { measured_at: MEASURED_AT } })
  })

  it.each([
    'Date()',
    'Date(abc)',
    '2026-12-18T15:05:00Z',
    `Date(${MEASURED_MS}`,
    'Date(0)',
    'Date(99999999999999999)',
    123,
  ])('la hora rota %s se saltea', async (wt) => {
    const fetchMock = fetching(() => answer([row({ WT: wt })]))
    expect(await readLatest(SESSION_ID, 'ous', config(fetchMock))).toEqual({
      ok: true,
      reading: null,
    })
  })

  it('una fila de otra forma se saltea y se usa la siguiente', async () => {
    const fetchMock = fetching(() =>
      answer(['texto', null, { Value: 100 }, row({ Value: 140 })]),
    )
    expect(
      await readLatest(SESSION_ID, 'ous', config(fetchMock)),
    ).toMatchObject({ ok: true, reading: { mgdl: 140 } })
  })

  it.each([
    ['un objeto', { WT: 'Date(1)' }],
    ['un texto', 'hola'],
    ['null', null],
  ])(
    'una respuesta que no es una lista (%s) es BAD_RESPONSE',
    async (_name, body) => {
      const fetchMock = fetching(() => answer(body))
      expect(await readLatest(SESSION_ID, 'ous', config(fetchMock))).toEqual({
        ok: false,
        error: 'BAD_RESPONSE',
      })
    },
  )

  it.each(['SessionNotValid', 'SessionIdNotFound'])(
    '%s es SESSION_EXPIRED',
    async (code) => {
      const fetchMock = fetching(() => failure(code))
      expect(await readLatest(SESSION_ID, 'ous', config(fetchMock))).toEqual({
        ok: false,
        error: 'SESSION_EXPIRED',
      })
    },
  )

  it('InvalidArgument fuera del login no es BAD_CREDENTIALS', async () => {
    const fetchMock = fetching(() => failure('InvalidArgument'))
    expect(await readLatest(SESSION_ID, 'ous', config(fetchMock))).toEqual({
      ok: false,
      error: 'UNAVAILABLE',
    })
  })

  it('el timeout es UNAVAILABLE', async () => {
    expect(
      await readLatest(SESSION_ID, 'ous', config(hangingFetch, 10)),
    ).toEqual({ ok: false, error: 'UNAVAILABLE' })
  })
})

describe('readHistory', () => {
  function minutesAsked(fetchMock: FetchMock): URLSearchParams {
    return new URL(requestOf(fetchMock).url).searchParams
  }

  it('pide los minutos desde sinceMs, redondeados para arriba, y hasta 288 lecturas', async () => {
    const fetchMock = fetching(() => answer([]))
    await readHistory(
      SESSION_ID,
      'ous',
      NOW - 90 * 60000 - 1,
      NOW,
      config(fetchMock),
    )
    const params = minutesAsked(fetchMock)
    expect(params.get('minutes')).toBe('91')
    expect(params.get('maxCount')).toBe('288')
    expect(params.get('sessionId')).toBe(SESSION_ID)
  })

  it.each([
    ['menos de un minuto', NOW - 10_000, '1'],
    ['cero', NOW, '1'],
    ['una hora futura', NOW + 60_000, '1'],
    ['más de un día', NOW - 3 * 24 * 3600_000, '1440'],
    ['un día justo', NOW - 24 * 3600_000, '1440'],
  ])('con %s pide %s minutos', async (_name, since, expected) => {
    const fetchMock = fetching(() => answer([]))
    await readHistory(SESSION_ID, 'ous', since, NOW, config(fetchMock))
    expect(minutesAsked(fetchMock).get('minutes')).toBe(expected)
  })

  it('devuelve las lecturas válidas en el orden de Dexcom', async () => {
    const older = MEASURED_MS - 5 * 60000
    const fetchMock = fetching(() =>
      answer([
        row({ Value: 130.4 }),
        row({ WT: 'roto' }),
        row({ WT: `/Date(${older})/`, Value: 110 }),
        row({ Value: 30 }),
      ]),
    )
    expect(
      await readHistory(
        SESSION_ID,
        'ous',
        NOW - 3600_000,
        NOW,
        config(fetchMock),
      ),
    ).toEqual({
      ok: true,
      readings: [
        { measured_at: MEASURED_AT, mgdl: 130 },
        { measured_at: new Date(older).toISOString(), mgdl: 110 },
      ],
    })
  })

  it('SessionNotValid es SESSION_EXPIRED', async () => {
    const fetchMock = fetching(() => failure('SessionNotValid'))
    expect(
      await readHistory(
        SESSION_ID,
        'ous',
        NOW - 3600_000,
        NOW,
        config(fetchMock),
      ),
    ).toEqual({ ok: false, error: 'SESSION_EXPIRED' })
  })
})

describe('dexcomErrorCode', () => {
  it.each([
    ['BAD_CREDENTIALS', 'GLUCOSE_LOGIN_FAILED'],
    ['LOCKED', 'GLUCOSE_UNAVAILABLE'],
    ['SESSION_EXPIRED', 'GLUCOSE_UNAVAILABLE'],
    ['UNAVAILABLE', 'GLUCOSE_UNAVAILABLE'],
    ['BAD_RESPONSE', 'GLUCOSE_UNAVAILABLE'],
  ] as const)('%s da %s', (error, code) => {
    expect(dexcomErrorCode(error)).toBe(code)
  })
})
