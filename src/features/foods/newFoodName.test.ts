import { describe, expect, it, vi } from 'vitest'

// mealHandoff imports lib/foods, which creates the Supabase client: without
// the env vars (as in CI) it throws, so the client is mocked.
vi.mock('../../lib/supabase.ts', () => ({ supabase: {} }))

import { isFromMeal } from '../../lib/mealHandoff.ts'
import { newFoodName, newFoodNameState } from './newFoodName.ts'

describe('newFoodNameState and newFoodName', () => {
  it('carries what was searched, also after a reload', () => {
    const state: unknown = JSON.parse(
      JSON.stringify(newFoodNameState('milanesa')),
    )
    expect(newFoodName(state)).toBe('milanesa')
  })

  it('is not for the meal', () => {
    expect(isFromMeal(newFoodNameState('milanesa'))).toBe(false)
  })

  it('without a name, or with something else', () => {
    expect(newFoodName(null)).toBe('')
    expect(newFoodName(undefined)).toBe('')
    expect(newFoodName({})).toBe('')
    expect(newFoodName({ newFoodName: 3 })).toBe('')
    expect(newFoodName({ fromMeal: true, name: 'milanesa' })).toBe('')
  })
})
