import { describe, expect, it } from 'vitest'
import { GlucoseError } from '../../lib/errors.ts'
import {
  connectedLine,
  knownConnection,
  libreFieldErrors,
  reviewCode,
  sensorStatus,
  sensorView,
} from './sensor.ts'

// Invented reading.
const reading = {
  mgdl: 118,
  trend: 'steady' as const,
  measured_at: '2026-11-27T15:05:00.000Z',
}

describe('sensorStatus', () => {
  it('not known while nothing came yet', () => {
    expect(sensorStatus(undefined, null)).toBe('unknown')
  })

  it('a reading, or a sensor without one, is connected', () => {
    expect(sensorStatus(reading, null)).toBe('connected')
    expect(sensorStatus(null, null)).toBe('connected')
  })

  it('without the glucose set up, not connected, even with an old reading', () => {
    const error = new GlucoseError('GLUCOSE_NOT_CONFIGURED', false)
    expect(sensorStatus(undefined, error)).toBe('disconnected')
    expect(sensorStatus(reading, error)).toBe('disconnected')
  })

  it.each([
    'GLUCOSE_LOGIN_FAILED',
    'GLUCOSE_ACTION_NEEDED',
    'GLUCOSE_NOT_SHARED',
  ] as const)('%s is to review', (code) => {
    expect(sensorStatus(undefined, new GlucoseError(code, false))).toBe(
      'review',
    )
  })

  it('a momentary or unexpected error is connected', () => {
    expect(
      sensorStatus(undefined, new GlucoseError('GLUCOSE_UNAVAILABLE', true)),
    ).toBe('connected')
    expect(sensorStatus(undefined, new TypeError('Failed to fetch'))).toBe(
      'connected',
    )
  })
})

describe('libreFieldErrors', () => {
  it('a complete email and any password are right', () => {
    expect(libreFieldErrors(' ana@example.com ', ' ')).toEqual({
      email: null,
      password: null,
    })
    // Nothing else of the email is checked.
    expect(libreFieldErrors('ana@b', 'x').email).toBeNull()
  })

  it('empty fields, or an email of only spaces, are required', () => {
    expect(libreFieldErrors('   ', '')).toEqual({
      email: 'REQUIRED',
      password: 'REQUIRED',
    })
  })

  it.each(['ana', 'ana@', 'ana@ '])(
    'an email without "@" or without anything after it (%s) is incomplete',
    (email) => {
      expect(libreFieldErrors(email, 'x').email).toBe('INCOMPLETE_EMAIL')
    },
  )
})

describe('reviewCode', () => {
  it('only the errors of the account that the user has to fix', () => {
    expect(reviewCode(new GlucoseError('GLUCOSE_NOT_SHARED', false))).toBe(
      'GLUCOSE_NOT_SHARED',
    )
    expect(reviewCode(new GlucoseError('GLUCOSE_UNAVAILABLE', true))).toBe(null)
    expect(reviewCode(new GlucoseError('GLUCOSE_NOT_CONFIGURED', false))).toBe(
      null,
    )
    expect(reviewCode(new TypeError('Failed to fetch'))).toBe(null)
    expect(reviewCode(null)).toBe(null)
  })
})

describe('sensorView', () => {
  it('what this visit gave wins over the read of the glucose', () => {
    expect(sensorView('disconnected', 'connected', 'connected')).toBe(
      'disconnected',
    )
    expect(sensorView('connected', 'disconnected', 'disconnected')).toBe(
      'connected',
    )
    expect(sensorView('actionNeeded', null, null)).toBe('connected')
  })

  it('else the read now, the last one while it reloads, or loading', () => {
    expect(sensorView(null, 'disconnected', 'connected')).toBe('disconnected')
    expect(sensorView(null, null, 'connected')).toBe('connected')
    expect(sensorView(null, null, null)).toBe('loading')
  })

  it('knownConnection: review is connected; unknown is not known', () => {
    expect(knownConnection('review')).toBe('connected')
    expect(knownConnection('connected')).toBe('connected')
    expect(knownConnection('disconnected')).toBe('disconnected')
    expect(knownConnection('unknown')).toBe(null)
  })
})

describe('connectedLine', () => {
  const ago = () => 'hace 3 min'

  it('the time of the last reading, even with a later error', () => {
    expect(connectedLine(reading, null, ago)).toBe('Última lectura: hace 3 min')
    const error = new GlucoseError('GLUCOSE_LOGIN_FAILED', false)
    expect(connectedLine(reading, error, ago)).toBe(
      'Última lectura: hace 3 min',
    )
  })

  it('a sensor without readings', () => {
    expect(connectedLine(null, null, ago)).toBe(
      'El sensor no tiene lecturas por ahora.',
    )
  })

  it('a momentary or unexpected error, without a reading', () => {
    const expected = 'No se pudo leer la glucosa. Se vuelve a probar sola.'
    const unavailable = new GlucoseError('GLUCOSE_UNAVAILABLE', true)
    expect(connectedLine(undefined, unavailable, ago)).toBe(expected)
    expect(connectedLine(null, new TypeError('Failed to fetch'), ago)).toBe(
      expected,
    )
  })

  it('nothing while loading nor with an error of the account', () => {
    expect(connectedLine(undefined, null, ago)).toBe(null)
    const error = new GlucoseError('GLUCOSE_NOT_SHARED', false)
    expect(connectedLine(undefined, error, ago)).toBe(null)
  })
})
