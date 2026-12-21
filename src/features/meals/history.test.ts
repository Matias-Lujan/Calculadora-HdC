import {
  InfiniteQueryObserver,
  QueryClient,
  type InfiniteData,
} from '@tanstack/react-query'
import { createMemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import {
  appliedDoseParts,
  afterDeleteTarget,
  appliedDoseText,
  dayMealsFromList,
  dayRowUnits,
  dayRows,
  detailBackFromState,
  detailParts,
  entryDeleteQuestion,
  groupDaysForHistory,
  groupMealsByDay,
  inEntryOrder,
  isFromHistoryList,
  isPlainLeftClick,
  joinedRapid,
  lastBasalText,
  mealFoodsText,
  mealRowLabel,
  mealRowSubtitle,
  mealRowTimeLine,
  mealRowTitle,
  nextMealsOffset,
  recordName,
  type DayRow,
  type ListedInsulin,
  withoutMeal,
} from './history.ts'
import type {
  ListedCountedMeal,
  ListedMeal,
  MealsPage,
  SavedMeal,
} from './types.ts'

// Invented data.

function meal(
  n: number,
  overrides: Partial<ListedCountedMeal> = {},
): ListedCountedMeal {
  return {
    kind: 'counted',
    id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
    eaten_at: '2026-11-14T16:05:00+00:00',
    total_carbs_g: 30,
    calculated_dose_units: 2,
    applied_dose_units: 2,
    meal_items: [{ position: 0, food_name: 'Arroz de prueba' }],
    ...overrides,
  }
}

/** A page of `count` meals, numbered from `from`. */
function page(from: number, count: number, hasMore: boolean): MealsPage {
  return {
    meals: Array.from({ length: count }, (_, i) => meal(from + i)),
    hasMore,
  }
}

describe('nextMealsOffset', () => {
  it('after a full first page with more: 50', () => {
    const first = page(0, 50, true)
    expect(nextMealsOffset(first, [first])).toBe(50)
  })

  it('after two full pages with more: 100', () => {
    const pages = [page(0, 50, true), page(50, 50, true)]
    expect(nextMealsOffset(pages[1] as MealsPage, pages)).toBe(100)
  })

  it('after a page with one meal removed (deleted): 49', () => {
    const first = page(0, 49, true)
    expect(nextMealsOffset(first, [first])).toBe(49)
  })

  it.each([
    ['20 without more', [page(0, 20, false)]],
    ['0 without more', [page(0, 0, false)]],
    [
      '50 with more, then 3 without more',
      [page(0, 50, true), page(50, 3, false)],
    ],
  ])('%s: undefined', (_, pages) => {
    const last = pages[pages.length - 1] as MealsPage
    expect(nextMealsOffset(last, pages)).toBeUndefined()
  })
})

describe('withoutMeal', () => {
  const data: InfiniteData<MealsPage, number> = {
    pages: [page(0, 3, true), page(3, 3, false)],
    pageParams: [0, 3],
  }

  it('removes the meal from the page it is in', () => {
    const target = meal(4)
    const result = withoutMeal(data, target.id)
    expect(result.pages[0]?.meals).toEqual(data.pages[0]?.meals)
    expect(result.pages[1]?.meals.map((m) => m.id)).toEqual([
      meal(3).id,
      meal(5).id,
    ])
  })

  it('an id that is not there leaves the same content', () => {
    expect(withoutMeal(data, meal(99).id)).toEqual(data)
  })

  it('keeps the page params and hasMore', () => {
    const result = withoutMeal(data, meal(0).id)
    expect(result.pageParams).toEqual([0, 3])
    expect(result.pages.map((p) => p.hasMore)).toEqual([true, false])
  })

  it('does not modify the input', () => {
    const before = structuredClone(data)
    withoutMeal(data, meal(1).id)
    withoutMeal(data, meal(4).id)
    expect(data).toEqual(before)
  })
})

describe('nextMealsOffset: bordes', () => {
  it('an empty last page that says there is more: the meals of the others', () => {
    const pages = [page(0, 50, true), page(50, 0, true)]
    expect(nextMealsOffset(pages[1] as MealsPage, pages)).toBe(50)
  })

  it('counts meals, not pages (three pages: 50 + 50 + 50)', () => {
    const pages = [page(0, 50, true), page(50, 50, true), page(100, 50, true)]
    expect(nextMealsOffset(pages[2] as MealsPage, pages)).toBe(150)
  })

  it('only the last page decides whether there is more', () => {
    // An earlier page with hasMore false (it can't happen from the server)
    // does not stop the paging.
    const pages = [page(0, 50, false), page(50, 50, true)]
    expect(nextMealsOffset(pages[1] as MealsPage, pages)).toBe(100)
  })
})

describe('withoutMeal: with several pages', () => {
  const three: InfiniteData<MealsPage, number> = {
    pages: [page(0, 50, true), page(50, 50, true), page(100, 10, false)],
    pageParams: [0, 50, 100],
  }

  function ids(p: MealsPage | undefined): string[] {
    return p?.meals.map((m) => m.id) ?? []
  }

  it('the last meal of a page: only that page loses it', () => {
    const result = withoutMeal(three, meal(49).id)
    expect(ids(result.pages[0])).toEqual(
      Array.from({ length: 49 }, (_, i) => meal(i).id),
    )
    expect(result.pages[1]).toEqual(three.pages[1])
    expect(result.pages[2]).toEqual(three.pages[2])
    expect(result.pages.map((p) => p.hasMore)).toEqual([true, true, false])
    expect(result.pageParams).toEqual([0, 50, 100])
  })

  it('a meal of the first page, with three pages loaded', () => {
    const result = withoutMeal(three, meal(0).id)
    expect(result.pages.map((p) => p.meals.length)).toEqual([49, 50, 10])
    expect(ids(result.pages[0])[0]).toBe(meal(1).id)
    expect(result.pages[1]).toEqual(three.pages[1])
    expect(result.pages[2]).toEqual(three.pages[2])
  })

  it('the only meal of the last page: the page stays, empty', () => {
    const data: InfiniteData<MealsPage, number> = {
      pages: [page(0, 50, true), page(50, 1, false)],
      pageParams: [0, 50],
    }
    const result = withoutMeal(data, meal(50).id)
    expect(result.pages).toHaveLength(2)
    expect(result.pages[1]).toEqual({ meals: [], hasMore: false })
    expect(result.pageParams).toEqual([0, 50])
    expect(
      nextMealsOffset(result.pages[1] as MealsPage, result.pages),
    ).toBeUndefined()
  })

  it('with more pages to load, the next offset is one less', () => {
    const data: InfiniteData<MealsPage, number> = {
      pages: [page(0, 50, true), page(50, 50, true)],
      pageParams: [0, 50],
    }
    const result = withoutMeal(data, meal(10).id)
    expect(nextMealsOffset(result.pages[1] as MealsPage, result.pages)).toBe(99)
  })

  it('an empty list stays empty', () => {
    const data: InfiniteData<MealsPage, number> = {
      pages: [page(0, 0, false)],
      pageParams: [0],
    }
    expect(withoutMeal(data, meal(0).id)).toEqual(data)
  })
})

// The paging through react-query itself (spec §14 #47), with a fake server
// that answers like fetchMealsPage (at most 51 rows from the offset, the
// extra one only says there is more). The options are the ones of
// useMealList.
describe('the paging with react-query', () => {
  function fakeServer(count: number) {
    let rows = Array.from({ length: count }, (_, i) => meal(i))
    const offsets: number[] = []
    return {
      offsets,
      remove(id: string) {
        rows = rows.filter((m) => m.id !== id)
      },
      fetchPage(offset: number): Promise<MealsPage> {
        offsets.push(offset)
        const slice = rows.slice(offset, offset + 51)
        return Promise.resolve({
          meals: slice.slice(0, 50),
          hasMore: slice.length > 50,
        })
      },
    }
  }

  function setup(count: number) {
    const server = fakeServer(count)
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity } },
    })
    const observer = new InfiniteQueryObserver(client, {
      queryKey: ['meals', 'list'],
      queryFn: ({ pageParam }) => server.fetchPage(pageParam),
      initialPageParam: 0,
      getNextPageParam: nextMealsOffset,
    })
    return { server, client, observer }
  }

  function loadedIds(client: QueryClient): string[] {
    const data = client.getQueryData<InfiniteData<MealsPage, number>>([
      'meals',
      'list',
    ])
    return data?.pages.flatMap((p) => p.meals.map((m) => m.id)) ?? []
  }

  it('"Ver más" asks from the meals loaded, until there are no more', async () => {
    const { server, client, observer } = setup(120)
    await observer.refetch()
    expect(observer.getCurrentResult().hasNextPage).toBe(true)
    await observer.fetchNextPage()
    await observer.fetchNextPage()
    expect(server.offsets).toEqual([0, 50, 100])
    expect(observer.getCurrentResult().hasNextPage).toBe(false)
    expect(loadedIds(client)).toEqual(
      Array.from({ length: 120 }, (_, i) => meal(i).id),
    )
  })

  it('exactly 100 meals: two pages and no "Ver más"', async () => {
    const { server, client, observer } = setup(100)
    await observer.refetch()
    await observer.fetchNextPage()
    expect(server.offsets).toEqual([0, 50])
    expect(observer.getCurrentResult().hasNextPage).toBe(false)
    expect(loadedIds(client)).toHaveLength(100)
  })

  it('after deleting, the refetch neither repeats nor skips a meal', async () => {
    const { server, client, observer } = setup(120)
    await observer.refetch()
    await observer.fetchNextPage()

    // What useDeleteMeal does once the server confirmed, with the list
    // inactive (the detail is shown): no read happens yet.
    const deleted = meal(10).id
    server.remove(deleted)
    client.setQueryData<InfiniteData<MealsPage, number>>(
      ['meals', 'list'],
      (old) => old && withoutMeal(old, deleted),
    )
    await client.invalidateQueries({ queryKey: ['meals', 'list'] })
    expect(server.offsets).toEqual([0, 50])
    expect(loadedIds(client)).toHaveLength(99)
    expect(loadedIds(client)).not.toContain(deleted)

    // Back in the list: the pages are read again from the first one, with
    // the offsets recomputed from what came back.
    await observer.refetch()
    expect(server.offsets).toEqual([0, 50, 0, 50])
    const expected = Array.from({ length: 101 }, (_, i) => meal(i).id).filter(
      (id) => id !== deleted,
    )
    expect(loadedIds(client)).toEqual(expected)

    await observer.fetchNextPage()
    expect(server.offsets.at(-1)).toBe(100)
    expect(loadedIds(client)).toHaveLength(119)
    expect(new Set(loadedIds(client)).size).toBe(119)
    expect(observer.getCurrentResult().hasNextPage).toBe(false)
  })
})

