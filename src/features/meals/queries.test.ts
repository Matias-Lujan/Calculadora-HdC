import {
  InfiniteQueryObserver,
  QueryClient,
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextMealsOffset } from './history.ts'
import { GlucoseError } from '../../lib/errors.ts'
import { foodsKeys } from '../../lib/foods.ts'
import { clearMealDraftOf } from '../../lib/mealDraftStorage.ts'
import { useSettings } from '../../lib/settings.ts'
import {
  deleteEntry,
  fetchDayMealMarks,
  fetchDayWorkouts,
  fetchGlucoseDay,
  fetchLatestGlucose,
  fetchRecentMeals,
  saveEntry,
} from './api.ts'
import {
  CATCH_UP_DELAYS_MS,
  enabledReferenceTables,
  GLUCOSE_DAY_REFETCH_MS,
  GLUCOSE_REFETCH_MS,
  glucoseKeys,
  glucoseRefetchInterval,
  mealGlucoseRefetchInterval,
  mealListOptions,
  mealsKeys,
  otherMealSave,
  referenceFoodsKey,
  saveMealKey,
  workoutsKeys,
  referenceFoodsOptions,
  scheduleCatchUp,
  useDeleteEntry,
  useDayWorkouts,
  useMealWorkouts,
  useGlucoseDay,
  useLatestGlucose,
  useMealMarks,
  useMealList,
  useRecentMeals,
  useReferenceFoods,
  useSaveEntry,
} from './queries.ts'
import type { EntryToSave, MealsPage } from './types.ts'

vi.mock('../../lib/supabase.ts', () => ({ supabase: {} }))
vi.mock('../../lib/settings.ts', () => ({ useSettings: vi.fn() }))
vi.mock('../../lib/mealDraftStorage.ts', () => ({
  clearMealDraftOf: vi.fn(),
}))

// Only the hooks are replaced (to see what each hook passes them);
// QueryClient and InfiniteQueryObserver stay the real ones.
vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useInfiniteQuery: vi.fn(),
  useQuery: vi.fn(),
  useMutation: vi.fn(),
  useQueryClient: vi.fn(),
}))

const MINUTE = 60 * 1000

describe('mealListOptions', () => {
  it('the options of the list', () => {
    expect(mealListOptions.queryKey).toEqual(mealsKeys.list)
    expect(mealListOptions.initialPageParam).toBe(0)
    expect(mealListOptions.getNextPageParam).toBe(nextMealsOffset)
    expect(mealListOptions.gcTime).toBe(30 * MINUTE)
  })
})

// The list stays in memory while a meal is shown (spec §6.7 "Scroll", §14
// #47 (10)), with a real QueryClient. Under Node, react-query's default
// gcTime is Infinity, so the removal at 30 minutes comes from the option.
describe('the list in the cache while a meal is shown', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('stays 30 minutes after the list stops being shown, then is removed', async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    const empty: MealsPage = { meals: [], hasMore: false }
    const observer = new InfiniteQueryObserver(client, {
      ...mealListOptions,
      queryFn: () => Promise.resolve(empty),
    })

    const stopShowing = observer.subscribe(() => {}) // the list is shown
    await vi.advanceTimersByTimeAsync(0)
    expect(client.getQueryData(mealsKeys.list)).toBeDefined()

    stopShowing() // a meal is opened
    await vi.advanceTimersByTimeAsync(29 * MINUTE)
    expect(client.getQueryData(mealsKeys.list)).toBeDefined()

    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(client.getQueryData(mealsKeys.list)).toBeUndefined()
  })
})

// --- Added by the tester ---

describe('useMealList', () => {
  it('reads the list with mealListOptions (the 30-minute gcTime included)', () => {
    vi.mocked(useInfiniteQuery).mockClear()
    useMealList()
    expect(useInfiniteQuery).toHaveBeenCalledTimes(1)
    expect(vi.mocked(useInfiniteQuery).mock.calls[0]?.[0]).toBe(mealListOptions)
  })
})

