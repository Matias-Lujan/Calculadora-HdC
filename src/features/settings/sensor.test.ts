import { describe, expect, it } from 'vitest'
import { GlucoseError } from '../../lib/errors.ts'
import {
  connectionText,
  connectSteps,
  dexcomFieldErrors,
  dexcomToReconnect,
  embeddedKey,
  isStale,
  knownConnection,
  lastReadingText,
  libreFieldErrors,
  middleCut,
  nightscoutAddressError,
  nightscoutErrorStep,
  reviewCode,
  sensorStatus,
  sensorView,
  siteToReconnect,
  sourceName,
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
  it('having disconnected in this visit wins over the read of the glucose', () => {
    expect(sensorView(true, 'connected', 'connected')).toBe('disconnected')
    expect(sensorView(true, null, null)).toBe('disconnected')
  })

  it('else the read now, the last one while it reloads, or loading', () => {
    expect(sensorView(false, 'disconnected', 'connected')).toBe('disconnected')
    expect(sensorView(false, 'connected', 'disconnected')).toBe('connected')
    expect(sensorView(false, null, 'connected')).toBe('connected')
    expect(sensorView(false, null, null)).toBe('loading')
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
    for (const source of [null, 'librelink', 'nightscout'] as const) {
      expect(connectionText(null, source)).toBe('Conectado')
    }
    expect(connectionText('GLUCOSE_ACTION_NEEDED', 'librelink')).toBe(
      'Falta un paso',
    )
    expect(connectionText('GLUCOSE_NOT_SHARED', 'librelink')).toBe(
      'No comparte',
    )
  })

  it('a refused login is the key with Nightscout, the password otherwise', () => {
    expect(connectionText('GLUCOSE_LOGIN_FAILED', 'nightscout')).toBe(
      'Revisar la clave',
    )
    expect(connectionText('GLUCOSE_LOGIN_FAILED', 'librelink')).toBe(
      'Revisar la contraseña',
    )
    // Without a source (the function before M27), LibreLink.
    expect(connectionText('GLUCOSE_LOGIN_FAILED', null)).toBe(
      'Revisar la contraseña',
    )
  })
})

describe('connectSteps', () => {
  it('Nightscout with a key: four steps', () => {
    expect(connectSteps('nightscout', true)).toEqual([
      'source',
      'address',
      'needsKey',
      'key',
    ])
  })

  it('Nightscout without a key: three steps, without the key', () => {
    expect(connectSteps('nightscout', false)).toEqual([
      'source',
      'address',
      'needsKey',
    ])
  })

  it('Dexcom: share, the region and the account, whatever needsKey says', () => {
    for (const needsKey of [true, false]) {
      expect(connectSteps('dexcom', needsKey)).toEqual([
        'source',
        'dexcomShare',
        'dexcomRegion',
        'dexcomAccount',
      ])
    }
  })

  it('LibreLink: share and the account, whatever needsKey says', () => {
    for (const needsKey of [true, false]) {
      expect(connectSteps('librelink', needsKey)).toEqual([
        'source',
        'share',
        'account',
      ])
    }
  })
})

describe('embeddedKey', () => {
  // Invented sites and keys.
  it('takes the token of the query, and drops the query and the "#"', () => {
    expect(
      embeddedKey(' https://prueba.example.test/?token=lectura-abc123#arriba '),
    ).toEqual({ address: 'https://prueba.example.test', key: 'lectura-abc123' })
    expect(
      embeddedKey('https://prueba.example.test/ns/?otro=1&token=lectura-abc'),
    ).toEqual({ address: 'https://prueba.example.test/ns', key: 'lectura-abc' })
  })

  it('takes the user before the site ("clave@sitio"), decoded', () => {
    expect(embeddedKey('https://clave-secreta@prueba.example.test/')).toEqual({
      address: 'https://prueba.example.test',
      key: 'clave-secreta',
    })
    expect(embeddedKey('https://cla%20ve@prueba.example.test')).toEqual({
      address: 'https://prueba.example.test',
      key: 'cla ve',
    })
  })

  it('the token wins over the user', () => {
    expect(
      embeddedKey('https://usuario@prueba.example.test/?token=t1'),
    ).toEqual({ address: 'https://prueba.example.test', key: 't1' })
  })

  it('adds "https://" without a scheme, as the function', () => {
    expect(embeddedKey('prueba.example.test?token=t1')).toEqual({
      address: 'https://prueba.example.test',
      key: 't1',
    })
    expect(embeddedKey('clave@prueba.example.test')).toEqual({
      address: 'https://prueba.example.test',
      key: 'clave',
    })
  })

  it('keeps http, so the address still says it has to be https', () => {
    expect(embeddedKey('http://prueba.example.test/?token=t1')).toEqual({
      address: 'http://prueba.example.test',
      key: 't1',
    })
  })

  it.each([
    '',
    '   ',
    'https://prueba.example.test',
    'https://prueba.example.test/?token=',
    'https://prueba.example.test/?otro=t1',
    // A user with a password is not a Nightscout key.
    'https://usuario:contrasena@prueba.example.test',
    'https://',
    'ftp://clave@prueba.example.test',
  ])('offers nothing for "%s"', (text) => {
    expect(embeddedKey(text)).toBe(null)
  })
})