describe('detailBackFromState', () => {
  it('a detail opened from a mark of the chart, or of the chart of a meal', () => {
    expect(detailBackFromState({ back: 'glucose' })).toEqual({
      back: 'glucose',
    })
    const fromMeal = {
      back: 'meal',
      mealId: 'm1',
      eatenAt: '2026-11-27T16:05:00+00:00',
    }
    expect(detailBackFromState(fromMeal)).toEqual(fromMeal)
  })

  it('anything else is not one', () => {
    for (const state of [
      null,
      undefined,
      { fromHistory: true },
      { back: 'settings' },
      { back: 'Today' },
      { back: 'meal', mealId: 'm1' },
      { back: 'meal', mealId: 'm1', eatenAt: 'ayer' },
      { back: 'day', fromDay: '2026-12-12' },
      { back: 'day', fromDay: '2026-02-30', fromList: true },
      { back: 'day', fromDay: 'hoy', fromList: false },
      { back: 'day', fromDay: '2026-12-12', fromList: 'true' },
    ]) {
      expect(detailBackFromState(state)).toBeNull()
    }
  })

  it('a detail opened from a day (UX-190), without other keys', () => {
    const fromDay = { back: 'day', fromDay: '2026-12-12', fromList: true }
    expect(detailBackFromState(fromDay)).toEqual(fromDay)
    expect(detailBackFromState({ ...fromDay, editStart: true })).toEqual(
      fromDay,
    )
  })
})

describe('dayMealsFromList (UX-190)', () => {
  // 13:05 of 14/11 and 00:30 of 14/11 (03:30Z), and 23:59 of 13/11.
  const lunch = meal(1, { eaten_at: '2026-11-14T16:05:00+00:00' })
  const night = meal(2, { eaten_at: '2026-11-14T03:30:00+00:00' })
  const before = meal(3, { eaten_at: '2026-11-14T02:59:00+00:00' })
  const list = (meals: ListedMeal[], hasMore: boolean) => ({
    pages: [{ meals, hasMore }],
    pageParams: [0],
  })

  it('the records of the day of Buenos Aires, in the order of the list', () => {
    expect(
      dayMealsFromList(list([lunch, night, before], false), '2026-11-14'),
    ).toEqual([lunch, night])
    expect(
      dayMealsFromList(list([lunch, night, before], false), '2026-11-13'),
    ).toEqual([before])
  })

  it('nothing without the list, without the day, or with the day maybe going on in the next page', () => {
    expect(dayMealsFromList(undefined, '2026-11-14')).toBeUndefined()
    expect(dayMealsFromList(list([lunch], false), '2026-11-15')).toBeUndefined()
    expect(
      dayMealsFromList(list([lunch, night], true), '2026-11-14'),
    ).toBeUndefined()
    // The day before the last one is complete even with more pages.
    expect(
      dayMealsFromList(list([lunch, night, before], true), '2026-11-14'),
    ).toEqual([lunch, night])
  })
})

describe('afterDeleteTarget (UX-196)', () => {
  const day = (fromList: boolean) =>
    ({ back: 'day', fromDay: '2026-12-12', fromList }) as const
  const rows = (...ids: string[]) => ids.map((id) => ({ id }))

  it('from a day with something left, back to the day', () => {
    expect(
      afterDeleteTarget(day(true), rows('a', 'b', 'c'), ['a', 'b']),
    ).toEqual({ delta: -1 })
    expect(afterDeleteTarget(day(false), rows('a', 'c'), ['a'])).toEqual({
      delta: -1,
    })
  })

  it('from a day whose records are unknown, back to the day', () => {
    expect(afterDeleteTarget(day(true), undefined, ['a'])).toEqual({
      delta: -1,
    })
  })

  it('the only thing of the day: back to the list, or to /history if the day was not opened from it', () => {
    expect(afterDeleteTarget(day(true), rows('a', 'b'), ['a', 'b'])).toEqual({
      delta: -2,
    })
    // Already removed from the day by useDeleteEntry.
    expect(afterDeleteTarget(day(true), [], ['a'])).toEqual({ delta: -2 })
    expect(afterDeleteTarget(day(false), rows('a'), ['a'])).toEqual({
      replace: '/history',
    })
  })

  it('from the 24-hour chart, back to it; otherwise, to the list', () => {
    expect(afterDeleteTarget({ back: 'glucose' }, undefined, ['a'])).toEqual({
      delta: -1,
    })
    expect(
      afterDeleteTarget(
        { back: 'meal', mealId: 'm', eatenAt: '2026-12-12T16:05:00Z' },
        undefined,
        ['a'],
      ),
    ).toEqual({ replace: '/history' })
    expect(afterDeleteTarget(null, rows('a'), ['a'])).toEqual({
      replace: '/history',
    })
  })
})

