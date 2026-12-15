import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GlucoseError, UnauthorizedError } from '../../lib/errors.ts'
import {
  MEALS_PAGE_SIZE,
  RECENT_MEALS_LIMIT,
  deleteEntry,
  fetchDayMealMarks,
  fetchDayWorkouts,
  fetchMealGlucose,
  fetchMealWorkouts,
  fetchMealMarksAround,
  fetchGlucoseDay,
  fetchLastBasal,
  fetchLatestGlucose,
  fetchEntry,
  fetchMealsPage,
  fetchRecentMeals,
  fetchReferenceFoods,
  saveEntry,
} from './api.ts'
import type {
  CreateEntryPayload,
  EntryToSave,
  NewMealItem,
  NewMealRecord,
  NewTableFood,
} from './types.ts'

// A fake Supabase client. Each from() starts a chain that records its table
// and its calls, and resolves with the next result of a queue (one per
// chain). rpc() is a chain too, named "rpc:<function>", with one "rpc" call.
// A result can also be an Error, to make the chain reject.
const fake = vi.hoisted(() => {
  type Call = { method: string; args: unknown[] }
  type Result = { data: unknown; error: unknown } | Error
  type Chain = { table: string; calls: Call[] }
  const state = {
    chains: [] as Chain[],
    results: [] as Result[],
    // Edge Functions: what each call got and what it answers.
    invokeCalls: [] as unknown[][],
    invokeResult: { data: null as unknown, error: null as unknown },
  }
  function builder(chain: Chain, result: Result): Record<string, unknown> {
    const b: Record<string, unknown> = {}
    for (const method of [
      'insert',
      'select',
      'single',
      'maybeSingle',
      'update',
      'eq',
      'is',
      'or',
      'gte',
      'gt',
      'lte',
      'lt',
      'order',
      'range',
      'limit',
      'neq',
      'in',
    ]) {
      b[method] = (...args: unknown[]) => {
        chain.calls.push({ method, args })
        return b
      }
    }
    b.then = (
      resolve: (value: unknown) => unknown,
      reject: (reason: unknown) => unknown,
    ) => (result instanceof Error ? reject(result) : resolve(result))
    return b
  }
  function start(chain: Chain): Record<string, unknown> {
    state.chains.push(chain)
    const result = state.results.shift() ?? { data: null, error: null }
    return builder(chain, result)
  }
  const supabase = {
    from: (table: string) => start({ table, calls: [] }),
    rpc: (fn: string, args: unknown) =>
      start({
        table: `rpc:${fn}`,
        calls: [{ method: 'rpc', args: [fn, args] }],
      }),
    functions: {
      invoke: (...args: unknown[]) => {
        state.invokeCalls.push(args)
        return Promise.resolve(state.invokeResult)
      },
    },
  }
  return { state, supabase }
})

vi.mock('../../lib/supabase.ts', () => ({ supabase: fake.supabase }))

// Invented data (the values of spec §8.3, two items).
const record: NewMealRecord = {
  meal: {
    eaten_at: '2026-11-14T16:05:00.000Z',
    carb_ratio_g_per_unit: 15,
    total_carbs_g: 99.24,
    calculated_dose_units: 6.616,
    applied_dose_units: 6.5,
    calc_version: '2',
  },
  items: [
    {
      food: { id: '00000000-0000-4000-8000-000000000002' },
      position: 0,
      food_name: 'Arroz de prueba',
      food_brand: null,
      food_source: 'manual',
      food_state: 'raw_cooked',
      quantity_mode: 'grams',
      units: null,
      unit_weight_g: null,
      grams: 250,
      carbs_per_100g: 78,
      cooking_factor: 2.6,
      effective_carbs_per_100g: 30,
      carbs_g: 75,
    },
    {
      food: { id: '00000000-0000-4000-8000-000000000001' },
      position: 1,
      food_name: 'Banana de prueba',
      food_brand: null,
      food_source: 'manual',
      food_state: 'as_eaten',
      quantity_mode: 'grams',
      units: null,
      unit_weight_g: null,
      grams: 120,
      carbs_per_100g: 20.2,
      cooking_factor: null,
      effective_carbs_per_100g: 20.2,
      carbs_g: 24.24,
    },
  ],
}

const MEAL_ID = '00000000-0000-4000-8000-0000000000aa'
const CLIENT_KEY = '00000000-0000-4000-8000-0000000000cc'

/** The payload items saveEntry sends for items of the catalog. */
function catalogRows(items: NewMealItem[]) {
  return items.map(({ food, ...row }) => {
    if (!('id' in food)) throw new Error('not a catalog item')
    return { ...row, food_id: food.id }
  })
}

function methods(index: number): string[] {
  return fake.state.chains[index]?.calls.map((c) => c.method) ?? []
}

function argsOf(index: number, method: string): unknown[] | undefined {
  return fake.state.chains[index]?.calls.find((c) => c.method === method)?.args
}

/** The first record of the create_entry call of chain `index`. */
function payloadOf(index: number): CreateEntryPayload['records'][number] {
  const args = argsOf(index, 'rpc')?.[1] as { payload: CreateEntryPayload }
  const [first] = args.payload.records
  if (first === undefined) throw new Error('no record')
  return first
}

beforeEach(() => {
  fake.state.chains = []
  fake.state.results = []
  fake.state.invokeCalls = []
  fake.state.invokeResult = { data: null, error: null }
})

// --- The history (spec §6.7, §14 #47) ---

function callsOf(index: number, method: string): unknown[][] {
  return (
    fake.state.chains[index]?.calls
      .filter((c) => c.method === method)
      .map((c) => c.args) ?? []
  )
}

/** A row of the list, as PostgREST returns it (with the filtering embed). */
function listRow(n: number): Record<string, unknown> {
  return {
    id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
    kind: 'counted',
    eaten_at: '2026-11-14T16:05:00+00:00',
    total_carbs_g: 30,
    calculated_dose_units: 2,
    applied_dose_units: 2,
    meal_items: [
      { position: 1, food_name: 'Pollo de prueba' },
      { position: 0, food_name: 'Arroz de prueba' },
    ],
  }
}

function listRows(count: number): Record<string, unknown>[] {
  return Array.from({ length: count }, (_, n) => listRow(n))
}

