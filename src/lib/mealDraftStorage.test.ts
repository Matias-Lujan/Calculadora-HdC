import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  clearEditDraft,
  clearEditDraftOf,
  clearMealDraft,
  clearMealDraftOf,
  hasMealDraft,
  readEditDraft,
  readMealDraft,
  writeEditDraft,
  writeMealDraft,
} from './mealDraftStorage.ts'

// A minimal sessionStorage (Node has none).
function stubSessionStorage() {
  const values = new Map<string, string>()
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  }
  vi.stubGlobal('sessionStorage', storage)
  return storage
}

function failing() {
  throw new Error('SecurityError')
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('mealDraftStorage', () => {
  it('reads back what it wrote, and nothing after clearing it', () => {
    stubSessionStorage()
    expect(readMealDraft()).toBeNull()
    writeMealDraft({ items: [{ key: 0 }], eatenAtText: null })
    expect(readMealDraft()).toEqual({ items: [{ key: 0 }], eatenAtText: null })
    clearMealDraft()
    expect(readMealDraft()).toBeNull()
  })

  it('reads text that is not JSON as nothing', () => {
    const storage = stubSessionStorage()
    storage.setItem('meal-draft', '{not json')
    expect(readMealDraft()).toBeNull()
  })

  it('never throws if sessionStorage fails or is missing', () => {
    vi.stubGlobal('sessionStorage', {
      getItem: failing,
      setItem: failing,
      removeItem: failing,
    })
    expect(readMealDraft()).toBeNull()
    expect(() => writeMealDraft({ items: [] })).not.toThrow()
    expect(() => clearMealDraft()).not.toThrow()

    vi.stubGlobal('sessionStorage', undefined)
    expect(readMealDraft()).toBeNull()
    expect(() => writeMealDraft({ items: [] })).not.toThrow()
    expect(() => clearMealDraft()).not.toThrow()
  })

  it('has a meal in progress only with a stored draft with items (UX-20)', () => {
    const storage = stubSessionStorage()
    expect(hasMealDraft()).toBe(false)
    writeMealDraft({ items: [{ key: 0 }] })
    expect(hasMealDraft()).toBe(true)
    // "Sin contar hidratos" checked, without foods (M18).
    writeMealDraft({ items: [], uncounted: { notesText: '' } })
    expect(hasMealDraft()).toBe(true)
    // A row of insulin typed (M18).
    writeMealDraft({ items: [], uncounted: null, rapidText: '7' })
    expect(hasMealDraft()).toBe(true)
    writeMealDraft({ items: [], rapidText: '', basalText: ' 18 ' })
    expect(hasMealDraft()).toBe(true)
    for (const draft of [
      { items: [], rapidText: '  ', basalText: '' },
      { items: [], rapidText: 7 },
      { items: [] },
      { items: [], uncounted: null },
      { items: 'x' },
      {},
      [],
      3,
      null,
    ]) {
      writeMealDraft(draft)
      expect(hasMealDraft(), JSON.stringify(draft)).toBe(false)
    }
    storage.setItem('meal-draft', '{not json')
    expect(hasMealDraft()).toBe(false)
    clearMealDraft()
    expect(hasMealDraft()).toBe(false)
  })

  it('has no meal in progress if sessionStorage fails', () => {
    vi.stubGlobal('sessionStorage', { getItem: failing })
    expect(hasMealDraft()).toBe(false)
  })
})

describe('clearMealDraftOf', () => {
  const KEY = '00000000-0000-4000-8000-0000000000cc'

  it('clears the draft of that meal', () => {
    stubSessionStorage()
    writeMealDraft({ items: [{ key: 0 }], clientKey: KEY })
    clearMealDraftOf(KEY)
    expect(readMealDraft()).toBeNull()
  })

  it('keeps the draft of another meal, or one without a key', () => {
    stubSessionStorage()
    const other = {
      items: [{ key: 0 }],
      clientKey: '00000000-0000-4000-8000-0000000000dd',
    }
    writeMealDraft(other)
    clearMealDraftOf(KEY)
    expect(readMealDraft()).toEqual(other)
    writeMealDraft({ items: [{ key: 0 }] })
    clearMealDraftOf(KEY)
    expect(readMealDraft()).toEqual({ items: [{ key: 0 }] })
  })

  it('without a draft, or if the storage fails, does nothing', () => {
    stubSessionStorage()
    expect(() => clearMealDraftOf(KEY)).not.toThrow()
    vi.stubGlobal('sessionStorage', {
      getItem: failing,
      setItem: failing,
      removeItem: failing,
    })
    expect(() => clearMealDraftOf(KEY)).not.toThrow()
  })
})

describe('the draft of "Editar" (M24)', () => {
  const KEY = '00000000-0000-4000-8000-0000000000cc'

  it('reads back what it wrote, and nothing after clearing it', () => {
    stubSessionStorage()
    expect(readEditDraft()).toBeNull()
    writeEditDraft({ mealId: 'x', items: [] })
    expect(readEditDraft()).toEqual({ mealId: 'x', items: [] })
    clearEditDraft()
    expect(readEditDraft()).toBeNull()
  })

  it('and the draft of "Anotar" never touch each other', () => {
    stubSessionStorage()
    const entry = { items: [{ key: 0 }], clientKey: KEY }
    const edit = { mealId: 'x', items: [{ key: 1 }], clientKey: KEY }
    writeMealDraft(entry)
    writeEditDraft(edit)
    expect(readMealDraft()).toEqual(entry)
    expect(readEditDraft()).toEqual(edit)
    // Both with the same key: clearing one by its key keeps the other.
    clearEditDraftOf(KEY)
    expect(readEditDraft()).toBeNull()
    expect(readMealDraft()).toEqual(entry)
    writeEditDraft(edit)
    clearMealDraftOf(KEY)
    expect(readMealDraft()).toBeNull()
    expect(readEditDraft()).toEqual(edit)
    writeMealDraft(entry)
    clearMealDraft()
    expect(readEditDraft()).toEqual(edit)
    writeMealDraft(entry)
    clearEditDraft()
    expect(readMealDraft()).toEqual(entry)
    // An edit in progress is not a meal in progress on Hoy.
    clearMealDraft()
    writeEditDraft({ items: [{ key: 0 }], rapidText: '7' })
    expect(hasMealDraft()).toBe(false)
  })

  it('clearEditDraftOf keeps the edit with another key', () => {
    stubSessionStorage()
    const other = {
      items: [],
      clientKey: '00000000-0000-4000-8000-0000000000dd',
    }
    writeEditDraft(other)
    clearEditDraftOf(KEY)
    expect(readEditDraft()).toEqual(other)
  })

  it('never throws if sessionStorage fails', () => {
    vi.stubGlobal('sessionStorage', {
      getItem: failing,
      setItem: failing,
      removeItem: failing,
    })
    expect(readEditDraft()).toBeNull()
    expect(() => writeEditDraft({ items: [] })).not.toThrow()
    expect(() => clearEditDraft()).not.toThrow()
    expect(() => clearEditDraftOf(KEY)).not.toThrow()
  })
})
