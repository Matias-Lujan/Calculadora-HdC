import { describe, expect, it } from 'vitest'
import type { Food } from '../../lib/foods.ts'
import {
  foodDetailMainAction,
  foodDetailRows,
  foodKeyFigure,
} from './foodDetail.ts'

// Invented data.
const food: Food = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Alfajor de prueba',
  brand: null,
  source: 'manual',
  state: 'as_eaten',
  carbs_per_100g: 58,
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

const rice: Food = {
  ...food,
  name: 'Arroz de prueba',
  state: 'raw_cooked',
  carbs_per_100g: 78,
  cooking_factor: 2.6,
}

describe('foodKeyFigure', () => {
  it('eaten as it is', () => {
    expect(foodKeyFigure(food)).toEqual({
      amount: '58,0 g',
      rest: 'cada 100 g',
    })
  })

  it('eaten cooked: in raw', () => {
    expect(foodKeyFigure(rice)).toEqual({
      amount: '78,0 g',
      rest: 'cada 100 g crudos',
    })
  })

  it('the carbs with 1 decimal, rounded half up', () => {
    expect(foodKeyFigure({ ...food, carbs_per_100g: 27.75 }).amount).toBe(
      '27,8 g',
    )
    expect(foodKeyFigure({ ...food, carbs_per_100g: 0 }).amount).toBe('0,0 g')
  })
})

describe('foodDetailRows', () => {
  const texts = (rows: ReturnType<typeof foodDetailRows>) =>
    rows.map((row) => `${row.label} · ${row.value}`)

  it('eaten as it is, without a unit or a note', () => {
    expect(foodDetailRows(food)).toEqual([
      { label: 'Cada 100 g', value: '58,0 g de HC', strong: true },
      { label: 'Se cocina', value: 'No', strong: false },
    ])
  })

  it('with a unit: its weight exact and its carbs', () => {
    expect(
      texts(
        foodDetailRows({ ...food, unit_weight_g: 50, unit_label: 'alfajor' }),
      ),
    ).toEqual([
      'Cada 100 g · 58,0 g de HC',
      'Se cocina · No',
      '1 alfajor · 50 g = 29,0 g de HC',
    ])
    expect(
      foodDetailRows({
        ...food,
        unit_weight_g: 9.25,
        carbs_per_100g: 27.77,
      })[2],
    ).toEqual({
      label: '1 unidad',
      value: '9,25 g = 2,6 g de HC',
      strong: true,
    })
  })

  it('a unit of a food without carbs', () => {
    expect(
      foodDetailRows({ ...food, carbs_per_100g: 0, unit_weight_g: 50 })[2]
        ?.value,
    ).toBe('50 g = 0,0 g de HC')
  })

  it('a unit whose carbs cannot be calculated: only its weight', () => {
    expect(
      foodDetailRows({ ...food, carbs_per_100g: 101, unit_weight_g: 50 })[2]
        ?.value,
    ).toBe('50 g')
  })

  it('with a note', () => {
    expect(
      texts(foodDetailRows({ ...food, notes: 'De la panadería del barrio' })),
    ).toEqual([
      'Cada 100 g · 58,0 g de HC',
      'Se cocina · No',
      'Nota · De la panadería del barrio',
    ])
  })

  it('eaten cooked: in raw, and how much it yields', () => {
    expect(texts(foodDetailRows(rice))).toEqual([
      'Cada 100 g crudos · 78,0 g de HC',
      'Al cocinarlo · 100 g rinden 260 g',
    ])
  })

  it('eaten cooked with a stray unit: no unit (it goes in grams)', () => {
    expect(
      texts(foodDetailRows({ ...rice, unit_weight_g: 50, unit_label: 'x' })),
    ).toEqual([
      'Cada 100 g crudos · 78,0 g de HC',
      'Al cocinarlo · 100 g rinden 260 g',
    ])
  })

  it('eaten cooked with a yield that cannot be shown', () => {
    expect(foodDetailRows({ ...rice, cooking_factor: 1e307 })[1]?.value).toBe(
      'No se puede mostrar cuánto rinde. Revisalo con “Editar”.',
    )
  })

  it('eaten cooked without how much it yields: "Al cocinarlo" without a value (the mark shows)', () => {
    expect(foodDetailRows({ ...rice, cooking_factor: null })).toEqual([
      { label: 'Cada 100 g crudos', value: '78,0 g de HC', strong: true },
      { label: 'Al cocinarlo', value: null, strong: false },
    ])
  })
})

describe('foodDetailMainAction', () => {
  it('a food that can go in a meal: "Usar en una comida"', () => {
    expect(foodDetailMainAction(food)).toBe('use')
    expect(foodDetailMainAction(rice)).toBe('use')
  })

  it('eaten cooked without how much it yields: "Cargar cuánto rinde"', () => {
    expect(foodDetailMainAction({ ...rice, cooking_factor: null })).toBe(
      'load-yield',
    )
  })

  it('eaten as it is with a stray factor: it can be used (the factor is ignored)', () => {
    expect(foodDetailMainAction({ ...food, cooking_factor: 2.6 })).toBe('use')
  })

  it('archived: none', () => {
    const archived = '2026-11-14T16:05:00+00:00'
    expect(foodDetailMainAction({ ...food, archived_at: archived })).toBeNull()
    expect(
      foodDetailMainAction({
        ...rice,
        cooking_factor: null,
        archived_at: archived,
      }),
    ).toBeNull()
  })
})