describe('fetchMealsPage', () => {
  it('builds the query: not deleted, with items, most recent first', async () => {
    fake.state.results = [{ data: [], error: null }]
    await fetchMealsPage(0)

    expect(fake.state.chains).toHaveLength(1)
    expect(fake.state.chains[0]?.table).toBe('meals')
    expect(methods(0)).toEqual([
      'select',
      'is',
      'or',
      'order',
      'order',
      'order',
      'range',
    ])
    const columns = argsOf(0, 'select')?.[0] as string
    expect(columns).toBe(
      'id, eaten_at, kind, insulin_type, notes, total_carbs_g, calculated_dose_units, applied_dose_units, meal_items(position, food_name)',
    )
    expect(argsOf(0, 'is')).toEqual(['deleted_at', null])
    // Every kind, but a counted meal only with items.
    expect(argsOf(0, 'or')).toEqual(['kind.neq.counted,meal_items.not.is.null'])
    expect(callsOf(0, 'order')).toEqual([
      ['eaten_at', { ascending: false }],
      ['created_at', { ascending: false }],
      // The records of an entry can share eaten_at and created_at.
      ['id', { ascending: false }],
    ])
  })

  it('asks for one row more than the page, from the offset', async () => {
    expect(MEALS_PAGE_SIZE).toBe(50)
    fake.state.results = [
      { data: [], error: null },
      { data: [], error: null },
    ]
    await fetchMealsPage(0)
    await fetchMealsPage(100)
    expect(argsOf(0, 'range')).toEqual([0, 50])
    expect(argsOf(1, 'range')).toEqual([100, 150])
  })

  it('51 rows: returns 50 and says there is more', async () => {
    fake.state.results = [{ data: listRows(51), error: null }]
    const page = await fetchMealsPage(0)
    expect(page.meals).toHaveLength(50)
    expect(page.meals[49]?.id).toBe(listRow(49).id)
    expect(page.hasMore).toBe(true)
  })

  it('50 rows: returns 50 and says there is no more', async () => {
    fake.state.results = [{ data: listRows(50), error: null }]
    const page = await fetchMealsPage(0)
    expect(page.meals).toHaveLength(50)
    expect(page.hasMore).toBe(false)
  })

  it('0 rows: an empty page', async () => {
    fake.state.results = [{ data: [], error: null }]
    await expect(fetchMealsPage(0)).resolves.toEqual({
      meals: [],
      hasMore: false,
    })
  })

  it('keeps the names of the foods, as the base returns them', async () => {
    fake.state.results = [{ data: [listRow(0)], error: null }]
    const page = await fetchMealsPage(0)
    expect(page.meals[0]).toMatchObject({
      meal_items: [
        { position: 1, food_name: 'Pollo de prueba' },
        { position: 0, food_name: 'Arroz de prueba' },
      ],
    })
  })

  it('drops unknown columns of the items', async () => {
    fake.state.results = [
      {
        data: [
          {
            ...listRow(0),
            meal_items: [{ position: 0, food_name: 'Arroz', id: 'x' }],
          },
        ],
        error: null,
      },
    ]
    const page = await fetchMealsPage(0)
    const first = page.meals[0]
    if (first?.kind !== 'counted') throw new Error('not counted')
    expect(first.meal_items).toEqual([{ position: 0, food_name: 'Arroz' }])
  })

  it.each([
    ['without items', []],
    ['without the embed', undefined],
    ['a name that is not text', [{ position: 0, food_name: null }]],
    ['without a name', [{ position: 0 }]],
    ['a position that is not a number', [{ position: '0', food_name: 'A' }]],
  ])('a meal %s throws', async (_, items) => {
    fake.state.results = [
      { data: [{ ...listRow(0), meal_items: items }], error: null },
    ]
    await expect(fetchMealsPage(0)).rejects.toThrow()
  })

  it('reads the three kinds, each with its columns', async () => {
    const insulin = {
      id: '00000000-0000-4000-8000-0000000000b1',
      kind: 'insulin_only',
      eaten_at: '2026-11-14T15:00:00+00:00',
      notes: null,
      total_carbs_g: null,
      calculated_dose_units: null,
      applied_dose_units: 4,
      insulin_type: 'rapid',
      meal_items: [],
    }
    const uncounted = {
      ...insulin,
      id: '00000000-0000-4000-8000-0000000000b2',
      kind: 'unknown_carbs',
      notes: 'Empanadas',
      applied_dose_units: null,
    }
    fake.state.results = [
      { data: [listRow(0), insulin, uncounted], error: null },
    ]
    const page = await fetchMealsPage(0)
    expect(page.meals.map((m) => m.kind)).toEqual([
      'counted',
      'insulin_only',
      'unknown_carbs',
    ])
    expect(page.meals[1]).toEqual({
      id: insulin.id,
      kind: 'insulin_only',
      eaten_at: insulin.eaten_at,
      applied_dose_units: 4,
      insulin_type: 'rapid',
    })
    expect(page.meals[2]).toEqual({
      id: uncounted.id,
      kind: 'unknown_carbs',
      eaten_at: uncounted.eaten_at,
      applied_dose_units: null,
      notes: 'Empanadas',
    })
  })

  it('data null throws', async () => {
    fake.state.results = [{ data: null, error: null }]
    await expect(fetchMealsPage(0)).rejects.toThrow()
  })

  it('an invalid row throws', async () => {
    fake.state.results = [
      { data: [{ ...listRow(0), total_carbs_g: '30' }], error: null },
    ]
    await expect(fetchMealsPage(0)).rejects.toThrow()
  })

  it('throws the Supabase error as is', async () => {
    const error = { message: 'JWT expired', code: 'PGRST301' }
    fake.state.results = [{ data: null, error }]
    await expect(fetchMealsPage(0)).rejects.toBe(error)
  })
})

const savedRow = {
  id: MEAL_ID,
  kind: 'counted',
  eaten_at: '2026-11-14T16:05:00.123+00:00',
  carb_ratio_g_per_unit: 15,
  total_carbs_g: 99.24,
  calculated_dose_units: 6.616,
  applied_dose_units: 6.5,
  meal_items: record.items.map((item) => ({
    position: item.position,
    food_id: 'id' in item.food ? item.food.id : '',
    food_name: item.food_name,
    food_brand: item.food_brand,
    food_state: item.food_state,
    quantity_mode: item.quantity_mode,
    units: item.units,
    unit_weight_g: item.unit_weight_g,
    grams: item.grams,
    carbs_per_100g: item.carbs_per_100g,
    cooking_factor: item.cooking_factor,
    effective_carbs_per_100g: item.effective_carbs_per_100g,
    carbs_g: item.carbs_g,
  })),
}

// Everything noted at the same time (UX-188): the meal and its insulins.
const rapidRow = {
  id: '00000000-0000-4000-8000-0000000000b1',
  kind: 'insulin_only',
  eaten_at: savedRow.eaten_at,
  insulin_type: 'rapid',
  applied_dose_units: 6,
}
const basalRow = {
  ...rapidRow,
  id: '00000000-0000-4000-8000-0000000000b2',
  insulin_type: 'basal',
  applied_dose_units: 18,
}
const found = { data: { eaten_at: savedRow.eaten_at }, error: null }

describe('fetchEntry', () => {
  it.each(['abc', '', '1', `${MEAL_ID}x`])(
    'an id that is not a UUID (%j) is null, without querying',
    async (id) => {
      await expect(fetchEntry(id)).resolves.toBeNull()
      expect(fake.state.chains).toHaveLength(0)
    },
  )

  it('reads the instant of that record, not deleted, then everything not deleted at that exact instant', async () => {
    fake.state.results = [found, { data: [savedRow], error: null }]
    await fetchEntry(MEAL_ID)

    expect(fake.state.chains).toHaveLength(2)
    expect(fake.state.chains[0]?.table).toBe('meals')
    expect(methods(0)).toEqual(['select', 'eq', 'is', 'maybeSingle'])
    expect(argsOf(0, 'select')).toEqual(['eaten_at'])
    expect(argsOf(0, 'eq')).toEqual(['id', MEAL_ID])
    expect(argsOf(0, 'is')).toEqual(['deleted_at', null])

    expect(fake.state.chains[1]?.table).toBe('meals')
    expect(methods(1)).toEqual([
      'select',
      'eq',
      'is',
      'or',
      'order',
      'order',
      'order',
      'order',
    ])
    const columns = argsOf(1, 'select')?.[0] as string
    expect(columns).toContain('carb_ratio_g_per_unit')
    expect(columns).toContain(
      'meal_items(position, food_id, food_name, food_brand, food_state, quantity_mode, units, unit_weight_g, grams, carbs_per_100g, cooking_factor, effective_carbs_per_100g, carbs_g)',
    )
    expect(columns).toContain('kind, insulin_type, notes')
    expect(columns).not.toContain('calc_version')
    expect(argsOf(1, 'eq')).toEqual(['eaten_at', savedRow.eaten_at])
    expect(argsOf(1, 'or')).toEqual(['kind.neq.counted,meal_items.not.is.null'])
    expect(argsOf(1, 'is')).toEqual(['deleted_at', null])
    // The meal first (no insulin_type), then rapid before basal.
    expect(callsOf(1, 'order')).toEqual([
      ['insulin_type', { ascending: false, nullsFirst: true }],
      ['created_at', { ascending: true }],
      ['id', { ascending: true }],
      ['position', { referencedTable: 'meal_items' }],
    ])
  })

  it('from the meal or from any insulin, the same records, and the one asked for', async () => {
    const rows = [savedRow, rapidRow, basalRow]
    fake.state.results = [found, { data: rows, error: null }]
    const fromMeal = await fetchEntry(MEAL_ID)
    expect(fromMeal?.records).toEqual(rows)
    expect(fromMeal?.record).toEqual(savedRow)

    fake.state.results = [found, { data: rows, error: null }]
    const fromBasal = await fetchEntry(basalRow.id)
    expect(fromBasal?.records).toEqual(rows)
    expect(fromBasal?.record).toEqual(basalRow)
  })

  it('an insulin alone is an entry of one record', async () => {
    fake.state.results = [found, { data: [rapidRow], error: null }]
    await expect(fetchEntry(rapidRow.id)).resolves.toEqual({
      record: rapidRow,
      records: [rapidRow],
    })
  })

  it('no row (deleted, another user’s) is null, without the second reading', async () => {
    fake.state.results = [{ data: null, error: null }]
    await expect(fetchEntry(MEAL_ID)).resolves.toBeNull()
    expect(fake.state.chains).toHaveLength(1)
  })

  it('the record missing from the second reading (deleted meanwhile, or a counted meal without items) is null', async () => {
    fake.state.results = [found, { data: [rapidRow], error: null }]
    await expect(fetchEntry(MEAL_ID)).resolves.toBeNull()
  })

  it('a counted meal with no items throws', async () => {
    fake.state.results = [
      found,
      { data: [{ ...savedRow, meal_items: [] }], error: null },
    ]
    await expect(fetchEntry(MEAL_ID)).rejects.toThrow()
  })

  it('an item with an unknown state, or an insulin with a dose of 0, throws', async () => {
    const [first] = savedRow.meal_items
    fake.state.results = [
      found,
      {
        data: [
          { ...savedRow, meal_items: [{ ...first, food_state: 'cooked' }] },
        ],
        error: null,
      },
    ]
    await expect(fetchEntry(MEAL_ID)).rejects.toThrow()
    fake.state.results = [
      found,
      { data: [{ ...rapidRow, applied_dose_units: 0 }], error: null },
    ]
    await expect(fetchEntry(rapidRow.id)).rejects.toThrow()
  })

  it('throws the Supabase error of either reading as is', async () => {
    const error = { message: 'x', code: '500' }
    fake.state.results = [{ data: null, error }]
    await expect(fetchEntry(MEAL_ID)).rejects.toBe(error)
    fake.state.results = [found, { data: null, error }]
    await expect(fetchEntry(MEAL_ID)).rejects.toBe(error)
  })
})

