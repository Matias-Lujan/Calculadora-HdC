import { useQuery } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { foodsKeys } from './foods.ts'
import {
  fetchReferenceFoods,
  findTableFoodCopy,
  referenceFoodSchema,
  referenceFoodsKey,
  useReferenceFoods,
} from './referenceFoods.ts'
import { REFERENCE_TABLES } from './referenceTables.ts'

// A fake Supabase client: each from() starts a chain that records its table
// and its calls, and resolves with the next result of a queue. A result can
// also be an Error, to make the chain reject.
const fake = vi.hoisted(() => {
  type Call = { method: string; args: unknown[] }
  type Result = { data: unknown; error: unknown } | Error
  const state = {
    chains: [] as { table: string; calls: Call[] }[],
    results: [] as Result[],
  }
  const supabase = {
    from: (table: string) => {
      const calls: Call[] = []
      state.chains.push({ table, calls })
      const result = state.results.shift() ?? { data: null, error: null }
      const b: Record<string, unknown> = {}
      for (const method of [
        'select',
        'eq',
        'is',
        'order',
        'limit',
        'maybeSingle',
      ]) {
        b[method] = (...args: unknown[]) => {
          calls.push({ method, args })
          return b
        }
      }
      b.then = (
        resolve: (value: unknown) => unknown,
        reject: (reason: unknown) => unknown,
      ) => (result instanceof Error ? reject(result) : resolve(result))
      return b
    },
  }
  return { state, supabase }
})

vi.mock('./supabase.ts', () => ({ supabase: fake.supabase }))

// Only the hook is replaced, to see what it gets.
vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQuery: vi.fn(),
}))

beforeEach(() => {
  fake.state.chains = []
  fake.state.results = []
})

const methods = (index: number) =>
  fake.state.chains[index]?.calls.map((call) => call.method)
const argsOf = (index: number, method: string) =>
  fake.state.chains[index]?.calls.find((call) => call.method === method)?.args

// Invented code and values.
const refRow = {
  reference_db: 'usda_fdc',
  reference_code: '900001',
  description_original: 'Invented banana, raw',
  name_es: 'Banana',
  state: 'as_eaten',
  carbs_per_100g: 20.229999999999997,
}

// The same code, in the table of France.
const ciqualRow = {
  ...refRow,
  reference_db: 'ciqual',
  description_original: 'Banane, inventée',
  carbs_per_100g: 19.7,
}

describe('fetchReferenceFoods', () => {
  const none = { data: [], error: null }

  it('reads each table in its own request, with its columns, and joins them', async () => {
    fake.state.results = [
      { data: [refRow], error: null },
      none,
      { data: [ciqualRow], error: null },
      none,
    ]
    await expect(fetchReferenceFoods()).resolves.toEqual([refRow, ciqualRow])
    expect(fake.state.chains.map((chain) => chain.table)).toEqual(
      REFERENCE_TABLES.map(() => 'reference_foods'),
    )
    for (const [index, db] of REFERENCE_TABLES.entries()) {
      expect(methods(index)).toEqual(['select', 'eq', 'eq'])
      expect(argsOf(index, 'select')).toEqual([
        'reference_db, reference_code, description_original, name_es, state, carbs_per_100g',
      ])
      const eqCalls = fake.state.chains[index]?.calls
        .filter((c) => c.method === 'eq')
        .map((c) => c.args)
      expect(eqCalls).toEqual([
        ['reference_db', db],
        ['state', 'as_eaten'],
      ])
    }
  })

  it('if one table fails, rejects', async () => {
    const error = { message: 'x', code: '500' }
    fake.state.results = [
      { data: [refRow], error: null },
      { data: null, error },
      none,
      none,
    ]
    await expect(fetchReferenceFoods()).rejects.toBe(error)
  })

  it('if one request rejects, rejects', async () => {
    const network = new Error('network')
    fake.state.results = [network, none, none, none]
    await expect(fetchReferenceFoods()).rejects.toBe(network)
  })

  it('keeps the binary noise of the HC exactly (tester)', async () => {
    fake.state.results = [
      {
        data: [{ ...refRow, carbs_per_100g: 11.459999999999999 }],
        error: null,
      },
      none,
      none,
      none,
    ]
    const [row] = await fetchReferenceFoods()
    expect(row?.carbs_per_100g).toBe(11.459999999999999)
    expect(row?.carbs_per_100g).not.toBe(11.46)
  })

  it('empty tables are an empty list', async () => {
    fake.state.results = [none, none, none, none]
    await expect(fetchReferenceFoods()).resolves.toEqual([])
  })

  it('a raw_cooked row (the query filters them out) throws', async () => {
    fake.state.results = [
      { data: [refRow, { ...refRow, state: 'raw_cooked' }], error: null },
      none,
      none,
      none,
    ]
    await expect(fetchReferenceFoods()).rejects.toThrow()
  })

  it('an invalid row throws', async () => {
    fake.state.results = [
      { data: [refRow, { ...refRow, carbs_per_100g: 'x' }], error: null },
      none,
      none,
      none,
    ]
    await expect(fetchReferenceFoods()).rejects.toThrow()
  })

  it('a Supabase error is thrown as is', async () => {
    const error = { message: 'JWT expired', code: 'PGRST301' }
    fake.state.results = [{ data: null, error }, none, none, none]
    await expect(fetchReferenceFoods()).rejects.toBe(error)
  })
})

