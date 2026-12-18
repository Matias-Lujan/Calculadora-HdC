import { describe, expect, it } from 'vitest'
import {
  decryptCredentials,
  decryptDexcom,
  decryptNightscout,
  encryptCredentials,
  encryptDexcom,
  encryptNightscout,
  importCredentialsKey,
  type NightscoutSite,
} from './credentials.ts'

// Invented data only: random keys and made-up accounts.

const USER = '00000000-0000-4000-8000-000000000001'
const OTHER_USER = '00000000-0000-4000-8000-000000000002'
const CREDENTIALS = { email: 'prueba@example.test', password: 'clave-falsa' }

function randomBase64(bytes: number): string {
  const raw = crypto.getRandomValues(new Uint8Array(bytes))
  return btoa(String.fromCharCode(...raw))
}

async function newKey(): Promise<CryptoKey> {
  const key = await importCredentialsKey(randomBase64(32))
  if (key === null) throw new Error('the key did not import')
  return key
}

function bytes(base64: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
}

function base64(raw: Uint8Array): string {
  return btoa(String.fromCharCode(...raw))
}

describe('importCredentialsKey', () => {
  it('importa una key de 32 bytes', async () => {
    expect(await importCredentialsKey(randomBase64(32))).not.toBeNull()
  })

  it.each([
    ['de 16 bytes', randomBase64(16)],
    ['de 33 bytes', randomBase64(33)],
    ['vacía', ''],
    ['que no es base64', 'no es base64!!'],
  ])('una key %s da null', async (_label, text) => {
    expect(await importCredentialsKey(text)).toBeNull()
  })
})

describe('encryptCredentials y decryptCredentials', () => {
  it('ida y vuelta da la misma cuenta', async () => {
    const key = await newKey()
    const row = await encryptCredentials(CREDENTIALS, USER, key)
    expect(await decryptCredentials(row, USER, key)).toEqual(CREDENTIALS)
  })

  it('conserva una contraseña con ñ, tildes, emoji y espacios', async () => {
    const key = await newKey()
    const credentials = {
      email: 'ñandú@example.test',
      password: ' Ñandú camión 🩸 ',
    }
    const row = await encryptCredentials(credentials, USER, key)
    expect(await decryptCredentials(row, USER, key)).toEqual(credentials)
  })

  it('el iv tiene 12 bytes y dos cifrados dan iv y cifrado distintos', async () => {
    const key = await newKey()
    const first = await encryptCredentials(CREDENTIALS, USER, key)
    const second = await encryptCredentials(CREDENTIALS, USER, key)
    expect(bytes(first.iv)).toHaveLength(12)
    expect(first.iv).not.toBe(second.iv)
    expect(first.ciphertext).not.toBe(second.ciphertext)
  })

  it('el cifrado no contiene la cuenta en claro', async () => {
    const key = await newKey()
    const row = await encryptCredentials(CREDENTIALS, USER, key)
    const raw = new TextDecoder().decode(bytes(row.ciphertext))
    expect(raw).not.toContain(CREDENTIALS.password)
    expect(raw).not.toContain(CREDENTIALS.email)
    expect(row.ciphertext).not.toContain(CREDENTIALS.password)
  })

  it('con otra key da null', async () => {
    const row = await encryptCredentials(CREDENTIALS, USER, await newKey())
    expect(await decryptCredentials(row, USER, await newKey())).toBeNull()
  })

  it('con otro usuario da null', async () => {
    const key = await newKey()
    const row = await encryptCredentials(CREDENTIALS, USER, key)
    expect(await decryptCredentials(row, OTHER_USER, key)).toBeNull()
  })

  it('con un byte alterado del cifrado da null', async () => {
    const key = await newKey()
    const row = await encryptCredentials(CREDENTIALS, USER, key)
    const raw = bytes(row.ciphertext)
    raw[0] = raw[0]! ^ 1
    expect(
      await decryptCredentials({ ...row, ciphertext: base64(raw) }, USER, key),
    ).toBeNull()
  })

  it('con un byte alterado del iv da null', async () => {
    const key = await newKey()
    const row = await encryptCredentials(CREDENTIALS, USER, key)
    const raw = bytes(row.iv)
    raw[0] = raw[0]! ^ 1
    expect(
      await decryptCredentials({ ...row, iv: base64(raw) }, USER, key),
    ).toBeNull()
  })

  it.each([
    ['iv', { iv: 'no es base64!!' }],
    ['cifrado', { ciphertext: 'no es base64!!' }],
    ['iv vacío', { iv: '' }],
  ])('un %s inválido da null', async (_label, change) => {
    const key = await newKey()
    const row = await encryptCredentials(CREDENTIALS, USER, key)
    expect(
      await decryptCredentials({ ...row, ...change }, USER, key),
    ).toBeNull()
  })

  it.each([
    ['otra forma', { user: 'prueba@example.test', pass: 'clave-falsa' }],
    ['email vacío', { email: '', password: 'clave-falsa' }],
    ['contraseña vacía', { email: 'prueba@example.test', password: '' }],
    ['un número', 42],
  ])(
    'un JSON con %s cifrado con la misma key da null',
    async (_label, value) => {
      const raw = randomBase64(32)
      const key = await importCredentialsKey(raw)
      if (key === null) throw new Error('the key did not import')
      const iv = crypto.getRandomValues(new Uint8Array(12))
      const encrypted = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(USER) },
        key,
        new TextEncoder().encode(JSON.stringify(value)),
      )
      const row = {
        iv: base64(iv),
        ciphertext: base64(new Uint8Array(encrypted)),
      }
      expect(await decryptCredentials(row, USER, key)).toBeNull()
    },
  )

  it('un texto que no es JSON cifrado con la misma key da null', async () => {
    const key = await newKey()
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const encrypted = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(USER) },
      key,
      new TextEncoder().encode('no json'),
    )
    const row = {
      iv: base64(iv),
      ciphertext: base64(new Uint8Array(encrypted)),
    }
    expect(await decryptCredentials(row, USER, key)).toBeNull()
  })
})

