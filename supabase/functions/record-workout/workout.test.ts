import { describe, expect, it } from 'vitest'
import { DETAILS_MAX_BYTES, parseWorkout, parseWorkoutKey } from './workout.ts'

// Invented data only.

const BASE = {
  id: 'A1B2C3D4-0000-4000-8000-000000000001',
  type: 'Running',
  start: '2026-12-01T10:00:00-03:00',
  end: '2026-12-01T10:45:30-03:00',
  active_kcal: 312.5,
}

describe('parseWorkout', () => {
  it('accepts a full body and moves the other fields to details', () => {
    const result = parseWorkout({
      ...BASE,
      total_distance: 5.2,
      average_heart_rate: 140,
      source_name: 'Reloj de prueba',
      is_indoor: false,
    })
    expect(result).toEqual({
      ok: true,
      row: {
        external_id: BASE.id,
        activity_type: 'Running',
        started_at: '2026-12-01T13:00:00.000Z',
        ended_at: '2026-12-01T13:45:30.000Z',
        active_kcal: 312.5,
        details: {
          total_distance: 5.2,
          average_heart_rate: 140,
          source_name: 'Reloj de prueba',
          is_indoor: false,
        },
      },
    })
  })

  it('keeps an empty details when only the typed fields arrive', () => {
    const result = parseWorkout(BASE)
    expect(result.ok && result.row.details).toEqual({})
  })

  it('trims id and type', () => {
    const result = parseWorkout({ ...BASE, id: '  abc ', type: ' Yoga ' })
    expect(result.ok && result.row.external_id).toBe('abc')
    expect(result.ok && result.row.activity_type).toBe('Yoga')
  })

  it.each([
    ['null', null],
    ['zero', 0],
  ])('accepts active_kcal %s', (_, kcal) => {
    const result = parseWorkout({ ...BASE, active_kcal: kcal })
    expect(result.ok && result.row.active_kcal).toBe(kcal)
  })

  it('accepts a body without active_kcal', () => {
    const { active_kcal: _, ...rest } = BASE
    const result = parseWorkout(rest)
    expect(result.ok && result.row.active_kcal).toBeNull()
  })

  it('accepts end equal to start', () => {
    const result = parseWorkout({ ...BASE, end: BASE.start })
    expect(result.ok).toBe(true)
  })

  it('accepts dates in UTC (Z) and with an offset', () => {
    const result = parseWorkout({
      ...BASE,
      start: '2026-12-01T13:00:00Z',
      end: '2026-12-01T10:30:00.250-03:00',
    })
    expect(result.ok && result.row.started_at).toBe('2026-12-01T13:00:00.000Z')
    expect(result.ok && result.row.ended_at).toBe('2026-12-01T13:30:00.250Z')
  })

  it('compares the instants, not the texts', () => {
    // 10:00-03:00 is 13:00Z: an end at 12:00Z is before the start.
    const result = parseWorkout({ ...BASE, end: '2026-12-01T12:00:00Z' })
    expect(result.ok).toBe(false)
  })

  it.each([
    ['empty id', { id: '' }],
    ['id of spaces', { id: '   ' }],
    ['id of 101 characters', { id: 'a'.repeat(101) }],
    ['numeric id', { id: 12 }],
    ['empty type', { type: '' }],
    ['type of spaces', { type: '  ' }],
    ['type of 101 characters', { type: 'a'.repeat(101) }],
    ['start without offset', { start: '2026-12-01T10:00:00' }],
    ['start with text after it', { start: '2026-12-01T10:00:00Z hs' }],
    ['date only', { end: '2026-12-01' }],
    ['end before start', { end: '2026-12-01T09:59:59-03:00' }],
    ['negative kcal', { active_kcal: -1 }],
    ['kcal as text', { active_kcal: '312' }],
  ])('rejects %s', (_, change) => {
    expect(parseWorkout({ ...BASE, ...change })).toEqual({ ok: false })
  })

  it('accepts id and type of 100 characters', () => {
    const long = 'a'.repeat(100)
    expect(parseWorkout({ ...BASE, id: long, type: long }).ok).toBe(true)
  })

  it.each([
    ['missing id', 'id'],
    ['missing type', 'type'],
    ['missing start', 'start'],
    ['missing end', 'end'],
  ])('rejects %s', (_, field) => {
    const body: Record<string, unknown> = { ...BASE }
    delete body[field]
    expect(parseWorkout(body)).toEqual({ ok: false })
  })

  it.each([
    ['null', null],
    ['an array', [BASE]],
    ['a string', 'workout'],
    ['a number', 1],
  ])('rejects a body that is %s', (_, body) => {
    expect(parseWorkout(body)).toEqual({ ok: false })
  })

  it('measures details in bytes, not characters', () => {
    // "é" is 2 bytes: 8200 of them are 16400 bytes, over the limit.
    expect(parseWorkout({ ...BASE, note: 'é'.repeat(8200) })).toEqual({
      ok: false,
    })
  })

  it('accepts active_kcal of 0 and null', () => {
    const zero = parseWorkout({ ...BASE, active_kcal: 0 })
    const nul = parseWorkout({ ...BASE, active_kcal: null })
    expect(zero.ok && zero.row.active_kcal).toBe(0)
    expect(nul.ok && nul.row.active_kcal).toBeNull()
  })

  it('rejects details larger than the limit, and accepts them at the limit', () => {
    // {"note":"…"} is 11 bytes plus the text.
    const atLimit = { ...BASE, note: 'x'.repeat(DETAILS_MAX_BYTES - 11) }
    expect(parseWorkout(atLimit).ok).toBe(true)
    const over = { ...BASE, note: 'x'.repeat(DETAILS_MAX_BYTES - 10) }
    expect(parseWorkout(over)).toEqual({ ok: false })
  })

  it('keeps a "__proto__" field as a field of details', () => {
    const body: unknown = JSON.parse(
      JSON.stringify(BASE).replace('{', '{"__proto__":{"a":1},'),
    )
    const result = parseWorkout(body)
    expect(result.ok && Object.keys(result.row.details)).toEqual(['__proto__'])
  })
})

describe('parseWorkoutKey', () => {
  it.each([
    ['null', null],
    ['empty', ''],
    ['not a uuid', 'mi-clave'],
    ['a uuid with text after it', '3f2a1b4c-0000-4000-8000-00000000000a!'],
  ])('rejects %s', (_, header) => {
    expect(parseWorkoutKey(header)).toBeNull()
  })

  it('accepts a uuid and returns it in lowercase', () => {
    expect(parseWorkoutKey('3F2A1B4C-0000-4000-8000-00000000000A')).toBe(
      '3f2a1b4c-0000-4000-8000-00000000000a',
    )
  })
})
