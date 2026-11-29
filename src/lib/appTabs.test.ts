import { describe, expect, it, vi } from 'vitest'
import { FROM_TODAY_STATE, markedTab } from './appTabs.ts'
import { FROM_MEAL_STATE } from './mealHandoff.ts'

// mealHandoff imports foods, which loads the Supabase client (it needs the
// env vars, missing in the CI).
vi.mock('./supabase.ts', () => ({ supabase: {} }))

describe('markedTab (UX-53)', () => {
  it('each tab marks itself', () => {
    expect(markedTab('/', null)).toBe('/')
    expect(markedTab('/meal', null)).toBe('/meal')
    expect(markedTab('/history', null)).toBe('/history')
    expect(markedTab('/foods', null)).toBe('/foods')
  })

  it('Configuración opens over Hoy', () => {
    expect(markedTab('/settings', null)).toBe('/')
  })

  it('the 24-hour chart: Comida if opened from the meal, Hoy otherwise', () => {
    expect(markedTab('/glucose', FROM_MEAL_STATE)).toBe('/meal')
    expect(markedTab('/glucose', null)).toBe('/')
    expect(markedTab('/glucose', { fromMeal: false })).toBe('/')
    expect(markedTab('/glucose', 'fromMeal')).toBe('/')
  })

  it('a meal opened from Hoy or from the 24-hour chart marks Hoy', () => {
    expect(markedTab('/history/abc', FROM_TODAY_STATE)).toBe('/')
    expect(markedTab('/history/abc', { back: 'glucose' })).toBe('/')
  })

  it('any other meal marks Historial', () => {
    expect(markedTab('/history/abc', { fromHistory: true })).toBe('/history')
    expect(markedTab('/history/abc', null)).toBe('/history')
    expect(
      markedTab('/history/abc', {
        back: 'meal',
        mealId: 'x',
        eatenAt: '2026-11-28T12:00:00Z',
      }),
    ).toBe('/history')
    expect(markedTab('/history/abc', { back: 'hoy' })).toBe('/history')
  })

  it('the screens of a food mark Alimentos, also opened from the meal', () => {
    expect(markedTab('/foods/new', FROM_MEAL_STATE)).toBe('/foods')
    expect(markedTab('/foods/label', null)).toBe('/foods')
    expect(markedTab('/foods/abc/edit', null)).toBe('/foods')
  })

  it('a path that is not of a tab marks none', () => {
    expect(markedTab('/login', null)).toBeNull()
    expect(markedTab('/meals', null)).toBeNull()
    expect(markedTab('/foodsx', null)).toBeNull()
  })
})