describe('useReferenceFoods', () => {
  it('reads the tables on once, with their own key, never stale', async () => {
    const options = referenceFoodsOptions(['usda_fdc', 'cofid'])
    expect(options.queryKey).toEqual(['reference-foods', ['usda_fdc', 'cofid']])
    expect(options.staleTime).toBe(Infinity)
    // With no tables on, it asks nothing (the client is a stub here).
    const none = referenceFoodsOptions([]).queryFn as () => Promise<unknown>
    await expect(none()).resolves.toEqual([])
  })

  it('asks for the known tables on, in a fixed order (M28)', () => {
    vi.mocked(useSettings).mockReturnValueOnce({
      data: { reference_tables: ['cofid', 'x', 'usda_fdc', 'cofid'] },
    } as unknown as ReturnType<typeof useSettings>)
    vi.mocked(useQuery).mockClear()
    useReferenceFoods()
    const options = vi.mocked(useQuery).mock.calls[0]?.[0]
    expect(options?.queryKey).toEqual([
      'reference-foods',
      ['usda_fdc', 'cofid'],
    ])
    expect(options?.enabled).toBe(true)
  })

  it('asks nothing until the settings load', () => {
    vi.mocked(useSettings).mockReturnValueOnce({
      data: undefined,
    } as unknown as ReturnType<typeof useSettings>)
    vi.mocked(useQuery).mockClear()
    useReferenceFoods()
    expect(vi.mocked(useQuery).mock.calls[0]?.[0]?.enabled).toBe(false)
  })

  it('the known tables among the saved ones', () => {
    expect(enabledReferenceTables([])).toEqual([])
    expect(
      enabledReferenceTables(['ciqual', 'usda_fndds', 'otra', 'usda_fdc']),
    ).toEqual(['usda_fdc', 'usda_fndds', 'ciqual'])
  })

  it('its key is outside the meals prefix, so saving a meal does not read it again', () => {
    expect(referenceFoodsKey[0]).not.toBe(mealsKeys.all[0])
  })
})

describe('useSaveEntry', () => {
  it('after saving, clears the kept entry (if it is that one) and reads again the meals and the catalog list', async () => {
    const client = new QueryClient()
    const invalidate = vi
      .spyOn(client, 'invalidateQueries')
      .mockResolvedValue(undefined)
    vi.mocked(useQueryClient).mockReturnValue(client)
    vi.mocked(useMutation).mockClear()
    vi.mocked(clearMealDraftOf).mockClear()

    useSaveEntry()
    const options = vi.mocked(useMutation).mock.calls[0]?.[0]
    expect(options?.mutationFn).toBe(saveEntry)
    expect(options?.mutationKey).toEqual(saveMealKey)
    await options?.onSuccess?.(
      'id' as never,
      { clientKey: '00000000-0000-4000-8000-0000000000cc' } as never,
      undefined as never,
      undefined as never,
    )
    expect(invalidate.mock.calls.map((call) => call[0])).toEqual([
      { queryKey: mealsKeys.all },
      { queryKey: foodsKeys.list },
    ])
    // Only the draft of the meal saved (its key).
    expect(vi.mocked(clearMealDraftOf).mock.calls).toEqual([
      ['00000000-0000-4000-8000-0000000000cc'],
    ])
  })

  it('keeps the entry if saving fails (onSuccess only)', () => {
    vi.mocked(useQueryClient).mockReturnValue(new QueryClient())
    vi.mocked(useMutation).mockClear()
    useSaveEntry()
    const options = vi.mocked(useMutation).mock.calls[0]?.[0]
    expect(options?.onError).toBeUndefined()
    expect(options?.onSettled).toBeUndefined()
  })
})

describe('useRecentMeals', () => {
  it('reads the last meals under the meals prefix, so saving reads them again', () => {
    expect(mealsKeys.recent[0]).toBe(mealsKeys.all[0])
    vi.mocked(useQuery).mockClear()
    useRecentMeals()
    expect(vi.mocked(useQuery).mock.calls[0]?.[0]).toEqual({
      queryKey: mealsKeys.recent,
      queryFn: fetchRecentMeals,
    })
  })
})

