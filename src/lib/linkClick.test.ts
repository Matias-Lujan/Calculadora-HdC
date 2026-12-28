import { describe, expect, it } from 'vitest'
import { isPlainLeftClick } from './linkClick.ts'

describe('isPlainLeftClick', () => {
  const plain = {
    button: 0,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
  }

  it('a plain left click (or a tap): true', () => {
    expect(isPlainLeftClick(plain)).toBe(true)
  })

  // The link acts as usual: a new tab or window with /history.
  it.each([
    ['Cmd', { metaKey: true }],
    ['Ctrl', { ctrlKey: true }],
    ['Shift', { shiftKey: true }],
    ['Alt', { altKey: true }],
    ['Ctrl and Shift', { ctrlKey: true, shiftKey: true }],
    ['the middle button', { button: 1 }],
    ['the right button', { button: 2 }],
    ['the middle button with Cmd', { button: 1, metaKey: true }],
  ])('%s: false', (_, overrides) => {
    expect(isPlainLeftClick({ ...plain, ...overrides })).toBe(false)
  })
})