describe('isFromHistoryList', () => {
  it('the state of a row of the list: true', () => {
    expect(isFromHistoryList({ fromHistory: true })).toBe(true)
  })

  it('with other keys besides fromHistory: true', () => {
    expect(isFromHistoryList({ fromHistory: true, other: 1 })).toBe(true)
  })

  // No state (from "Ver en el historial", a typed URL, a reopened app) or
  // anything else the browser history may hold.
  it.each([
    ['null', null],
    ['undefined', undefined],
    ['{}', {}],
    ["{ fromHistory: 'true' }", { fromHistory: 'true' }],
    ['{ fromHistory: false }', { fromHistory: false }],
    ['{ fromHistory: 1 }', { fromHistory: 1 }],
    ['{ fromHistory: undefined }', { fromHistory: undefined }],
    ['a string', 'fromHistory'],
    ['true', true],
    ['a number', 1],
    ['an array', [true]],
    ['an array of the state', [{ fromHistory: true }]],
  ])('%s: false', (_, state) => {
    expect(isFromHistoryList(state)).toBe(false)
  })
})

describe('isPlainLeftClick', () => {
  const plain = {
    button: 0,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
  }

  it('a plain left click (or a tap): true', () => {
    expect(isPlainLeftClick(plain)).toBe(true)
  })

  // The link acts as usual: a new tab or window with /history.
  it.each([
    ['Cmd', { metaKey: true }],
    ['Ctrl', { ctrlKey: true }],
    ['Shift', { shiftKey: true }],
    ['Alt', { altKey: true }],
    ['Ctrl and Shift', { ctrlKey: true, shiftKey: true }],
    ['the middle button', { button: 1 }],
    ['the right button', { button: 2 }],
    ['the middle button with Cmd', { button: 1, metaKey: true }],
  ])('%s: false', (_, overrides) => {
    expect(isPlainLeftClick({ ...plain, ...overrides })).toBe(false)
  })
})

// --- Added by the tester ---

describe('isFromHistoryList: bordes', () => {
  // pushState stores a structured clone, and a reload reads that clone back.
  it('the state of a row after the browser history clones it: true', () => {
    expect(isFromHistoryList(structuredClone({ fromHistory: true }))).toBe(true)
  })

  it.each([
    ["{ fromHistory: 'false' }", { fromHistory: 'false' }],
    ["{ fromHistory: '1' }", { fromHistory: '1' }],
    ['{ fromHistory: [true] }', { fromHistory: [true] }],
    [
      '{ fromHistory: { fromHistory: true } }',
      { fromHistory: { fromHistory: true } },
    ],
    ['{ FromHistory: true }', { FromHistory: true }],
    ['a Boolean object', { fromHistory: Object(true) as unknown }],
  ])('%s: false', (_, state) => {
    expect(isFromHistoryList(state)).toBe(false)
  })
})

// "← Historial" and the scroll restoration of react-router (spec §6.7
// "Scroll", §14 #47 (10)), with a memory router and the same mechanism
// ScrollRestoration uses: the router saves the scroll of the screen it
// leaves (by location.key) and, on each navigation, `restoreScrollPosition`
// says where to scroll (null: to the top). A row links with the state
// { fromHistory: true }; the detail goes back with navigate(-1) only if
// isFromHistoryList, and otherwise links to /history, as MealDetailPage.
describe('"← Historial" with the scroll restoration of react-router', () => {
  type Router = ReturnType<typeof createMemoryRouter>
  const id = meal(7).id

  function setup(initialEntry: string) {
    const router = createMemoryRouter(
      [{ path: '/' }, { path: '/history' }, { path: '/history/:mealId' }],
      { initialEntries: [initialEntry] },
    )
    const scroll = { y: 0 }
    router.enableScrollRestoration({}, () => scroll.y)
    return { router, scroll }
  }

  function openRow(router: Router) {
    return router.navigate(`/history/${id}`, { state: { fromHistory: true } })
  }

  function backToList(router: Router) {
    return isFromHistoryList(router.state.location.state)
      ? router.navigate(-1)
      : router.navigate('/history')
  }

  it('from a row: the detail opens at the top and the list comes back where it was', async () => {
    const { router, scroll } = setup('/history')
    scroll.y = 2400
    await openRow(router)
    expect(router.state.restoreScrollPosition).toBeNull()

    scroll.y = 900 // scrolled down the detail
    await backToList(router)
    expect(router.state.location.pathname).toBe('/history')
    expect(router.state.historyAction).toBe('POP')
    expect(router.state.restoreScrollPosition).toBe(2400)
  })

  it('forward to the detail again: it keeps the state and goes back again', async () => {
    const { router, scroll } = setup('/history')
    scroll.y = 2400
    await openRow(router)
    await backToList(router)
    await router.navigate(1)
    expect(router.state.location.pathname).toBe(`/history/${id}`)
    expect(isFromHistoryList(router.state.location.state)).toBe(true)

    await backToList(router)
    expect(router.state.restoreScrollPosition).toBe(2400)
  })

  it('from "Ver en el historial" (no state): the list opens at the top', async () => {
    const { router, scroll } = setup('/')
    scroll.y = 600
    await router.navigate(`/history/${id}`)
    expect(isFromHistoryList(router.state.location.state)).toBe(false)

    await backToList(router)
    expect(router.state.location.pathname).toBe('/history')
    expect(router.state.historyAction).toBe('PUSH')
    expect(router.state.restoreScrollPosition).toBeNull()
  })

  it('a typed URL or a reopened app (no state): the list opens at the top', async () => {
    const { router } = setup(`/history/${id}`)
    expect(isFromHistoryList(router.state.location.state)).toBe(false)
    await backToList(router)
    expect(router.state.historyAction).toBe('PUSH')
    expect(router.state.restoreScrollPosition).toBeNull()
  })

  it('"Historial" in the bar opens a new list at the top; a row from it goes back to it', async () => {
    const { router, scroll } = setup('/history')
    scroll.y = 2400
    await openRow(router)
    await router.navigate('/history') // the NavLink
    expect(router.state.restoreScrollPosition).toBeNull()

    scroll.y = 300
    await openRow(router)
    await backToList(router)
    expect(router.state.restoreScrollPosition).toBe(300)
  })

  it('after deleting (replace), the list opens at the top', async () => {
    const { router, scroll } = setup('/history')
    scroll.y = 2400
    await openRow(router)
    await router.navigate('/history', { replace: true })
    expect(router.state.location.pathname).toBe('/history')
    expect(isFromHistoryList(router.state.location.state)).toBe(false)
    expect(router.state.restoreScrollPosition).toBeNull()
  })
})

describe('appliedDoseText', () => {
  // Without trailing zeros: "7,00" can be read as "700" (UX-02).
  it.each([
    [8.5, '8,5\u00a0unidades'],
    [7, '7\u00a0unidades'],
    [128.24 / 15, '8,55\u00a0unidades'],
    [0, '0\u00a0unidades'],
    [1.005, '1,01\u00a0unidades'],
    [8.999, '9\u00a0unidades'],
    [0.5, '0,5\u00a0unidades'],
    [10, '10\u00a0unidades'],
    [1, '1\u00a0unidad'],
    [1.004, '1\u00a0unidad'],
  ])('%s → %s', (units, text) => {
    expect(appliedDoseText(units)).toBe(text)
  })

  it('null → "—"', () => {
    expect(appliedDoseText(null)).toBe('—')
  })

  it('never says "U"', () => {
    expect(appliedDoseText(7)).not.toMatch(/\bU\b/)
  })
})