describe('useDeleteEntry', () => {
  it('after deleting, reads again the list, the shortcuts of Inicio, the marks of the chart and the last basal insulin, not the detail', async () => {
    const client = new QueryClient()
    const invalidate = vi
      .spyOn(client, 'invalidateQueries')
      .mockResolvedValue(undefined)
    vi.mocked(useQueryClient).mockReturnValue(client)
    vi.mocked(useMutation).mockClear()

    useDeleteEntry()
    const options = vi.mocked(useMutation).mock.calls[0]?.[0]
    expect(options?.mutationFn).toBe(deleteEntry)
    await options?.onSuccess?.(
      undefined as never,
      ['id'] as never,
      undefined as never,
      undefined as never,
    )
    expect(invalidate.mock.calls.map((call) => call[0])).toEqual([
      { queryKey: mealsKeys.list },
      { queryKey: mealsKeys.days },
      { queryKey: mealsKeys.recent },
      { queryKey: mealsKeys.glucoseMarks },
      { queryKey: mealsKeys.lastBasal },
    ])
    expect(invalidate.mock.calls.map((call) => call[0])).not.toContainEqual({
      queryKey: mealsKeys.entry('id'),
    })
  })

  it('removes every deleted record from the cached list, keeping the rest', async () => {
    const client = new QueryClient()
    vi.spyOn(client, 'invalidateQueries').mockResolvedValue(undefined)
    vi.mocked(useQueryClient).mockReturnValue(client)
    vi.mocked(useMutation).mockClear()
    const row = (id: string) =>
      ({ id }) as unknown as MealsPage['meals'][number]
    client.setQueryData<InfiniteData<MealsPage, number>>(mealsKeys.list, {
      pages: [
        { meals: [row('meal'), row('rapid'), row('other')], hasMore: true },
        { meals: [row('basal')], hasMore: false },
      ],
      pageParams: [0, 50],
    })

    useDeleteEntry()
    const options = vi.mocked(useMutation).mock.calls[0]?.[0]
    await options?.onSuccess?.(
      undefined as never,
      ['meal', 'rapid', 'basal'] as never,
      undefined as never,
      undefined as never,
    )
    const list = client.getQueryData<InfiniteData<MealsPage, number>>(
      mealsKeys.list,
    )
    expect(list?.pages.map((page) => page.meals.map((m) => m.id))).toEqual([
      ['other'],
      [],
    ])
    expect(list?.pageParams).toEqual([0, 50])
  })

  it('removes the deleted records from the screens of the days too (UX-196)', async () => {
    const client = new QueryClient()
    vi.spyOn(client, 'invalidateQueries').mockResolvedValue(undefined)
    vi.mocked(useQueryClient).mockReturnValue(client)
    vi.mocked(useMutation).mockClear()
    const row = (id: string) =>
      ({ id }) as unknown as MealsPage['meals'][number]
    client.setQueryData(mealsKeys.day('2026-12-12'), [
      row('meal'),
      row('rapid'),
      row('other'),
    ])
    client.setQueryData(mealsKeys.day('2026-12-11'), [row('basal')])

    useDeleteEntry()
    const options = vi.mocked(useMutation).mock.calls[0]?.[0]
    await options?.onSuccess?.(
      undefined as never,
      ['meal', 'rapid'] as never,
      undefined as never,
      undefined as never,
    )
    const ids = (day: string) =>
      client
        .getQueryData<MealsPage['meals']>(mealsKeys.day(day))
        ?.map((m) => m.id)
    expect(ids('2026-12-12')).toEqual(['other'])
    expect(ids('2026-12-11')).toEqual(['basal'])
  })
})

