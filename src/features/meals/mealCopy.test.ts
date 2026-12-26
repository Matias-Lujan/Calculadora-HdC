import { describe, expect, it, vi } from 'vitest'
import type { Food } from '../../lib/foods.ts'
import {
  copyMealItems,
  editForm,
  editableEntry,
  skippedSlots,
  type EditableEntry,
} from './mealCopy.ts'
import type { CopyableMealItem, SavedMeal, SavedMealItem } from './types.ts'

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
  carbs_per_100g: 58,
  unit_weight_g: 45,
  unit_label: 'alfajor',
}

const rice: Food = {
  ...banana,
  id: '00000000-0000-4000-8000-000000000003',
  name: 'Arroz de prueba',
  state: 'raw_cooked',
  carbs_per_100g: 78,
  cooking_factor: 2.6,
}

const inGrams = (
  position: number,
  food: Food,
  grams: number,
): CopyableMealItem => ({
  position,
  food_id: food.id,
  food_name: food.name,
  quantity_mode: 'grams',
  units: null,
  grams,
  weighed_as: 'cooked',
})

const inUnits = (
  position: number,
  food: Food,
  units: number,
): CopyableMealItem => ({
  position,
  food_id: food.id,
  food_name: food.name,
  quantity_mode: 'units',
  units,
  grams: units * (food.unit_weight_g ?? 1),
  weighed_as: 'cooked',
})

