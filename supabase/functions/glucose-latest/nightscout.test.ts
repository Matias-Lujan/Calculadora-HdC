import { describe, expect, it, vi } from 'vitest'
import type { NightscoutSite } from './credentials.ts'
import {
  checkSite,
  nightscoutErrorCode,
  readHistory,
  readLatest,
  type NightscoutConfig,
} from './nightscout.ts'

// Invented data only. The fake fetch stands in for a Nightscout site.

const BASE = 'https://mi-sitio.example.com/ns'
const ENTRIES_URL = `${BASE}/api/v1/entries/sgv.json`
/** A known value and its SHA-1, in hex. */
const SECRET = 'The quick brown fox jumps over the lazy dog'
const SECRET_SHA1 = '2fd4e1c67a2d28fced849ee1bb76e7391b93eb12'
const MEASURED_MS = Date.UTC(2026, 11, 18, 15, 5, 0)
const MEASURED_AT = '2026-12-18T15:05:00.000Z'
const MAX_BODY = 2 * 1024 * 1024

const OPEN_SITE: NightscoutSite = { base: BASE, auth: { kind: 'none' } }

type FetchMock = ReturnType<typeof vi.fn<typeof fetch>>

function config(fetchMock: typeof fetch, timeoutMs = 5000): NightscoutConfig {
  return { fetch: fetchMock, timeoutMs }
}

function answer(body: unknown, status = 200): Response {
  if (status < 200 || status >= 300) return new Response(null, { status })
  return new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    status,
  })
}

/** A fake fetch that answers each call with a new Response. */
function fetching(...answers: Array<() => Response>): FetchMock {
  const fetchMock = vi.fn<typeof fetch>()
  for (const next of answers) {
    fetchMock.mockImplementationOnce(async () => next())
  }
  return fetchMock
}

/** An entry of Nightscout as it comes, with what each test changes. */
function entry(changes: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    _id: 'id-inventado',
    type: 'sgv',
    sgv: 120,
    date: MEASURED_MS,
    dateString: MEASURED_AT,
    direction: 'Flat',
    ...changes,
  }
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

/** A fetch that never answers and rejects when its signal aborts. */
const hangingFetch: typeof fetch = (_url, init) =>
  new Promise((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () =>
      reject(new DOMException('aborted', 'AbortError')),
    )
  })

