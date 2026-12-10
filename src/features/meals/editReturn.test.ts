import { describe, expect, it } from 'vitest'
import {
  clearEditDeleteFailed,
  consumeEditReturn,
  peekEditDeleteFailed,
  peekEditReturn,
  setEditReturn,
} from './editReturn.ts'

describe('editReturn', () => {
  it('gives the new record to the detail of the edited one until used up', () => {
    setEditReturn({ from: 'old', to: 'new', deleteFailed: false })
    expect(peekEditReturn('other')).toBeNull()
    expect(peekEditReturn('old')).toBe('new')
    consumeEditReturn('other')
    expect(peekEditReturn('old')).toBe('new')
    consumeEditReturn('old')
    expect(peekEditReturn('old')).toBeNull()
  })

  it('a repeated read before it is used up gives the same (a retried render)', () => {
    setEditReturn({ from: 'old', to: 'new', deleteFailed: true })
    expect(peekEditReturn('old')).toBe('new')
    expect(peekEditReturn('old')).toBe('new')
    consumeEditReturn('old')
    expect(peekEditDeleteFailed('new')).toBe('old')
    expect(peekEditDeleteFailed('new')).toBe('old')
  })

  it('without a failed delete, the new detail does not warn', () => {
    setEditReturn({ from: 'old', to: 'new', deleteFailed: false })
    consumeEditReturn('old')
    expect(peekEditDeleteFailed('new')).toBeNull()
  })

  it('a failed delete warns the new detail until used up, with the old record', () => {
    setEditReturn({ from: 'old', to: 'new', deleteFailed: true })
    expect(peekEditDeleteFailed('new')).toBeNull()
    consumeEditReturn('old')
    expect(peekEditDeleteFailed('other')).toBeNull()
    clearEditDeleteFailed('other')
    expect(peekEditDeleteFailed('new')).toBe('old')
    clearEditDeleteFailed('new')
    expect(peekEditDeleteFailed('new')).toBeNull()
  })

  it('a new save forgets the warning of the one before', () => {
    setEditReturn({ from: 'a', to: 'b', deleteFailed: true })
    consumeEditReturn('a')
    setEditReturn({ from: 'b', to: 'c', deleteFailed: false })
    expect(peekEditDeleteFailed('b')).toBeNull()
    expect(peekEditReturn('b')).toBe('c')
  })
})
