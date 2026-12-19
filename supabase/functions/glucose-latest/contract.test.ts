import { describe, expect, expectTypeOf, it } from 'vitest'
import {
  DEXCOM_REGIONS,
  glucoseSuccessSchema,
  libreActionSuccessSchema,
  parseGlucoseRequest,
} from './contract.ts'
import type { DexcomRegion } from './dexcom.ts'

// Invented data only.

const EMAIL = 'prueba@example.test'
const PASSWORD = 'clave-falsa'

function connect(fields: Record<string, unknown>): string {
  return JSON.stringify({ action: 'connect', ...fields })
}

describe('parseGlucoseRequest', () => {
  it.each(['', '   ', '\n\t'])('un cuerpo vacío (%j) lee', (text) => {
    expect(parseGlucoseRequest(text)).toEqual({ kind: 'read' })
  })

  it.each(['{}', '{"otro":1}'])('un objeto sin action (%s) lee', (text) => {
    expect(parseGlucoseRequest(text)).toEqual({ kind: 'read' })
  })

  it.each(['no json', '[]', 'null', '42', '"connect"', 'true', '{'])(
    '%j no es un pedido válido',
    (text) => {
      expect(parseGlucoseRequest(text)).toBeNull()
    },
  )

  it('connect devuelve la cuenta e ignora los campos de más', () => {
    expect(
      parseGlucoseRequest(connect({ email: EMAIL, password: PASSWORD, x: 1 })),
    ).toEqual({
      kind: 'connect',
      credentials: { email: EMAIL, password: PASSWORD },
    })
  })

  it('recorta los espacios del email y conserva los de la contraseña', () => {
    expect(
      parseGlucoseRequest(
        connect({ email: `  ${EMAIL} `, password: ' clave con espacios ' }),
      ),
    ).toEqual({
      kind: 'connect',
      credentials: { email: EMAIL, password: ' clave con espacios ' },
    })
  })

  it('acepta un email de 254 y una contraseña de 256 caracteres', () => {
    const email = `${'a'.repeat(241)}@example.test`
    const password = 'p'.repeat(256)
    expect(email).toHaveLength(254)
    expect(parseGlucoseRequest(connect({ email, password }))).toEqual({
      kind: 'connect',
      credentials: { email, password },
    })
  })

  it.each([
    ['un email de 255', { email: `${'a'.repeat(242)}@example.test` }],
    ['un email vacío', { email: '' }],
    ['un email de solo espacios', { email: '   ' }],
    ['una contraseña vacía', { password: '' }],
    ['una contraseña de 257', { password: 'p'.repeat(257) }],
    ['sin email', { email: undefined }],
    ['sin contraseña', { password: undefined }],
    ['un email que no es texto', { email: 42 }],
    ['una contraseña que no es texto', { password: null }],
  ])('connect con %s no es válido', (_label, change) => {
    expect(
      parseGlucoseRequest(
        connect({ email: EMAIL, password: PASSWORD, ...change }),
      ),
    ).toBeNull()
  })

  it('disconnect, aun con campos de más', () => {
    expect(parseGlucoseRequest('{"action":"disconnect"}')).toEqual({
      kind: 'disconnect',
    })
    expect(parseGlucoseRequest('{"action":"disconnect","email":"x"}')).toEqual({
      kind: 'disconnect',
    })
  })

  it.each([null, 'read', 'CONNECT', '', 1, {}])(
    'otra action (%j) no es válida',
    (action) => {
      expect(parseGlucoseRequest(JSON.stringify({ action }))).toBeNull()
    },
  )
})

describe('libreActionSuccessSchema', () => {
  it('acepta { ok: true } y nada más', () => {
    expect(libreActionSuccessSchema.safeParse({ ok: true }).success).toBe(true)
    expect(libreActionSuccessSchema.safeParse({ ok: false }).success).toBe(
      false,
    )
    expect(libreActionSuccessSchema.safeParse({}).success).toBe(false)
  })
})

describe('glucoseSuccessSchema', () => {
  it('acepta la respuesta con el email de la cuenta y sin él (la versión anterior)', () => {
    expect(
      glucoseSuccessSchema.parse({ ok: true, reading: null, email: EMAIL }),
    ).toEqual({ ok: true, reading: null, email: EMAIL })
    expect(glucoseSuccessSchema.parse({ ok: true, reading: null })).toEqual({
      ok: true,
      reading: null,
    })
  })

  it('un email inválido se descarta sin romper la lectura', () => {
    expect(
      glucoseSuccessSchema.parse({ ok: true, reading: null, email: '' }),
    ).toEqual({ ok: true, reading: null, email: undefined })
  })
})