describe('checkSite', () => {
  it('con clave y 200: es la clave principal; manda su SHA-1 y devuelve solo el SHA-1', async () => {
    const fetchMock = fetching(() => answer([entry()]))
    const result = await checkSite(BASE, SECRET, config(fetchMock))

    expect(result).toEqual({
      ok: true,
      auth: { kind: 'secret', sha1: SECRET_SHA1 },
    })
    expect(JSON.stringify(result)).not.toContain(SECRET)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const { url, init, headers } = requestOf(fetchMock)
    expect(url).toBe(`${ENTRIES_URL}?count=1`)
    expect(init.method).toBe('GET')
    expect(init.redirect).toBe('manual')
    expect(init.signal).toBeInstanceOf(AbortSignal)
    expect(headers.get('api-secret')).toBe(SECRET_SHA1)
    expect(headers.get('accept')).toBe('application/json')
  })

  it('con clave, 401 y 200: es una clave de acceso, codificada en la query', async () => {
    const token = 'lector-ab12 cd/34&x'
    const fetchMock = fetching(
      () => answer(null, 401),
      () => answer([]),
    )
    const result = await checkSite(BASE, token, config(fetchMock))

    expect(result).toEqual({ ok: true, auth: { kind: 'token', token } })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    const second = requestOf(fetchMock, 1)
    expect(second.url).toBe(
      `${ENTRIES_URL}?count=1&token=lector-ab12+cd%2F34%26x`,
    )
    expect(new URL(second.url).searchParams.get('token')).toBe(token)
    expect(second.headers.get('api-secret')).toBeNull()
    expect(second.init.redirect).toBe('manual')
  })

  it('con clave, 403 y 200: también prueba como clave de acceso', async () => {
    const fetchMock = fetching(
      () => answer(null, 403),
      () => answer([entry()]),
    )
    const result = await checkSite(BASE, 'lector-1234', config(fetchMock))
    expect(result).toEqual({
      ok: true,
      auth: { kind: 'token', token: 'lector-1234' },
    })
  })

  it('con clave, 401 y 401: BAD_CREDENTIALS, sin una tercera llamada', async () => {
    const fetchMock = fetching(
      () => answer(null, 401),
      () => answer(null, 401),
    )
    const result = await checkSite(BASE, SECRET, config(fetchMock))
    expect(result).toEqual({ ok: false, error: 'BAD_CREDENTIALS' })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('con clave y 500: UNAVAILABLE, sin probarla como clave de acceso', async () => {
    const fetchMock = fetching(() => answer(null, 500))
    const result = await checkSite(BASE, SECRET, config(fetchMock))
    expect(result).toEqual({ ok: false, error: 'UNAVAILABLE' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('sin clave: lee sin nada y el sitio queda abierto', async () => {
    const fetchMock = fetching(() => answer([entry()]))
    const result = await checkSite(BASE, '', config(fetchMock))

    expect(result).toEqual({ ok: true, auth: { kind: 'none' } })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const { url, headers } = requestOf(fetchMock)
    expect(url).toBe(`${ENTRIES_URL}?count=1`)
    expect(headers.get('api-secret')).toBeNull()
  })

  it('sin clave y 401: BAD_CREDENTIALS en una sola llamada', async () => {
    const fetchMock = fetching(() => answer(null, 401))
    const result = await checkSite(BASE, '', config(fetchMock))
    expect(result).toEqual({ ok: false, error: 'BAD_CREDENTIALS' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})

describe('readLatest', () => {
  it('devuelve la lectura con su flecha y su hora', async () => {
    const fetchMock = fetching(() => answer([entry()]))
    const result = await readLatest(OPEN_SITE, config(fetchMock))

    expect(result).toEqual({
      ok: true,
      reading: { mgdl: 120, trend: 'steady', measured_at: MEASURED_AT },
    })
    const { url, init, headers } = requestOf(fetchMock)
    expect(url).toBe(`${ENTRIES_URL}?count=1`)
    expect(init.redirect).toBe('manual')
    expect(headers.get('api-secret')).toBeNull()
  })

  it('con la clave principal manda el SHA-1 guardado', async () => {
    const fetchMock = fetching(() => answer([entry()]))
    await readLatest(
      { base: BASE, auth: { kind: 'secret', sha1: SECRET_SHA1 } },
      config(fetchMock),
    )
    const { url, headers } = requestOf(fetchMock)
    expect(url).toBe(`${ENTRIES_URL}?count=1`)
    expect(headers.get('api-secret')).toBe(SECRET_SHA1)
  })

  it('con una clave de acceso la manda en la query', async () => {
    const fetchMock = fetching(() => answer([entry()]))
    await readLatest(
      { base: BASE, auth: { kind: 'token', token: 'lector-1234' } },
      config(fetchMock),
    )
    const { url, headers } = requestOf(fetchMock)
    expect(url).toBe(`${ENTRIES_URL}?count=1&token=lector-1234`)
    expect(headers.get('api-secret')).toBeNull()
  })

  it('lista vacía: sin lectura', async () => {
    const fetchMock = fetching(() => answer([]))
    expect(await readLatest(OPEN_SITE, config(fetchMock))).toEqual({
      ok: true,
      reading: null,
    })
  })

  it.each([
    [123.6, 124],
    [123.4, 123],
    [39, 39],
  ])('sgv %s se muestra como %s', async (sgv, mgdl) => {
    const fetchMock = fetching(() => answer([entry({ sgv })]))
    const result = await readLatest(OPEN_SITE, config(fetchMock))
    expect(result).toMatchObject({ ok: true, reading: { mgdl } })
  })

  it.each([
    ['menos de 39', 38],
    ['NaN (llega como null)', Number.NaN],
    ['texto', '120'],
    ['ausente', undefined],
  ])('sgv %s: la única entrada se saltea', async (_case, sgv) => {
    const fetchMock = fetching(() => answer([entry({ sgv })]))
    expect(await readLatest(OPEN_SITE, config(fetchMock))).toEqual({
      ok: true,
      reading: null,
    })
  })

  it('sgv infinito se saltea', async () => {
    const fetchMock = fetching(() =>
      answer(`[{"sgv":1e400,"date":${MEASURED_MS},"direction":"Flat"}]`),
    )
    expect(await readLatest(OPEN_SITE, config(fetchMock))).toEqual({
      ok: true,
      reading: null,
    })
  })

  it.each([
    ['texto', MEASURED_AT],
    ['cero', 0],
    ['negativa', -1],
    ['más allá del año 9999', Date.UTC(10000, 0, 1)],
    ['ausente', undefined],
  ])('fecha %s: la única entrada se saltea', async (_case, date) => {
    const fetchMock = fetching(() => answer([entry({ date })]))
    expect(await readLatest(OPEN_SITE, config(fetchMock))).toEqual({
      ok: true,
      reading: null,
    })
  })

  it('se queda con la más reciente de las válidas', async () => {
    const fetchMock = fetching(() =>
      answer([
        entry({ sgv: 10, date: MEASURED_MS + 60_000 }),
        entry({ sgv: 110, date: MEASURED_MS - 300_000 }),
        entry({ sgv: 130 }),
        'no es una entrada',
        null,
      ]),
    )
    expect(await readLatest(OPEN_SITE, config(fetchMock))).toEqual({
      ok: true,
      reading: { mgdl: 130, trend: 'steady', measured_at: MEASURED_AT },
    })
  })

  it.each([
    ['TripleUp', 'rising_fast'],
    ['DoubleUp', 'rising_fast'],
    ['SingleUp', 'rising_fast'],
    ['FortyFiveUp', 'rising'],
    ['Flat', 'steady'],
    ['FortyFiveDown', 'falling'],
    ['SingleDown', 'falling_fast'],
    ['DoubleDown', 'falling_fast'],
    ['TripleDown', 'falling_fast'],
    ['NONE', null],
    ['NOT COMPUTABLE', null],
    ['RATE OUT OF RANGE', null],
    ['flat', null],
    ['Otra', null],
    ['toString', null],
    ['__proto__', null],
    [3, null],
    [null, null],
  ])('flecha %s → %s', async (direction, trend) => {
    const fetchMock = fetching(() => answer([entry({ direction })]))
    const result = await readLatest(OPEN_SITE, config(fetchMock))
    expect(result).toEqual({
      ok: true,
      reading: { mgdl: 120, trend, measured_at: MEASURED_AT },
    })
  })

  it('sin flecha → null', async () => {
    const withoutDirection = entry()
    delete withoutDirection.direction
    const fetchMock = fetching(() => answer([withoutDirection]))
    expect(await readLatest(OPEN_SITE, config(fetchMock))).toEqual({
      ok: true,
      reading: { mgdl: 120, trend: null, measured_at: MEASURED_AT },
    })
  })

  it.each([
    [401, 'BAD_CREDENTIALS'],
    [403, 'BAD_CREDENTIALS'],
    [301, 'UNAVAILABLE'],
    [302, 'UNAVAILABLE'],
    [307, 'UNAVAILABLE'],
    [500, 'UNAVAILABLE'],
    [503, 'UNAVAILABLE'],
    [400, 'BAD_RESPONSE'],
    [404, 'BAD_RESPONSE'],
    [429, 'BAD_RESPONSE'],
  ])('HTTP %s → %s', async (status, error) => {
    const fetchMock = fetching(() => answer(null, status))
    expect(await readLatest(OPEN_SITE, config(fetchMock))).toEqual({
      ok: false,
      error,
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['HTML', '<!doctype html><html><body>Nightscout</body></html>'],
    ['un objeto en vez de una lista', { status: 'ok', entries: [] }],
    ['vacío', ''],
    ['null', 'null'],
  ])('cuerpo %s → BAD_RESPONSE', async (_case, body) => {
    const fetchMock = fetching(() => answer(body))
    expect(await readLatest(OPEN_SITE, config(fetchMock))).toEqual({
      ok: false,
      error: 'BAD_RESPONSE',
    })
  })

  it('error de red → UNAVAILABLE', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => {
      throw new TypeError('network error')
    })
    expect(await readLatest(OPEN_SITE, config(fetchMock))).toEqual({
      ok: false,
      error: 'UNAVAILABLE',
    })
  })

  it('sin respuesta antes del tiempo límite → UNAVAILABLE', async () => {
    expect(await readLatest(OPEN_SITE, config(hangingFetch, 10))).toEqual({
      ok: false,
      error: 'UNAVAILABLE',
    })
  })

  it('un cuerpo de 2 MB justos se lee', async () => {
    const body = `[${' '.repeat(MAX_BODY - 2)}]`
    const fetchMock = fetching(() => answer(body))
    expect(await readLatest(OPEN_SITE, config(fetchMock))).toEqual({
      ok: true,
      reading: null,
    })
  })

  it('un cuerpo de más de 2 MB → BAD_RESPONSE', async () => {
    const body = `[${' '.repeat(MAX_BODY - 1)}]`
    const fetchMock = fetching(() => answer(body))
    expect(await readLatest(OPEN_SITE, config(fetchMock))).toEqual({
      ok: false,
      error: 'BAD_RESPONSE',
    })
  })

  it('no confía en content-length: corta un cuerpo que no termina', async () => {
    let cancelled = false
    const endless = new ReadableStream<Uint8Array>({
      pull(controller) {
        controller.enqueue(new Uint8Array(64 * 1024).fill(0x20))
      },
      cancel() {
        cancelled = true
      },
    })
    const fetchMock = fetching(
      () =>
        new Response(endless, {
          status: 200,
          headers: { 'content-length': '2' },
        }),
    )
    expect(await readLatest(OPEN_SITE, config(fetchMock))).toEqual({
      ok: false,
      error: 'BAD_RESPONSE',
    })
    expect(cancelled).toBe(true)
  })
})

describe('readHistory', () => {
  const SINCE_MS = MEASURED_MS - 24 * 60 * 60 * 1000

  it('pide desde la fecha dada, con los corchetes codificados', async () => {
    const fetchMock = fetching(() => answer([]))
    await readHistory(OPEN_SITE, SINCE_MS + 0.7, config(fetchMock))

    const { url, init } = requestOf(fetchMock)
    expect(url).toBe(
      `${ENTRIES_URL}?count=1500&find%5Bdate%5D%5B%24gte%5D=${SINCE_MS}`,
    )
    expect(new URL(url).searchParams.get('find[date][$gte]')).toBe(
      String(SINCE_MS),
    )
    expect(init.redirect).toBe('manual')
  })

  it('con una clave de acceso la suma a la query', async () => {
    const fetchMock = fetching(() => answer([]))
    await readHistory(
      { base: BASE, auth: { kind: 'token', token: 'lector-1234' } },
      SINCE_MS,
      config(fetchMock),
    )
    expect(requestOf(fetchMock).url).toBe(
      `${ENTRIES_URL}?count=1500&find%5Bdate%5D%5B%24gte%5D=${SINCE_MS}&token=lector-1234`,
    )
  })

  it('devuelve las lecturas válidas, redondeadas, y saltea las otras', async () => {
    const fetchMock = fetching(() =>
      answer([
        entry({ sgv: 140.5 }),
        entry({ sgv: 38, date: MEASURED_MS - 300_000 }),
        entry({ sgv: 130, date: 'ayer' }),
        entry({ sgv: 125, date: MEASURED_MS - 600_000, direction: undefined }),
        42,
      ]),
    )
    expect(await readHistory(OPEN_SITE, SINCE_MS, config(fetchMock))).toEqual({
      ok: true,
      readings: [
        { measured_at: MEASURED_AT, mgdl: 141 },
        { measured_at: '2026-12-18T14:55:00.000Z', mgdl: 125 },
      ],
    })
  })

  it('los errores son los mismos que los de la última lectura', async () => {
    const fetchMock = fetching(
      () => answer(null, 401),
      () => answer({ entries: [] }),
    )
    expect(await readHistory(OPEN_SITE, SINCE_MS, config(fetchMock))).toEqual({
      ok: false,
      error: 'BAD_CREDENTIALS',
    })
    expect(await readHistory(OPEN_SITE, SINCE_MS, config(fetchMock))).toEqual({
      ok: false,
      error: 'BAD_RESPONSE',
    })
  })
})

describe('nightscoutErrorCode', () => {
  it('una clave que el sitio rechaza es un login fallido', () => {
    expect(nightscoutErrorCode('BAD_CREDENTIALS')).toBe('GLUCOSE_LOGIN_FAILED')
  })

  it.each(['UNAVAILABLE', 'BAD_RESPONSE'] as const)(
    '%s: el sitio no está disponible',
    (error) => {
      expect(nightscoutErrorCode(error)).toBe('GLUCOSE_UNAVAILABLE')
    },
  )
})