describe('findTableFoodCopy', () => {
  const entry = { reference_db: 'ciqual', reference_code: '900001' } as const

  it('looks for the oldest active copy of that table and code', async () => {
    fake.state.results = [{ data: { id: 'copy' }, error: null }]
    await expect(findTableFoodCopy(entry)).resolves.toBe('copy')
    expect(fake.state.chains).toEqual([
      {
        table: 'foods',
        calls: [
          { method: 'select', args: ['id'] },
          { method: 'eq', args: ['source', 'reference'] },
          { method: 'eq', args: ['reference_db', 'ciqual'] },
          { method: 'eq', args: ['reference_code', '900001'] },
          { method: 'is', args: ['archived_at', null] },
          { method: 'order', args: ['created_at'] },
          { method: 'limit', args: [1] },
          { method: 'maybeSingle', args: [] },
        ],
      },
    ])
  })

  it('without a copy, null; a Supabase error is thrown', async () => {
    const error = { message: 'x', code: '500' }
    fake.state.results = [
      { data: null, error: null },
      { data: null, error },
    ]
    await expect(findTableFoodCopy(entry)).resolves.toBeNull()
    await expect(findTableFoodCopy(entry)).rejects.toBe(error)
  })
})

describe('referenceFoodSchema', () => {
  it('accepts a USDA row, with its values exact', () => {
    expect(referenceFoodSchema.parse(refRow)).toEqual(refRow)
  })

  it('accepts a Ciqual row', () => {
    const row = { ...refRow, reference_db: 'ciqual' }
    expect(referenceFoodSchema.parse(row)).toEqual(row)
  })

  it('accepts 0 g of HC', () => {
    expect(
      referenceFoodSchema.safeParse({ ...refRow, carbs_per_100g: 0 }).success,
    ).toBe(true)
  })

  it('drops unknown columns', () => {
    expect(referenceFoodSchema.parse({ ...refRow, id: 'x' })).toEqual(refRow)
  })

  it.each([
    ['an ARGENFOODS row', { reference_db: 'argenfoods' }],
    ['a raw_cooked row (it has no cooking factor)', { state: 'raw_cooked' }],
    ['an unknown state', { state: 'frozen' }],
    ['HC as text', { carbs_per_100g: '20.2' }],
    ['HC null', { carbs_per_100g: null }],
    ['HC NaN', { carbs_per_100g: Number.NaN }],
    ['no code', { reference_code: undefined }],
    ['no name', { name_es: null }],
  ])('rejects %s', (_, change) => {
    expect(
      referenceFoodSchema.safeParse({ ...refRow, ...change }).success,
    ).toBe(false)
  })
})

describe('useReferenceFoods', () => {
  it('reads every table once, never stale, without waiting for the settings', () => {
    vi.mocked(useQuery).mockClear()
    useReferenceFoods()
    expect(vi.mocked(useQuery).mock.calls[0]?.[0]).toEqual({
      queryKey: referenceFoodsKey,
      queryFn: fetchReferenceFoods,
      staleTime: Infinity,
    })
  })

  it('its key is outside the prefixes of the meals and the foods, so saving one does not read it again', () => {
    expect(referenceFoodsKey[0]).not.toBe('meals')
    expect(referenceFoodsKey[0]).not.toBe(foodsKeys.all[0])
  })
})