describe('copyMealItems', () => {
  it('copies each item with today’s food and its quantity as entered, in order, with keys from 0', () => {
    const today = { ...rice, carbs_per_100g: 80, cooking_factor: 3 }
    const copy = copyMealItems(
      [
        inUnits(2, alfajor, 0.5),
        inGrams(0, rice, 250),
        inGrams(1, banana, 120),
      ],
      [banana, alfajor, today],
    )
    expect(copy.skipped).toEqual([])
    expect(copy.items).toEqual([
      {
        key: 0,
        food: today,
        quantityMode: 'grams',
        weighedAs: 'cooked',
        quantityText: '250',
      },
      {
        key: 1,
        food: banana,
        quantityMode: 'grams',
        weighedAs: 'cooked',
        quantityText: '120',
      },
      {
        key: 2,
        food: alfajor,
        quantityMode: 'units',
        weighedAs: 'cooked',
        quantityText: '0,5',
      },
    ])
  })

  it('the quantity exact, as the field writes it', () => {
    const copy = copyMealItems(
      [inGrams(0, banana, 1250.5), inGrams(1, banana, 0.1 + 0.2)],
      [banana],
    )
    expect(copy.items.map((item) => item.quantityText)).toEqual([
      '1.250,5',
      '0,30000000000000004',
    ])
  })

  it('an item in grams of a food that has a weight per unit today stays in grams', () => {
    const copy = copyMealItems([inGrams(0, alfajor, 30)], [alfajor])
    expect(copy.items[0]?.quantityMode).toBe('grams')
  })

  it('the same food twice is copied twice', () => {
    const copy = copyMealItems(
      [inGrams(0, banana, 100), inGrams(1, banana, 50)],
      [banana],
    )
    expect(copy.items).toHaveLength(2)
  })

  it('does not copy a food that is not in the catalog (archived or gone)', () => {
    const copy = copyMealItems(
      [inGrams(0, banana, 100), inGrams(1, rice, 200)],
      [rice],
    )
    expect(copy.items.map((item) => item.food)).toEqual([rice])
    expect(copy.items[0]?.key).toBe(0)
    expect(copy.skipped).toEqual([
      { foodName: banana.name, reason: 'NOT_IN_CATALOG' },
    ])
  })

  it('does not copy a cooked food without how much it yields today', () => {
    const noYield = { ...rice, cooking_factor: null }
    const copy = copyMealItems([inGrams(0, rice, 200)], [noYield])
    expect(copy.items).toEqual([])
    expect(copy.skipped).toEqual([
      { foodName: rice.name, reason: 'MISSING_COOKING_FACTOR' },
    ])
  })

  it('weighed raw: copied raw, also without how much it yields today', () => {
    const saved = { ...inGrams(0, rice, 70), weighed_as: 'raw' as const }
    for (const food of [rice, { ...rice, cooking_factor: null }]) {
      const copy = copyMealItems([saved], [food])
      expect(copy.skipped).toEqual([])
      expect(copy.items).toEqual([
        {
          key: 0,
          food,
          quantityMode: 'grams',
          weighedAs: 'raw',
          quantityText: '70',
        },
      ])
    }
  })

  it('weighed raw, of a food that is not cooked today: in grams', () => {
    const saved = { ...inGrams(0, rice, 70), weighed_as: 'raw' as const }
    const today = { ...rice, state: 'as_eaten' as const, cooking_factor: null }
    expect(copyMealItems([saved], [today]).items[0]).toMatchObject({
      quantityMode: 'grams',
      weighedAs: 'cooked',
      quantityText: '70',
    })
  })

  it('does not copy an item in units if the food has no weight per unit today', () => {
    const noUnit = { ...alfajor, unit_weight_g: null }
    const copy = copyMealItems([inUnits(0, alfajor, 1)], [noUnit])
    expect(copy.items).toEqual([])
    expect(copy.skipped).toEqual([
      { foodName: alfajor.name, reason: 'NO_UNIT_WEIGHT' },
    ])
  })

  it('nor if the food is cooked now (always in grams)', () => {
    const cooked = {
      ...alfajor,
      state: 'raw_cooked' as const,
      cooking_factor: 2,
    }
    const copy = copyMealItems([inUnits(0, alfajor, 1)], [cooked])
    expect(copy.skipped).toEqual([
      { foodName: alfajor.name, reason: 'NO_UNIT_WEIGHT' },
    ])
  })

  it('uses the saved name in the notice, not today’s', () => {
    const renamed = { ...rice, name: 'Arroz nuevo', cooking_factor: null }
    const copy = copyMealItems([inGrams(0, rice, 200)], [renamed])
    expect(copy.skipped[0]?.foodName).toBe('Arroz de prueba')
  })

  it('reports every item not copied, in order', () => {
    const copy = copyMealItems(
      [inGrams(1, rice, 200), inGrams(0, banana, 100), inUnits(2, alfajor, 1)],
      [
        { ...rice, cooking_factor: null },
        { ...alfajor, unit_weight_g: null },
      ],
    )
    expect(copy.items).toEqual([])
    expect(copy.skipped.map((item) => item.reason)).toEqual([
      'NOT_IN_CATALOG',
      'MISSING_COOKING_FACTOR',
      'NO_UNIT_WEIGHT',
    ])
  })
})