// --- A row of the list (UX-11) ---

describe('appliedDoseParts', () => {
  it.each([
    [5.5, '5,5', 'unidades'],
    [7, '7', 'unidades'],
    [1, '1', 'unidad'],
    [1.004, '1', 'unidad'],
    [1.005, '1,01', 'unidades'],
    [0, '0', 'unidades'],
    [128.24 / 15, '8,55', 'unidades'],
  ])('%s → %s %s', (units, number, word) => {
    expect(appliedDoseParts(units)).toEqual({ number, word })
  })

  it('without an applied dose: null (the row shows "—")', () => {
    expect(appliedDoseParts(null)).toBeNull()
  })
})

describe('mealRowSubtitle and mealRowTimeLine (UX-191)', () => {
  // 16:05 UTC is 13:05 in Buenos Aires.
  it('a counted meal: only its carbs, never the calculated dose', () => {
    const m = meal(0, {
      total_carbs_g: 80.84,
      calculated_dose_units: 80.84 / 15,
      applied_dose_units: null,
    })
    expect(mealRowSubtitle(m)).toBe('81 g de HC')
    expect(mealRowTimeLine(m)).toBe('13:05 · 81 g de HC')
  })

  it('an old meal with an applied dose: only its carbs too', () => {
    const m = meal(0, { calculated_dose_units: 8.54, applied_dose_units: 8.55 })
    expect(mealRowTimeLine(m)).toBe('13:05 · 30 g de HC')
  })

  it('0 g de HC', () => {
    expect(
      mealRowTimeLine(meal(0, { total_carbs_g: 0, calculated_dose_units: 0 })),
    ).toBe('13:05 · 0 g de HC')
  })
})

describe('mealRowLabel', () => {
  // 16:05 UTC is 13:05 in Buenos Aires.
  it('a meal from before M18: its applied dose, said as the rapid (UX-234), without the calculated one', () => {
    expect(
      mealRowLabel(
        meal(0, {
          total_carbs_g: 80.84,
          calculated_dose_units: 80.84 / 15,
          applied_dose_units: 5.5,
          meal_items: [
            { position: 1, food_name: 'Pan de campo' },
            { position: 0, food_name: 'Arroz largo fino' },
          ],
        }),
      ),
    ).toBe(
      '13:05. Arroz largo fino, Pan de campo. 81 g de HC. Insulina rápida, 5,5 unidades.',
    )
  })

  it('without an applied dose (M18) nor rapid: only the carbs', () => {
    expect(mealRowLabel(meal(0, { applied_dose_units: null }))).toBe(
      '13:05. Arroz de prueba. 30 g de HC.',
    )
  })

  it('one unit', () => {
    expect(
      mealRowLabel(
        meal(0, {
          total_carbs_g: 15,
          calculated_dose_units: 1,
          applied_dose_units: 1,
        }),
      ),
    ).toContain('Insulina rápida, 1 unidad.')
  })
})

// --- The days of the list (spec §6.7, §14 #62) ---

describe('mealFoodsText', () => {
  it('the names in the order they were entered, not the order they came in', () => {
    expect(
      mealFoodsText(
        meal(0, {
          meal_items: [
            { position: 2, food_name: 'Manzana' },
            { position: 0, food_name: 'Arroz' },
            { position: 1, food_name: 'Pollo' },
          ],
        }),
      ),
    ).toBe('Arroz, Pollo, Manzana')
  })

  it('one food: only its name', () => {
    expect(mealFoodsText(meal(0))).toBe('Arroz de prueba')
  })

  it('the same food twice shows twice; names are shown as saved', () => {
    expect(
      mealFoodsText(
        meal(0, {
          meal_items: [
            { position: 0, food_name: 'Alfajor Marca, triple' },
            { position: 1, food_name: 'Alfajor Marca, triple' },
          ],
        }),
      ),
    ).toBe('Alfajor Marca, triple, Alfajor Marca, triple')
  })

  it('does not modify the meal', () => {
    const m = meal(0, {
      meal_items: [
        { position: 1, food_name: 'B' },
        { position: 0, food_name: 'A' },
      ],
    })
    const before = structuredClone(m)
    mealFoodsText(m)
    expect(m).toEqual(before)
  })
})

describe('groupMealsByDay', () => {
  function days(meals: ListedMeal[], hasMore: boolean) {
    return groupMealsByDay(meals, hasMore).map((d) => ({
      day: d.day,
      ids: d.meals.map((m) => m.id),
      complete: d.complete,
    }))
  }

  it('no meals: no days', () => {
    expect(groupMealsByDay([], false)).toEqual([])
    expect(groupMealsByDay([], true)).toEqual([])
  })

  it('around midnight of Buenos Aires (03:00 UTC)', () => {
    const meals = [
      meal(0, { eaten_at: '2026-11-15T03:00:00+00:00' }), // 15/11 00:00
      meal(1, { eaten_at: '2026-11-15T02:59:59.999+00:00' }), // 14/11 23:59
      meal(2, { eaten_at: '2026-11-14T03:00:00Z' }), // 14/11 00:00
      meal(3, { eaten_at: '2026-11-14T02:59:00Z' }), // 13/11 23:59
    ]
    expect(days(meals, false)).toEqual([
      { day: '2026-11-15', ids: [meal(0).id], complete: true },
      { day: '2026-11-14', ids: [meal(1).id, meal(2).id], complete: true },
      { day: '2026-11-13', ids: [meal(3).id], complete: true },
    ])
  })

  it('a UTC date of the next day is still the day before in Buenos Aires', () => {
    // 21:30 of the 14th in Buenos Aires is 00:30 UTC of the 15th.
    const meals = [meal(0, { eaten_at: '2026-11-15T00:30:00Z' })]
    expect(days(meals, false)[0]?.day).toBe('2026-11-14')
  })

  it('an offset other than UTC', () => {
    const meals = [
      meal(0, { eaten_at: '2026-11-14T23:30:00-03:00' }),
      meal(1, { eaten_at: '2026-11-15T01:30:00+01:00' }), // 14/11 21:30
    ]
    expect(days(meals, false)).toEqual([
      { day: '2026-11-14', ids: [meal(0).id, meal(1).id], complete: true },
    ])
  })

  it('across the change of year', () => {
    const meals = [
      meal(0, { eaten_at: '2027-01-01T03:00:00Z' }), // 01/01/2027 00:00
      meal(1, { eaten_at: '2027-01-01T02:30:00Z' }), // 31/12/2026 23:30
    ]
    expect(days(meals, false)).toEqual([
      { day: '2027-01-01', ids: [meal(0).id], complete: true },
      { day: '2026-12-31', ids: [meal(1).id], complete: true },
    ])
  })

  it('keeps the order of the list inside each day', () => {
    const meals = [
      meal(5, { eaten_at: '2026-11-14T20:00:00Z' }),
      meal(3, { eaten_at: '2026-11-14T16:00:00Z' }),
      meal(9, { eaten_at: '2026-11-14T16:00:00Z' }),
    ]
    expect(days(meals, false)[0]?.ids).toEqual([
      meal(5).id,
      meal(3).id,
      meal(9).id,
    ])
  })

  it('with a next page, only the day of the last meal is not complete', () => {
    const meals = [
      meal(0, { eaten_at: '2026-11-15T15:00:00Z' }),
      meal(1, { eaten_at: '2026-11-14T15:00:00Z' }),
      meal(2, { eaten_at: '2026-11-14T12:00:00Z' }),
    ]
    expect(days(meals, true).map((d) => [d.day, d.complete])).toEqual([
      ['2026-11-15', true],
      ['2026-11-14', false],
    ])
  })

  it('with a next page and a single day: that day is not complete', () => {
    const meals = Array.from({ length: 50 }, (_, i) =>
      meal(i, { eaten_at: '2026-11-14T15:00:00Z' }),
    )
    expect(days(meals, true)).toEqual([
      { day: '2026-11-14', ids: meals.map((m) => m.id), complete: false },
    ])
  })

  it('"Ver más" completes the day: the meals of the next page join it', () => {
    const first = [
      meal(0, { eaten_at: '2026-11-15T15:00:00Z' }),
      meal(1, { eaten_at: '2026-11-14T15:00:00Z' }),
    ]
    const second = [
      meal(2, { eaten_at: '2026-11-14T12:00:00Z' }),
      meal(3, { eaten_at: '2026-11-13T12:00:00Z' }),
    ]
    expect(days([...first, ...second], false)).toEqual([
      { day: '2026-11-15', ids: [meal(0).id], complete: true },
      { day: '2026-11-14', ids: [meal(1).id, meal(2).id], complete: true },
      { day: '2026-11-13', ids: [meal(3).id], complete: true },
    ])
    // With yet another page, the 13th is the one that waits.
    expect(days([...first, ...second], true).map((d) => d.complete)).toEqual([
      true,
      true,
      false,
    ])
  })

  it('does not modify the input', () => {
    const meals = [meal(0), meal(1)]
    const before = structuredClone(meals)
    groupMealsByDay(meals, true)
    expect(meals).toEqual(before)
  })
})

