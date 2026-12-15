import {
  hashKey,
  infiniteQueryOptions,
  queryOptions,
  useInfiniteQuery,
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type MutationState,
  type QueryKey,
} from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { GlucoseError } from '../../lib/errors.ts'
import { foodsKeys } from '../../lib/foods.ts'
import {
  REFERENCE_TABLES,
  type ReferenceTable,
} from '../../lib/referenceTables.ts'
import { useSettings } from '../../lib/settings.ts'
import {
  clearEditDraftOf,
  clearMealDraftOf,
} from '../../lib/mealDraftStorage.ts'
import {
  deleteEntry,
  fetchDayMealMarks,
  fetchDayMeals,
  fetchDayWorkouts,
  fetchEntry,
  fetchGlucoseDay,
  fetchLastBasal,
  fetchMealGlucose,
  fetchMealWorkouts,
  fetchMealMarksAround,
  fetchLatestGlucose,
  fetchMealsPage,
  fetchRecentMeals,
  fetchReferenceFoods,
  saveEntry,
} from './api.ts'
import {
  mealWindow,
  savedReachLatest,
  type ChartReading,
} from './glucoseChart.ts'
import { dayRange } from './eatenAt.ts'
import {
  dayMealsFromList,
  inEntryOrder,
  nextMealsOffset,
  withoutMeal,
} from './history.ts'
import type {
  EntryToSave,
  ListedMeal,
  MealsPage,
  SavedEntryResult,
} from './types.ts'

export const mealsKeys = {
  all: ['meals'] as const,
  list: ['meals', 'list'] as const,
  // The records of a day of the history (UX-190), "YYYY-MM-DD"; `days` is
  // the prefix of all of them.
  days: ['meals', 'day'] as const,
  day: (day: string) => ['meals', 'day', day] as const,
  // Everything noted at the same time as a record (UX-188), by its id.
  entry: (id: string) => ['meals', 'entry', id] as const,
  // The last meals, for the shortcuts of an empty Comida (spec §6.6).
  recent: ['meals', 'recent'] as const,
  // The meals of the last 24 hours, for the marks of the glucose chart
  // (spec §6.10, UX-57): saving or deleting a meal reads them again. It is
  // also the prefix of the ones around a meal (glucoseMarksAround), so
  // deleting a meal reads those again too.
  glucoseMarks: ['meals', 'glucose-marks'] as const,
  // The meals of the window of a meal, for the marks of its chart (UX-56).
  glucoseMarksAround: (eatenAt: string) =>
    ['meals', 'glucose-marks', 'around', eatenAt] as const,
  // The last basal insulin, for the sheet of only insulin (UX-109): saving
  // any insulin reads it again.
  lastBasal: ['meals', 'last-basal'] as const,
}

// Outside mealsKeys.all on purpose: saving a meal invalidates that prefix,
// and the table does not change with a meal.
export const referenceFoodsKey = ['reference-foods'] as const

/**
 * The foods of the tables that are on, read once per set of tables: they
 * only change with a migration, so they are never stale while the app is
 * open. `tables` goes in the order of REFERENCE_TABLES, so the same set is
 * the same key.
 */
export function referenceFoodsOptions(tables: readonly ReferenceTable[]) {
  return queryOptions({
    queryKey: [...referenceFoodsKey, tables],
    queryFn: () => fetchReferenceFoods(tables),
    staleTime: Infinity,
  })
}

/**
 * The known tables among those on, without repeats and in the order of
 * REFERENCE_TABLES (decisiones #217: an unknown one is not asked for).
 */
export function enabledReferenceTables(
  saved: readonly string[],
): ReferenceTable[] {
  return REFERENCE_TABLES.filter((table) => saved.includes(table))
}

/**
 * The foods of the tables the user has on (spec §6.2, §6.8), after the
 * settings load. Turning a table on or off reads them again.
 */
export function useReferenceFoods() {
  const settings = useSettings()
  const tables = enabledReferenceTables(settings.data?.reference_tables ?? [])
  return useQuery({
    ...referenceFoodsOptions(tables),
    enabled: settings.data !== undefined,
  })
}

// No optimistic updates (CLAUDE.md): "Guardado" is shown only when
// the server confirms. A 401 is handled by the global MutationCache.