// A save of the meal in progress started by an Inicio that is no longer open
// (spec §6.6, §14 #85).
describe('otherMealSave', () => {
  const KEY = '00000000-0000-4000-8000-0000000000cc'
  const OTHER_KEY = '00000000-0000-4000-8000-0000000000dd'
  const MOUNTED_AT = 1_000_000
  const result = {
    ids: ['00000000-0000-4000-8000-0000000000aa'],
    replacedDeleted: null,
  }
  const variables = (clientKey: string): EntryToSave => ({
    records: [
      { kind: 'insulin_only', applied_dose_units: 7, insulin_type: 'rapid' },
    ],
    eatenAt: '2026-11-14T16:05:00.000Z',
    replaces: [],
    clientKey,
  })
  const pending = (clientKey = KEY, submittedAt = MOUNTED_AT - 1) => ({
    status: 'pending' as const,
    variables: variables(clientKey),
    data: undefined,
    submittedAt,
  })
  const success = (clientKey = KEY, submittedAt = MOUNTED_AT - 1) => ({
    status: 'success' as const,
    variables: variables(clientKey),
    data: result,
    submittedAt,
  })

  it('none without saves', () => {
    expect(otherMealSave([], KEY, MOUNTED_AT)).toBeNull()
  })

  it('a save of this meal in progress, started before this Comida opened', () => {
    expect(otherMealSave([pending()], KEY, MOUNTED_AT)).toEqual({
      status: 'pending',
    })
  })

  it('a save of this meal that ended well gives what was saved and its result', () => {
    expect(otherMealSave([success()], KEY, MOUNTED_AT)).toEqual({
      status: 'success',
      saved: variables(KEY),
      result,
    })
  })

  it('ended well wins over another one still in progress', () => {
    expect(otherMealSave([pending(), success()], KEY, MOUNTED_AT)?.status).toBe(
      'success',
    )
  })

  it('a failed one counts as none: the meal stays to retry', () => {
    const failed = { ...pending(), status: 'error' as const }
    expect(otherMealSave([failed], KEY, MOUNTED_AT)).toBeNull()
  })

  it('a save of another meal (another key) is not this one', () => {
    expect(
      otherMealSave([pending(OTHER_KEY), success(OTHER_KEY)], KEY, MOUNTED_AT),
    ).toBeNull()
  })

  it('the saves of this Comida itself (started after it opened) do not count', () => {
    expect(
      otherMealSave(
        [pending(KEY, MOUNTED_AT), success(KEY, MOUNTED_AT + 5)],
        KEY,
        MOUNTED_AT,
      ),
    ).toBeNull()
  })

  it('from Hoy (useMealSavePending): any save of the meal counts, whenever it started', () => {
    expect(
      otherMealSave(
        [pending(KEY, MOUNTED_AT + 5)],
        KEY,
        Number.POSITIVE_INFINITY,
      ),
    ).toEqual({ status: 'pending' })
    expect(
      otherMealSave([pending(OTHER_KEY)], KEY, Number.POSITIVE_INFINITY),
    ).toBeNull()
  })

  it('a save still idle, without variables, is ignored', () => {
    expect(
      otherMealSave(
        [
          {
            status: 'idle',
            variables: undefined,
            data: undefined,
            submittedAt: 0,
          },
        ],
        KEY,
        MOUNTED_AT,
      ),
    ).toBeNull()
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
  it('reads every minute only in sight, without retries, outside the meals prefix', () => {
    expect(glucoseKeys.latest[0]).not.toBe(mealsKeys.all[0])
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

describe('useGlucoseDay', () => {
  it('reads the saved readings every 5 minutes only in sight, outside the meals prefix', () => {
    expect(GLUCOSE_DAY_REFETCH_MS).toBe(5 * MINUTE)
    expect(glucoseKeys.day).not.toEqual(glucoseKeys.latest)
    expect(glucoseKeys.day[0]).not.toBe(mealsKeys.all[0])
    vi.mocked(useQuery).mockClear()
    useGlucoseDay()
    expect(vi.mocked(useQuery).mock.calls[0]?.[0]).toEqual({
      queryKey: glucoseKeys.day,
      queryFn: fetchGlucoseDay,
      refetchInterval: GLUCOSE_DAY_REFETCH_MS,
      refetchIntervalInBackground: false,
    })
  })
})

// The saved readings catch up with the live one (M20): read again at 2, 5,
// 10 and 20 s, until they reach it.
describe('scheduleCatchUp', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('reads again at 2, 5, 10 and 20 seconds while they do not reach it, and then stops', () => {
    expect(CATCH_UP_DELAYS_MS).toEqual([2_000, 5_000, 10_000, 20_000])
    const refetch = vi.fn()
    scheduleCatchUp(refetch, () => false)
    vi.advanceTimersByTime(1_999)
    expect(refetch).toHaveBeenCalledTimes(0)
    vi.advanceTimersByTime(1)
    expect(refetch).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(3_000)
    expect(refetch).toHaveBeenCalledTimes(2)
    vi.advanceTimersByTime(5_000)
    expect(refetch).toHaveBeenCalledTimes(3)
    vi.advanceTimersByTime(10_000)
    expect(refetch).toHaveBeenCalledTimes(4)
    vi.advanceTimersByTime(60_000)
    expect(refetch).toHaveBeenCalledTimes(4)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('stops as soon as they reach it', () => {
    const refetch = vi.fn()
    let reached = false
    scheduleCatchUp(refetch, () => reached)
    vi.advanceTimersByTime(2_000)
    expect(refetch).toHaveBeenCalledTimes(1)
    reached = true
    vi.advanceTimersByTime(60_000)
    expect(refetch).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('cancelling leaves nothing pending', () => {
    const refetch = vi.fn()
    const cancel = scheduleCatchUp(refetch, () => false)
    vi.advanceTimersByTime(2_000)
    cancel()
    vi.advanceTimersByTime(60_000)
    expect(refetch).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('useDayWorkouts (UX-138)', () => {
  it('reads the workouts like the readings, outside the meals prefix', () => {
    expect(workoutsKeys.day[0]).not.toBe(mealsKeys.all[0])
    vi.mocked(useQuery).mockClear()
    useDayWorkouts()
    expect(vi.mocked(useQuery).mock.calls[0]?.[0]).toEqual({
      queryKey: workoutsKeys.day,
      queryFn: fetchDayWorkouts,
      refetchInterval: GLUCOSE_DAY_REFETCH_MS,
      refetchIntervalInBackground: false,
    })
  })
})

describe('useMealMarks', () => {
  it('reads the times of the meals under the meals prefix, so saving reads them again', () => {
    expect(mealsKeys.glucoseMarks[0]).toBe(mealsKeys.all[0])
    vi.mocked(useQuery).mockClear()
    useMealMarks()
    expect(vi.mocked(useQuery).mock.calls[0]?.[0]).toEqual({
      queryKey: mealsKeys.glucoseMarks,
      queryFn: fetchDayMealMarks,
    })
  })
})

describe('the glucose of a meal (UX-56)', () => {
  const EATEN_AT = '2026-11-27T16:05:00+00:00'
  const EATEN = Date.parse(EATEN_AT)

  it('its marks go under the prefix of the marks, so deleting a meal reads them again', () => {
    expect(mealsKeys.glucoseMarksAround(EATEN_AT).slice(0, 2)).toEqual([
      ...mealsKeys.glucoseMarks,
    ])
  })

  it('its readings are read again every 5 min until 4 hours after the meal', () => {
    expect(mealGlucoseRefetchInterval(EATEN_AT, EATEN)).toBe(
      GLUCOSE_DAY_REFETCH_MS,
    )
    expect(
      mealGlucoseRefetchInterval(EATEN_AT, EATEN + 4 * 60 * MINUTE - 1),
    ).toBe(GLUCOSE_DAY_REFETCH_MS)
    expect(mealGlucoseRefetchInterval(EATEN_AT, EATEN + 4 * 60 * MINUTE)).toBe(
      false,
    )
  })

  it('its workouts are read again like its readings, outside the meals prefix (UX-141)', () => {
    expect(workoutsKeys.meal(EATEN_AT)[0]).not.toBe(mealsKeys.all[0])
    vi.mocked(useQuery).mockClear()
    useMealWorkouts(EATEN_AT)
    const options = vi.mocked(useQuery).mock.calls[0]?.[0]
    expect(options?.queryKey).toEqual(workoutsKeys.meal(EATEN_AT))
    expect(options?.refetchIntervalInBackground).toBe(false)
    expect(typeof options?.refetchInterval).toBe('function')
  })
})