describe('fetchEntry: the id', () => {
  it.each([
    // Postgres reads a UUID in capitals as the same one.
    MEAL_ID.toUpperCase(),
  ])('%s is queried as is, and found among the records', async (id) => {
    fake.state.results = [found, { data: [savedRow], error: null }]
    await expect(fetchEntry(id)).resolves.toEqual({
      record: savedRow,
      records: [savedRow],
    })
    expect(argsOf(0, 'eq')).toEqual(['id', id])
  })

  it.each([
    // Not version 4: still a valid uuid for Postgres.
    '00000000-0000-0000-0000-000000000000',
    'ffffffff-ffff-ffff-ffff-ffffffffffff',
  ])('%s is queried as is', async (id) => {
    fake.state.results = [found, { data: [{ ...savedRow, id }], error: null }]
    await expect(fetchEntry(id)).resolves.toEqual({
      record: { ...savedRow, id },
      records: [{ ...savedRow, id }],
    })
    expect(argsOf(0, 'eq')).toEqual(['id', id])
  })

  it.each([
    ` ${MEAL_ID}`,
    `${MEAL_ID} `,
    `{${MEAL_ID}}`,
    MEAL_ID.replaceAll('-', ''),
    MEAL_ID.slice(0, -1),
    MEAL_ID.replace('a', 'g'),
    `${MEAL_ID}/`,
  ])('%j is null, without querying', async (id) => {
    await expect(fetchEntry(id)).resolves.toBeNull()
    expect(fake.state.chains).toHaveLength(0)
  })
})

describe('fetchMealsPage: bordes', () => {
  it('the second page asks for 50 to 100', async () => {
    fake.state.results = [{ data: [], error: null }]
    await fetchMealsPage(50)
    expect(argsOf(0, 'range')).toEqual([50, 100])
  })

  it('51 rows: the extra one is not returned', async () => {
    fake.state.results = [{ data: listRows(51), error: null }]
    const page = await fetchMealsPage(0)
    expect(page.meals.map((m) => m.id)).not.toContain(listRow(50).id)
    expect(page.meals.map((m) => m.id)).toEqual(
      listRows(50).map((row) => row.id),
    )
  })

  it('1 row: one meal and no more', async () => {
    fake.state.results = [{ data: [listRow(0)], error: null }]
    const page = await fetchMealsPage(0)
    expect(page.meals).toHaveLength(1)
    expect(page.hasMore).toBe(false)
  })

  it('49 rows: no more', async () => {
    fake.state.results = [{ data: listRows(49), error: null }]
    const page = await fetchMealsPage(0)
    expect(page.meals).toHaveLength(49)
    expect(page.hasMore).toBe(false)
  })

  it('keeps the order the base returns', async () => {
    const rows = [listRow(2), listRow(0), listRow(1)]
    fake.state.results = [{ data: rows, error: null }]
    const page = await fetchMealsPage(0)
    expect(page.meals.map((m) => m.id)).toEqual(rows.map((row) => row.id))
  })

  it('a rejected request rejects', async () => {
    const network = new Error('network')
    fake.state.results = [network]
    await expect(fetchMealsPage(0)).rejects.toBe(network)
  })
})

describe('deleteEntry', () => {
  const ids = [MEAL_ID, rapidRow.id, basalRow.id]
  const updated = { data: ids.map((id) => ({ id })), error: null }

  it('updates only deleted_at, with the current date, of every record, in a single request', async () => {
    fake.state.results = [updated]
    const before = Date.now()
    await expect(deleteEntry(ids)).resolves.toBeUndefined()
    const after = Date.now()

    expect(fake.state.chains).toHaveLength(1)
    expect(fake.state.chains[0]?.table).toBe('meals')
    expect(methods(0)).toEqual(['update', 'in', 'select'])
    const payload = argsOf(0, 'update')?.[0] as Record<string, unknown>
    expect(Object.keys(payload)).toEqual(['deleted_at'])
    const sent = Date.parse(payload.deleted_at as string)
    expect(sent).toBeGreaterThanOrEqual(before)
    expect(sent).toBeLessThanOrEqual(after)
    expect(argsOf(0, 'in')).toEqual(['id', ids])
    expect(argsOf(0, 'select')).toEqual(['id'])
  })

  it('one record alone', async () => {
    fake.state.results = [{ data: [{ id: MEAL_ID }], error: null }]
    await expect(deleteEntry([MEAL_ID])).resolves.toBeUndefined()
    expect(argsOf(0, 'in')).toEqual(['id', [MEAL_ID]])
  })

  it('no records: nothing is sent', async () => {
    await expect(deleteEntry([])).resolves.toBeUndefined()
    expect(fake.state.chains).toHaveLength(0)
  })

  it('is not filtered by deleted_at (deleting again overwrites the date)', async () => {
    fake.state.results = [updated]
    await deleteEntry(ids)
    expect(methods(0)).not.toContain('is')
  })

  it('fewer rows updated than records (another user’s, or gone) throws', async () => {
    fake.state.results = [{ data: [{ id: MEAL_ID }], error: null }]
    await expect(deleteEntry(ids)).rejects.toThrow()
    fake.state.results = [{ data: [], error: null }]
    await expect(deleteEntry([MEAL_ID])).rejects.toThrow()
  })

  it('throws the Supabase error as is', async () => {
    const error = { message: 'x', code: '42501' }
    fake.state.results = [{ data: null, error }]
    await expect(deleteEntry(ids)).rejects.toBe(error)
  })

  it('a rejected request rejects', async () => {
    const network = new Error('network')
    fake.state.results = [network]
    await expect(deleteEntry(ids)).rejects.toBe(network)
  })
})

