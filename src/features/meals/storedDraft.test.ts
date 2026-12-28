import { describe, expect, it, vi } from 'vitest'
import type { Food } from '../../lib/foods.ts'
import { addToMealState, foodToAddToMeal } from '../../lib/mealHandoff.ts'
import {
  editUnchanged,
  emptyEntryDraft,
  entryChanged,
  initialEntryForm,
  newClientKey,
  nextItemKey,
  parseStoredEditDraft,
  parseStoredEntryDraft,
  type StoredEditDraft,
  type StoredEntryDraft,
} from './storedDraft.ts'
import { tableFoodAsMealFood } from '../../lib/tableFoods.ts'
import { newItemDraft } from './mealDraft.ts'

vi.mock('../../lib/supabase.ts', () => ({ supabase: {} }))

// Invented data, not real foods.

const banana: Food = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Banana de prueba',
  brand: null,
  source: 'manual',
  state: 'as_eaten',
  carbs_per_100g: 20.2,
  cooking_factor: null,
  unit_weight_g: null,
  unit_label: null,
  reference_db: null,
  reference_code: null,
  reference_description: null,
  notes: null,
  photo_path: null,
  archived_at: null,
}

const alfajor: Food = {
  ...banana,
  id: '00000000-0000-4000-8000-000000000002',
  name: 'Alfajor de prueba',
  brand: 'Marca Inventada',
  source: 'label',
  carbs_per_100g: 58,
  unit_weight_g: 45,
  unit_label: 'alfajor',
  photo_path: 'user/photo.jpg',
}

const rice: Food = {
  ...banana,
  id: '00000000-0000-4000-8000-000000000003',
  name: 'Arroz de prueba',
  state: 'raw_cooked',
  carbs_per_100g: 78,
  cooking_factor: 2.6,
}

/** A uuid, as crypto.randomUUID() gives it. */
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

const tableApple = tableFoodAsMealFood({
  reference_db: 'usda_fdc',
  reference_code: '99999',
  description_original: 'Apple, invented',
  name_es: 'Manzana de prueba',
  state: 'as_eaten',
  carbs_per_100g: 11.4,
})

const draft: StoredEntryDraft = {
  items: [
    {
      key: 0,
      food: alfajor,
      quantityMode: 'units',
      weighedAs: 'cooked',
      quantityText: '0,5',
    },
    {
      key: 3,
      food: rice,
      quantityMode: 'grams',
      weighedAs: 'raw',
      quantityText: '250',
    },
    {
      key: 4,
      food: tableApple,
      quantityMode: 'grams',
      weighedAs: 'cooked',
      quantityText: '1,',
    },
  ],
  clientKey: '00000000-0000-4000-8000-0000000000dd',
  uncounted: null,
  rapidText: '8',
  basalText: '',
}

/** What sessionStorage gives back: the draft as JSON, parsed. */
function roundTrip(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value))
}

describe('nextItemKey', () => {
  it('is one more than the biggest key, or 0 without items', () => {
    expect(nextItemKey([])).toBe(0)
    expect(nextItemKey(draft.items)).toBe(5)
  })
})