/**
 * Saves an entry of the "Anotar" sheet (M18, saveEntry). Saving can copy
 * reference table foods to the catalog (spec §6.2), so the catalog list is
 * read again too, with every reading of meals (the last basal insulin
 * included). The entry kept while the app is open is cleared here, and not
 * only by the form, if it is still this one (one loaded meanwhile stays):
 * this runs even if the user left the sheet while saving, so a saved entry
 * is never restored (spec §6.6, §14 #61). Its key lets a sheet opened while
 * a save of its entry is in progress find it (useOtherMealSave).
 */
export function useSaveEntry() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: saveMealKey,
    mutationFn: saveEntry,
    onSuccess: (_, { clientKey }) => {
      clearMealDraftOf(clientKey)
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: mealsKeys.all }),
        queryClient.invalidateQueries({ queryKey: foodsKeys.list }),
      ])
    },
  })
}

/**
 * The history list, in pages of MEALS_PAGE_SIZE ("Ver más"). An infinite
 * query (paged reading), not useQuery with a growing limit: Supabase cuts a
 * response at 1000 rows, and each request here asks for at most 51. On a
 * refetch, react-query reads the pages again from the first one,
 * recomputing each offset with nextMealsOffset (spec §14 #47).
 */
export const mealListOptions = infiniteQueryOptions({
  queryKey: mealsKeys.list,
  queryFn: ({ pageParam }) => fetchMealsPage(pageParam),
  initialPageParam: 0,
  getNextPageParam: nextMealsOffset,
  // The list is inactive while a meal is shown. With the default gcTime
  // (5 minutes) it was removed from the cache by then, and "← Historial"
  // read it again and opened it at the top, losing the scroll.
  gcTime: 30 * 60 * 1000,
})

export function useMealList() {
  return useInfiniteQuery(mealListOptions)
}

/**
 * The records of a day of the history (UX-190), read by the range of hours
 * of that day in Buenos Aires (dayRange), in the order of the list. While it
 * is read, the ones of the list already loaded, if it has the whole day. Not
 * read for an invalid day. Kept 30 minutes, like the list, so the detail
 * still knows what the day showed when it deletes (afterDeleteTarget).
 */
export function useDayMeals(day: string) {
  const queryClient = useQueryClient()
  const range = dayRange(day)
  return useQuery({
    queryKey: mealsKeys.day(day),
    queryFn: async () =>
      range === null ? [] : inEntryOrder(await fetchDayMeals(range)),
    enabled: range !== null,
    placeholderData: () =>
      dayMealsFromList(
        queryClient.getQueryData<InfiniteData<MealsPage, number>>(
          mealsKeys.list,
        ),
        day,
      ),
    gcTime: 30 * 60 * 1000,
  })
}

/**
 * What the screen of `day` showed (useDayMeals), if it is still in memory;
 * for where to go after deleting (afterDeleteTarget).
 */
export function useCachedDayMeals(): (day: string) => ListedMeal[] | undefined {
  const queryClient = useQueryClient()
  return (day) => queryClient.getQueryData<ListedMeal[]>(mealsKeys.day(day))
}

/**
 * The last meals, for "Recientes" and "A esta hora comiste" (spec §6.6).
 * Under the meals prefix: saving a meal reads them again.
 */
export function useRecentMeals() {
  return useQuery({ queryKey: mealsKeys.recent, queryFn: fetchRecentMeals })
}

/**
 * The last basal insulin (UX-109), read when the sheet of only insulin
 * opens. Under the meals prefix: saving a meal reads it again.
 */
export function useLastBasal() {
  return useQuery({ queryKey: mealsKeys.lastBasal, queryFn: fetchLastBasal })
}

/** Everything noted at the same time as a record (UX-188, fetchEntry). */
export function useEntry(id: string) {
  return useQuery({
    queryKey: mealsKeys.entry(id),
    queryFn: () => fetchEntry(id),
  })
}

