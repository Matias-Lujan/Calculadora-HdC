import { z } from 'zod'
import { DEXCOM_REGIONS } from './contract.ts'
import type { DexcomAccount } from './dexcom.ts'
import type { LibreCredentials } from './provider.ts'

// Encrypts and decrypts the LibreLinkUp account, the Nightscout site and the
// Dexcom account of each user (docs/spec.md §9.8), with AES-GCM and a 32-byte key that only
// the Edge Function has. The user id goes as additional data, so a row
// copied to another user does not decrypt; the Nightscout and Dexcom rows
// add their own prefix, so a row of one table does not decrypt as one of
// another.
// Pure: the key comes as a parameter, it does not read Deno.env nor log
// anything.

const KEY_BYTES = 32
const IV_BYTES = 12

/** An encrypted row: a random IV and the encrypted text, both in base64. */
interface EncryptedRow {
  iv: string
  ciphertext: string
}

const credentialsSchema = z.object({
  email: z.string().min(1),
  password: z.string().min(1),
})

/**
 * The key of a Nightscout site: the SHA-1 (hex) of its API secret, an
 * access token, or none.
 */
const nightscoutAuthSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('secret'),
    sha1: z.string().regex(/^[0-9a-f]{40}$/i),
  }),
  z.object({ kind: z.literal('token'), token: z.string().min(1) }),
  z.object({ kind: z.literal('none') }),
])

export type NightscoutAuth = z.infer<typeof nightscoutAuthSchema>

const nightscoutSiteSchema = z.object({
  base: z.string().min(1),
  auth: nightscoutAuthSchema,
})

/**
 * A Nightscout site: its base address (https, origin and path, without the
 * last "/", as siteAddress.ts gives it) and its key.
 */
export type NightscoutSite = z.infer<typeof nightscoutSiteSchema>

const dexcomAccountSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
  region: z.enum(DEXCOM_REGIONS),
})

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

/** The bytes of a base64 text; null if it is not base64. */
function fromBase64(text: string): Uint8Array<ArrayBuffer> | null {
  try {
    return Uint8Array.from(atob(text), (char) => char.charCodeAt(0))
  } catch {
    return null
  }
}

/** The key, from its base64; null if it is not base64 or not 32 bytes. */
export async function importCredentialsKey(
  base64: string,
): Promise<CryptoKey | null> {
  const raw = fromBase64(base64)
  if (raw === null || raw.length !== KEY_BYTES) return null
  try {
    return await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, [
      'encrypt',
      'decrypt',
    ])
  } catch {
    return null
  }
}

/** A value as JSON, encrypted with a random IV and that additional data. */
async function encryptJson(
  value: unknown,
  additionalData: string,
  key: CryptoKey,
): Promise<EncryptedRow> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES))
  const encrypted = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv,
      additionalData: new TextEncoder().encode(additionalData),
    },
    key,
    new TextEncoder().encode(JSON.stringify(value)),
  )
  return { iv: toBase64(iv), ciphertext: toBase64(new Uint8Array(encrypted)) }
}

/** The value of a row, if it has that shape; null if anything fails. */
async function decryptJson<T>(
  row: EncryptedRow,
  additionalData: string,
  key: CryptoKey,
  schema: z.ZodType<T>,
): Promise<T | null> {
  const iv = fromBase64(row.iv)
  const ciphertext = fromBase64(row.ciphertext)
  if (iv === null || ciphertext === null) return null
  try {
    const plain = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv,
        additionalData: new TextEncoder().encode(additionalData),
      },
      key,
      ciphertext,
    )
    const parsed = schema.safeParse(JSON.parse(new TextDecoder().decode(plain)))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

/** A random IV and the encrypted LibreLinkUp account, both in base64. */
export async function encryptCredentials(
  credentials: LibreCredentials,
  userId: string,
  key: CryptoKey,
): Promise<EncryptedRow> {
  const { email, password } = credentials
  return encryptJson({ email, password }, userId, key)
}

/** The LibreLinkUp account of a row; null if anything fails. */
export async function decryptCredentials(
  row: EncryptedRow,
  userId: string,
  key: CryptoKey,
): Promise<LibreCredentials | null> {
  return decryptJson(row, userId, key, credentialsSchema)
}

/** The additional data of a Nightscout row. */
function nightscoutData(userId: string): string {
  return `nightscout:${userId}`
}

/** A random IV and the encrypted Nightscout site, both in base64. */
export async function encryptNightscout(
  site: NightscoutSite,
  userId: string,
  key: CryptoKey,
): Promise<EncryptedRow> {
  const { base, auth } = site
  return encryptJson({ base, auth }, nightscoutData(userId), key)
}

/** The Nightscout site of a row; null if anything fails. */
export async function decryptNightscout(
  row: EncryptedRow,
  userId: string,
  key: CryptoKey,
): Promise<NightscoutSite | null> {
  return decryptJson(row, nightscoutData(userId), key, nightscoutSiteSchema)
}

/** The additional data of a Dexcom row. */
function dexcomData(userId: string): string {
  return `dexcom:${userId}`
}

/** A random IV and the encrypted Dexcom account, both in base64. */
export async function encryptDexcom(
  account: DexcomAccount,
  userId: string,
  key: CryptoKey,
): Promise<EncryptedRow> {
  const { username, password, region } = account
  return encryptJson({ username, password, region }, dexcomData(userId), key)
}

/** The Dexcom account of a row; null if anything fails. */
export async function decryptDexcom(
  row: EncryptedRow,
  userId: string,
  key: CryptoKey,
): Promise<DexcomAccount | null> {
  return decryptJson(row, dexcomData(userId), key, dexcomAccountSchema)
}
