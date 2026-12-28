import { describe, expect, it, vi } from 'vitest'
import type { Food, MealFood } from './foods.ts'
import {
  FROM_MEAL_STATE,
  addToMealState,
  foodToAddToMeal,
  fromMealState,
  isEditPath,
  isFromMeal,
  mealReturnPath,
  nameFromMeal,
} from './mealHandoff.ts'

vi.mock('./supabase.ts', () => ({ supabase: {} }))

// Invented data.
const food: Food = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Galletitas de prueba',
  brand: 'Marca inventada',
  source: 'label',
  state: 'as_eaten',
  carbs_per_100g: 70,
  cooking_factor: null,
  unit_weight_g: 10,
  unit_label: 'galletita',
  reference_db: null,
  reference_code: null,
  reference_description: null,
  notes: null,
  photo_path: 'user/photo.jpg',
  archived_at: null,
}

describe('isFromMeal', () => {
  it('recognizes only the state Inicio sends', () => {
    expect(isFromMeal(FROM_MEAL_STATE)).toBe(true)
    expect(isFromMeal(null)).toBe(false)
    expect(isFromMeal(undefined)).toBe(false)
    expect(isFromMeal({ fromMeal: 'true' })).toBe(false)
    expect(isFromMeal({})).toBe(false)
  })
})

describe('fromMealState and nameFromMeal ("Agregar a mano")', () => {
  it('opened from Comida, with what was searched as the name', () => {
    const state: unknown = JSON.parse(JSON.stringify(fromMealState('milanesa')))
    expect(isFromMeal(state)).toBe(true)
    expect(nameFromMeal(state)).toBe('milanesa')
  })

  it('without a name: the same state as the photo, and an empty name', () => {
    expect(fromMealState()).toEqual(FROM_MEAL_STATE)
    expect(nameFromMeal(FROM_MEAL_STATE)).toBe('')
  })

  it('an empty name, or a state that is not for the meal', () => {
    expect(nameFromMeal(null)).toBe('')
    expect(nameFromMeal({ name: 'milanesa' })).toBe('')
    expect(isFromMeal({ fromMeal: true, name: 3 })).toBe(false)
    expect(nameFromMeal({ fromMeal: true, name: 3 })).toBe('')
  })
})

describe('foodToAddToMeal', () => {
  it('gives back the food of addToMealState', () => {
    expect(foodToAddToMeal(addToMealState(food))).toEqual(food)
  })

  it('survives a JSON round trip (history.state after a reload)', () => {
    const state: unknown = JSON.parse(JSON.stringify(addToMealState(food)))
    expect(foodToAddToMeal(state)).toEqual(food)
  })

  // Invented code and values.
  const tableFood: MealFood = {
    ...food,
    id: null,
    name: 'Banana',
    brand: null,
    source: 'reference',
    unit_weight_g: null,
    unit_label: null,
    reference_db: 'usda_fdc',
    reference_code: '900001',
    reference_description: 'Invented banana, raw',
    photo_path: null,
  }

  it('gives back a food of the tables not saved yet (UX-257)', () => {
    const state: unknown = JSON.parse(JSON.stringify(addToMealState(tableFood)))
    expect(foodToAddToMeal(state)).toEqual(tableFood)
  })

  it('not saved yet and that saving the meal could not copy: null', () => {
    for (const change of [
      { reference_code: null },
      { reference_db: 'argenfoods' },
      { source: 'manual' },
      { state: 'raw_cooked' },
    ]) {
      expect(
        foodToAddToMeal({ addToMeal: { ...tableFood, ...change } }),
      ).toBeNull()
    }
  })

  it('gives null without a valid food', () => {
    expect(foodToAddToMeal(null)).toBeNull()
    expect(foodToAddToMeal(FROM_MEAL_STATE)).toBeNull()
    expect(foodToAddToMeal({ addToMeal: { ...food, id: null } })).toBeNull()
    expect(
      foodToAddToMeal({ addToMeal: { ...food, carbs_per_100g: '70' } }),
    ).toBeNull()
    expect(
      foodToAddToMeal({ addToMeal: { ...food, state: 'cooked' } }),
    ).toBeNull()
  })
})

describe('mealReturnPath (back to "Anotar" or to "Editar")', () => {
  const editPath = '/history/00000000-0000-4000-8000-000000000002/edit'

  it('goes back to the sheet "Editar" that opened the screen', () => {
    const state: unknown = JSON.parse(
      JSON.stringify(fromMealState('milanesa', editPath)),
    )
    expect(isFromMeal(state)).toBe(true)
    expect(nameFromMeal(state)).toBe('milanesa')
    expect(mealReturnPath(state)).toBe(editPath)
    expect(mealReturnPath(fromMealState(undefined, editPath))).toBe(editPath)
  })

  it('without a way back, or opened from "Anotar": "/meal"', () => {
    expect(mealReturnPath(FROM_MEAL_STATE)).toBe('/meal')
    expect(mealReturnPath(fromMealState('milanesa'))).toBe('/meal')
    expect(mealReturnPath(fromMealState(undefined, '/meal'))).toBe('/meal')
    expect(mealReturnPath(null)).toBe('/meal')
    expect(mealReturnPath(undefined)).toBe('/meal')
  })

  it('ignores any other path, and falls back to "/meal"', () => {
    for (const returnTo of [
      '/',
      '/history',
      '/history/00000000-0000-4000-8000-000000000002',
      '/history/not-a-guid/edit',
      '/history/00000000-0000-4000-8000-000000000002/edit/',
      '/history/00000000-0000-4000-8000-000000000002/edit?x=1',
      '//evil.example/history/00000000-0000-4000-8000-000000000002/edit',
      'https://evil.example/meal',
      '/foods/new',
      '',
    ]) {
      expect(mealReturnPath(fromMealState(undefined, returnTo))).toBe('/meal')
    }
  })

  it('a way back that is not text, or a state that is not for the meal', () => {
    expect(mealReturnPath({ fromMeal: true, returnTo: 3 })).toBe('/meal')
    expect(isFromMeal({ fromMeal: true, returnTo: 3 })).toBe(false)
    expect(mealReturnPath({ returnTo: editPath })).toBe('/meal')
  })

  it('isEditPath: only "/history/<guid>/edit"', () => {
    expect(isEditPath(editPath)).toBe(true)
    expect(isEditPath('/history/abc/edit')).toBe(false)
    expect(isEditPath('/meal')).toBe(false)
  })
})
