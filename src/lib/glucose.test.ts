import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js'
import { useQuery } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GlucoseError, UnauthorizedError } from './errors.ts'
import {
  fetchLatestGlucose,
  GLUCOSE_REFETCH_MS,
  glucoseKeys,
  glucoseRefetchInterval,
  libreEmail,
  useLatestGlucose,
  useLibreEmail,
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
      queryFn: fetchLatestGlucose,
      refetchIntervalInBackground: false,
      retry: false,
    })
    expect(typeof options?.refetchInterval).toBe('function')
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

describe('the email of the LibreLink account (UX-205)', () => {
  // Invented data.
  const EMAIL = 'prueba@example.test'
  const reading = {
    mgdl: 118,
    trend: 'steady' as const,
    measured_at: '2026-11-27T15:05:00.000Z',
  }

  it('a 200 with the email gives it with the reading', async () => {
    fake.state.invokeResult = {
      data: { ok: true, reading, email: EMAIL },
      error: null,
    }
    await expect(fetchLatestGlucose()).resolves.toEqual({
      reading,
      email: EMAIL,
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
        }),
      ),
    }
    const error: unknown = await fetchLatestGlucose().catch((e: unknown) => e)
    expect(error).toBeInstanceOf(GlucoseError)
    expect(error).toMatchObject({ code: 'GLUCOSE_LOGIN_FAILED', email: EMAIL })
  })

  it('an error without the email has none', async () => {
    fake.state.invokeResult = {
      data: null,
      error: httpError(503, errorBody('GLUCOSE_UNAVAILABLE', true)),
    }
    const error: unknown = await fetchLatestGlucose().catch((e: unknown) => e)
    expect(error).toMatchObject({ email: null })
  })

  it('libreEmail prefers the one of an error, else the one of the read', () => {
    const data = { reading, email: 'vieja@example.test' }
    const withEmail = new GlucoseError(
      'GLUCOSE_LOGIN_FAILED',
      false,
      null,
      EMAIL,
    )
    const without = new GlucoseError('GLUCOSE_UNAVAILABLE', true)
    expect(libreEmail(data, withEmail)).toBe(EMAIL)
    expect(libreEmail(data, without)).toBe('vieja@example.test')
    expect(libreEmail(data, new TypeError('Failed to fetch'))).toBe(
      'vieja@example.test',
    )
    expect(libreEmail(data, null)).toBe('vieja@example.test')
    expect(libreEmail(undefined, null)).toBe(null)
    expect(libreEmail({ reading: null, email: null }, without)).toBe(null)
  })

  it('useLatestGlucose gives only the reading; useLibreEmail reads the same query without the call every minute', () => {
    vi.mocked(useQuery).mockClear()
    vi.mocked(useQuery).mockReturnValue({
      data: { reading, email: EMAIL },
      error: null,
    } as never)
    useLatestGlucose()
    const select = vi.mocked(useQuery).mock.calls[0]?.[0].select
    expect(select?.({ reading, email: EMAIL })).toEqual(reading)

    expect(useLibreEmail()).toBe(EMAIL)
    const options = vi.mocked(useQuery).mock.calls[1]?.[0]
    expect(options).toMatchObject({
      queryKey: glucoseKeys.latest,
      queryFn: fetchLatestGlucose,
      refetchInterval: false,
      retry: false,
    })
  })
})