// Deletes every record of an entry (UX-188, deleteEntry). Runs after the
// server confirmed (not optimistic). The list is inactive while the detail
// is shown, so the deleted records are removed from its cache too
// (otherwise, going back would show them until the list is read again),
// and the list is read again. The detail being shown is not invalidated: it
// would show "No encontramos esta comida." before navigating to the list.
// The shortcuts of Comida, the marks of the glucose chart and the last
// basal insulin are read again too.
export function useDeleteEntry() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteEntry,
    onSuccess: (_: void, ids: readonly string[]) => {
      queryClient.setQueryData<InfiniteData<MealsPage, number>>(
        mealsKeys.list,
        (old) => old && ids.reduce(withoutMeal, old),
      )
      // The same for the screens of the days, where the detail goes back.
      queryClient.setQueriesData<ListedMeal[]>(
        { queryKey: mealsKeys.days },
        (old) => old?.filter((meal) => !ids.includes(meal.id)),
      )
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: mealsKeys.list }),
        queryClient.invalidateQueries({ queryKey: mealsKeys.days }),
        queryClient.invalidateQueries({ queryKey: mealsKeys.recent }),
        queryClient.invalidateQueries({ queryKey: mealsKeys.glucoseMarks }),
        queryClient.invalidateQueries({ queryKey: mealsKeys.lastBasal }),
      ])
    },
  })
}

/** The key of the saves of "Editar" (useSaveEdit). */
export const saveEditKey = ['save-edit'] as const

/**
 * Saves an edit of a saved entry (spec §6.7, #76): saveEntry creates the
 * new records and then deletes the ones it replaces. Its key is not the one
 * of "Anotar", so Hoy and the sheet of "Anotar" do not see it
 * (useOtherMealSave, useMealSavePending). When it ends well, the draft of
 * "Editar" is cleared if it is still this one, the replaced records leave
 * the list in the cache (as in useDeleteEntry) and every reading of meals
 * is read again, except the detail of the replaced ones: the one still
 * shown under the sheet would show "No encontramos esta comida.". The
 * catalog list too, as when saving in "Anotar" (reference table foods).
 */
export function useSaveEdit() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: saveEditKey,
    mutationFn: saveEntry,
    onSuccess: (_, { clientKey, replaces }) => {
      clearEditDraftOf(clientKey)
      queryClient.setQueryData<InfiniteData<MealsPage, number>>(
        mealsKeys.list,
        (old) => old && replaces.reduce(withoutMeal, old),
      )
      const replacedEntries = new Set(
        replaces.map((id) => hashKey(mealsKeys.entry(id))),
      )
      return Promise.all([
        queryClient.invalidateQueries({
          queryKey: mealsKeys.all,
          predicate: (query) => !replacedEntries.has(query.queryHash),
        }),
        queryClient.invalidateQueries({ queryKey: foodsKeys.list }),
      ])
    },
  })
}

/** The key of the saves of the sheet (useSaveEntry). */
export const saveMealKey = ['save-meal'] as const

/** What is read of each save of a meal in the mutation cache. */
export type MealSaveSnapshot = Pick<
  MutationState<SavedEntryResult, unknown, EntryToSave>,
  'status' | 'variables' | 'data' | 'submittedAt'
>

/**
 * A save of the meal in progress that another Comida started (spec §6.6,
 * §14 #85): pending, done (with what was saved and its result), or none.
 */
export type OtherMealSave =
  | { status: 'pending' }
  | { status: 'success'; saved: EntryToSave; result: SavedEntryResult }
  | null

/**
 * Among the saves of the cache, the ones of the meal with `clientKey` that
 * started before this Comida opened (`mountedAt`; its own saves start after
 * it). One that ended well wins: the meal is saved. Failed ones count as
 * none, so the meal stays to retry.
 */
export function otherMealSave(
  saves: readonly MealSaveSnapshot[],
  clientKey: string,
  mountedAt: number,
): OtherMealSave {
  const ofThisMeal = saves.filter(
    (save) =>
      save.submittedAt < mountedAt && save.variables?.clientKey === clientKey,
  )
  for (const save of ofThisMeal) {
    if (
      save.status === 'success' &&
      save.variables !== undefined &&
      save.data !== undefined
    ) {
      return { status: 'success', saved: save.variables, result: save.data }
    }
  }
  return ofThisMeal.some((save) => save.status === 'pending')
    ? { status: 'pending' }
    : null
}

/**
 * The save of the meal in progress started by a Comida that is no longer
 * open (the user left while it was saving and came back, spec §6.6): the
 * form shows it as saving and, when it ends well, empties as after its own
 * save.
 */
