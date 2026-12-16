import { z } from 'zod'
import type { LibreCredentials } from './provider.ts'

// Encrypts and decrypts the LibreLinkUp account of each user (docs/spec.md
// §9.8), with AES-GCM and a 32-byte key that only the Edge Function has.
// The user id goes as additional data, so a row copied to another user does
// not decrypt. Pure: the key comes as a parameter, it does not read Deno.env
// nor log anything.

const KEY_BYTES = 32
const IV_BYTES = 12

const credentialsSchema = z.object({
  email: z.string().min(1),
  password: z.string().min(1),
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

/** A random IV and the encrypted account, both in base64. */
export async function encryptCredentials(
  credentials: LibreCredentials,
  userId: string,
  key: CryptoKey,
): Promise<{ iv: string; ciphertext: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES))
  const plain = new TextEncoder().encode(
    JSON.stringify({
      email: credentials.email,
      password: credentials.password,
    }),
  )
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(userId) },
    key,
    plain,
  )
  return { iv: toBase64(iv), ciphertext: toBase64(new Uint8Array(encrypted)) }
}

/** The account of a row; null if anything fails. */
export async function decryptCredentials(
  row: { iv: string; ciphertext: string },
  userId: string,
  key: CryptoKey,
): Promise<LibreCredentials | null> {
  const iv = fromBase64(row.iv)
  const ciphertext = fromBase64(row.ciphertext)
  if (iv === null || ciphertext === null) return null
  try {
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(userId) },
      key,
      ciphertext,
    )
    const parsed = credentialsSchema.safeParse(
      JSON.parse(new TextDecoder().decode(plain)),
    )
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}
