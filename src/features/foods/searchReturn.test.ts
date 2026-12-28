import { createMemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  foodsEntryDelta,
  forgetFoodsEntryAhead,
  rememberFoodsEntry,
} from './searchReturn.ts'

// "‹ Alimentos" with the history and the scroll restoration of react-router
// (spec §6.5, UX-257), as in features/meals/history.test.ts. The browser
// keeps the position of each entry in history.state.idx; here it is counted
// from what the router does. The screens do what their effects do: Alimentos
// remembers its entry, and the detail of a food forgets one that is ahead.

const SEARCH = '/foods?q=papa'
const TABLE_FOOD = '/foods/table/usda_fdc/900001'
const SAVED = '/foods/00000000-0000-4000-8000-000000000001'

let idx = 0

beforeEach(() => {
  idx = 0
  vi.stubGlobal('window', {
    history: {
      get state() {
        return { idx }
      },
    },
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function setup(initialEntry: string) {
  const router = createMemoryRouter([{ path: '*' }], {
    initialEntries: [initialEntry],
  })
  const scroll = { y: 0 }
  router.enableScrollRestoration({}, () => scroll.y)

  function shown() {
    const { pathname } = router.state.location
    if (pathname === '/foods') rememberFoodsEntry()
    else if (/^\/foods\/.+(?<!\/edit)$/.test(pathname)) forgetFoodsEntryAhead()
  }
  shown()

  async function open(to: string, options: { replace?: boolean } = {}) {
    await router.navigate(to, options)
    if (options.replace !== true) idx += 1
    shown()
  }
  /** The gesture back. */
  async function swipeBack(entries = 1) {
    await router.navigate(-entries)
    idx -= entries
    shown()
  }
  /** "‹ Alimentos". */
  async function back() {
    const delta = foodsEntryDelta()
    if (delta === null) await open('/foods')
    else await swipeBack(-delta)
  }
  const where = () =>
    router.state.location.pathname + router.state.location.search
  return { router, scroll, open, swipeBack, back, where }
}

describe('"‹ Alimentos" of the detail of a food', () => {
  it('goes back to the search, with its text and where it was', async () => {
    const { router, scroll, open, back, where } = setup('/foods')
    await open(SEARCH, { replace: true })
    scroll.y = 1800
    await open(TABLE_FOOD)
    expect(router.state.restoreScrollPosition).toBeNull()

    scroll.y = 90
    await back()
    expect(where()).toBe(SEARCH)
    expect(router.state.restoreScrollPosition).toBe(1800)
  })

  it('also after "Editar" and "Guardar"', async () => {
    const { router, scroll, open, back, where } = setup(SEARCH)
    scroll.y = 1800
    await open(TABLE_FOOD)
    await open(`${TABLE_FOOD}/edit`)
    await open(SAVED, { replace: true })
    await back()
    expect(where()).toBe(SEARCH)
    expect(router.state.restoreScrollPosition).toBe(1800)
  })

  it('also after "Editar" and its "‹", and through the redirect to the copy', async () => {
    const { scroll, open, back, where } = setup(SEARCH)
    scroll.y = 1800
    await open(TABLE_FOOD)
    await open(SAVED, { replace: true })
    await open(`${SAVED}/edit`)
    await open(SAVED)
    await back()
    expect(where()).toBe(SEARCH)
  })

  it('goes back to the last Alimentos that was opened', async () => {
    const { open, back, where } = setup(SEARCH)
    await open(TABLE_FOOD)
    await open('/foods') // its tab
    await open(SAVED)
    await back()
    expect(where()).toBe('/foods')
  })

  it('without Alimentos behind (a reload), opens it', async () => {
    const { router, back, where } = setup(TABLE_FOOD)
    await back()
    expect(where()).toBe('/foods')
    expect(router.state.historyAction).toBe('PUSH')
  })

  it('never goes to an entry that another screen took', async () => {
    const { open, swipeBack, back, where } = setup(SEARCH)
    await open(TABLE_FOOD)
    await open('/foods')
    await swipeBack()
    // The place of that Alimentos is now of the edition, and the detail.
    await open(`${TABLE_FOOD}/edit`)
    await open(SAVED, { replace: true })
    await open(`${SAVED}/edit`)
    await open(SAVED, { replace: true })
    await back()
    expect(where()).toBe('/foods')
  })
})
