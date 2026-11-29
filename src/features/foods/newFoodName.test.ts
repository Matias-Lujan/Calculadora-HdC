import { describe, expect, it } from 'vitest'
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