describe('editableEntry', () => {
  const AT = '2026-11-15T16:05:07.123+00:00'
  const id = (n: number) => `00000000-0000-4000-8000-00000000010${n}`

  const savedItem = (item: CopyableMealItem): SavedMealItem => ({
    ...item,
    food_brand: null,
    food_state: 'as_eaten',
    unit_weight_g: null,
    carbs_per_100g: 20,
    cooking_factor: null,
    effective_carbs_per_100g: 20,
    carbs_g: item.grams * 0.2,
  })

  const counted = (
    n: number,
    applied: number | null = null,
    items: CopyableMealItem[] = [inGrams(0, banana, 120)],
  ): SavedMeal => ({
    kind: 'counted',
    id: id(n),
    eaten_at: AT,
    total_carbs_g: 24,
    calculated_dose_units: 2.4,
    applied_dose_units: applied,
    carb_ratio_g_per_unit: 10,
    meal_items: items.map(savedItem),
  })

  const uncounted = (
    n: number,
    notes: string | null,
    applied: number | null = null,
  ): SavedMeal => ({
    kind: 'unknown_carbs',
    id: id(n),
    eaten_at: AT,
    applied_dose_units: applied,
    notes,
  })

  const insulin = (
    n: number,
    type: 'rapid' | 'basal',
    units: number,
  ): SavedMeal => ({
    kind: 'insulin_only',
    id: id(n),
    eaten_at: AT,
    applied_dose_units: units,
    insulin_type: type,
  })

  it('a meal with its rapid and basal insulin: one entry, with every id and the exact instant', () => {
    const meal = counted(1)
    const entry = editableEntry([
      meal,
      insulin(2, 'rapid', 8.55),
      insulin(3, 'basal', 18),
    ])
    expect(entry).toEqual({
      ids: [id(1), id(2), id(3)],
      eatenAt: AT,
      meal: {
        kind: 'counted',
        items: meal.kind === 'counted' ? meal.meal_items : [],
      },
      rapid: { text: '8,55', value: 8.55 },
      basal: { text: '18', value: 18 },
    })
  })

  it('only an insulin: no meal', () => {
    expect(editableEntry([insulin(1, 'basal', 7)])).toEqual({
      ids: [id(1)],
      eatenAt: AT,
      meal: null,
      rapid: null,
      basal: { text: '7', value: 7 },
    })
  })

  it('a meal not counted, with and without its description', () => {
    expect(editableEntry([uncounted(1, 'Empanadas')])?.meal).toEqual({
      kind: 'unknown_carbs',
      notes: 'Empanadas',
    })
    expect(editableEntry([uncounted(1, null)])?.meal).toEqual({
      kind: 'unknown_carbs',
      notes: null,
    })
  })

  it('a meal of before M18 with its dose inside: the dose is the rapid, exact', () => {
    const entry = editableEntry([counted(1, 6.93)])
    expect(entry?.rapid).toEqual({ text: '6,93', value: 6.93 })
    expect(entry?.basal).toBeNull()
    expect(editableEntry([uncounted(1, null, 6.93)])?.rapid).toEqual({
      text: '6,93',
      value: 6.93,
    })
  })

  it('a meal of before M18 with a dose of 0 or none: no rapid', () => {
    expect(editableEntry([counted(1, 0)])?.rapid).toBeNull()
    expect(editableEntry([counted(1, null)])?.rapid).toBeNull()
    // Then a rapid apart is its only rapid.
    expect(
      editableEntry([counted(1, 0), insulin(2, 'rapid', 4)])?.rapid,
    ).toEqual({ text: '4', value: 4 })
  })

  it('cannot be edited in one sheet: two meals, two rapids, two basals, or an old dose and a rapid apart', () => {
    expect(editableEntry([counted(1), uncounted(2, null)])).toBeNull()
    expect(
      editableEntry([insulin(1, 'rapid', 3), insulin(2, 'rapid', 4)]),
    ).toBeNull()
    expect(
      editableEntry([insulin(1, 'basal', 3), insulin(2, 'basal', 4)]),
    ).toBeNull()
    expect(editableEntry([counted(1, 6.93), insulin(2, 'rapid', 4)])).toBeNull()
    // An old dose and a basal apart can.
    expect(
      editableEntry([counted(1, 6.93), insulin(2, 'basal', 18)]),
    ).toMatchObject({ rapid: { value: 6.93 }, basal: { value: 18 } })
  })

  it('without records: null', () => {
    expect(editableEntry([])).toBeNull()
  })
})