// --- Added by the tester ---

describe('groupMealsByDay: bordes', () => {
  it('the next page starts on another day: the day stays as it was, now complete', () => {
    // The first page ends at 14/11 00:00 (Buenos Aires); the next one starts
    // at 13/11 23:59:59,999, one millisecond before.
    const first = [
      meal(0, { eaten_at: '2026-11-14T15:00:00Z', total_carbs_g: 40 }),
      meal(1, { eaten_at: '2026-11-14T03:00:00Z', total_carbs_g: 20 }),
    ]
    const second = [
      meal(2, { eaten_at: '2026-11-14T02:59:59.999Z', total_carbs_g: 10 }),
    ]
    // Before "Ver más": the 14th waits, with no count nor total.
    const before = groupMealsByDay(first, true)
    expect(before.map((d) => [d.day, d.complete])).toEqual([
      ['2026-11-14', false],
    ])
    // After it: the 14th has the same two meals and shows them; the 13th
    // waits if there is yet another page.
    const after = groupMealsByDay([...first, ...second], true)
    expect(after.map((d) => [d.day, d.meals.length, d.complete])).toEqual([
      ['2026-11-14', 2, true],
      ['2026-11-13', 1, false],
    ])
  })
})

describe('the three kinds of record in the list (M17)', () => {
  function insulin(
    n: number,
    units = 4,
    type: 'rapid' | 'basal' = 'rapid',
  ): ListedMeal {
    return {
      kind: 'insulin_only',
      id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
      eaten_at: '2026-11-14T16:05:00+00:00',
      applied_dose_units: units,
      insulin_type: type,
    }
  }
  function uncounted(
    n: number,
    notes: string | null = null,
    units: number | null = null,
  ): ListedMeal {
    return {
      kind: 'unknown_carbs',
      id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
      eaten_at: '2026-11-14T16:05:00+00:00',
      applied_dose_units: units,
      notes,
    }
  }
  it('grouping by day keeps every kind', () => {
    const meals = [insulin(0), uncounted(1), meal(2)]
    const [day] = groupMealsByDay(meals, false)
    expect(day?.meals.map((m) => m.kind)).toEqual([
      'insulin_only',
      'unknown_carbs',
      'counted',
    ])
  })

  it('the rows of insulin alone', () => {
    expect(mealRowTitle(insulin(0))).toBe('Insulina rápida')
    expect(mealRowSubtitle(insulin(0))).toBeNull()
    expect(mealRowTimeLine(insulin(0))).toBe('13:05')
    expect(mealRowLabel(insulin(0, 4))).toBe(
      `13:05. Insulina rápida, ${appliedDoseText(4)}.`,
    )
    expect(mealRowLabel(insulin(0, 1))).toBe(
      `13:05. Insulina rápida, ${appliedDoseText(1)}.`,
    )
    expect(mealRowTitle(insulin(0, 20, 'basal'))).toBe('Insulina lenta')
    expect(mealRowLabel(insulin(0, 20, 'basal'))).toBe(
      `13:05. Insulina lenta, ${appliedDoseText(20)}.`,
    )
  })

  it('the name of a record, with the type of insulin when it is known (M18)', () => {
    expect(recordName('insulin_only', 'rapid')).toBe('Insulina rápida')
    expect(recordName('insulin_only', 'basal')).toBe('Insulina lenta')
    expect(recordName('counted', undefined)).toBe('Comida')
  })

  it('with a brand chosen, it goes after the time, and VoiceOver reads it after the type (#243)', () => {
    const names = { rapid_insulin_name: null, basal_insulin_name: 'Lantus' }
    const basal = insulin(0, 18, 'basal')
    expect(mealRowTimeLine(basal, names)).toBe('13:05 · Lantus')
    expect(mealRowLabel(basal, names)).toBe(
      `13:05. Insulina lenta, Lantus, ${appliedDoseText(18)}.`,
    )
    // The other insulin has no brand.
    expect(mealRowTimeLine(insulin(0), names)).toBe('13:05')
    expect(mealRowLabel(insulin(0, 4), names)).toBe(
      `13:05. Insulina rápida, ${appliedDoseText(4)}.`,
    )
  })

  it('the rows of a meal not counted', () => {
    expect(mealRowTitle(uncounted(0))).toBe('Comida sin conteo')
    expect(mealRowTitle(uncounted(0, 'Empanadas'))).toBe('Empanadas')
    expect(mealRowSubtitle(uncounted(0))).toBe('Sin conteo')
    expect(mealRowLabel(uncounted(0))).toBe(
      '13:05. Comida sin conteo. Sin conteo.',
    )
    expect(mealRowLabel(uncounted(0, 'Empanadas', 2.5))).toBe(
      `13:05. Empanadas. Sin conteo. Insulina rápida, ${appliedDoseText(2.5)}.`,
    )
  })

  it('a counted row keeps its texts', () => {
    const m = meal(0, { total_carbs_g: 30, calculated_dose_units: 2 })
    expect(mealRowTitle(m)).toBe(mealFoodsText(m))
    expect(mealRowSubtitle(m)).toBe('30 g de HC')
  })

  it('the name of each kind, for the detail and the link back', () => {
    expect(recordName('counted')).toBe('Comida')
    expect(recordName('insulin_only')).toBe('Insulina')
    expect(recordName('unknown_carbs')).toBe('Comida sin conteo')
  })

  it('the link back to a record keeps its kind, and an old entry has none', () => {
    const back = {
      back: 'meal',
      mealId: 'x',
      eatenAt: '2026-11-14T16:05:00+00:00',
    }
    expect(detailBackFromState({ ...back, kind: 'insulin_only' })).toEqual({
      ...back,
      kind: 'insulin_only',
    })
    expect(detailBackFromState(back)).toEqual(back)
    expect(detailBackFromState({ ...back, kind: 'snack' })).toBeNull()
  })
})

