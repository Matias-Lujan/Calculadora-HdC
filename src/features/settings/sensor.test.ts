import { describe, expect, it } from 'vitest'
import { GlucoseError } from '../../lib/errors.ts'
import {
  connectionText,
  emailParts,
  knownConnection,
  lastReadingText,
  libreFieldErrors,
  nightscoutAddressError,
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

describe('connectionText', () => {
  it('connected, or what the user has to fix', () => {
    expect(connectionText(null)).toBe('Conectado')
    expect(connectionText('GLUCOSE_LOGIN_FAILED')).toBe('No entra')
    expect(connectionText('GLUCOSE_ACTION_NEEDED')).toBe('Falta un paso')
    expect(connectionText('GLUCOSE_NOT_SHARED')).toBe('No comparte')
  })
})

describe('lastReadingText', () => {
  // 13:00 of the 27th in Argentina (UTC-3).
  const now = Date.parse('2026-11-27T16:00:00.000Z')
  const at = (measured_at: string) => ({ ...reading, measured_at })

  it('only the time, in Argentina, if it is of today', () => {
    expect(lastReadingText(reading, null, now)).toBe('12:05')
    // 03:00 UTC is midnight of the same day in Argentina.
    expect(lastReadingText(at('2026-11-27T03:00:00.000Z'), null, now)).toBe(
      '00:00',
    )
  })

  it('"Ayer" for the day before in Argentina, not in UTC', () => {
    // 23:59 of the 26th in Argentina, already the 27th in UTC.
    expect(lastReadingText(at('2026-11-27T02:59:00.000Z'), null, now)).toBe(
      'Ayer, 23:59',
    )
    expect(lastReadingText(at('2026-11-26T21:02:00.000Z'), null, now)).toBe(
      'Ayer, 18:02',
    )
  })

  it('the date for older days, also across a year', () => {
    expect(lastReadingText(at('2026-11-25T21:02:00.000Z'), null, now)).toBe(
      '25/11, 18:02',
    )
    const january = Date.parse('2027-01-01T15:00:00.000Z')
    expect(lastReadingText(at('2026-12-31T21:02:00.000Z'), null, january)).toBe(
      'Ayer, 18:02',
    )
    expect(lastReadingText(at('2026-12-12T21:02:00.000Z'), null, january)).toBe(
      '12/12, 18:02',
    )
  })

  it('the time of the last reading, even with a later error', () => {
    const error = new GlucoseError('GLUCOSE_LOGIN_FAILED', false)
    expect(lastReadingText(reading, error, now)).toBe('12:05')
  })

  it('a sensor without readings', () => {
    expect(lastReadingText(null, null, now)).toBe('Ninguna todavía')
  })

  it('an error without a reading, of the account or not', () => {
    for (const error of [
      new GlucoseError('GLUCOSE_UNAVAILABLE', true),
      new GlucoseError('GLUCOSE_NOT_SHARED', false),
      new TypeError('Failed to fetch'),
    ]) {
      expect(lastReadingText(undefined, error, now)).toBe('No se pudo leer')
      expect(lastReadingText(null, error, now)).toBe('No se pudo leer')
    }
  })

  it('nothing while loading', () => {
    expect(lastReadingText(undefined, null, now)).toBe(null)
  })
})

describe('emailParts', () => {
  // Invented emails.
  it.each([
    ['nombre@ejemplo.com', 'nombre', '@ejemplo.com'],
    ['a@b.co', 'a', '@b.co'],
    [
      'nombre.apellido@un-dominio-muy-largo.com.ar',
      'nombre.apellido@un-dominio-muy-la',
      'rgo.com.ar',
    ],
    ['sin-arroba-valida', 'sin-arr', 'oba-valida'],
    ['@ejemplo.com', '@e', 'jemplo.com'],
    ['corto', '', 'corto'],
  ])('%s keeps its end whole', (email, head, tail) => {
    const parts = emailParts(email)
    expect(parts.head + parts.tail).toBe(email)
    expect(parts).toEqual({ head, tail })
  })
})

describe('nightscoutAddressError', () => {
  it.each([
    'https://prueba.example.test',
    'prueba.example.test',
    '  https://prueba.example.test/ns/  ',
    'https://prueba.example.test/?token=abc#arriba',
  ])('accepts %s', (url) => {
    expect(nightscoutAddressError(url)).toBe(null)
  })

  it.each([
    ['', 'REQUIRED'],
    ['   ', 'REQUIRED'],
    ['http://prueba.example.test', 'NOT_HTTPS'],
    ['https://192.168.0.10', 'INVALID'],
    ['https://localhost', 'INVALID'],
    ['https://prueba.local', 'INVALID'],
    ['https://prueba.example.test:8443', 'INVALID'],
    ['https://ana:clave@prueba.example.test', 'INVALID'],
    ['https://', 'INVALID'],
  ])('rejects "%s" as %s, as the function does', (url, error) => {
    expect(nightscoutAddressError(url)).toBe(error)
  })
})