// --- Reference table (spec §6.2, §14 #51) ---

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
  it('reads each table in its own request, with its columns, and joins them', async () => {
    fake.state.results = [
      { data: [refRow], error: null },
      { data: [ciqualRow], error: null },
    ]
    await expect(fetchReferenceFoods(['usda_fdc', 'ciqual'])).resolves.toEqual([
      refRow,
      ciqualRow,
    ])
    expect(fake.state.chains.map((chain) => chain.table)).toEqual([
      'reference_foods',
      'reference_foods',
    ])
    for (const [index, db] of ['usda_fdc', 'ciqual'].entries()) {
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
    ]
    await expect(fetchReferenceFoods(['usda_fdc', 'ciqual'])).rejects.toBe(
      error,
    )
  })

  it('if one request rejects, rejects', async () => {
    const network = new Error('network')
    fake.state.results = [network, { data: [ciqualRow], error: null }]
    await expect(fetchReferenceFoods(['usda_fdc', 'ciqual'])).rejects.toBe(
      network,
    )
  })

  it('keeps the binary noise of the HC exactly (tester)', async () => {
    fake.state.results = [
      {
        data: [{ ...refRow, carbs_per_100g: 11.459999999999999 }],
        error: null,
      },
      { data: [], error: null },
    ]
    const [row] = await fetchReferenceFoods(['usda_fdc', 'ciqual'])
    expect(row?.carbs_per_100g).toBe(11.459999999999999)
    expect(row?.carbs_per_100g).not.toBe(11.46)
  })

  it('empty tables are an empty list', async () => {
    fake.state.results = [
      { data: [], error: null },
      { data: [], error: null },
    ]
    await expect(fetchReferenceFoods(['usda_fdc', 'ciqual'])).resolves.toEqual(
      [],
    )
  })

  it('a raw_cooked row (the query filters them out) throws', async () => {
    fake.state.results = [
      { data: [refRow, { ...refRow, state: 'raw_cooked' }], error: null },
      { data: [], error: null },
    ]
    await expect(fetchReferenceFoods(['usda_fdc', 'ciqual'])).rejects.toThrow()
  })

  it('an invalid row throws', async () => {
    fake.state.results = [
      { data: [refRow, { ...refRow, carbs_per_100g: 'x' }], error: null },
      { data: [], error: null },
    ]
    await expect(fetchReferenceFoods(['usda_fdc', 'ciqual'])).rejects.toThrow()
  })

  it('a Supabase error is thrown as is', async () => {
    const error = { message: 'JWT expired', code: 'PGRST301' }
    fake.state.results = [
      { data: null, error },
      { data: [], error: null },
    ]
    await expect(fetchReferenceFoods(['usda_fdc', 'ciqual'])).rejects.toBe(
      error,
    )
  })

  it('asks only for the tables it gets (M28): one request each', async () => {
    const cofidRow = { ...ciqualRow, reference_db: 'cofid' }
    fake.state.results = [
      { data: [refRow], error: null },
      { data: [cofidRow], error: null },
    ]
    await expect(fetchReferenceFoods(['usda_fdc', 'cofid'])).resolves.toEqual([
      refRow,
      cofidRow,
    ])
    expect(fake.state.chains).toHaveLength(2)
    expect(argsOf(0, 'eq')).toEqual(['reference_db', 'usda_fdc'])
    expect(argsOf(1, 'eq')).toEqual(['reference_db', 'cofid'])
  })

  it('with no tables on, asks nothing and gives an empty list', async () => {
    await expect(fetchReferenceFoods([])).resolves.toEqual([])
    expect(fake.state.chains).toHaveLength(0)
  })
})

