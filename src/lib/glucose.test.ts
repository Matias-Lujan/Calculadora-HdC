import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js'
import { QueryClient, useQuery } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GlucoseError, UnauthorizedError } from './errors.ts'
import {
  fetchLatestGlucose,
  GLUCOSE_REFETCH_MS,
  glucoseKeys,
  glucoseRefetchInterval,
  glucoseOrigin,
  readLatestGlucose,
  useLatestGlucose,
  useGlucoseOrigin,
} from './glucose.ts'

// A fake Supabase client with only the Edge Functions: what each call got
// and what it answers.
const fake = vi.hoisted(() => {
  const state = {
    invokeCalls: [] as unknown[][],
    invokeResult: { data: null as unknown, error: null as unknown },
  }
  const supabase = {
    functions: {
      invoke: (...args: unknown[]) => {
        state.invokeCalls.push(args)
        return Promise.resolve(state.invokeResult)
      },
    },
  }
  return { state, supabase }
})

vi.mock('./supabase.ts', () => ({ supabase: fake.supabase }))

// Only useQuery is replaced (to see what the hook passes it).
vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQuery: vi.fn(),
}))

const MINUTE = 60 * 1000

beforeEach(() => {
  fake.state.invokeCalls = []
  fake.state.invokeResult = { data: null, error: null }
})