describe('parseGlucoseRequest con connect_nightscout', () => {
  const SITE_URL = 'https://ns.example.test'
  const SECRET = 'clave-falsa-de-nightscout'
  const URL_2049 = `${SITE_URL}/${'a'.repeat(2049 - SITE_URL.length - 1)}`

  function connectNightscout(fields: Record<string, unknown>): string {
    return JSON.stringify({ action: 'connect_nightscout', ...fields })
  }

  it('devuelve la dirección y la clave e ignora los campos de más', () => {
    expect(
      parseGlucoseRequest(
        connectNightscout({ url: SITE_URL, secret: SECRET, x: 1 }),
      ),
    ).toEqual({ kind: 'connectNightscout', url: SITE_URL, secret: SECRET })
  })

  it('acepta una clave vacía (la clave es opcional)', () => {
    expect(
      parseGlucoseRequest(connectNightscout({ url: SITE_URL, secret: '' })),
    ).toEqual({ kind: 'connectNightscout', url: SITE_URL, secret: '' })
  })

  it('no recorta la clave ni la dirección', () => {
    expect(
      parseGlucoseRequest(
        connectNightscout({
          url: ` ${SITE_URL} `,
          secret: ' clave con espacios ',
        }),
      ),
    ).toEqual({
      kind: 'connectNightscout',
      url: ` ${SITE_URL} `,
      secret: ' clave con espacios ',
    })
  })

  it('acepta una dirección de 2048 y una clave de 256 caracteres', () => {
    const url = `${SITE_URL}/${'a'.repeat(2048 - SITE_URL.length - 1)}`
    const secret = 's'.repeat(256)
    expect(url).toHaveLength(2048)
    expect(URL_2049).toHaveLength(2049)
    expect(parseGlucoseRequest(connectNightscout({ url, secret }))).toEqual({
      kind: 'connectNightscout',
      url,
      secret,
    })
  })

  it.each([
    ['sin clave', { secret: undefined }],
    ['sin dirección', { url: undefined }],
    ['una dirección vacía', { url: '' }],
    ['una dirección de 2049', { url: URL_2049 }],
    ['una clave de 257', { secret: 's'.repeat(257) }],
    ['una dirección que no es texto', { url: 42 }],
    ['una clave que no es texto', { secret: null }],
  ])('con %s no es válido', (_label, change) => {
    expect(
      parseGlucoseRequest(
        connectNightscout({ url: SITE_URL, secret: SECRET, ...change }),
      ),
    ).toBeNull()
  })

  it('con los campos de LibreLink no es válido, y connect con los de Nightscout tampoco', () => {
    expect(
      parseGlucoseRequest(
        connectNightscout({ email: EMAIL, password: PASSWORD }),
      ),
    ).toBeNull()
    expect(
      parseGlucoseRequest(connect({ url: SITE_URL, secret: SECRET })),
    ).toBeNull()
  })

  it('el connect de LibreLink sigue igual', () => {
    expect(
      parseGlucoseRequest(connect({ email: EMAIL, password: PASSWORD })),
    ).toEqual({
      kind: 'connect',
      credentials: { email: EMAIL, password: PASSWORD },
    })
  })
})

describe('glucoseSuccessSchema con el origen y el sitio', () => {
  const READING = {
    mgdl: 123,
    trend: 'steady',
    measured_at: '2026-11-27T15:00:00.000Z',
  }

  it.each(['librelink', 'nightscout', 'dexcom'])(
    'acepta el origen %s',
    (source) => {
      expect(
        glucoseSuccessSchema.parse({ ok: true, reading: READING, source }),
      ).toEqual({ ok: true, reading: READING, source })
    },
  )

  it('acepta el sitio de Nightscout, de hasta 253 caracteres', () => {
    const site = `${'a'.repeat(240)}.example.test`
    expect(site).toHaveLength(253)
    expect(
      glucoseSuccessSchema.parse({
        ok: true,
        reading: READING,
        source: 'nightscout',
        site,
      }),
    ).toEqual({ ok: true, reading: READING, source: 'nightscout', site })
  })

  it('acepta la dirección guardada del sitio, de hasta 2048 caracteres', () => {
    const address = `https://nombre.example.test/${'a'.repeat(2020)}`
    expect(address).toHaveLength(2048)
    expect(
      glucoseSuccessSchema.parse({
        ok: true,
        reading: READING,
        source: 'nightscout',
        site: 'nombre.example.test',
        address,
      }),
    ).toMatchObject({ source: 'nightscout', address })
  })

  it.each([
    ['un origen desconocido', { source: 'otro' }],
    ['un origen vacío', { source: '' }],
    ['un origen que no es texto', { source: 1 }],
    ['un sitio vacío', { site: '' }],
    ['un sitio de 254', { site: 'a'.repeat(254) }],
    ['un sitio que no es texto', { site: { host: 'x' } }],
    ['una dirección vacía', { address: '' }],
    ['una dirección de 2049', { address: 'a'.repeat(2049) }],
    ['una dirección que no es texto', { address: 7 }],
  ])('%s se descarta sin romper la lectura', (_label, change) => {
    const parsed = glucoseSuccessSchema.parse({
      ok: true,
      reading: READING,
      ...change,
    })
    expect(parsed.reading).toEqual(READING)
    expect(parsed.source).toBeUndefined()
    expect(parsed.site).toBeUndefined()
    expect(parsed.address).toBeUndefined()
  })
})