describe('editForm', () => {
  const UUID =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

  const entry = (
    meal: EditableEntry['meal'],
    rapid: EditableEntry['rapid'] = null,
    basal: EditableEntry['basal'] = null,
  ): EditableEntry => ({
    ids: ['00000000-0000-4000-8000-000000000101'],
    eatenAt: '2026-11-15T16:05:00.000Z',
    meal,
    rapid,
    basal,
  })

  it('a counted meal: its items as copied, the insulins as loaded and a new key', () => {
    const rapid = { text: '8,55', value: 8.55 }
    const basal = { text: '18', value: 18 }
    const form = editForm(
      entry(
        {
          kind: 'counted',
          items: [inGrams(1, banana, 120), inUnits(0, alfajor, 0.5)],
        },
        rapid,
        basal,
      ),
      [banana, alfajor],
    )
    expect(form.items).toEqual([
      {
        key: 0,
        food: alfajor,
        quantityMode: 'units',
        weighedAs: 'cooked',
        quantityText: '0,5',
      },
      {
        key: 1,
        food: banana,
        quantityMode: 'grams',
        weighedAs: 'cooked',
        quantityText: '120',
      },
    ])
    expect(form.skipped).toEqual([])
    expect(form.uncounted).toBeNull()
    expect(form.rapidText).toBe('8,55')
    expect(form.basalText).toBe('18')
    expect(form.loaded).toEqual({ rapid, basal })
    expect(form.clientKey).toMatch(UUID)
    expect(editForm(entry(null), []).clientKey).not.toBe(form.clientKey)
  })

  it('each item not brought, with its reason, after the copied item before it', () => {
    const archived = { ...banana, id: '00000000-0000-4000-8000-0000000000ee' }
    const noUnit = { ...alfajor, unit_weight_g: null, unit_label: null }
    const rawRice = { ...rice, cooking_factor: null }
    const form = editForm(
      entry({
        kind: 'counted',
        items: [
          inGrams(0, archived, 50),
          inGrams(1, banana, 120),
          inGrams(2, rice, 100),
          inUnits(3, alfajor, 1),
          inGrams(4, banana, 30),
        ],
      }),
      [banana, noUnit, rawRice],
    )
    expect(form.items.map((item) => [item.key, item.quantityText])).toEqual([
      [0, '120'],
      [1, '30'],
    ])
    expect(form.skipped).toEqual([
      { foodName: archived.name, reason: 'NOT_IN_CATALOG', afterKey: null },
      { foodName: rice.name, reason: 'MISSING_COOKING_FACTOR', afterKey: 0 },
      { foodName: alfajor.name, reason: 'NO_UNIT_WEIGHT', afterKey: 0 },
    ])
  })

  it('no item brought: no items, every one skipped', () => {
    const form = editForm(
      entry({ kind: 'counted', items: [inGrams(0, banana, 120)] }),
      [],
    )
    expect(form.items).toEqual([])
    expect(form.skipped).toEqual([
      { foodName: banana.name, reason: 'NOT_IN_CATALOG', afterKey: null },
    ])
  })

  it('a meal not counted: the box on, with its description or empty', () => {
    expect(
      editForm(entry({ kind: 'unknown_carbs', notes: 'Empanadas' }), [])
        .uncounted,
    ).toEqual({ notesText: 'Empanadas' })
    const form = editForm(entry({ kind: 'unknown_carbs', notes: null }), [])
    expect(form.uncounted).toEqual({ notesText: '' })
    expect(form.items).toEqual([])
  })

  it('only an insulin: only its row', () => {
    const form = editForm(entry(null, null, { text: '7', value: 7 }), [])
    expect(form).toMatchObject({
      items: [],
      skipped: [],
      uncounted: null,
      rapidText: '',
      basalText: '7',
      loaded: { rapid: null, basal: { text: '7', value: 7 } },
    })
  })
})

describe('skippedSlots', () => {
  const skip = (foodName: string, afterKey: number | null) => ({
    foodName,
    reason: 'NOT_IN_CATALOG' as const,
    afterKey,
  })

  it('first, after its item, or at the end if that item was removed', () => {
    const first = skip('A', null)
    const afterOne = skip('B', 1)
    const removed = skip('C', 4)
    expect(skippedSlots([0, 1, 2], [first, afterOne, removed])).toEqual([
      [first],
      [],
      [afterOne],
      [removed],
    ])
  })

  it('with no items left, every one in the only slot', () => {
    const first = skip('A', null)
    const removed = skip('B', 0)
    expect(skippedSlots([], [first, removed])).toEqual([[first, removed]])
  })

  it('nothing skipped: empty slots', () => {
    expect(skippedSlots([3], [])).toEqual([[], []])
  })
})