describe('saveEntry with foods of the reference table', () => {
  // One counted meal saved with saveEntry: the id it gets.
  async function createMeal(
    meal: NewMealRecord,
    clientKey: string,
  ): Promise<string | undefined> {
    const { eaten_at: eatenAt, applied_dose_units: _dose, ...calc } = meal.meal
    const saved = await saveEntry({
      records: [{ meal: calc, items: meal.items }],
      eatenAt,
      replaces: [],
      clientKey,
    })
    return saved.ids[0]
  }

  const COPY_ID = '00000000-0000-4000-8000-0000000000c1'
  const NEW_COPY_ID = '00000000-0000-4000-8000-0000000000c2'
  const CATALOG_ID = '00000000-0000-4000-8000-000000000002'

  const copy: NewTableFood = {
    name: 'Banana',
    brand: null,
    source: 'reference',
    state: 'as_eaten',
    carbs_per_100g: 20.229999999999997,
    reference_db: 'usda_fdc',
    reference_code: '900001',
    reference_description: 'Invented banana, raw',
  }

  const catalogItem: NewMealItem = {
    food: { id: CATALOG_ID },
    position: 0,
    food_name: 'Arroz de prueba',
    food_brand: null,
    food_source: 'manual',
    food_state: 'raw_cooked',
    quantity_mode: 'grams',
    units: null,
    unit_weight_g: null,
    grams: 250,
    carbs_per_100g: 78,
    cooking_factor: 2.6,
    effective_carbs_per_100g: 30,
    carbs_g: 75,
  }

  function tableItem(position: number, grams = 120): NewMealItem {
    return {
      ...catalogItem,
      food: { copy },
      position,
      food_name: 'Banana',
      food_source: 'reference',
      food_state: 'as_eaten',
      grams,
      carbs_per_100g: copy.carbs_per_100g,
      cooking_factor: null,
      effective_carbs_per_100g: copy.carbs_per_100g,
      carbs_g: (grams * copy.carbs_per_100g) / 100,
    }
  }

  const withItems = (items: NewMealItem[]): NewMealRecord => ({
    meal: record.meal,
    items,
  })

  const tables = () => fake.state.chains.map((chain) => chain.table)

  it('finds the existing copy: one select, no insert in foods', async () => {
    fake.state.results = [
      { data: { id: COPY_ID }, error: null },
      { data: [MEAL_ID], error: null },
    ]
    await expect(
      createMeal(withItems([tableItem(0)]), CLIENT_KEY),
    ).resolves.toBe(MEAL_ID)

    expect(tables()).toEqual(['foods', 'rpc:create_entry'])
    expect(methods(0)).toEqual([
      'select',
      'eq',
      'eq',
      'eq',
      'is',
      'order',
      'limit',
      'maybeSingle',
    ])
    expect(argsOf(0, 'select')).toEqual(['id'])
    const eqs = fake.state.chains[0]?.calls
      .filter((c) => c.method === 'eq')
      .map((c) => c.args)
    expect(eqs).toEqual([
      ['source', 'reference'],
      ['reference_db', 'usda_fdc'],
      ['reference_code', '900001'],
    ])
    expect(argsOf(0, 'is')).toEqual(['archived_at', null])
    expect(argsOf(0, 'order')).toEqual(['created_at'])
    expect(argsOf(0, 'limit')).toEqual([1])

    const rows = payloadOf(1).items
    expect(rows).toHaveLength(1)
    expect(rows[0]?.food_id).toBe(COPY_ID)
    expect(Object.keys(rows[0] ?? {})).not.toContain('meal_id')
    expect(Object.keys(rows[0] ?? {})).not.toContain('food')
  })

  it('without a copy, inserts it (without user_id) and uses the new id', async () => {
    fake.state.results = [
      { data: null, error: null },
      { data: { id: NEW_COPY_ID }, error: null },
      { data: [MEAL_ID], error: null },
    ]
    await expect(
      createMeal(withItems([tableItem(0)]), CLIENT_KEY),
    ).resolves.toBe(MEAL_ID)

    expect(tables()).toEqual(['foods', 'foods', 'rpc:create_entry'])
    expect(methods(1)).toEqual(['insert', 'select', 'single'])
    const inserted = argsOf(1, 'insert')?.[0] as Record<string, unknown>
    expect(inserted).toEqual(copy)
    expect(Object.keys(inserted)).not.toContain('user_id')
    expect(argsOf(1, 'select')).toEqual(['id'])

    const rows = payloadOf(2).items
    expect(rows[0]?.food_id).toBe(NEW_COPY_ID)
  })

  it('the same entry twice is resolved once', async () => {
    fake.state.results = [
      { data: { id: COPY_ID }, error: null },
      { data: [MEAL_ID], error: null },
    ]
    await createMeal(
      withItems([tableItem(0, 120), tableItem(1, 80)]),
      CLIENT_KEY,
    )
    expect(tables()).toEqual(['foods', 'rpc:create_entry'])
    const rows = payloadOf(1).items
    expect(rows.map((r) => r.food_id)).toEqual([COPY_ID, COPY_ID])
    expect(rows.map((r) => r.grams)).toEqual([120, 80])
  })

  const ciqualCopy: NewTableFood = {
    ...copy,
    reference_db: 'ciqual',
    reference_description: 'Banane, inventée',
    carbs_per_100g: 19.7,
  }
  const ciqualItem = (position: number, grams = 100): NewMealItem => ({
    ...tableItem(position, grams),
    food: { copy: ciqualCopy },
  })
  const CIQUAL_COPY_ID = '00000000-0000-4000-8000-0000000000c3'

  it('the same code in two tables: one lookup each, each item its copy', async () => {
    fake.state.results = [
      { data: { id: COPY_ID }, error: null },
      { data: null, error: null },
      { data: { id: CIQUAL_COPY_ID }, error: null },
      { data: [MEAL_ID], error: null },
    ]
    await createMeal(withItems([tableItem(0), ciqualItem(1)]), CLIENT_KEY)
    expect(tables()).toEqual(['foods', 'foods', 'foods', 'rpc:create_entry'])
    const dbOf = (index: number) =>
      fake.state.chains[index]?.calls
        .filter((c) => c.method === 'eq')
        .map((c) => c.args)
    expect(dbOf(0)).toContainEqual(['reference_db', 'usda_fdc'])
    expect(dbOf(1)).toContainEqual(['reference_db', 'ciqual'])
    expect(argsOf(2, 'insert')).toEqual([ciqualCopy])
    expect(payloadOf(3).items.map((r) => r.food_id)).toEqual([
      COPY_ID,
      CIQUAL_COPY_ID,
    ])
  })

  it('the same Ciqual entry twice is resolved once', async () => {
    fake.state.results = [
      { data: { id: CIQUAL_COPY_ID }, error: null },
      { data: [MEAL_ID], error: null },
    ]
    await createMeal(withItems([ciqualItem(0), ciqualItem(1, 50)]), CLIENT_KEY)
    expect(tables()).toEqual(['foods', 'rpc:create_entry'])
    expect(payloadOf(1).items.map((r) => r.food_id)).toEqual([
      CIQUAL_COPY_ID,
      CIQUAL_COPY_ID,
    ])
  })

  it('a mixed meal: each item gets its food, in order', async () => {
    const otherCopy: NewTableFood = {
      ...copy,
      name: 'Arroz blanco hervido',
      reference_code: '900002',
    }
    const rice: NewMealItem = { ...tableItem(2), food: { copy: otherCopy } }
    fake.state.results = [
      { data: { id: COPY_ID }, error: null },
      { data: null, error: null },
      { data: { id: NEW_COPY_ID }, error: null },
      { data: [MEAL_ID], error: null },
    ]
    await createMeal(
      withItems([tableItem(0), { ...catalogItem, position: 1 }, rice]),
      CLIENT_KEY,
    )
    expect(tables()).toEqual(['foods', 'foods', 'foods', 'rpc:create_entry'])
    expect(fake.state.chains[1]?.calls).toContainEqual({
      method: 'eq',
      args: ['reference_code', '900002'],
    })
    expect(argsOf(2, 'insert')?.[0]).toEqual(otherCopy)
    const rows = payloadOf(3).items
    expect(rows.map((r) => r.food_id)).toEqual([
      COPY_ID,
      CATALOG_ID,
      NEW_COPY_ID,
    ])
  })

  it('a meal only of catalog foods never touches foods', async () => {
    fake.state.results = [{ data: [MEAL_ID], error: null }]
    await createMeal(withItems([catalogItem]), CLIENT_KEY)
    expect(tables()).toEqual(['rpc:create_entry'])
  })

  it('if looking for the copy fails, throws and does not insert the meal', async () => {
    const error = { message: 'x', code: '500' }
    fake.state.results = [{ data: null, error }]
    await expect(
      createMeal(withItems([tableItem(0)]), CLIENT_KEY),
    ).rejects.toBe(error)
    expect(tables()).toEqual(['foods'])
  })

  it('if looking for the copy rejects, throws and does not insert the meal', async () => {
    const network = new Error('network')
    fake.state.results = [network]
    await expect(
      createMeal(withItems([tableItem(0)]), CLIENT_KEY),
    ).rejects.toBe(network)
    expect(tables()).toEqual(['foods'])
  })

  it('if inserting the copy fails, throws and does not insert the meal', async () => {
    const error = { message: 'x', code: '23514' }
    fake.state.results = [
      { data: null, error: null },
      { data: null, error },
    ]
    await expect(
      createMeal(withItems([tableItem(0)]), CLIENT_KEY),
    ).rejects.toBe(error)
    expect(tables()).toEqual(['foods', 'foods'])
  })

  it('if the second copy fails, the first stays and the meal is not inserted', async () => {
    const error = new Error('network')
    const rice: NewMealItem = {
      ...tableItem(1),
      food: { copy: { ...copy, reference_code: '900002' } },
    }
    fake.state.results = [
      { data: null, error: null },
      { data: { id: NEW_COPY_ID }, error: null },
      error,
    ]
    await expect(
      createMeal(withItems([tableItem(0), rice]), CLIENT_KEY),
    ).rejects.toBe(error)
    expect(tables()).toEqual(['foods', 'foods', 'foods'])
    // Nothing is undone in foods.
    const all = fake.state.chains.flatMap((c) => c.calls.map((x) => x.method))
    expect(all).not.toContain('update')
  })

  it('a copy found or inserted without an id throws, without the meal', async () => {
    fake.state.results = [{ data: { other: 1 }, error: null }]
    await expect(
      createMeal(withItems([tableItem(0)]), CLIENT_KEY),
    ).rejects.toThrow()
    expect(tables()).toEqual(['foods'])

    fake.state.chains = []
    fake.state.results = [
      { data: null, error: null },
      { data: null, error: null },
    ]
    await expect(
      createMeal(withItems([tableItem(0)]), CLIENT_KEY),
    ).rejects.toThrow()
    expect(tables()).toEqual(['foods', 'foods'])
  })

  it('does not modify the record', async () => {
    fake.state.results = [
      { data: { id: COPY_ID }, error: null },
      { data: [MEAL_ID], error: null },
    ]
    const twice = withItems([tableItem(0), tableItem(1)])
    const before = structuredClone(twice)
    await createMeal(twice, CLIENT_KEY)
    expect(twice).toEqual(before)
  })

  it('three items with two codes: resolved in order, once per code (tester)', async () => {
    const rice: NewMealItem = {
      ...tableItem(1),
      food: { copy: { ...copy, name: 'Arroz', reference_code: '900002' } },
    }
    fake.state.results = [
      { data: { id: COPY_ID }, error: null },
      { data: { id: NEW_COPY_ID }, error: null },
      { data: [MEAL_ID], error: null },
    ]
    await createMeal(
      withItems([tableItem(0), rice, tableItem(2, 50)]),
      CLIENT_KEY,
    )
    expect(tables()).toEqual(['foods', 'foods', 'rpc:create_entry'])
    const codeOf = (i: number) =>
      fake.state.chains[i]?.calls.find(
        (c) => c.method === 'eq' && c.args[0] === 'reference_code',
      )?.args[1]
    expect([codeOf(0), codeOf(1)]).toEqual(['900001', '900002'])
    const rows = payloadOf(2).items
    expect(rows.map((r) => r.food_id)).toEqual([COPY_ID, NEW_COPY_ID, COPY_ID])
    expect(rows.map((r) => r.position)).toEqual([0, 1, 2])
  })

  it('a table item and a catalog item that is its copy: one lookup, both rows (tester)', async () => {
    const copyItem: NewMealItem = {
      ...tableItem(1, 60),
      food: { id: COPY_ID },
      // The catalog copy was edited: other HC.
      carbs_per_100g: 25,
      effective_carbs_per_100g: 25,
      carbs_g: 15,
    }
    fake.state.results = [
      { data: { id: COPY_ID }, error: null },
      { data: [MEAL_ID], error: null },
    ]
    await createMeal(withItems([tableItem(0), copyItem]), CLIENT_KEY)
    expect(tables()).toEqual(['foods', 'rpc:create_entry'])
    const rows = payloadOf(1).items
    expect(rows.map((r) => r.food_id)).toEqual([COPY_ID, COPY_ID])
    expect(rows.map((r) => r.carbs_per_100g)).toEqual([copy.carbs_per_100g, 25])
  })

  it('the saved row keeps the values shown, whatever the copy found has (tester)', async () => {
    fake.state.results = [
      { data: { id: COPY_ID }, error: null },
      { data: [MEAL_ID], error: null },
    ]
    const item = tableItem(0, 133)
    await createMeal(withItems([item]), CLIENT_KEY)
    // The lookup only asks for the id: nothing of the copy enters the row.
    expect(argsOf(0, 'select')).toEqual(['id'])
    const rows = payloadOf(1).items
    const { food: _food, ...expected } = item
    expect(rows).toEqual([{ ...expected, food_id: COPY_ID }])
    expect(rows[0]?.food_source).toBe('reference')
  })

  it('the meal is saved only after every copy is resolved (tester)', async () => {
    const rice: NewMealItem = {
      ...tableItem(1),
      food: { copy: { ...copy, reference_code: '900002' } },
    }
    fake.state.results = [
      { data: null, error: null },
      { data: { id: NEW_COPY_ID }, error: null },
      { data: null, error: null },
      { data: { id: COPY_ID }, error: null },
      { data: [MEAL_ID], error: null },
    ]
    await createMeal(withItems([tableItem(0), rice]), CLIENT_KEY)
    expect(tables()).toEqual([
      'foods',
      'foods',
      'foods',
      'foods',
      'rpc:create_entry',
    ])
  })
})