export function useOtherMealSave(
  clientKey: string,
  mountedAt: number,
): OtherMealSave {
  const saves = useMutationState({
    filters: { mutationKey: saveMealKey },
    select: (mutation): MealSaveSnapshot => {
      const { status, variables, data, submittedAt } = mutation.state
      return {
        status,
        // Only useSaveEntry (saveEntry) uses this key.
        variables: variables as EntryToSave | undefined,
        data: data as SavedEntryResult | undefined,
        submittedAt,
      }
    },
  })
  return otherMealSave(saves, clientKey, mountedAt)
}

/**
 * Whether a save of the meal in progress (its key, `clientKey`) is still
 * going, wherever it started (UX-54): Hoy says "Guardando…" instead of
 * offering to go on with it. False without a meal in progress.
 */
export function useMealSavePending(clientKey: string | null): boolean {
  const save = useOtherMealSave(clientKey ?? '', Number.POSITIVE_INFINITY)
  return clientKey !== null && save?.status === 'pending'
}

export const glucoseKeys = {
  // The last reading of the sensor (spec §6.9). Outside mealsKeys.all:
  // saving a meal does not change it.
  latest: ['glucose', 'latest'] as const,
  // The saved readings of the last 24 hours, for the chart and the small
  // chart of the card of Hoy (spec §6.9 and §6.10).
  day: ['glucose', 'day'] as const,
  // The saved readings of the window of a meal (UX-56), by its time.
  meal: (eatenAt: string) => ['glucose', 'meal', eatenAt] as const,
}

/** How often the glucose is read again while Hoy or Comida is in sight. */
export const GLUCOSE_REFETCH_MS = 60_000

/**
 * Every minute, also after an error. The errors of the LibreLink account
 * (wrong password, terms to accept, not shared) keep it going too, so the
 * box gets well on its own once the user fixes them: the function logs in
 * once every 15 min at most, whatever the app asks. Only a user without
 * the glucose set up stops it.
 */
export function glucoseRefetchInterval(error: unknown): number | false {
  if (error instanceof GlucoseError && error.code === 'GLUCOSE_NOT_CONFIGURED')
    return false
  return GLUCOSE_REFETCH_MS
}

/**
 * The last reading of the sensor, read again every minute while the app is
 * in sight and when going back to it (refetchOnWindowFocus, on by
 * default). Without retries: the next minute is the retry, and each one
 * could log in to LibreLinkUp. A 401 goes to the login (global QueryCache).
 */
export function useLatestGlucose({ live = true }: { live?: boolean } = {}) {
  return useQuery({
    queryKey: glucoseKeys.latest,
    queryFn: fetchLatestGlucose,
    // `live: false` (the detail of a complete meal, #127): read only to know
    // whether the glucose is set up, without the call every minute.
    refetchInterval: (query) =>
      live ? glucoseRefetchInterval(query.state.error) : false,
    refetchIntervalInBackground: false,
    retry: false,
  })
}

/** How often the saved readings are read again while Hoy or the chart is in sight. */
export const GLUCOSE_DAY_REFETCH_MS = 5 * 60_000

/**
 * The saved readings of the last 24 hours (spec §6.9 and §6.10), used by the
 * chart and by the card of Hoy (also for a user without glucose: it
 * comes back empty). Read again every 5 min while either is in sight and
 * when going back to it
 * (refetchOnWindowFocus, on by default): they are saved every 15 min at
 * most. A 401 goes to the login (global QueryCache).
 */
export function useGlucoseDay() {
  return useQuery({
    queryKey: glucoseKeys.day,
    queryFn: fetchGlucoseDay,
    refetchInterval: GLUCOSE_DAY_REFETCH_MS,
    refetchIntervalInBackground: false,
  })
}

/**
 * The meals of the last 24 hours, for the marks of the chart. Under the
 * meals prefix: saving a meal reads them again.
 */
export function useMealMarks() {
  return useQuery({
    queryKey: mealsKeys.glucoseMarks,
    queryFn: fetchDayMealMarks,
  })
}

/**
 * The workouts of the last 24 hours (M22, UX-138), drawn behind the curve.
 * Outside the meals prefix: saving a meal does not change them.
 */
export const workoutsKeys = {
  day: ['workouts', 'day'] as const,
  meal: (eatenAt: string) => ['workouts', 'meal', eatenAt] as const,
}

/**
 * Read again like the readings (every 5 min while the chart is in sight
 * and when going back to it): a workout that arrives late shows up in the
 * next one.
 */