describe('initialEntryForm', () => {
  it('starts empty without a draft', () => {
    expect(initialEntryForm(null, null)).toEqual({
      items: [],
      clientKey: expect.stringMatching(UUID) as string,
      uncounted: null,
      rapidText: '',
      basalText: '',
      nextKey: 0,
      focusKey: null,
    })
  })

  it('restores the stored draft as it was', () => {
    expect(initialEntryForm(draft, null)).toEqual({
      ...draft,
      nextKey: 5,
      focusKey: null,
    })
  })

  it('adds the food from the photo at the end, with the focus on it', () => {
    const form = initialEntryForm(draft, alfajor)
    expect(form.items.slice(0, 3)).toEqual(draft.items)
    expect(form.items[3]).toEqual({
      key: 5,
      food: alfajor,
      quantityMode: 'units',
      weighedAs: 'cooked',
      quantityText: '',
    })
    expect(form.focusKey).toBe(5)
    expect(form.nextKey).toBe(6)
    expect(form.rapidText).toBe('8')
  })

  it('adds the food from the photo to an empty meal', () => {
    const form = initialEntryForm(null, banana)
    expect(form.items).toEqual([
      {
        key: 0,
        food: banana,
        quantityMode: 'grams',
        weighedAs: 'cooked',
        quantityText: '',
      },
    ])
    expect(form.focusKey).toBe(0)
    expect(form.nextKey).toBe(1)
  })

  it('adds a food already in the meal as a second item', () => {
    const form = initialEntryForm(draft, rice)
    expect(form.items.filter((item) => item.food.id === rice.id)).toHaveLength(
      2,
    )
  })

  it('adds a food without how much it yields, weighed raw', () => {
    const noYield = { ...rice, cooking_factor: null }
    const form = initialEntryForm(draft, noYield)
    expect(form.items[3]).toEqual({
      key: 5,
      food: noYield,
      quantityMode: 'grams',
      weighedAs: 'raw',
      quantityText: '',
    })
    expect(form.focusKey).toBe(5)
  })

  // "Usar en una comida" in the food detail (UX-17) sends the food with the
  // same navigation state as the photo, which survives a reload.
  it('"Usar en una comida" of a food not saved yet: as picked in the search (UX-257)', () => {
    const state: unknown = JSON.parse(
      JSON.stringify(addToMealState(tableApple)),
    )
    const form = initialEntryForm(null, foodToAddToMeal(state))
    expect(form.items).toEqual([newItemDraft(0, tableApple)])
    expect(form.focusKey).toBe(0)
  })

  it('"Usar en una comida": the food at the end, with the focus on it', () => {
    const state: unknown = JSON.parse(JSON.stringify(addToMealState(alfajor)))
    const form = initialEntryForm(draft, foodToAddToMeal(state))
    expect(form.items).toHaveLength(4)
    expect(form.items[3]).toEqual({
      key: 5,
      food: alfajor,
      quantityMode: 'units',
      weighedAs: 'cooked',
      quantityText: '',
    })
    expect(form.focusKey).toBe(5)
  })
})

// The key of the meal in progress (spec §7.2): it is kept with the meal, so
// saving again after leaving Inicio does not create a second meal.
describe('the key of the meal in progress', () => {
  it('is kept and read back as it was', () => {
    expect(parseStoredEntryDraft(roundTrip(draft))?.clientKey).toBe(
      draft.clientKey,
    )
    expect(initialEntryForm(draft, null).clientKey).toBe(draft.clientKey)
  })

  it('a food that comes back from the photo is a change: a new key', () => {
    const key = initialEntryForm(draft, banana).clientKey
    expect(key).toMatch(UUID)
    expect(key).not.toBe(draft.clientKey)
  })

  it('a draft kept before choosing cooked or raw is read as cooked', () => {
    const items = draft.items.map((item) => {
      const old: Record<string, unknown> = { ...item }
      delete old.weighedAs
      return old
    })
    expect(parseStoredEntryDraft(roundTrip({ ...draft, items }))).toEqual({
      ...draft,
      items: draft.items.map((item) => ({ ...item, weighedAs: 'cooked' })),
    })
  })

  it('a meal kept before the key existed gets a new one', () => {
    const old: Record<string, unknown> = { ...draft }
    delete old.clientKey
    const parsed = parseStoredEntryDraft(roundTrip(old))
    expect(parsed?.clientKey).toMatch(UUID)
    expect(parsed?.items).toEqual(draft.items)
  })

  it.each([null, 'abc', 1, ''])(
    'gives null for a key that is not a uuid: %j',
    (value) => {
      expect(parseStoredEntryDraft({ ...draft, clientKey: value })).toBeNull()
    },
  )

  it('each new meal gets a different one', () => {
    const first = initialEntryForm(null, null).clientKey
    const second = initialEntryForm(null, banana).clientKey
    expect(first).toMatch(UUID)
    expect(second).toMatch(UUID)
    expect(first).not.toBe(second)
    expect(newClientKey()).not.toBe(newClientKey())
  })
})

