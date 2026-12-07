import { describe, expect, it } from 'vitest'
import { valueText } from './valueText.ts'

const TIME = Date.parse('2026-12-07T18:30:00-03:00')
const pick = {
  kind: 'reading' as const,
  index: 0,
  point: { time: TIME, mgdl: 128 },
}

describe('valueText during a workout (UX-140)', () => {
  it('adds "durante" and the name of the workout to the picked reading', () => {
    expect(valueText(pick, null, undefined, 'Correr')).toBe(
      '18:30, 128 mg/dL, durante Correr',
    )
    expect(valueText(pick, null, undefined)).toBe('18:30, 128 mg/dL')
  })

  it('keeps the meal after the workout', () => {
    expect(valueText(pick, TIME, undefined, 'Correr')).toBe(
      '18:30, 128 mg/dL, durante Correr. Comiste a las 18:30',
    )
  })
})