describe('lastBasalText', () => {
  // 2026-12-03 10:00 in Buenos Aires (UTC-3), a Thursday.
  const now = new Date('2026-12-03T13:00:00Z')

  it.each([
    ['2026-12-03T11:10:00Z', 18, 'hoy, 08:10 · 18 unidades'],
    ['2026-12-03T01:00:00Z', 18, 'ayer, 22:00 · 18 unidades'],
    ['2026-12-03T02:59:00Z', 20.5, 'ayer, 23:59 · 20,5 unidades'],
    ['2026-12-03T03:00:00Z', 18, 'hoy, 00:00 · 18 unidades'],
    ['2026-11-30T11:10:00Z', 1, 'lunes 30/11, 08:10 · 1 unidad'],
    ['2025-12-31T23:00:00Z', 16, 'miércoles 31/12/2025, 20:00 · 16 unidades'],
  ])('%s, %s units: "%s"', (eatenAt, units, text) => {
    expect(
      lastBasalText({ eaten_at: eatenAt, applied_dose_units: units }, now),
    ).toBe(text)
  })
})

describe('entryDeleteQuestion (UX-188)', () => {
  // 2026-12-03 10:00 in Buenos Aires (UTC-3), a Thursday.
  const now = new Date('2026-12-03T13:00:00Z')
  const AT = '2026-12-03T00:00:00Z' // ayer, 21:00
  const meal: SavedMeal = {
    id: 'm',
    eaten_at: AT,
    kind: 'unknown_carbs',
    applied_dose_units: null,
    notes: null,
  } as SavedMeal
  const insulin = (insulin_type: 'rapid' | 'basal'): SavedMeal =>
    ({
      id: insulin_type,
      eaten_at: AT,
      kind: 'insulin_only',
      insulin_type,
      applied_dose_units: 6,
    }) as SavedMeal

  it('one record alone: what is lost in general', () => {
    expect(entryDeleteQuestion([meal], now)).toEqual({
      question: '¿Borrar la comida de ayer a las 21:00?',
      detail: 'Deja de aparecer en el historial y no se puede deshacer.',
    })
    expect(entryDeleteQuestion([insulin('basal')], now)).toEqual({
      question: '¿Borrar la insulina de ayer a las 21:00?',
      detail: 'Deja de aparecer en el historial y no se puede deshacer.',
    })
  })

  it('several: what goes, in order', () => {
    expect(entryDeleteQuestion([meal, insulin('rapid')], now)).toEqual({
      question: '¿Borrar lo anotado ayer a las 21:00?',
      detail: 'Se borran la comida y la insulina rápida. No se puede deshacer.',
    })
    expect(
      entryDeleteQuestion([meal, insulin('rapid'), insulin('basal')], now),
    ).toEqual({
      question: '¿Borrar lo anotado ayer a las 21:00?',
      detail:
        'Se borran la comida, la insulina rápida y la insulina lenta. No se puede deshacer.',
    })
  })

  it('"a la" at one, and another day with its name', () => {
    const at = (eaten_at: string) =>
      entryDeleteQuestion(
        [insulin('rapid'), insulin('basal')].map((r) => ({ ...r, eaten_at })),
        now,
      )
    expect(at('2026-12-03T04:30:00Z')).toEqual({
      question: '¿Borrar lo anotado hoy a la 01:30?',
      detail:
        'Se borran la insulina rápida y la insulina lenta. No se puede deshacer.',
    })
    expect(at('2026-11-30T11:10:00Z').question).toContain(
      'el lunes 30/11 a las 08:10',
    )
  })
})

describe('inEntryOrder', () => {
  const AT = '2026-11-14T16:05:00.123+00:00'
  const insulin = (
    n: number,
    insulin_type: 'rapid' | 'basal',
    eaten_at = AT,
  ): ListedMeal => ({
    kind: 'insulin_only',
    id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
    eaten_at,
    applied_dose_units: 7,
    insulin_type,
  })
  const uncounted = (n: number): ListedMeal => ({
    kind: 'unknown_carbs',
    id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
    eaten_at: AT,
    applied_dose_units: null,
    notes: null,
  })
  const ids = (meals: ListedMeal[]) => meals.map((m) => m.id.slice(-2))

  it('basal, rapid, counted: counted, rapid, basal', () => {
    const counted = meal(3, { eaten_at: AT })
    expect(
      ids(inEntryOrder([insulin(1, 'basal'), insulin(2, 'rapid'), counted])),
    ).toEqual(['03', '02', '01'])
  })

  it('a meal not counted goes before the insulin too', () => {
    expect(ids(inEntryOrder([insulin(1, 'rapid'), uncounted(2)]))).toEqual([
      '02',
      '01',
    ])
  })

  it('the same instant written another way is the same entry', () => {
    const counted = meal(2, { eaten_at: '2026-11-14T16:05:00.123Z' })
    expect(ids(inEntryOrder([insulin(1, 'rapid'), counted]))).toEqual([
      '02',
      '01',
    ])
  })

  it('records with another eaten_at keep their place', () => {
    const later = insulin(1, 'basal', '2026-11-14T18:00:00+00:00')
    const earlier = meal(2, { eaten_at: '2026-11-14T12:00:00+00:00' })
    expect(ids(inEntryOrder([later, earlier]))).toEqual(['01', '02'])
  })

  it('an entry cut between two pages is ordered once they are joined', () => {
    const first: MealsPage = {
      meals: [
        meal(9, { eaten_at: '2026-11-14T20:00:00+00:00' }),
        insulin(1, 'basal'),
      ],
      hasMore: true,
    }
    const second: MealsPage = {
      meals: [insulin(2, 'rapid'), meal(3, { eaten_at: AT })],
      hasMore: false,
    }
    expect(ids(inEntryOrder([first, second].flatMap((p) => p.meals)))).toEqual([
      '09',
      '03',
      '02',
      '01',
    ])
  })

  it('records of the same rank keep the order they came in; the input is not modified', () => {
    const input = [
      insulin(1, 'rapid'),
      insulin(2, 'rapid'),
      meal(3, { eaten_at: AT }),
    ]
    const before = [...input]
    expect(ids(inEntryOrder(input))).toEqual(['03', '01', '02'])
    expect(input).toEqual(before)
  })

  it('an empty list', () => {
    expect(inEntryOrder([])).toEqual([])
  })
})