export function useDayWorkouts() {
  return useQuery({
    queryKey: workoutsKeys.day,
    queryFn: fetchDayWorkouts,
    refetchInterval: GLUCOSE_DAY_REFETCH_MS,
    refetchIntervalInBackground: false,
  })
}

/**
 * The meals of the window of a meal (UX-56), for the marks of its chart.
 * Under the meals prefix: saving or deleting a meal reads them again.
 */
export function useMealMarksAround(eatenAt: string) {
  return useQuery({
    queryKey: mealsKeys.glucoseMarksAround(eatenAt),
    queryFn: () => fetchMealMarksAround(eatenAt),
  })
}

/**
 * How often the readings of a meal are read again (UX-56): every 5 min, as
 * the chart, until its 4 hours after pass; then they no longer change.
 */
export function mealGlucoseRefetchInterval(
  eatenAt: string,
  now: number,
): number | false {
  return now < mealWindow(Date.parse(eatenAt)).end
    ? GLUCOSE_DAY_REFETCH_MS
    : false
}

/**
 * The saved readings of the window of a meal (UX-56), read again every 5
 * min while the meal is recent and the detail is in sight, and when going
 * back to it (refetchOnWindowFocus). A 401 goes to the login (global
 * QueryCache).
 */
export function useMealGlucose(eatenAt: string) {
  return useQuery({
    queryKey: glucoseKeys.meal(eatenAt),
    queryFn: () => fetchMealGlucose(eatenAt),
    refetchInterval: () => mealGlucoseRefetchInterval(eatenAt, Date.now()),
    refetchIntervalInBackground: false,
  })
}

/**
 * The workouts of the window of a meal (M22, UX-141), read again like its
 * readings: a workout that arrives late shows up in the next one.
 */
export function useMealWorkouts(eatenAt: string) {
  return useQuery({
    queryKey: workoutsKeys.meal(eatenAt),
    queryFn: () => fetchMealWorkouts(eatenAt),
    refetchInterval: () => mealGlucoseRefetchInterval(eatenAt, Date.now()),
    refetchIntervalInBackground: false,
  })
}

/**
 * When the saved readings are read again after a live reading they do not
 * reach (M20), in ms since it arrived: the function saves the graph and the
 * live reading after it answers, so they come a few seconds later.
 */
export const CATCH_UP_DELAYS_MS: readonly number[] = [
  2_000, 5_000, 10_000, 20_000,
]

/**
 * At each of `delays` (ms from now), `refetch` unless `reached()` says the
 * saved readings already reach the live one; the first true, or the last
 * delay, ends it. Gives back what cancels the one pending.
 */
export function scheduleCatchUp(
  refetch: () => void,
  reached: () => boolean,
  delays: readonly number[] = CATCH_UP_DELAYS_MS,
): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  let elapsed = 0
  function next(index: number) {
    const delay = delays[index]
    if (delay === undefined) return
    timer = setTimeout(() => {
      if (reached()) return
      refetch()
      next(index + 1)
    }, delay - elapsed)
    elapsed = delay
  }
  next(0)
  return () => clearTimeout(timer)
}

/**
 * Reads the saved readings of `queryKey` again a few times
 * (CATCH_UP_DELAYS_MS) when a new live reading arrives (by its time) and
 * they do not reach it (savedReachLatest), until they do. Only another live
 * reading starts it again, so a failing save never keeps it asking. The
 * chart of Hoy and the one of a recent meal (`enabled`).
 */
export function useSavedCatchUp(
  queryKey: QueryKey,
  saved: readonly ChartReading[] | undefined,
  latest: ChartReading | null | undefined,
  now: number,
  enabled = true,
): void {
  const queryClient = useQueryClient()
  // Not loaded yet counts as not reaching: asking again joins the load.
  const reached = saved !== undefined && savedReachLatest(saved, latest, now)
  const reachedRef = useRef(reached)
  const keyRef = useRef(queryKey)
  useEffect(() => {
    reachedRef.current = reached
    keyRef.current = queryKey
  })
  const latestAt = enabled ? latest?.measured_at : undefined
  const key = hashKey(queryKey)
  useEffect(() => {
    if (latestAt === undefined) return
    return scheduleCatchUp(
      () =>
        void queryClient.refetchQueries(
          { queryKey: keyRef.current, exact: true },
          { cancelRefetch: false },
        ),
      () => reachedRef.current,
    )
  }, [latestAt, key, queryClient])
}
