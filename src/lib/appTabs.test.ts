import { describe, expect, it, vi } from 'vitest'
import { markedTab } from './appTabs.ts'
import { FROM_MEAL_STATE } from './mealHandoff.ts'

// mealHandoff imports foods, which loads the Supabase client (it needs the
// env vars, missing in the CI).
vi.mock('./supabase.ts', () => ({ supabase: {} }))

describe('markedTab (UX-53)', () => {
  it('each tab marks itself', () => {
    expect(markedTab('/', null)).toBe('/')
    expect(markedTab('/history', null)).toBe('/history')
    expect(markedTab('/foods', null)).toBe('/foods')
  })

  it('the sheet of the meal opens over Hoy', () => {
    expect(markedTab('/meal', null)).toBe('/')
    expect(markedTab('/meal', { foodSearch: true })).toBe('/')
  })

  it('Configuración opens over Hoy', () => {
    expect(markedTab('/settings', null)).toBe('/')
    expect(markedTab('/settings/exercise', null)).toBe('/')
    expect(markedTab('/settings/sensor', null)).toBe('/')
    expect(markedTab('/settings/sensor', { from: 'today' })).toBe('/')
  })

  it('the 24-hour chart marks Hoy', () => {
    expect(markedTab('/glucose', null)).toBe('/')
  })

  it('a meal opened from the 24-hour chart marks Hoy', () => {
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

  it('a day, and a meal opened from a day, mark Historial (UX-190)', () => {
    expect(markedTab('/history/day/2026-12-12', { fromHistory: true })).toBe(
      '/history',
    )
    expect(markedTab('/history/day/2026-12-12', null)).toBe('/history')
    expect(
      markedTab('/history/abc', {
        back: 'day',
        fromDay: '2026-12-12',
        fromList: true,
      }),
    ).toBe('/history')
  })

  it('the screens of a food mark Alimentos, also opened from the meal', () => {
    expect(markedTab('/foods/new', FROM_MEAL_STATE)).toBe('/foods')
    expect(markedTab('/foods/label', null)).toBe('/foods')
    expect(markedTab('/foods/abc/edit', null)).toBe('/foods')
    expect(markedTab('/foods/table/ciqual/1000', null)).toBe('/foods')
    expect(markedTab('/foods/table/ciqual/1000/edit', null)).toBe('/foods')
  })

  it('a path that is not of a tab marks none', () => {
    expect(markedTab('/login', null)).toBeNull()
    expect(markedTab('/meals', null)).toBeNull()
    expect(markedTab('/foodsx', null)).toBeNull()
  })
})