describe('groupDaysForHistory', () => {
  // Saturday 12/12/2026, 21:00 in Buenos Aires (Sunday 00:00 UTC): this
  // week starts on Monday 07/12 and the one before on Monday 30/11.
  const now = new Date('2026-12-13T00:00:00Z')

  function groups(days: string[], at = now) {
    return groupDaysForHistory(days, at).map((g) => ({
      title: g.title,
      days: g.days.map((d) => d.day),
    }))
  }

  it('no days: no groups', () => {
    expect(groupDaysForHistory([], now)).toEqual([])
  })

  it('this week and the one before, Monday to Sunday, then by month', () => {
    expect(
      groups([
        '2026-12-12',
        '2026-12-07', // Monday
        '2026-12-06', // Sunday of the week before
        '2026-11-30', // its Monday, of November
        '2026-11-29',
        '2026-11-02',
        '2026-10-31',
      ]),
    ).toEqual([
      { title: 'Esta semana', days: ['2026-12-12', '2026-12-07'] },
      { title: 'Semana pasada', days: ['2026-12-06', '2026-11-30'] },
      { title: 'Noviembre', days: ['2026-11-29', '2026-11-02'] },
      { title: 'Octubre', days: ['2026-10-31'] },
    ])
  })

  it('the days of this month before those two weeks go to the month', () => {
    // Monday 28/12: this week from 28/12, the one before from 21/12.
    const late = new Date('2026-12-28T15:00:00Z')
    expect(
      groups(['2026-12-28', '2026-12-21', '2026-12-20', '2026-12-01'], late),
    ).toEqual([
      { title: 'Esta semana', days: ['2026-12-28'] },
      { title: 'Semana pasada', days: ['2026-12-21'] },
      { title: 'Diciembre', days: ['2026-12-20', '2026-12-01'] },
    ])
  })

  it('each day with its row: today and yesterday are "Hoy" and "Ayer" (UX-243)', () => {
    expect(
      groupDaysForHistory(['2026-12-12', '2026-12-11', '2026-12-10'], now)[0]
        ?.days,
    ).toEqual([
      {
        day: '2026-12-12',
        name: 'Hoy',
        date: '12/12',
        label: 'Hoy, sábado 12 de diciembre',
      },
      {
        day: '2026-12-11',
        name: 'Ayer',
        date: '11/12',
        label: 'Ayer, viernes 11 de diciembre',
      },
      {
        day: '2026-12-10',
        name: 'Jueves',
        date: '10/12',
        label: 'Jueves 10 de diciembre',
      },
    ])
  })

  it('on 1/1, yesterday is "Ayer" in the group of its week', () => {
    // Friday 01/01/2027, 10:00 in Buenos Aires: 31/12/2026 is this week.
    const newYear = new Date('2027-01-01T13:00:00Z')
    expect(groupDaysForHistory(['2026-12-31'], newYear)).toEqual([
      {
        key: 'this-week',
        title: 'Esta semana',
        days: [
          {
            day: '2026-12-31',
            name: 'Ayer',
            date: '31/12',
            label: 'Ayer, jueves 31 de diciembre de 2026',
          },
        ],
      },
    ])
  })

  it('the days of Buenos Aires: a meal of Sunday 23:30 is of that week', () => {
    // Sunday 06/12 23:30 in Buenos Aires is Monday 07/12 02:30 UTC.
    const day = groupMealsByDay(
      [meal(0, { eaten_at: '2026-12-07T02:30:00Z' })],
      false,
    ).map((d) => d.day)
    expect(groups(day)).toEqual([
      { title: 'Semana pasada', days: ['2026-12-06'] },
    ])
  })

  it('a month of another year carries its year', () => {
    expect(groups(['2026-01-02', '2025-12-31', '2025-11-03'])).toEqual([
      { title: 'Enero', days: ['2026-01-02'] },
      { title: 'Diciembre 2025', days: ['2025-12-31'] },
      { title: 'Noviembre 2025', days: ['2025-11-03'] },
    ])
  })

  it('in January, the week before in December of the year before', () => {
    // Friday 08/01/2027, 10:00 in Buenos Aires: this week from Monday
    // 04/01/2027, the one before from Monday 28/12/2026.
    const january = new Date('2027-01-08T13:00:00Z')
    expect(
      groups(
        ['2027-01-05', '2027-01-01', '2026-12-28', '2026-12-27', '2026-11-30'],
        january,
      ),
    ).toEqual([
      { title: 'Esta semana', days: ['2027-01-05'] },
      { title: 'Semana pasada', days: ['2027-01-01', '2026-12-28'] },
      { title: 'Diciembre 2026', days: ['2026-12-27'] },
      { title: 'Noviembre 2026', days: ['2026-11-30'] },
    ])
  })

  it('a month cut by the page is completed by the next one, with one title', () => {
    const first = ['2026-12-12', '2026-12-01', '2026-11-20']
    expect(groups(first)).toEqual([
      { title: 'Esta semana', days: ['2026-12-12'] },
      { title: 'Semana pasada', days: ['2026-12-01'] },
      { title: 'Noviembre', days: ['2026-11-20'] },
    ])
    // The next page brings the rest of November and an older month.
    expect(groups([...first, '2026-11-05', '2026-10-14'])).toEqual([
      { title: 'Esta semana', days: ['2026-12-12'] },
      { title: 'Semana pasada', days: ['2026-12-01'] },
      { title: 'Noviembre', days: ['2026-11-20', '2026-11-05'] },
      { title: 'Octubre', days: ['2026-10-14'] },
    ])
  })

  it('the key of a group stays the same across pages', () => {
    const keys = (days: string[]) =>
      groupDaysForHistory(days, now).map((g) => g.key)
    expect(keys(['2026-12-12', '2026-12-01', '2026-11-20'])).toEqual([
      'this-week',
      'last-week',
      '2026-11',
    ])
    expect(
      keys(['2026-12-12', '2026-12-01', '2026-11-20', '2026-11-05']),
    ).toEqual(['this-week', 'last-week', '2026-11'])
  })

  it('does not modify the input', () => {
    const days = ['2026-12-12', '2026-12-01']
    groupDaysForHistory(days, now)
    expect(days).toEqual(['2026-12-12', '2026-12-01'])
  })
})

