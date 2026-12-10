import { describe, expect, it } from 'vitest'
import { closeDelta, keepsSheetOpener } from './mealSheetHistory.ts'

describe('closeDelta', () => {
  it('goes back to the entry of Hoy, across the entries added since', () => {
    expect(closeDelta(3, 4)).toBe(-1)
    expect(closeDelta(3, 6)).toBe(-3)
  })

  it('is unknown without the entry of Hoy or the current one', () => {
    expect(closeDelta(null, 4)).toBeNull()
    expect(closeDelta(3, null)).toBeNull()
  })

  it('is unknown if the current entry is not after the one of Hoy', () => {
    expect(closeDelta(3, 3)).toBeNull()
    expect(closeDelta(5, 2)).toBeNull()
  })
})

describe('keepsSheetOpener', () => {
  it('the sheet and the screens of a food keep it', () => {
    expect(keepsSheetOpener('/meal')).toBe(true)
    expect(keepsSheetOpener('/foods/label')).toBe(true)
    expect(keepsSheetOpener('/foods/new')).toBe(true)
    expect(keepsSheetOpener('/foods/abc/edit')).toBe(true)
  })

  it('the sheet "Editar" keeps it', () => {
    expect(keepsSheetOpener('/history/abc/edit')).toBe(true)
    expect(keepsSheetOpener('/history/abc/edit/more')).toBe(false)
    expect(keepsSheetOpener('/history//edit')).toBe(false)
  })

  it('any other screen forgets it', () => {
    expect(keepsSheetOpener('/')).toBe(false)
    expect(keepsSheetOpener('/glucose')).toBe(false)
    expect(keepsSheetOpener('/foods')).toBe(false)
    expect(keepsSheetOpener('/history/abc')).toBe(false)
  })
})