/** A value encrypted by hand, with that additional data. */
async function encryptRaw(
  value: unknown,
  additionalData: string,
  key: CryptoKey,
): Promise<{ iv: string; ciphertext: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const encrypted = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv,
      additionalData: new TextEncoder().encode(additionalData),
    },
    key,
    new TextEncoder().encode(
      typeof value === 'string' ? value : JSON.stringify(value),
    ),
  )
  return { iv: base64(iv), ciphertext: base64(new Uint8Array(encrypted)) }
}

describe('las filas de LibreLink de antes de M27', () => {
  it('una fila cifrada como antes (dato asociado: el id del usuario) se sigue descifrando', async () => {
    const key = await newKey()
    const row = await encryptRaw(CREDENTIALS, USER, key)
    expect(await decryptCredentials(row, USER, key)).toEqual(CREDENTIALS)
  })
})

describe('encryptNightscout y decryptNightscout', () => {
  const BASE = 'https://ns.example.test'
  const SITES: [string, NightscoutSite][] = [
    [
      'la clave principal',
      {
        base: BASE,
        auth: {
          kind: 'secret',
          sha1: '0123456789abcdef0123456789abcdef01234567',
        },
      },
    ],
    [
      'un token',
      { base: BASE, auth: { kind: 'token', token: 'token-falso-1' } },
    ],
    ['sin clave', { base: BASE, auth: { kind: 'none' } }],
  ]

  it.each(SITES)(
    'ida y vuelta con %s da el mismo sitio',
    async (_label, site) => {
      const key = await newKey()
      const row = await encryptNightscout(site, USER, key)
      expect(await decryptNightscout(row, USER, key)).toEqual(site)
    },
  )

  it('el cifrado no contiene la dirección ni el token en claro', async () => {
    const key = await newKey()
    const site = SITES[1]![1]
    const row = await encryptNightscout(site, USER, key)
    const raw = new TextDecoder().decode(bytes(row.ciphertext))
    expect(raw).not.toContain(BASE)
    expect(raw).not.toContain('token-falso-1')
  })

  it('no guarda campos de más', async () => {
    const key = await newKey()
    const site = {
      base: BASE,
      auth: { kind: 'none' as const },
      extra: 'no se guarda',
    }
    const row = await encryptNightscout(site, USER, key)
    expect(await decryptNightscout(row, USER, key)).toEqual({
      base: BASE,
      auth: { kind: 'none' },
    })
  })

  it('con otro usuario o con otra key da null', async () => {
    const key = await newKey()
    const row = await encryptNightscout(SITES[0]![1], USER, key)
    expect(await decryptNightscout(row, OTHER_USER, key)).toBeNull()
    expect(await decryptNightscout(row, USER, await newKey())).toBeNull()
  })

  it('una fila de Nightscout no se descifra como de LibreLink, y al revés', async () => {
    const key = await newKey()
    const nightscout = await encryptNightscout(SITES[0]![1], USER, key)
    const libre = await encryptCredentials(CREDENTIALS, USER, key)
    expect(await decryptCredentials(nightscout, USER, key)).toBeNull()
    expect(await decryptNightscout(libre, USER, key)).toBeNull()
  })

  it('el dato asociado separa las tablas aunque el contenido tenga la forma de la otra', async () => {
    const key = await newKey()
    // A Nightscout site encrypted as a LibreLink row, and the other way.
    const asLibre = await encryptRaw(SITES[2]![1], USER, key)
    const asNightscout = await encryptRaw(
      CREDENTIALS,
      `nightscout:${USER}`,
      key,
    )
    expect(await decryptNightscout(asLibre, USER, key)).toBeNull()
    expect(await decryptCredentials(asNightscout, USER, key)).toBeNull()
    // The same content with its own additional data decrypts.
    const own = await encryptRaw(SITES[2]![1], `nightscout:${USER}`, key)
    expect(await decryptNightscout(own, USER, key)).toEqual(SITES[2]![1])
  })

  it('con un byte alterado del cifrado da null', async () => {
    const key = await newKey()
    const row = await encryptNightscout(SITES[1]![1], USER, key)
    const raw = bytes(row.ciphertext)
    raw[0] = raw[0]! ^ 1
    expect(
      await decryptNightscout({ ...row, ciphertext: base64(raw) }, USER, key),
    ).toBeNull()
  })

  it.each([
    ['otra forma', { url: BASE, secret: 'x' }],
    ['una dirección vacía', { base: '', auth: { kind: 'none' } }],
    ['sin clave', { base: BASE }],
    ['un tipo de clave desconocido', { base: BASE, auth: { kind: 'otro' } }],
    [
      'un SHA-1 que no es hex',
      { base: BASE, auth: { kind: 'secret', sha1: 'z'.repeat(40) } },
    ],
    [
      'un SHA-1 corto',
      { base: BASE, auth: { kind: 'secret', sha1: 'a'.repeat(39) } },
    ],
    ['un token vacío', { base: BASE, auth: { kind: 'token', token: '' } }],
    ['un token que falta', { base: BASE, auth: { kind: 'token' } }],
    ['un número', 42],
    ['un texto que no es JSON', 'no json'],
  ])('un contenido con %s da null', async (_label, value) => {
    const key = await newKey()
    const row = await encryptRaw(value, `nightscout:${USER}`, key)
    expect(await decryptNightscout(row, USER, key)).toBeNull()
  })
})

