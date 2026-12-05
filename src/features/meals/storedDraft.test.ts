import { describe, expect, it, vi } from 'vitest'
import type { Food } from '../../lib/foods.ts'
import { addToMealState, foodToAddToMeal } from '../../lib/mealHandoff.ts'
import type { MealCopyRequest } from './mealCopy.ts'
import {
  copiedMealForm,
  emptyEntryDraft,
  entryChanged,
  initialEntryForm,
  newClientKey,
  nextItemKey,
  parseStoredEntryDraft,
  type StoredEntryDraft,
} from './storedDraft.ts'
import { tableFoodAsMealFood } from './tableFoods.ts'

type CountedRequest = Extract<MealCopyRequest, { kind: 'counted' }>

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
    { key: 0, food: alfajor, quantityMode: 'units', quantityText: '0,5' },
    { key: 3, food: rice, quantityMode: 'grams', quantityText: '250' },
    { key: 4, food: tableApple, quantityMode: 'grams', quantityText: '1,' },
  ],
  correcting: null,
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
      correcting: null,
      clientKey: expect.stringMatching(UUID) as string,
      uncounted: null,
      rapidText: '',
      basalText: '',
      nextKey: 0,
      focusKey: null,
      notUsableFood: null,
      copyNotice: null,
    })
  })

  it('restores the stored draft as it was', () => {
    expect(initialEntryForm(draft, null)).toEqual({
      ...draft,
      nextKey: 5,
      focusKey: null,
      notUsableFood: null,
      copyNotice: null,
    })
  })

  it('adds the food from the photo at the end, with the focus on it', () => {
    const form = initialEntryForm(draft, alfajor)
    expect(form.items.slice(0, 3)).toEqual(draft.items)
    expect(form.items[3]).toEqual({
      key: 5,
      food: alfajor,
      quantityMode: 'units',
      quantityText: '',
    })
    expect(form.focusKey).toBe(5)
    expect(form.nextKey).toBe(6)
    expect(form.rapidText).toBe('8')
    expect(form.notUsableFood).toBeNull()
  })

  it('adds the food from the photo to an empty meal', () => {
    const form = initialEntryForm(null, banana)
    expect(form.items).toEqual([
      { key: 0, food: banana, quantityMode: 'grams', quantityText: '' },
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

  it('does not add a cooked food without how much it yields', () => {
    const noFactor = { ...rice, cooking_factor: null }
    expect(initialEntryForm(draft, noFactor)).toEqual({
      ...draft,
      nextKey: 5,
      focusKey: null,
      notUsableFood: { id: rice.id, name: rice.name },
      copyNotice: null,
    })
  })

  // "Usar en una comida" in the food detail (UX-17) sends the food with the
  // same navigation state as the photo, which survives a reload.
  it('"Usar en una comida": the food at the end, with the focus on it', () => {
    const state: unknown = JSON.parse(JSON.stringify(addToMealState(alfajor)))
    const form = initialEntryForm(draft, foodToAddToMeal(state))
    expect(form.items).toHaveLength(4)
    expect(form.items[3]).toEqual({
      key: 5,
      food: alfajor,
      quantityMode: 'units',
      quantityText: '',
    })
    expect(form.focusKey).toBe(5)
    expect(form.correcting).toBe(draft.correcting)
  })
})

// The meal being corrected (spec §6.7, "Corregir"), kept with the meal.
describe('copiedMealForm', () => {
  const request: CountedRequest = {
    kind: 'counted',
    mode: 'repeat',
    mealId: '00000000-0000-4000-8000-0000000000aa',
    eatenAt: '2026-11-15T11:30:00+00:00',
    appliedDoseUnits: 7,
    items: [
      {
        position: 0,
        food_id: rice.id,
        food_name: rice.name,
        quantity_mode: 'grams',
        units: null,
        grams: 250,
      },
      {
        position: 1,
        food_id: '00000000-0000-4000-8000-0000000000ff',
        food_name: 'Archivado de prueba',
        quantity_mode: 'grams',
        units: null,
        grams: 30,
      },
    ],
  }

  it('repeating replaces the meal in progress, with the notice of when it was eaten', () => {
    expect(copiedMealForm(draft, request, [rice, banana])).toEqual({
      items: [
        { key: 0, food: rice, quantityMode: 'grams', quantityText: '250' },
      ],
      correcting: null,
      clientKey: expect.stringMatching(UUID) as string,
      uncounted: null,
      // "Repetir" never brings a dose (M18): the rows start empty.
      rapidText: '',
      basalText: '',
      nextKey: 1,
      focusKey: null,
      notUsableFood: null,
      copyNotice: {
        repeatedFrom: request.eatenAt,
        skipped: [
          { foodName: 'Archivado de prueba', reason: 'NOT_IN_CATALOG' },
        ],
      },
    })
  })

  it('correcting keeps which meal it replaces, without "Copiaste…"', () => {
    const form = copiedMealForm(null, { ...request, mode: 'correct' }, [rice])
    expect(form.correcting).toEqual({
      mealId: request.mealId,
      eatenAt: request.eatenAt,
      appliedDose: { text: '7', value: 7 },
      // Kept in the notice of the correction, not in the passing notices.
      skipped: [{ foodName: 'Archivado de prueba', reason: 'NOT_IN_CATALOG' }],
    })
    // An old meal with its dose inside brings it to "Rápida" (M18).
    expect(form.rapidText).toBe('7')
    expect(form.basalText).toBe('')
    expect(form.copyNotice).toBeNull()
  })

  it('correcting a meal without a dose, or with 0, leaves "Rápida" empty', () => {
    for (const appliedDoseUnits of [null, 0]) {
      const form = copiedMealForm(
        null,
        { ...request, mode: 'correct', appliedDoseUnits },
        [rice],
      )
      expect(form.rapidText).toBe('')
    }
  })

  it('correcting a meal not counted: the box on with its description, replacing what was in progress', () => {
    const form = copiedMealForm(
      draft,
      {
        kind: 'unknown_carbs',
        mode: 'correct',
        mealId: request.mealId,
        eatenAt: request.eatenAt,
        appliedDoseUnits: 3,
        notes: 'Empanadas de prueba',
      },
      [],
    )
    expect(form).toEqual({
      items: [],
      correcting: {
        mealId: request.mealId,
        eatenAt: request.eatenAt,
        appliedDose: { text: '3', value: 3 },
        skipped: [],
      },
      clientKey: expect.stringMatching(UUID) as string,
      uncounted: { notesText: 'Empanadas de prueba' },
      rapidText: '3',
      basalText: '',
      nextKey: 0,
      focusKey: null,
      notUsableFood: null,
      copyNotice: null,
    })
    expect(form.clientKey).not.toBe(draft.clientKey)
    // What it loads is kept and read back as it was.
    const { items, correcting, clientKey, uncounted, rapidText, basalText } =
      form
    const stored = {
      items,
      correcting,
      clientKey,
      uncounted,
      rapidText,
      basalText,
    }
    expect(parseStoredEntryDraft(roundTrip(stored))).toEqual(stored)
  })

  it('correcting an insulin: only its row, replacing what was in progress', () => {
    const form = copiedMealForm(
      draft,
      {
        kind: 'insulin_only',
        mode: 'correct',
        mealId: request.mealId,
        eatenAt: request.eatenAt,
        insulinType: 'basal',
        appliedDoseUnits: 18.5,
      },
      [rice],
    )
    expect(form.items).toEqual([])
    expect(form.uncounted).toBeNull()
    expect(form.rapidText).toBe('')
    expect(form.basalText).toBe('18,5')
    expect(form.correcting).toEqual({
      kind: 'insulin',
      mealId: request.mealId,
      eatenAt: request.eatenAt,
      insulinType: 'basal',
      loaded: { text: '18,5', value: 18.5 },
    })
    expect(form.copyNotice).toBeNull()
    const { items, correcting, clientKey, uncounted, rapidText, basalText } =
      form
    const stored = {
      items,
      correcting,
      clientKey,
      uncounted,
      rapidText,
      basalText,
    }
    expect(parseStoredEntryDraft(roundTrip(stored))).toEqual(stored)
  })

  it('if nothing could be brought, the meal in progress stays and only the notices show', () => {
    for (const mode of ['repeat', 'correct'] as const) {
      const form = copiedMealForm(draft, { ...request, mode }, [banana])
      expect(form).toEqual({
        ...draft,
        nextKey: 5,
        focusKey: null,
        notUsableFood: null,
        copyNotice: {
          repeatedFrom: null,
          skipped: [
            { foodName: rice.name, reason: 'NOT_IN_CATALOG' },
            { foodName: 'Archivado de prueba', reason: 'NOT_IN_CATALOG' },
          ],
        },
      })
    }
  })

  it('if nothing could be brought to an empty Inicio, it stays empty', () => {
    const form = copiedMealForm(null, request, [])
    expect(form.items).toEqual([])
    expect(form.correcting).toBeNull()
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

  it('correcting an insulin, a food from the photo is not added', () => {
    const correcting = {
      kind: 'insulin' as const,
      mealId: '00000000-0000-4000-8000-0000000000bb',
      eatenAt: '2026-11-16T16:05:00.123Z',
      insulinType: 'rapid' as const,
      loaded: { text: '7', value: 7 },
    }
    const stored = { ...emptyEntryDraft(), correcting, rapidText: '7' }
    const form = initialEntryForm(stored, banana)
    expect(form.items).toEqual([])
    expect(form.focusKey).toBeNull()
    expect(form.clientKey).toBe(stored.clientKey)
  })

  it('a food from the photo that is not added keeps the key', () => {
    const noFactor = { ...rice, cooking_factor: null }
    expect(initialEntryForm(draft, noFactor).clientKey).toBe(draft.clientKey)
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

  it('a saved meal loaded (repeat or correct) is a new meal, with a new key', () => {
    const request: CountedRequest = {
      kind: 'counted',
      mode: 'repeat',
      mealId: '00000000-0000-4000-8000-0000000000aa',
      eatenAt: '2026-11-15T11:30:00+00:00',
      appliedDoseUnits: 7,
      items: [
        {
          position: 0,
          food_id: rice.id,
          food_name: rice.name,
          quantity_mode: 'grams',
          units: null,
          grams: 250,
        },
      ],
    }
    for (const mode of ['repeat', 'correct'] as const) {
      const form = copiedMealForm(draft, { ...request, mode }, [rice])
      expect(form.clientKey).toMatch(UUID)
      expect(form.clientKey).not.toBe(draft.clientKey)
    }
  })

  it('if nothing could be brought, the meal in progress keeps its key', () => {
    const request: CountedRequest = {
      kind: 'counted',
      mode: 'repeat',
      mealId: '00000000-0000-4000-8000-0000000000aa',
      eatenAt: '2026-11-15T11:30:00+00:00',
      appliedDoseUnits: null,
      items: [
        {
          position: 0,
          food_id: rice.id,
          food_name: rice.name,
          quantity_mode: 'grams',
          units: null,
          grams: 250,
        },
      ],
    }
    expect(copiedMealForm(draft, request, []).clientKey).toBe(draft.clientKey)
  })
})

describe('the draft of "Anotar" (M18)', () => {
  const KEY = '00000000-0000-4000-8000-0000000000aa'
  const item = {
    key: 0,
    food: banana,
    quantityMode: 'grams' as const,
    quantityText: '120',
  }
  const full: StoredEntryDraft = {
    items: [item],
    correcting: null,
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

  it('is read back as it was stored', () => {
    expect(parse(full)).toEqual(full)
    const corrected = { ...emptyEntryDraft(), correcting: insulinCorrection }
    expect(parse({ ...corrected, basalText: '18,5' })).toEqual({
      ...corrected,
      basalText: '18,5',
    })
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

  it('a draft of before M18 correcting a meal keeps its dose in "Rápida"', () => {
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
    expect(parse(old)).toEqual({
      ...full,
      correcting: meal,
      rapidText: '7',
      basalText: '',
    })
    // Without a dose, or with 0, "Rápida" stays empty.
    for (const appliedDose of [null, { text: '0', value: 0 }]) {
      expect(
        parse({ ...old, correcting: { ...meal, appliedDose } })?.rapidText,
      ).toBe('')
    }
    // A draft of after M18 keeps its row as it was, also empty.
    expect(parse({ ...old, rapidText: '', basalText: '' })?.rapidText).toBe('')
  })

  it('a correction without kind is a meal', () => {
    const meal = {
      mealId: '00000000-0000-4000-8000-0000000000cc',
      eatenAt: '2026-11-16T16:05:00.000Z',
      appliedDose: { text: '7', value: 7 },
      skipped: [],
    }
    expect(parse({ ...full, correcting: meal })?.correcting).toEqual(meal)
    // Kept before M18, with the date as it was loaded: read without it.
    expect(
      parse({
        ...full,
        correcting: { ...meal, eatenAtText: '2026-11-16T13:05' },
      })?.correcting,
    ).toEqual(meal)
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

  it('correcting an insulin, without items nor the box', () => {
    const corrected = {
      ...emptyEntryDraft(),
      correcting: insulinCorrection,
      basalText: '18,5',
    }
    expect(parse(corrected)).not.toBeNull()
    expect(parse({ ...corrected, items: [item] })).toBeNull()
    expect(parse({ ...corrected, uncounted: { notesText: '' } })).toBeNull()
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
