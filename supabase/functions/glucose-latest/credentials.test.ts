import { describe, expect, it } from 'vitest'
import {
  decryptCredentials,
  encryptCredentials,
  importCredentialsKey,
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