describe('encryptDexcom y decryptDexcom', () => {
  const ACCOUNT = {
    username: 'usuario-falso',
    password: 'clave-falsa-de-dexcom',
    region: 'ous' as const,
  }
  const SITE: NightscoutSite = {
    base: 'https://ns.example.test',
    auth: { kind: 'none' },
  }

  it.each(['us', 'ous'] as const)(
    'ida y vuelta con la región %s da la misma cuenta',
    async (region) => {
      const key = await newKey()
      const account = { ...ACCOUNT, region }
      const row = await encryptDexcom(account, USER, key)
      expect(await decryptDexcom(row, USER, key)).toEqual(account)
    },
  )

  it('conserva una contraseña con espacios, ñ y emoji', async () => {
    const key = await newKey()
    const account = { ...ACCOUNT, password: ' contraseña con espacios 🔑 ' }
    const row = await encryptDexcom(account, USER, key)
    expect(await decryptDexcom(row, USER, key)).toEqual(account)
  })

  it('el cifrado no contiene la cuenta en claro', async () => {
    const key = await newKey()
    const row = await encryptDexcom(ACCOUNT, USER, key)
    const raw = new TextDecoder().decode(bytes(row.ciphertext))
    expect(raw).not.toContain(ACCOUNT.username)
    expect(raw).not.toContain(ACCOUNT.password)
  })

  it('no guarda campos de más', async () => {
    const key = await newKey()
    const account = { ...ACCOUNT, extra: 'no se guarda' }
    const row = await encryptDexcom(account, USER, key)
    expect(await decryptDexcom(row, USER, key)).toEqual(ACCOUNT)
  })

  it('con otro usuario o con otra key da null', async () => {
    const key = await newKey()
    const row = await encryptDexcom(ACCOUNT, USER, key)
    expect(await decryptDexcom(row, OTHER_USER, key)).toBeNull()
    expect(await decryptDexcom(row, USER, await newKey())).toBeNull()
  })

  it('una fila de LibreLink o de Nightscout no se descifra como de Dexcom, y al revés', async () => {
    const key = await newKey()
    const dexcom = await encryptDexcom(ACCOUNT, USER, key)
    const libre = await encryptCredentials(CREDENTIALS, USER, key)
    const nightscout = await encryptNightscout(SITE, USER, key)
    expect(await decryptDexcom(libre, USER, key)).toBeNull()
    expect(await decryptDexcom(nightscout, USER, key)).toBeNull()
    expect(await decryptCredentials(dexcom, USER, key)).toBeNull()
    expect(await decryptNightscout(dexcom, USER, key)).toBeNull()
  })

  it('el dato asociado separa las tablas aunque el contenido tenga la forma de Dexcom', async () => {
    const key = await newKey()
    // A Dexcom account encrypted as a LibreLink or a Nightscout row.
    const asLibre = await encryptRaw(ACCOUNT, USER, key)
    const asNightscout = await encryptRaw(ACCOUNT, `nightscout:${USER}`, key)
    const asOtherUser = await encryptRaw(ACCOUNT, `dexcom:${OTHER_USER}`, key)
    expect(await decryptDexcom(asLibre, USER, key)).toBeNull()
    expect(await decryptDexcom(asNightscout, USER, key)).toBeNull()
    expect(await decryptDexcom(asOtherUser, USER, key)).toBeNull()
    // The same content with its own additional data decrypts.
    const own = await encryptRaw(ACCOUNT, `dexcom:${USER}`, key)
    expect(await decryptDexcom(own, USER, key)).toEqual(ACCOUNT)
  })

  it('con un byte alterado del cifrado da null', async () => {
    const key = await newKey()
    const row = await encryptDexcom(ACCOUNT, USER, key)
    const raw = bytes(row.ciphertext)
    raw[0] = raw[0]! ^ 1
    expect(
      await decryptDexcom({ ...row, ciphertext: base64(raw) }, USER, key),
    ).toBeNull()
  })

  it.each([
    ['la forma de LibreLink', CREDENTIALS],
    ['un usuario vacío', { ...ACCOUNT, username: '' }],
    ['una contraseña vacía', { ...ACCOUNT, password: '' }],
    ['sin región', { username: 'u', password: 'p' }],
    ['una región desconocida', { ...ACCOUNT, region: 'eu' }],
    ['un número', 42],
    ['un texto que no es JSON', 'no json'],
  ])('un contenido con %s da null', async (_label, value) => {
    const key = await newKey()
    const row = await encryptRaw(value, `dexcom:${USER}`, key)
    expect(await decryptDexcom(row, USER, key)).toBeNull()
  })
})