describe('parseGlucoseRequest con connect_dexcom', () => {
  const USERNAME = 'usuario-falso'
  const DEXCOM_PASSWORD = 'clave-falsa-de-dexcom'

  function connectDexcom(fields: Record<string, unknown>): string {
    return JSON.stringify({ action: 'connect_dexcom', ...fields })
  }

  it.each(['us', 'ous'])(
    'devuelve la cuenta con la región %s e ignora los campos de más',
    (region) => {
      expect(
        parseGlucoseRequest(
          connectDexcom({
            username: USERNAME,
            password: DEXCOM_PASSWORD,
            region,
            x: 1,
          }),
        ),
      ).toEqual({
        kind: 'connectDexcom',
        account: { username: USERNAME, password: DEXCOM_PASSWORD, region },
      })
    },
  )

  it('recorta los espacios del usuario y conserva los de la contraseña', () => {
    expect(
      parseGlucoseRequest(
        connectDexcom({
          username: `  ${USERNAME}\t`,
          password: ' con espacios ',
          region: 'us',
        }),
      ),
    ).toEqual({
      kind: 'connectDexcom',
      account: { username: USERNAME, password: ' con espacios ', region: 'us' },
    })
  })

  it('acepta un usuario de 254 y una contraseña de 256 caracteres', () => {
    const username = 'u'.repeat(254)
    const password = 'p'.repeat(256)
    expect(
      parseGlucoseRequest(connectDexcom({ username, password, region: 'ous' })),
    ).toEqual({
      kind: 'connectDexcom',
      account: { username, password, region: 'ous' },
    })
  })

  it.each([
    ['sin usuario', { username: undefined }],
    ['un usuario vacío', { username: '' }],
    ['un usuario solo de espacios', { username: '   ' }],
    ['un usuario de 255', { username: 'u'.repeat(255) }],
    ['un usuario que no es texto', { username: 7 }],
    ['sin contraseña', { password: undefined }],
    ['una contraseña vacía', { password: '' }],
    ['una contraseña de 257', { password: 'p'.repeat(257) }],
    ['una contraseña que no es texto', { password: ['x'] }],
    ['sin región', { region: undefined }],
    ['una región desconocida', { region: 'eu' }],
    ['una región en mayúsculas', { region: 'US' }],
    ['una región vacía', { region: '' }],
    ['una región que no es texto', { region: 1 }],
  ])('%s no es válido', (_label, change) => {
    expect(
      parseGlucoseRequest(
        connectDexcom({
          username: USERNAME,
          password: DEXCOM_PASSWORD,
          region: 'us',
          ...change,
        }),
      ),
    ).toBeNull()
  })

  it('con los campos de LibreLink no es válido', () => {
    expect(
      parseGlucoseRequest(
        connectDexcom({ email: EMAIL, password: PASSWORD, region: 'us' }),
      ),
    ).toBeNull()
  })

  it('las regiones coinciden con las de dexcom.ts', () => {
    expectTypeOf<
      (typeof DEXCOM_REGIONS)[number]
    >().toEqualTypeOf<DexcomRegion>()
  })
})

describe('glucoseSuccessSchema con la región de Dexcom', () => {
  it.each(['us', 'ous'])('acepta la región %s', (region) => {
    expect(
      glucoseSuccessSchema.parse({
        ok: true,
        reading: null,
        source: 'dexcom',
        email: 'usuario-falso',
        region,
      }),
    ).toEqual({
      ok: true,
      reading: null,
      source: 'dexcom',
      email: 'usuario-falso',
      region,
    })
  })

  it('sin región sigue valiendo (la versión anterior)', () => {
    expect(
      glucoseSuccessSchema.parse({ ok: true, reading: null }).region,
    ).toBeUndefined()
  })

  it.each([['eu'], [''], ['US'], [1], [{ region: 'us' }], [null]])(
    'una región rara (%j) se descarta sin romper la lectura',
    (region) => {
      const parsed = glucoseSuccessSchema.parse({
        ok: true,
        reading: null,
        source: 'dexcom',
        region,
      })
      expect(parsed).toEqual({
        ok: true,
        reading: null,
        source: 'dexcom',
        region: undefined,
      })
    },
  )
})