// --- The shortcuts of Inicio and "Editar" (spec §6.6, §6.7) ---

describe('fetchRecentMeals', () => {
  const recentRow = {
    id: MEAL_ID,
    eaten_at: '2026-11-14T16:05:00+00:00',
    total_carbs_g: 99.24,
    meal_items: [
      {
        position: 0,
        food_id: '00000000-0000-4000-8000-000000000001',
        food_name: 'Arroz de prueba',
        quantity_mode: 'grams',
        units: null,
        grams: 250,
      },
    ],
  }

  it('reads the last 30 meals as the history lists them, with what repeating needs', async () => {
    fake.state.results = [{ data: [recentRow], error: null }]
    await expect(fetchRecentMeals()).resolves.toEqual([recentRow])

    expect(RECENT_MEALS_LIMIT).toBe(30)
    expect(fake.state.chains[0]?.table).toBe('meals')
    expect(methods(0)).toEqual(['select', 'is', 'order', 'order', 'limit'])
    expect(argsOf(0, 'select')).toEqual([
      'id, eaten_at, total_carbs_g, meal_items!inner(position, food_id, food_name, quantity_mode, units, grams)',
    ])
    expect(argsOf(0, 'is')).toEqual(['deleted_at', null])
    expect(callsOf(0, 'order')).toEqual([
      ['eaten_at', { ascending: false }],
      ['created_at', { ascending: false }],
    ])
    expect(argsOf(0, 'limit')).toEqual([RECENT_MEALS_LIMIT])
  })

  it('an invalid row throws', async () => {
    fake.state.results = [
      { data: [{ ...recentRow, meal_items: [] }], error: null },
    ]
    await expect(fetchRecentMeals()).rejects.toThrow()
  })

  it('throws the Supabase error as is', async () => {
    const error = { message: 'JWT expired', code: 'PGRST301' }
    fake.state.results = [{ data: null, error }]
    await expect(fetchRecentMeals()).rejects.toBe(error)
  })
})