/** A failed call to the function, as functions-js returns it. */
function httpError(status: number, body: string): FunctionsHttpError {
  return new FunctionsHttpError(
    new Response(body, {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
}

function errorBody(code: string, retryable?: boolean): string {
  return JSON.stringify({ ok: false, error: { code, retryable } })
}

describe('fetchLatestGlucose', () => {
  // Invented reading.
  const reading = {
    mgdl: 118,
    trend: 'steady',
    measured_at: '2026-11-27T15:05:00.000Z',
  }

  it('calls glucose-latest and returns the validated reading', async () => {
    fake.state.invokeResult = { data: { ok: true, reading }, error: null }
    await expect(fetchLatestGlucose()).resolves.toEqual({
      reading,
      email: null,
      source: null,
      site: null,
      address: null,
      region: null,
    })
    expect(fake.state.invokeCalls).toEqual([
      ['glucose-latest', { timeout: 45_000 }],
    ])
  })

  it('a sensor without a reading gives null', async () => {
    fake.state.invokeResult = { data: { ok: true, reading: null }, error: null }
    await expect(fetchLatestGlucose()).resolves.toEqual({
      reading: null,
      email: null,
      source: null,
      site: null,
      address: null,
      region: null,
    })
  })

  it.each([
    ['a decimal value', { ...reading, mgdl: 118.5 }],
    ['an unknown trend', { ...reading, trend: 'up' }],
    ['a date that is not ISO', { ...reading, measured_at: '11/27/2026' }],
  ])('a 200 with %s throws', async (_label, bad) => {
    fake.state.invokeResult = { data: { ok: true, reading: bad }, error: null }
    await expect(fetchLatestGlucose()).rejects.toThrow()
  })

  it.each([
    [503, 'GLUCOSE_NOT_CONFIGURED', false],
    [502, 'GLUCOSE_LOGIN_FAILED', false],
    [502, 'GLUCOSE_ACTION_NEEDED', false],
    [502, 'GLUCOSE_NOT_SHARED', false],
    [503, 'GLUCOSE_UNAVAILABLE', true],
  ] as const)(
    '%i %s gives a GlucoseError (retryable %s)',
    async (status, code, retryable) => {
      fake.state.invokeResult = {
        data: null,
        error: httpError(status, errorBody(code, retryable)),
      }
      const error: unknown = await fetchLatestGlucose().catch((e: unknown) => e)
      expect(error).toBeInstanceOf(GlucoseError)
      expect(error).toMatchObject({ code, retryable, retryAt: null })
    },
  )

  it('a wait after a failed login carries when it tries again', async () => {
    const retryAt = '2026-11-27T15:20:05.000Z'
    fake.state.invokeResult = {
      data: null,
      error: httpError(
        502,
        JSON.stringify({
          ok: false,
          error: {
            code: 'GLUCOSE_ACTION_NEEDED',
            retryable: false,
            retry_at: retryAt,
          },
        }),
      ),
    }
    const error: unknown = await fetchLatestGlucose().catch((e: unknown) => e)
    expect(error).toBeInstanceOf(GlucoseError)
    expect(error).toMatchObject({ code: 'GLUCOSE_ACTION_NEEDED', retryAt })
  })

  it('a retry_at that is not ISO is thrown as it came', async () => {
    const error = httpError(
      502,
      JSON.stringify({
        ok: false,
        error: {
          code: 'GLUCOSE_LOGIN_FAILED',
          retryable: false,
          retry_at: 'a las tres',
        },
      }),
    )
    fake.state.invokeResult = { data: null, error }
    await expect(fetchLatestGlucose()).rejects.toBe(error)
  })

  it('a 401 gives UnauthorizedError, whatever its body', async () => {
    for (const body of [
      errorBody('UNAUTHORIZED', false),
      JSON.stringify({ msg: 'Invalid JWT' }),
      'not json',
    ]) {
      fake.state.invokeResult = { data: null, error: httpError(401, body) }
      await expect(fetchLatestGlucose()).rejects.toBeInstanceOf(
        UnauthorizedError,
      )
    }
  })

  it.each([
    ['a body that is not JSON', 500, 'not json'],
    ['INTERNAL_ERROR', 500, errorBody('INTERNAL_ERROR', true)],
    ['INVALID_REQUEST', 400, errorBody('INVALID_REQUEST', false)],
    ['a code without retryable', 503, errorBody('GLUCOSE_UNAVAILABLE')],
  ])('%s is thrown as it came', async (_label, status, body) => {
    const error = httpError(status, body)
    fake.state.invokeResult = { data: null, error }
    await expect(fetchLatestGlucose()).rejects.toBe(error)
  })

  it('a network error is thrown as it came', async () => {
    const error = new FunctionsFetchError(new TypeError('Failed to fetch'))
    fake.state.invokeResult = { data: null, error }
    await expect(fetchLatestGlucose()).rejects.toBe(error)
  })
})

describe('glucoseRefetchInterval', () => {
  it('every minute without an error, or after one that may be momentary', () => {
    expect(GLUCOSE_REFETCH_MS).toBe(MINUTE)
    expect(glucoseRefetchInterval(null)).toBe(MINUTE)
    expect(
      glucoseRefetchInterval(new GlucoseError('GLUCOSE_UNAVAILABLE', true)),
    ).toBe(MINUTE)
    // A network error or an INTERNAL_ERROR: unexpected, read again.
    expect(glucoseRefetchInterval(new TypeError('Failed to fetch'))).toBe(
      MINUTE,
    )
  })

  it.each([
    'GLUCOSE_LOGIN_FAILED',
    'GLUCOSE_ACTION_NEEDED',
    'GLUCOSE_NOT_SHARED',
  ] as const)(
    'keeps reading every minute after %s, to get well once fixed',
    (code) => {
      expect(glucoseRefetchInterval(new GlucoseError(code, false))).toBe(MINUTE)
    },
  )

  it('stops only for a user without the glucose set up', () => {
    expect(
      glucoseRefetchInterval(new GlucoseError('GLUCOSE_NOT_CONFIGURED', false)),
    ).toBe(false)
  })
})

describe('useLatestGlucose', () => {
  it('reads every minute only in sight, without retries', () => {
    vi.mocked(useQuery).mockClear()
    useLatestGlucose()
    const options = vi.mocked(useQuery).mock.calls[0]?.[0]
    expect(options).toMatchObject({
      queryKey: glucoseKeys.latest,
      queryFn: readLatestGlucose,
      refetchIntervalInBackground: false,
      retry: false,
    })
    expect(typeof options?.refetchInterval).toBe('function')
  })
})

describe('readLatestGlucose', () => {
  const read = (client: QueryClient) =>
    client.fetchQuery({
      queryKey: glucoseKeys.latest,
      queryFn: readLatestGlucose,
      retry: false,
    })

  it('keeps nothing of a read dropped on the way', async () => {
    const client = new QueryClient()
    fake.state.invokeResult = {
      data: null,
      error: httpError(503, errorBody('GLUCOSE_NOT_CONFIGURED', false)),
    }
    const dropped = read(client).catch(() => undefined)
    client.clear()
    await dropped
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(client.getQueryData(glucoseKeys.latestError)).toBeUndefined()
  })

  it('keeps how the last read failed until one answers', async () => {
    const client = new QueryClient()
    const kept = () => client.getQueryData(glucoseKeys.latestError)
    fake.state.invokeResult = {
      data: null,
      error: httpError(503, errorBody('GLUCOSE_NOT_CONFIGURED', false)),
    }
    await expect(read(client)).rejects.toBeInstanceOf(GlucoseError)
    expect(kept()).toMatchObject({ code: 'GLUCOSE_NOT_CONFIGURED' })

    fake.state.invokeResult = { data: { ok: true, reading: null }, error: null }
    await expect(read(client)).resolves.toMatchObject({ reading: null })
    expect(kept()).toBeNull()
  })

  it('is reset with the last reading, when the sensor changes', async () => {
    const client = new QueryClient()
    client.setQueryData(glucoseKeys.latestError, new Error('x'))
    await client.resetQueries({ queryKey: glucoseKeys.latest })
    expect(client.getQueryData(glucoseKeys.latestError)).toBeUndefined()
  })
})

describe('glucoseKeys', () => {
  it('every key hangs from all', () => {
    expect(glucoseKeys.all).toEqual(['glucose'])
    expect(glucoseKeys.latest).toEqual(['glucose', 'latest'])
    expect(glucoseKeys.day).toEqual(['glucose', 'day'])
    expect(glucoseKeys.meal('2026-11-27T15:05:00.000Z')).toEqual([
      'glucose',
      'meal',
      '2026-11-27T15:05:00.000Z',
    ])
  })
})

describe('where the read came from (UX-205, M27)', () => {
  // Invented data.
  const EMAIL = 'prueba@example.test'
  const SITE = 'prueba.example.test'
  const USERNAME = 'usuario.prueba'
  const reading = {
    mgdl: 118,
    trend: 'steady' as const,
    measured_at: '2026-11-27T15:05:00.000Z',
  }

  it('a 200 with the email gives it with the reading', async () => {
    fake.state.invokeResult = {
      data: { ok: true, reading, email: EMAIL, source: 'librelink' },
      error: null,
    }
    await expect(fetchLatestGlucose()).resolves.toEqual({
      reading,
      email: EMAIL,
      source: 'librelink',
      site: null,
      address: null,
      region: null,
    })
  })

  it('a 200 of Nightscout gives the source and the site', async () => {
    fake.state.invokeResult = {
      data: { ok: true, reading, source: 'nightscout', site: SITE },
      error: null,
    }
    await expect(fetchLatestGlucose()).resolves.toEqual({
      reading,
      email: null,
      source: 'nightscout',
      site: SITE,
      address: null,
      region: null,
    })
  })

  it.each([
    ['empty', ''],
    ['not a text', 42],
    ['too long', `${'a'.repeat(250)}@x.test`],
  ])(
    'an email that is %s is dropped, without breaking the read',
    async (_label, email) => {
      fake.state.invokeResult = {
        data: { ok: true, reading, email },
        error: null,
      }
      await expect(fetchLatestGlucose()).resolves.toEqual({
        reading,
        email: null,
        source: null,
        site: null,
        address: null,
        region: null,
      })
    },
  )

  it.each([
    ['an unknown source', { source: 'otro', site: SITE }, null, SITE],
    ['a source that is not a text', { source: 1, site: SITE }, null, SITE],
    ['an empty site', { source: 'nightscout', site: '' }, 'nightscout', null],
    [
      'a site too long',
      { source: 'nightscout', site: 'a'.repeat(254) },
      'nightscout',
      null,
    ],
    [
      'a site that is not a text',
      { source: 'nightscout', site: ['x'] },
      'nightscout',
      null,
    ],
  ])(
    '%s is dropped, without breaking the read',
    async (_label, origin, source, site) => {
      fake.state.invokeResult = {
        data: { ok: true, reading, ...origin },
        error: null,
      }
      await expect(fetchLatestGlucose()).resolves.toEqual({
        reading,
        email: null,
        source,
        site,
        address: null,
        region: null,
      })
    },
  )

  it('an error of the account carries its email', async () => {
    fake.state.invokeResult = {
      data: null,
      error: httpError(
        502,
        JSON.stringify({
          ok: false,
          error: { code: 'GLUCOSE_LOGIN_FAILED', retryable: false },
          email: EMAIL,
          source: 'librelink',
        }),
      ),
    }
    const error: unknown = await fetchLatestGlucose().catch((e: unknown) => e)
    expect(error).toBeInstanceOf(GlucoseError)
    expect(error).toMatchObject({
      code: 'GLUCOSE_LOGIN_FAILED',
      email: EMAIL,
      source: 'librelink',
      site: null,
      address: null,
      region: null,
    })
  })

  it('an error of Nightscout carries the source and the site', async () => {
    fake.state.invokeResult = {
      data: null,
      error: httpError(
        502,
        JSON.stringify({
          ok: false,
          error: { code: 'GLUCOSE_LOGIN_FAILED', retryable: false },
          source: 'nightscout',
          site: SITE,
          address: null,
          region: null,
        }),
      ),
    }
    const error: unknown = await fetchLatestGlucose().catch((e: unknown) => e)
    expect(error).toBeInstanceOf(GlucoseError)
    expect(error).toMatchObject({
      code: 'GLUCOSE_LOGIN_FAILED',
      email: null,
      source: 'nightscout',
      site: SITE,
      address: null,
      region: null,
    })
  })

  it('Nightscout sends its saved address, in a read and in an error', async () => {
    const ADDRESS = `https://${SITE}/ns`
    fake.state.invokeResult = {
      data: {
        ok: true,
        reading,
        source: 'nightscout',
        site: SITE,
        address: ADDRESS,
      },
      error: null,
    }
    await expect(fetchLatestGlucose()).resolves.toMatchObject({
      site: SITE,
      address: ADDRESS,
    })

    fake.state.invokeResult = {
      data: null,
      error: httpError(
        502,
        JSON.stringify({
          ok: false,
          error: { code: 'GLUCOSE_LOGIN_FAILED', retryable: false },
          source: 'nightscout',
          site: SITE,
          address: ADDRESS,
        }),
      ),
    }
    const error: unknown = await fetchLatestGlucose().catch((e: unknown) => e)
    expect(error).toBeInstanceOf(GlucoseError)
    expect(error).toMatchObject({ site: SITE, address: ADDRESS })
    expect(glucoseOrigin(undefined, error)).toEqual({
      source: 'nightscout',
      email: null,
      site: SITE,
      address: ADDRESS,
      region: null,
    })
  })

  it('an error with an unknown source is still the glucose error, without it', async () => {
    fake.state.invokeResult = {
      data: null,
      error: httpError(
        503,
        JSON.stringify({
          ok: false,
          error: { code: 'GLUCOSE_UNAVAILABLE', retryable: true },
          source: 'otro',
        }),
      ),
    }
    const error: unknown = await fetchLatestGlucose().catch((e: unknown) => e)
    expect(error).toBeInstanceOf(GlucoseError)
    expect(error).toMatchObject({ code: 'GLUCOSE_UNAVAILABLE', source: null })
  })

  it('an error without the origin has none', async () => {
    fake.state.invokeResult = {
      data: null,
      error: httpError(503, errorBody('GLUCOSE_UNAVAILABLE', true)),
    }
    const error: unknown = await fetchLatestGlucose().catch((e: unknown) => e)
    expect(error).toMatchObject({
      email: null,
      source: null,
      site: null,
      address: null,
      region: null,
    })
  })

  it('glucoseOrigin prefers the one of an error, else the one of the read', () => {
    const data = {
      reading,
      email: 'vieja@example.test',
      source: 'librelink' as const,
      site: null,
      address: null,
      region: null,
    }
    const fromData = {
      source: 'librelink',
      email: 'vieja@example.test',
      site: null,
      address: null,
      region: null,
    }
    const withEmail = new GlucoseError('GLUCOSE_LOGIN_FAILED', false, null, {
      email: EMAIL,
      source: 'librelink',
    })
    const without = new GlucoseError('GLUCOSE_UNAVAILABLE', true)
    expect(glucoseOrigin(data, withEmail)).toEqual({
      source: 'librelink',
      email: EMAIL,
      site: null,
      address: null,
      region: null,
    })
    expect(glucoseOrigin(data, without)).toEqual(fromData)
    expect(glucoseOrigin(data, new TypeError('Failed to fetch'))).toEqual(
      fromData,
    )
    expect(glucoseOrigin(data, null)).toEqual(fromData)
    expect(glucoseOrigin(undefined, null)).toEqual({
      source: null,
      email: null,
      site: null,
      address: null,
      region: null,
    })
    expect(
      glucoseOrigin(
        {
          reading: null,
          email: null,
          source: null,
          site: null,
          address: null,
          region: null,
        },
        without,
      ),
    ).toEqual({
      source: null,
      email: null,
      site: null,
      address: null,
      region: null,
    })
  })

  it('glucoseOrigin takes the origin of an error whole: no email of LibreLink next to a Nightscout site', () => {
    const data = {
      reading,
      email: 'vieja@example.test',
      source: 'librelink' as const,
      site: null,
      address: null,
      region: null,
    }
    const nightscout = new GlucoseError('GLUCOSE_LOGIN_FAILED', false, null, {
      source: 'nightscout',
      site: SITE,
      address: null,
      region: null,
    })
    expect(glucoseOrigin(data, nightscout)).toEqual({
      source: 'nightscout',
      email: null,
      site: SITE,
      address: null,
      region: null,
    })
  })

  it('a 200 of Dexcom gives the source, the user and the region', async () => {
    fake.state.invokeResult = {
      data: {
        ok: true,
        reading,
        source: 'dexcom',
        email: USERNAME,
        region: 'ous',
      },
      error: null,
    }
    await expect(fetchLatestGlucose()).resolves.toEqual({
      reading,
      email: USERNAME,
      source: 'dexcom',
      site: null,
      address: null,
      region: 'ous',
    })
  })

  it.each([
    ['unknown', 'eu'],
    ['not a text', 1],
    ['empty', ''],
  ])(
    'a region that is %s is dropped, without breaking the read nor the error',
    async (_label, region) => {
      fake.state.invokeResult = {
        data: { ok: true, reading, source: 'dexcom', region },
        error: null,
      }
      await expect(fetchLatestGlucose()).resolves.toMatchObject({
        source: 'dexcom',
        region: null,
      })

      fake.state.invokeResult = {
        data: null,
        error: httpError(
          502,
          JSON.stringify({
            ok: false,
            error: { code: 'GLUCOSE_LOGIN_FAILED', retryable: false },
            source: 'dexcom',
            region,
          }),
        ),
      }
      const error: unknown = await fetchLatestGlucose().catch((e: unknown) => e)
      expect(error).toBeInstanceOf(GlucoseError)
      expect(error).toMatchObject({ source: 'dexcom', region: null })
    },
  )

  it('an error of Dexcom carries the user, the region and the time to retry', async () => {
    const retryAt = '2026-11-27T18:20:05.000Z'
    fake.state.invokeResult = {
      data: null,
      error: httpError(
        503,
        JSON.stringify({
          ok: false,
          error: {
            code: 'GLUCOSE_UNAVAILABLE',
            retryable: true,
            retry_at: retryAt,
          },
          source: 'dexcom',
          email: USERNAME,
          region: 'us',
        }),
      ),
    }
    const error: unknown = await fetchLatestGlucose().catch((e: unknown) => e)
    expect(error).toBeInstanceOf(GlucoseError)
    expect(error).toMatchObject({
      code: 'GLUCOSE_UNAVAILABLE',
      retryAt,
      email: USERNAME,
      source: 'dexcom',
      site: null,
      address: null,
      region: 'us',
    })
    expect(glucoseOrigin(undefined, error)).toEqual({
      source: 'dexcom',
      email: USERNAME,
      site: null,
      address: null,
      region: 'us',
    })
  })

  it('glucoseOrigin takes the origin of an error whole: no region of Dexcom next to another sensor', () => {
    const dexcom = {
      reading,
      email: USERNAME,
      source: 'dexcom' as const,
      site: null,
      address: null,
      region: 'ous' as const,
    }
    const nightscout = new GlucoseError('GLUCOSE_LOGIN_FAILED', false, null, {
      source: 'nightscout',
      site: SITE,
    })
    expect(glucoseOrigin(dexcom, nightscout)).toEqual({
      source: 'nightscout',
      email: null,
      site: SITE,
      address: null,
      region: null,
    })
    const otherRegion = new GlucoseError('GLUCOSE_LOGIN_FAILED', false, null, {
      source: 'dexcom',
      email: USERNAME,
      region: 'us',
    })
    expect(glucoseOrigin(dexcom, otherRegion)).toMatchObject({ region: 'us' })
    expect(glucoseOrigin(dexcom, null)).toMatchObject({
      source: 'dexcom',
      region: 'ous',
    })
  })

  it('useLatestGlucose gives only the reading; useGlucoseOrigin reads the same query without the call every minute', () => {
    const latest = {
      reading,
      email: EMAIL,
      source: 'librelink',
      site: null,
      address: null,
      region: null,
    }
    vi.mocked(useQuery).mockClear()
    vi.mocked(useQuery).mockReturnValue({
      data: latest,
      error: null,
    } as never)
    useLatestGlucose()
    const select = vi.mocked(useQuery).mock.calls[0]?.[0].select
    expect(select?.(latest as never)).toEqual(reading)

    expect(useGlucoseOrigin()).toEqual({
      source: 'librelink',
      email: EMAIL,
      site: null,
      address: null,
      region: null,
    })
    const options = vi.mocked(useQuery).mock.calls[1]?.[0]
    expect(options).toMatchObject({
      queryKey: glucoseKeys.latest,
      queryFn: readLatestGlucose,
      refetchInterval: false,
      retry: false,
    })
  })
})