describe('the draft of "Anotar" (M18)', () => {
  const KEY = '00000000-0000-4000-8000-0000000000aa'
  const item = {
    key: 0,
    food: banana,
    quantityMode: 'grams' as const,
    weighedAs: 'cooked' as const,
    quantityText: '120',
  }
  const full: StoredEntryDraft = {
    items: [item],
    clientKey: KEY,
    uncounted: null,
    rapidText: '7',
    basalText: '18',
  }
  const insulinCorrection = {
    kind: 'insulin' as const,
    mealId: '00000000-0000-4000-8000-0000000000bb',
    eatenAt: '2026-11-16T16:05:00.123Z',
    insulinType: 'basal' as const,
    loaded: { text: '18,5', value: 18.4999 },
  }
  const parse = (value: unknown) =>
    parseStoredEntryDraft(JSON.parse(JSON.stringify(value)) as unknown)

  it('a draft with a food of the table of France is read back', () => {
    const pizza = tableFoodAsMealFood({
      reference_db: 'ciqual',
      reference_code: '25000',
      description_original: 'Pizza, inventée',
      name_es: 'Pizza de prueba',
      state: 'as_eaten',
      carbs_per_100g: 27.5,
    })
    const withPizza = { ...full, items: [{ ...item, food: pizza }] }
    expect(parse(withPizza)).toEqual(withPizza)
  })

  it('is read back as it was stored', () => {
    expect(parse(full)).toEqual(full)
    // An older version wrote `correcting: null` when it corrected nothing.
    expect(parse({ ...full, correcting: null })).toEqual(full)
  })

  it('a draft of before M18 loses only its typed dose', () => {
    expect(
      parse({
        items: [item],
        appliedDoseText: '7',
        correcting: null,
        clientKey: KEY,
        uncounted: null,
      }),
    ).toEqual({ ...full, rapidText: '', basalText: '' })
    expect(
      parse({
        items: [],
        appliedDoseText: null,
        correcting: null,
        clientKey: KEY,
        uncounted: { notesText: 'Empanadas', appliedDoseText: '4' },
      }),
    ).toEqual({
      ...full,
      items: [],
      uncounted: { notesText: 'Empanadas' },
      rapidText: '',
      basalText: '',
    })
  })

  it('a draft of an older version correcting a saved record is dropped', () => {
    const meal = {
      mealId: '00000000-0000-4000-8000-0000000000cc',
      eatenAt: '2026-11-16T16:05:00.000Z',
      appliedDose: { text: '7', value: 7.0001 },
      skipped: [],
    }
    const old = {
      items: [item],
      appliedDoseText: '7',
      correcting: meal,
      clientKey: KEY,
      uncounted: null,
    }
    expect(parse(old)).toBeNull()
    expect(parse({ ...full, correcting: meal })).toBeNull()
    expect(
      parse({
        ...emptyEntryDraft(),
        correcting: insulinCorrection,
        basalText: '18,5',
      }),
    ).toBeNull()
  })

  it('without "Rápida" (before M18), its row is empty', () => {
    const old: Record<string, unknown> = { ...full }
    delete old.rapidText
    expect(parse(old)).toEqual({ ...full, rapidText: '' })
  })

  it('needs something: an item, the box on or a row of insulin', () => {
    const empty = emptyEntryDraft()
    expect(parse(empty)).toBeNull()
    expect(parse({ ...empty, rapidText: '  ', basalText: '' })).toBeNull()
    expect(parse({ ...empty, rapidText: '7' })).not.toBeNull()
    expect(parse({ ...empty, basalText: '18' })).not.toBeNull()
    expect(parse({ ...empty, uncounted: { notesText: '' } })).not.toBeNull()
  })

  it('the box only without items', () => {
    expect(parse({ ...full, uncounted: { notesText: '' } })).toBeNull()
  })

  it('entryChanged follows the items, the box and the rows', () => {
    const now = { ...full }
    expect(entryChanged(full, now)).toBe(false)
    expect(entryChanged(full, { ...now, items: [item] })).toBe(true)
    expect(entryChanged(full, { ...now, uncounted: { notesText: '' } })).toBe(
      true,
    )
    expect(entryChanged(full, { ...now, rapidText: '8' })).toBe(true)
    expect(entryChanged(full, { ...now, basalText: '' })).toBe(true)
  })
})