describe('fetchLastBasal', () => {
  const row = { eaten_at: '2026-12-02T01:00:00+00:00', applied_dose_units: 18 }

  it('reads the most recent basal insulin alone, not deleted', async () => {
    fake.state.results = [{ data: row, error: null }]
    await expect(fetchLastBasal()).resolves.toEqual(row)

    expect(fake.state.chains[0]?.table).toBe('meals')
    expect(methods(0)).toEqual([
      'select',
      'eq',
      'eq',
      'is',
      'order',
      'order',
      'limit',
      'maybeSingle',
    ])
    expect(argsOf(0, 'select')).toEqual(['eaten_at, applied_dose_units'])
    expect(callsOf(0, 'eq')).toEqual([
      ['kind', 'insulin_only'],
      ['insulin_type', 'basal'],
    ])
    expect(argsOf(0, 'is')).toEqual(['deleted_at', null])
    expect(callsOf(0, 'order')).toEqual([
      ['eaten_at', { ascending: false }],
      ['created_at', { ascending: false }],
    ])
    expect(argsOf(0, 'limit')).toEqual([1])
  })

  it('none saved: null', async () => {
    fake.state.results = [{ data: null, error: null }]
    await expect(fetchLastBasal()).resolves.toBeNull()
  })

  it('drops the columns it does not use', async () => {
    fake.state.results = [{ data: { ...row, id: MEAL_ID }, error: null }]
    await expect(fetchLastBasal()).resolves.toEqual(row)
  })

  it.each([
    ['without units', { ...row, applied_dose_units: null }],
    ['with 0 units', { ...row, applied_dose_units: 0 }],
    ['with a date that is not one', { ...row, eaten_at: 'ayer' }],
  ])('a row %s throws', async (_, data) => {
    fake.state.results = [{ data, error: null }]
    await expect(fetchLastBasal()).rejects.toThrow()
  })

  it('throws the Supabase error as is', async () => {
    const error = { message: 'JWT expired', code: 'PGRST301' }
    fake.state.results = [{ data: null, error }]
    await expect(fetchLastBasal()).rejects.toBe(error)
  })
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
    await expect(fetchLatestGlucose()).resolves.toEqual(reading)
    expect(fake.state.invokeCalls).toEqual([
      ['glucose-latest', { timeout: 45_000 }],
    ])
  })

  it('a sensor without a reading gives null', async () => {
    fake.state.invokeResult = { data: { ok: true, reading: null }, error: null }
    await expect(fetchLatestGlucose()).resolves.toBeNull()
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

// The 24-hour chart (spec §6.10). Invented readings and times.
describe('the reads of the 24-hour chart', () => {
  const NOW = '2026-11-27T15:20:00.000Z'
  const DAY_START = '2026-11-26T15:20:00.000Z'

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(NOW))
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  describe('fetchGlucoseDay', () => {
    const rows = [
      { measured_at: '2026-11-27T14:45:00+00:00', mgdl: 112 },
      { measured_at: '2026-11-27T15:00:00+00:00', mgdl: 118 },
    ]

    it('reads the readings of the last 24 hours, oldest first', async () => {
      fake.state.results = [{ data: rows, error: null }]
      await expect(fetchGlucoseDay()).resolves.toEqual(rows)
      expect(fake.state.chains[0]?.table).toBe('glucose_readings')
      expect(methods(0)).toEqual(['select', 'gte', 'order'])
      expect(argsOf(0, 'select')).toEqual(['measured_at, mgdl'])
      expect(argsOf(0, 'gte')).toEqual(['measured_at', DAY_START])
      expect(argsOf(0, 'order')).toEqual(['measured_at', { ascending: true }])
    })

    it('an invalid row throws', async () => {
      fake.state.results = [
        { data: [{ measured_at: 'yesterday', mgdl: 112 }], error: null },
      ]
      await expect(fetchGlucoseDay()).rejects.toThrow()
      fake.state.results = [
        { data: [{ measured_at: rows[0]?.measured_at }], error: null },
      ]
      await expect(fetchGlucoseDay()).rejects.toThrow()
    })

    it('throws the Supabase error as is', async () => {
      const error = { message: 'JWT expired', code: 'PGRST301' }
      fake.state.results = [{ data: null, error }]
      await expect(fetchGlucoseDay()).rejects.toBe(error)
    })
  })

  describe('fetchDayWorkouts', () => {
    const row = {
      external_id: 'w1',
      activity_type: 'running',
      started_at: '2026-11-26T14:00:00+00:00',
      ended_at: '2026-11-26T16:00:00+00:00',
      active_kcal: 320.5,
      details: { distance_km: 5 },
    }

    it('reads the workouts that end after the start of the 24 hours', async () => {
      fake.state.results = [
        {
          data: [row, { ...row, external_id: 'w2', active_kcal: null }],
          error: null,
        },
      ]
      await expect(fetchDayWorkouts()).resolves.toEqual([
        row,
        { ...row, external_id: 'w2', active_kcal: null },
      ])
      expect(fake.state.chains[0]?.table).toBe('workouts')
      expect(methods(0)).toEqual(['select', 'gt', 'order'])
      expect(argsOf(0, 'select')).toEqual([
        'external_id, activity_type, started_at, ended_at, active_kcal, details',
      ])
      // One that started before the 24 hours and ended inside them goes too.
      expect(argsOf(0, 'gt')).toEqual(['ended_at', DAY_START])
      expect(argsOf(0, 'order')).toEqual(['started_at', { ascending: true }])
    })

    it('an invalid row throws', async () => {
      for (const bad of [
        { ...row, started_at: null },
        { ...row, ended_at: 'ayer' },
        { ...row, active_kcal: '300' },
        { ...row, activity_type: undefined },
        { ...row, details: [] },
      ]) {
        fake.state.results = [{ data: [bad], error: null }]
        await expect(fetchDayWorkouts(), JSON.stringify(bad)).rejects.toThrow()
      }
    })

    it('throws the Supabase error as is', async () => {
      const error = { message: 'JWT expired', code: 'PGRST301' }
      fake.state.results = [{ data: null, error }]
      await expect(fetchDayWorkouts()).rejects.toBe(error)
    })
  })

  describe('fetchDayMealMarks', () => {
    // As PostgREST answers: every row with the columns of every kind.
    const rows = [
      {
        id: 'm1',
        eaten_at: '2026-11-27T12:00:00+00:00',
        kind: 'counted',
        notes: null,
        applied_dose_units: 3,
        meal_items: [{ position: 0, food_name: 'Arroz de prueba' }],
      },
      {
        id: 'm2',
        eaten_at: '2026-11-27T13:00:00+00:00',
        kind: 'insulin_only',
        insulin_type: 'basal',
        notes: null,
        applied_dose_units: 4,
        meal_items: [],
      },
      {
        id: 'm3',
        eaten_at: '2026-11-27T14:00:00+00:00',
        kind: 'unknown_carbs',
        notes: 'Empanadas de prueba',
        applied_dose_units: null,
        meal_items: [],
      },
      {
        id: 'm4',
        eaten_at: '2026-11-27T15:05:00+00:00',
        kind: 'counted',
        notes: null,
        applied_dose_units: 5,
        meal_items: [
          { position: 1, food_name: 'Puré de prueba' },
          { position: 0, food_name: 'Milanesa de prueba' },
        ],
      },
    ]

    it('reads the records of every kind of the last 24 hours, without deleted ones', async () => {
      fake.state.results = [{ data: rows, error: null }]
      await expect(fetchDayMealMarks()).resolves.toEqual([
        {
          id: 'm1',
          eaten_at: rows[0]?.eaten_at,
          kind: 'counted',
          meal_items: rows[0]?.meal_items,
        },
        {
          id: 'm2',
          eaten_at: rows[1]?.eaten_at,
          kind: 'insulin_only',
          applied_dose_units: 4,
          insulin_type: 'basal',
        },
        {
          id: 'm3',
          eaten_at: rows[2]?.eaten_at,
          kind: 'unknown_carbs',
          notes: 'Empanadas de prueba',
        },
        {
          id: 'm4',
          eaten_at: rows[3]?.eaten_at,
          kind: 'counted',
          meal_items: rows[3]?.meal_items,
        },
      ])
      expect(fake.state.chains[0]?.table).toBe('meals')
      expect(methods(0)).toEqual(['select', 'is', 'gte', 'order'])
      // The time, the id and what names it: never carbs (#102).
      expect(argsOf(0, 'select')).toEqual([
        'id, eaten_at, kind, insulin_type, notes, applied_dose_units, meal_items(position, food_name)',
      ])
      expect(argsOf(0, 'is')).toEqual(['deleted_at', null])
      expect(argsOf(0, 'gte')).toEqual(['eaten_at', DAY_START])
      expect(argsOf(0, 'order')).toEqual(['eaten_at', { ascending: true }])
    })

    it('drops a counted meal without items', async () => {
      fake.state.results = [
        { data: [{ ...rows[0], meal_items: [] }, rows[1]], error: null },
      ]
      await expect(fetchDayMealMarks()).resolves.toEqual([
        {
          id: 'm2',
          eaten_at: rows[1]?.eaten_at,
          kind: 'insulin_only',
          applied_dose_units: 4,
          insulin_type: 'basal',
        },
      ])
    })

    it('an invalid row throws', async () => {
      for (const row of [
        { eaten_at: null },
        { ...rows[0], kind: 'other' },
        { ...rows[0], kind: undefined },
        { ...rows[1], applied_dose_units: null },
        { ...rows[1], applied_dose_units: 0 },
        { ...rows[2], notes: 3 },
      ]) {
        fake.state.results = [{ data: [row], error: null }]
        await expect(fetchDayMealMarks(), JSON.stringify(row)).rejects.toThrow()
      }
    })

    it('throws the Supabase error as is', async () => {
      const error = { message: 'JWT expired', code: 'PGRST301' }
      fake.state.results = [{ data: null, error }]
      await expect(fetchDayMealMarks()).rejects.toBe(error)
    })
  })
})

// "Glucosa antes y después" of a meal (UX-56). A meal at 13:05 in Argentina.
describe('the reads of the chart of a meal', () => {
  const EATEN_AT = '2026-11-27T16:05:00+00:00'
  const START = '2026-11-27T15:05:00.000Z'
  const END = '2026-11-27T20:05:00.000Z'

  describe('fetchMealGlucose', () => {
    const rows = [
      { measured_at: '2026-11-27T15:05:00+00:00', mgdl: 112 },
      { measured_at: '2026-11-27T17:20:00+00:00', mgdl: 197 },
    ]

    it('reads the readings from 1 hour before to 4 hours after, both ends included', async () => {
      fake.state.results = [{ data: rows, error: null }]
      await expect(fetchMealGlucose(EATEN_AT)).resolves.toEqual(rows)
      expect(fake.state.chains[0]?.table).toBe('glucose_readings')
      expect(methods(0)).toEqual(['select', 'gte', 'lte', 'order'])
      expect(argsOf(0, 'select')).toEqual(['measured_at, mgdl'])
      expect(argsOf(0, 'gte')).toEqual(['measured_at', START])
      expect(argsOf(0, 'lte')).toEqual(['measured_at', END])
      expect(argsOf(0, 'order')).toEqual(['measured_at', { ascending: true }])
    })

    it('an invalid row throws, and the Supabase error as is', async () => {
      fake.state.results = [
        { data: [{ measured_at: 'x', mgdl: 1 }], error: null },
      ]
      await expect(fetchMealGlucose(EATEN_AT)).rejects.toThrow()
      const error = { message: 'JWT expired', code: 'PGRST301' }
      fake.state.results = [{ data: null, error }]
      await expect(fetchMealGlucose(EATEN_AT)).rejects.toBe(error)
    })
  })

  describe('fetchMealWorkouts (UX-141)', () => {
    const row = {
      external_id: 'w1',
      activity_type: 'walking',
      started_at: '2026-11-27T14:30:00+00:00',
      ended_at: '2026-11-27T15:15:00+00:00',
      active_kcal: null,
      details: {},
    }

    it('reads the workouts that cross the window, of any day', async () => {
      fake.state.results = [{ data: [row], error: null }]
      await expect(fetchMealWorkouts(EATEN_AT)).resolves.toEqual([row])
      expect(fake.state.chains[0]?.table).toBe('workouts')
      expect(methods(0)).toEqual(['select', 'gt', 'lt', 'order'])
      expect(argsOf(0, 'select')).toEqual([
        'external_id, activity_type, started_at, ended_at, active_kcal, details',
      ])
      // One that started before the window and ended inside it goes too.
      expect(argsOf(0, 'gt')).toEqual(['ended_at', START])
      expect(argsOf(0, 'lt')).toEqual(['started_at', END])
      expect(argsOf(0, 'order')).toEqual(['started_at', { ascending: true }])
    })

    it('an invalid row throws, and the Supabase error as is', async () => {
      fake.state.results = [
        { data: [{ ...row, ended_at: 'ayer' }], error: null },
      ]
      await expect(fetchMealWorkouts(EATEN_AT)).rejects.toThrow()
      const error = { message: 'JWT expired', code: 'PGRST301' }
      fake.state.results = [{ data: null, error }]
      await expect(fetchMealWorkouts(EATEN_AT)).rejects.toBe(error)
    })
  })

  describe('fetchMealMarksAround', () => {
    it('reads the meals of the window, itself included', async () => {
      const rows = [
        {
          id: 'm1',
          eaten_at: EATEN_AT,
          kind: 'counted',
          meal_items: [{ position: 0, food_name: 'Arroz de prueba' }],
        },
      ]
      fake.state.results = [{ data: rows, error: null }]
      await expect(fetchMealMarksAround(EATEN_AT)).resolves.toEqual(rows)
      expect(fake.state.chains[0]?.table).toBe('meals')
      expect(methods(0)).toEqual(['select', 'is', 'gte', 'lte', 'order'])
      expect(argsOf(0, 'select')).toEqual([
        'id, eaten_at, kind, insulin_type, notes, applied_dose_units, meal_items(position, food_name)',
      ])
      expect(argsOf(0, 'is')).toEqual(['deleted_at', null])
      expect(argsOf(0, 'gte')).toEqual(['eaten_at', START])
      expect(argsOf(0, 'lte')).toEqual(['eaten_at', END])
      expect(argsOf(0, 'order')).toEqual(['eaten_at', { ascending: true }])
    })
  })
})

describe('saveEntry', () => {
  const EATEN_AT = '2026-11-14T16:05:00.123Z'
  const IDS = [
    '00000000-0000-4000-8000-0000000000b1',
    '00000000-0000-4000-8000-0000000000b2',
    '00000000-0000-4000-8000-0000000000b3',
  ]
  const COPY_ID = '00000000-0000-4000-8000-0000000000c1'
  const copy: NewTableFood = {
    name: 'Banana',
    brand: null,
    source: 'reference',
    state: 'as_eaten',
    carbs_per_100g: 20.229999999999997,
    reference_db: 'usda_fdc',
    reference_code: '900001',
    reference_description: 'Invented banana, raw',
  }
  const [rice, banana] = record.items as [NewMealItem, NewMealItem]
  const { eaten_at: _eatenAt, applied_dose_units: _dose, ...calc } = record.meal
  const counted = {
    meal: calc,
    items: [
      rice,
      { ...banana, food: { copy } },
      { ...banana, position: 2, food: { copy } },
    ],
  }
  const entry: EntryToSave = {
    records: [
      counted,
      { kind: 'insulin_only', applied_dose_units: 7, insulin_type: 'rapid' },
      { kind: 'insulin_only', applied_dose_units: 18, insulin_type: 'basal' },
    ],
    eatenAt: EATEN_AT,
    replaces: [],
    clientKey: CLIENT_KEY,
  }

  function entryPayloadOf(index: number): CreateEntryPayload {
    const args = argsOf(index, 'rpc')?.[1] as { payload: CreateEntryPayload }
    return args.payload
  }

  it('one call with the records in order, eaten_at and client_key on top, one copy per code, no update without ids', async () => {
    fake.state.results = [
      { data: { id: COPY_ID }, error: null },
      { data: IDS, error: null },
    ]
    await expect(saveEntry(entry)).resolves.toEqual({
      ids: IDS,
      replacedDeleted: null,
    })
    expect(fake.state.chains.map((chain) => chain.table)).toEqual([
      'foods',
      'rpc:create_entry',
    ])
    expect(entryPayloadOf(1)).toEqual({
      eaten_at: EATEN_AT,
      client_key: CLIENT_KEY,
      records: [
        {
          meal: { ...calc, kind: 'counted' },
          items: [
            { ...catalogRows([rice])[0] },
            { ...catalogRows([{ ...banana, food: { id: COPY_ID } }])[0] },
            {
              ...catalogRows([
                { ...banana, position: 2, food: { id: COPY_ID } },
              ])[0],
            },
          ],
        },
        {
          meal: {
            kind: 'insulin_only',
            applied_dose_units: 7,
            insulin_type: 'rapid',
          },
          items: [],
        },
        {
          meal: {
            kind: 'insulin_only',
            applied_dose_units: 18,
            insulin_type: 'basal',
          },
          items: [],
        },
      ],
    })
    // No record carries a dose for the meal, eaten_at nor client_key.
    for (const { meal } of entryPayloadOf(1).records) {
      expect(meal).not.toHaveProperty('eaten_at')
      expect(meal).not.toHaveProperty('client_key')
    }
    expect(entryPayloadOf(1).records[0]?.meal).not.toHaveProperty(
      'applied_dose_units',
    )
  })

  it('only a meal not counted: no lookups, an empty list of items', async () => {
    fake.state.results = [{ data: [IDS[0]], error: null }]
    await saveEntry({
      ...entry,
      records: [{ kind: 'unknown_carbs', notes: 'Empanadas' }],
    })
    expect(fake.state.chains.map((chain) => chain.table)).toEqual([
      'rpc:create_entry',
    ])
    expect(entryPayloadOf(0).records).toEqual([
      { meal: { kind: 'unknown_carbs', notes: 'Empanadas' }, items: [] },
    ])
  })

  describe('an edit, with the records it replaces', () => {
    const OLD = [
      '00000000-0000-4000-8000-0000000000d1',
      '00000000-0000-4000-8000-0000000000d2',
      '00000000-0000-4000-8000-0000000000d3',
    ]

    it('deletes them all in a single update, only after creating', async () => {
      fake.state.results = [
        { data: { id: COPY_ID }, error: null },
        { data: IDS, error: null },
        { data: OLD.map((id) => ({ id })), error: null },
      ]
      await expect(saveEntry({ ...entry, replaces: OLD })).resolves.toEqual({
        ids: IDS,
        replacedDeleted: true,
      })
      expect(fake.state.chains.map((chain) => chain.table)).toEqual([
        'foods',
        'rpc:create_entry',
        'meals',
      ])
      expect(methods(2)).toEqual(['update', 'in', 'select'])
      expect(argsOf(2, 'in')).toEqual(['id', OLD])
    })

    it('fewer rows than ids: false, the entry stays saved', async () => {
      fake.state.results = [
        { data: { id: COPY_ID }, error: null },
        { data: IDS, error: null },
        { data: OLD.slice(1).map((id) => ({ id })), error: null },
      ]
      await expect(saveEntry({ ...entry, replaces: OLD })).resolves.toEqual({
        ids: IDS,
        replacedDeleted: false,
      })
    })

    it('if deleting fails: false, the entry stays saved', async () => {
      fake.state.results = [
        { data: { id: COPY_ID }, error: null },
        { data: IDS, error: null },
        { data: null, error: { message: 'x', code: '42501' } },
      ]
      await expect(saveEntry({ ...entry, replaces: OLD })).resolves.toEqual({
        ids: IDS,
        replacedDeleted: false,
      })
    })

    it('if creating fails, its error is thrown and nothing is deleted', async () => {
      const error = { message: 'x', code: 'P0001' }
      fake.state.results = [
        { data: { id: COPY_ID }, error: null },
        { data: null, error },
      ]
      await expect(saveEntry({ ...entry, replaces: OLD })).rejects.toBe(error)
      expect(fake.state.chains.map((chain) => chain.table)).toEqual([
        'foods',
        'rpc:create_entry',
      ])
    })
  })

  it('an answer that is not one id per record throws', async () => {
    fake.state.results = [{ data: [IDS[0], 'x'], error: null }]
    await expect(
      saveEntry({ ...entry, records: entry.records.slice(1) }),
    ).rejects.toThrow()
    fake.state.results = [{ data: [IDS[0]], error: null }]
    await expect(
      saveEntry({ ...entry, records: entry.records.slice(1) }),
    ).rejects.toThrow()
  })
})