describe('dayRows (UX-195)', () => {
  // 16:05:00.123 UTC is 13:05 in Buenos Aires.
  const AT = '2026-11-14T16:05:00.123+00:00'
  const insulin = (
    n: number,
    insulin_type: 'rapid' | 'basal',
    units = 8,
    eaten_at = AT,
  ): ListedInsulin => ({
    kind: 'insulin_only',
    id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
    eaten_at,
    applied_dose_units: units,
    insulin_type,
  })
  const uncounted = (n: number, notes: string | null = null): ListedMeal => ({
    kind: 'unknown_carbs',
    id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
    eaten_at: AT,
    applied_dose_units: null,
    notes,
  })
  const counted = (n: number, eaten_at = AT) =>
    meal(n, { eaten_at, applied_dose_units: null, total_carbs_g: 128.24 })
  const shape = (rows: DayRow[]) =>
    rows.map((row) => [row.meal.id.slice(-2), row.rapid?.id.slice(-2) ?? null])

  it('a meal and its rapid at the same exact instant: one row', () => {
    const rows = dayRows([counted(1), insulin(2, 'rapid')])
    expect(shape(rows)).toEqual([['01', '02']])
    expect(dayRowUnits(rows[0] as DayRow)).toBe(8)
  })

  it('the same instant written another way joins too', () => {
    const rows = dayRows([
      counted(1),
      insulin(2, 'rapid', 8, '2026-11-14T13:05:00.123-03:00'),
    ])
    expect(shape(rows)).toEqual([['01', '02']])
  })

  it('a meal not counted joins its rapid too', () => {
    expect(shape(dayRows([uncounted(1), insulin(2, 'rapid')]))).toEqual([
      ['01', '02'],
    ])
  })

  it('a millisecond apart: not the same entry, two rows', () => {
    const rows = dayRows([
      counted(1),
      insulin(2, 'rapid', 8, '2026-11-14T16:05:00.124+00:00'),
    ])
    expect(shape(rows)).toEqual([
      ['01', null],
      ['02', null],
    ])
  })

  it('the basal never joins: meal with its rapid, then the basal alone', () => {
    const rows = dayRows([counted(1), insulin(2, 'rapid'), insulin(3, 'basal')])
    expect(shape(rows)).toEqual([
      ['01', '02'],
      ['03', null],
    ])
  })

  it('a meal and only a basal: two rows, the meal without units', () => {
    const rows = dayRows([counted(1), insulin(2, 'basal', 20)])
    expect(shape(rows)).toEqual([
      ['01', null],
      ['02', null],
    ])
    expect(dayRowUnits(rows[0] as DayRow)).toBeNull()
    expect(dayRowUnits(rows[1] as DayRow)).toBe(20)
  })

  it('insulin alone, without a meal at that instant: its own row', () => {
    expect(shape(dayRows([insulin(1, 'rapid')]))).toEqual([['01', null]])
  })

  it('an old entry with two rapids at the same instant: nothing joins', () => {
    expect(
      shape(dayRows([counted(1), insulin(2, 'rapid'), insulin(3, 'rapid')])),
    ).toEqual([
      ['01', null],
      ['02', null],
      ['03', null],
    ])
  })

  it('an old entry with two meals and one rapid: nothing joins', () => {
    expect(
      shape(dayRows([counted(1), uncounted(2), insulin(3, 'rapid')])),
    ).toEqual([
      ['01', null],
      ['02', null],
      ['03', null],
    ])
  })

  it('a meal from before M18 shows its saved dose and does not join', () => {
    const old = meal(1, { eaten_at: AT, applied_dose_units: 5.5 })
    const rows = dayRows([old, insulin(2, 'rapid')])
    expect(shape(rows)).toEqual([
      ['01', null],
      ['02', null],
    ])
    expect(dayRowUnits(rows[0] as DayRow)).toBe(5.5)
  })

  it('other instants keep their rows and their order', () => {
    const later = '2026-11-14T20:00:00+00:00'
    const rows = dayRows([
      counted(1, later),
      insulin(2, 'rapid', 3, later),
      insulin(3, 'basal'),
      counted(4),
      insulin(5, 'rapid'),
    ])
    expect(shape(rows)).toEqual([
      ['01', '02'],
      ['03', null],
      ['04', '05'],
    ])
  })

  it('no records: no rows; does not modify the input', () => {
    expect(dayRows([])).toEqual([])
    const input = [counted(1), insulin(2, 'rapid')]
    const before = structuredClone(input)
    dayRows(input)
    expect(input).toEqual(before)
  })

  it('what VoiceOver reads of a joined row, with the brand if chosen', () => {
    const food = meal(1, {
      eaten_at: AT,
      applied_dose_units: null,
      total_carbs_g: 128.24,
      meal_items: [
        { position: 0, food_name: 'Alfajor de chocolate' },
        { position: 1, food_name: 'Arroz largo fino' },
        { position: 2, food_name: 'Banana' },
      ],
    })
    expect(mealRowLabel(food, undefined, insulin(2, 'rapid'))).toBe(
      '13:05. Alfajor de chocolate, Arroz largo fino, Banana. 128 g de HC. Insulina rápida, 8 unidades.',
    )
    expect(
      mealRowLabel(
        food,
        { rapid_insulin_name: 'Fiasp', basal_insulin_name: null },
        insulin(2, 'rapid', 1),
      ),
    ).toBe(
      '13:05. Alfajor de chocolate, Arroz largo fino, Banana. 128 g de HC. Insulina rápida, Fiasp, 1 unidad.',
    )
    expect(
      mealRowLabel(
        uncounted(3, 'Empanadas'),
        undefined,
        insulin(4, 'rapid', 2.5),
      ),
    ).toBe('13:05. Empanadas. Sin conteo. Insulina rápida, 2,5 unidades.')
  })
  describe('the rapid of a meal, the same in its day and its detail (UX-234)', () => {
    const ids = (records: readonly { id: string }[]) =>
      records.map((record) => record.id.slice(-2))
    const display = (records: ListedMeal[]) =>
      detailParts(records).meals.map(({ meal, rapid }) => [
        meal.id.slice(-2),
        rapid,
      ])
    const old = (units: number) =>
      meal(1, { eaten_at: AT, applied_dose_units: units })

    it('a meal and its rapid: the rapid in the display, nothing in "Insulina"', () => {
      const records = [counted(1), insulin(2, 'rapid')]
      expect(joinedRapid(records)).toEqual({
        meal: records[0],
        rapid: records[1],
      })
      expect(display(records)).toEqual([['01', 8]])
      expect(detailParts(records).insulins).toEqual([])
    })

    it('with the basal of the same time: only the basal in "Insulina"', () => {
      const records = [counted(1), insulin(2, 'rapid'), insulin(3, 'basal', 20)]
      expect(display(records)).toEqual([['01', 8]])
      expect(ids(detailParts(records).insulins)).toEqual(['03'])
    })

    it('without a rapid at that time: "No anotada", also with a basal', () => {
      expect(display([counted(1)])).toEqual([['01', 'none']])
      const withBasal = [counted(1), insulin(2, 'basal', 20)]
      expect(joinedRapid(withBasal)).toBeNull()
      expect(display(withBasal)).toEqual([['01', 'none']])
      expect(ids(detailParts(withBasal).insulins)).toEqual(['02'])
    })

    it('a meal not counted with its rapid, or without one', () => {
      expect(display([uncounted(1), insulin(2, 'rapid', 2.5)])).toEqual([
        ['01', 2.5],
      ])
      expect(display([uncounted(1)])).toEqual([['01', 'none']])
    })

    it('a meal from before M18: its own dose, and a rapid of that time apart', () => {
      expect(display([old(7)])).toEqual([['01', 7]])
      const records = [old(7), insulin(2, 'rapid')]
      expect(joinedRapid(records)).toBeNull()
      expect(display(records)).toEqual([['01', 7]])
      expect(ids(detailParts(records).insulins)).toEqual(['02'])
    })

    it('an old entry with two rapids or two meals: no rapid in the display, nor "No anotada"', () => {
      const twoRapids = [counted(1), insulin(2, 'rapid'), insulin(3, 'rapid')]
      expect(joinedRapid(twoRapids)).toBeNull()
      expect(display(twoRapids)).toEqual([['01', 'apart']])
      expect(ids(detailParts(twoRapids).insulins)).toEqual(['02', '03'])
      const twoMeals = [counted(1), uncounted(2), insulin(3, 'rapid')]
      expect(display(twoMeals)).toEqual([
        ['01', 'apart'],
        ['02', 'apart'],
      ])
      expect(ids(detailParts(twoMeals).insulins)).toEqual(['03'])
      expect(display([counted(1), uncounted(2)])).toEqual([
        ['01', 'none'],
        ['02', 'none'],
      ])
    })

    it('insulin alone: no display, every insulin in "Insulina", in its order', () => {
      const records = [insulin(1, 'rapid', 4), insulin(2, 'basal', 18)]
      expect(joinedRapid(records)).toBeNull()
      expect(detailParts(records).meals).toEqual([])
      expect(ids(detailParts(records).insulins)).toEqual(['01', '02'])
      expect(detailParts([])).toEqual({ meals: [], insulins: [] })
    })

    it('the row of the day and the detail always say the same', () => {
      const entries: ListedMeal[][] = [
        [counted(1), insulin(2, 'rapid')],
        [counted(1), insulin(2, 'rapid', 3), insulin(3, 'basal', 20)],
        [counted(1)],
        [counted(1), insulin(2, 'basal', 20)],
        [uncounted(1), insulin(2, 'rapid', 2.5)],
        [uncounted(1, 'Empanadas')],
        [old(7)],
        [old(7), insulin(2, 'rapid')],
        [counted(1), insulin(2, 'rapid'), insulin(3, 'rapid')],
        [counted(1), uncounted(2), insulin(3, 'rapid')],
        [insulin(1, 'rapid', 4), insulin(2, 'basal', 18)],
      ]
      for (const records of entries) {
        const rows = dayRows(records)
        const parts = detailParts(records)
        // The units at the right of each meal: in its row, and in its display.
        expect(
          rows
            .filter((row) => row.meal.kind !== 'insulin_only')
            .map((row) => dayRowUnits(row)),
        ).toEqual(
          parts.meals.map(({ rapid }) =>
            typeof rapid === 'number' ? rapid : null,
          ),
        )
        // The insulins with a row of their own are the ones of "Insulina".
        expect(
          rows
            .filter((row) => row.meal.kind === 'insulin_only')
            .map((row) => row.meal),
        ).toEqual(parts.insulins)
      }
    })

    it('does not modify the input', () => {
      const input = [counted(1), insulin(2, 'rapid'), insulin(3, 'basal')]
      const before = structuredClone(input)
      detailParts(input)
      joinedRapid(input)
      expect(input).toEqual(before)
    })
  })
})