describe('the draft of "Editar" (M24)', () => {
  const editDraft: StoredEditDraft = {
    mealId: '00000000-0000-4000-8000-000000000101',
    clientKey: '00000000-0000-4000-8000-0000000000dd',
    items: draft.items,
    uncounted: null,
    rapidText: '8,55',
    basalText: '',
  }

  it('reads back what was stored', () => {
    expect(parseStoredEditDraft(roundTrip(editDraft))).toEqual(editDraft)
  })

  it('keeps an edit with everything emptied', () => {
    const empty = { ...editDraft, items: [], rapidText: '' }
    expect(parseStoredEditDraft(roundTrip(empty))).toEqual(empty)
  })

  it('reads the box on without items', () => {
    const box = { ...editDraft, items: [], uncounted: { notesText: 'Algo' } }
    expect(parseStoredEditDraft(roundTrip(box))).toEqual(box)
  })

  it('rejects what is not valid', () => {
    for (const value of [
      null,
      3,
      {},
      // The draft of "Anotar": without the entry it edits.
      roundTrip(draft),
      { ...editDraft, mealId: 'not-a-guid' },
      { ...editDraft, clientKey: undefined },
      { ...editDraft, rapidText: undefined },
      { ...editDraft, basalText: 7 },
      // The box only without items.
      { ...editDraft, uncounted: { notesText: '' } },
      { ...editDraft, uncounted: { notesText: 'x'.repeat(1000) }, items: [] },
      // Two items with the same key.
      { ...editDraft, items: [draft.items[0], draft.items[0]] },
      // Units where the food has no weight per unit.
      {
        ...editDraft,
        items: [
          {
            key: 0,
            food: banana,
            quantityMode: 'units',
            weighedAs: 'cooked',
            quantityText: '1',
          },
        ],
      },
    ]) {
      expect(
        parseStoredEditDraft(roundTrip(value)),
        JSON.stringify(value),
      ).toBeNull()
    }
  })
})

describe('editUnchanged', () => {
  const loaded = {
    items: [
      {
        key: 0,
        food: alfajor,
        quantityMode: 'units' as const,
        weighedAs: 'cooked' as const,
        quantityText: '0,5',
      },
      {
        key: 1,
        food: rice,
        quantityMode: 'grams' as const,
        weighedAs: 'cooked' as const,
        quantityText: '250',
      },
    ],
    uncounted: null,
    rapidText: '8,55',
    basalText: '18',
  }

  it('the same values, also in other objects and with other keys: unchanged', () => {
    expect(editUnchanged(loaded, loaded)).toBe(true)
    expect(
      editUnchanged(loaded, {
        ...roundTripOf(loaded),
        items: loaded.items.map((item, index) => ({
          ...item,
          key: index + 5,
          food: { ...item.food, carbs_per_100g: 99 },
        })),
      }),
    ).toBe(true)
    const box = { ...loaded, items: [], uncounted: { notesText: 'Algo' } }
    expect(
      editUnchanged(box, { ...box, uncounted: { notesText: 'Algo' } }),
    ).toBe(true)
  })

  it('any change: changed', () => {
    const [first, second] = loaded.items
    if (first === undefined || second === undefined) throw new Error('items')
    for (const now of [
      { ...loaded, items: [first] },
      { ...loaded, items: [second, first] },
      { ...loaded, items: [first, { ...second, food: banana }] },
      { ...loaded, items: [first, { ...second, quantityText: '250,0' }] },
      {
        ...loaded,
        items: [{ ...first, quantityMode: 'grams' as const }, second],
      },
      {
        ...loaded,
        items: [first, { ...second, weighedAs: 'raw' as const }],
      },
      { ...loaded, rapidText: '8,5' },
      { ...loaded, basalText: '' },
      { ...loaded, items: [], uncounted: { notesText: '' } },
    ]) {
      expect(editUnchanged(loaded, now)).toBe(false)
    }
    const box = { ...loaded, items: [], uncounted: { notesText: 'Algo' } }
    expect(
      editUnchanged(box, { ...box, uncounted: { notesText: 'Otra' } }),
    ).toBe(false)
    expect(editUnchanged(box, { ...box, uncounted: null })).toBe(false)
  })
})

function roundTripOf<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}