describe('isStale', () => {
  const measured = Date.parse(reading.measured_at)

  it('more than an hour old', () => {
    expect(isStale(reading, measured + 60 * 60_000 + 1)).toBe(true)
    expect(isStale(reading, measured + 3 * 86_400_000)).toBe(true)
  })

  it('an hour old or less is not', () => {
    expect(isStale(reading, measured + 60 * 60_000)).toBe(false)
    expect(isStale(reading, measured + 15 * 60_000)).toBe(false)
  })

  it('no reading, or one without a valid time, is not old', () => {
    expect(isStale(null, measured)).toBe(false)
    expect(isStale(undefined, measured)).toBe(false)
    expect(isStale({ ...reading, measured_at: 'no es fecha' }, measured)).toBe(
      false,
    )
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

describe('middleCut', () => {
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
    // Invented sites: the end from the second to last dot.
    ['mi-nightscout.ejemplo.com', 'mi-nightscout', '.ejemplo.com'],
    ['a.b.c.ejemplo.com.ar', 'a.b.c.ejemplo', '.com.ar'],
    ['ejemplo.com', '', 'ejemplo.com'],
    ['un-nombre-de-sitio-largo.com', 'un-nombre-de-sitio', '-largo.com'],
    ['nombre.un-dominio-muy-largo.com', 'nombre.un-dominio-muy', '-largo.com'],
  ])('%s keeps its end whole', (email, head, tail) => {
    const parts = middleCut(email)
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

describe('nightscoutErrorStep', () => {
  it('goes back to the key when the site refuses it', () => {
    expect(
      nightscoutErrorStep(new GlucoseError('GLUCOSE_LOGIN_FAILED', false)),
    ).toBe('key')
  })

  it('goes back to the address when the site cannot be read', () => {
    expect(
      nightscoutErrorStep(new GlucoseError('GLUCOSE_UNAVAILABLE', true)),
    ).toBe('address')
  })

  it('stays on the last step for anything else', () => {
    expect(
      nightscoutErrorStep(new GlucoseError('GLUCOSE_NOT_CONFIGURED', false)),
    ).toBeNull()
    expect(nightscoutErrorStep(new Error('network'))).toBeNull()
    expect(nightscoutErrorStep(null)).toBeNull()
  })
})

describe('siteToReconnect', () => {
  // Invented site.
  const SITE = 'nombre.example.test'

  it('the saved address, with its path', () => {
    expect(siteToReconnect(SITE, `https://${SITE}/ns`)).toEqual({
      address: `https://${SITE}/ns`,
      site: SITE,
    })
  })

  it('without the address, https and the name', () => {
    expect(siteToReconnect(SITE, null)).toEqual({
      address: `https://${SITE}`,
      site: SITE,
    })
  })

  it('without the name, nothing', () => {
    expect(siteToReconnect(null, `https://${SITE}`)).toBeNull()
    expect(siteToReconnect(null, null)).toBeNull()
  })
})

describe('dexcomToReconnect', () => {
  it('only the step of the account, with the saved region', () => {
    expect(dexcomToReconnect('ous')).toEqual({
      step: 'dexcomAccount',
      region: 'ous',
    })
    expect(dexcomToReconnect('us')).toEqual({
      step: 'dexcomAccount',
      region: 'us',
    })
  })

  it('without the region, nothing', () => {
    expect(dexcomToReconnect(null)).toBeNull()
  })
})

describe('sourceName', () => {
  it('names each sensor; without a source, LibreLink', () => {
    expect(sourceName('dexcom')).toBe('Dexcom')
    expect(sourceName('nightscout')).toBe('Nightscout')
    expect(sourceName('librelink')).toBe('LibreLink')
    expect(sourceName(null)).toBe('LibreLink')
  })
})

describe('dexcomFieldErrors', () => {
  it('both empty: both required', () => {
    expect(dexcomFieldErrors('', '')).toEqual({
      username: 'REQUIRED',
      password: 'REQUIRED',
    })
  })

  it('a user with only spaces is empty', () => {
    expect(dexcomFieldErrors('   ', 'x').username).toBe('REQUIRED')
  })

  it('a user without "@" is fine: it can be a name', () => {
    expect(dexcomFieldErrors('nombre', 'x')).toEqual({
      username: null,
      password: null,
    })
    expect(dexcomFieldErrors('nombre@', 'x').username).toBeNull()
  })

  it('a password of spaces is not empty: it goes as typed', () => {
    expect(dexcomFieldErrors('nombre', ' ').password).toBeNull()
  })
})
