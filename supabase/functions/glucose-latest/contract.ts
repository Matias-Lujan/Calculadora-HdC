import { z } from 'zod'

// The answer of glucose-latest (docs/spec.md §9.8), shared by the function
// and the app (src/features/meals), so both validate the same shape.

/** The trend arrow of the sensor, from falling fast to rising fast. */
export const GLUCOSE_TRENDS = [
  'falling_fast',
  'falling',
  'steady',
  'rising',
  'rising_fast',
] as const

export type GlucoseTrend = (typeof GLUCOSE_TRENDS)[number]

/**
 * The last reading of the sensor: mg/dL (a whole number, as the sensor
 * gives it), its trend (null if the sensor gives none) and when it was
 * measured (ISO, UTC).
 */
export const readingSchema = z.object({
  mgdl: z.number().int().positive(),
  trend: z.enum(GLUCOSE_TRENDS).nullable(),
  measured_at: z.iso.datetime(),
})

export type GlucoseReading = z.infer<typeof readingSchema>

/**
 * The email of the LibreLink account the read used (UX-205), only to show
 * it. Optional: the function before it did not send it. One that is not
 * valid is dropped, so it never breaks the read.
 */
export const accountEmailSchema = z
  .string()
  .min(1)
  .max(254)
  .optional()
  .catch(undefined)

/** Where the glucose of a read comes from (M27). */
export const GLUCOSE_SOURCES = ['librelink', 'nightscout', 'dexcom'] as const

export type GlucoseSource = (typeof GLUCOSE_SOURCES)[number]

/**
 * Where the read came from, in the answers of a read, good or failed.
 * Optional, like the email: the function before M27 did not send it, and
 * one that is not valid is dropped, so it never breaks the read.
 */
export const glucoseSourceSchema = z
  .enum(GLUCOSE_SOURCES)
  .optional()
  .catch(undefined)

/**
 * The Nightscout site the read used (its host name), only to show it. Same
 * rules as the email.
 */
export const glucoseSiteSchema = z
  .string()
  .min(1)
  .max(253)
  .optional()
  .catch(undefined)

/**
 * The address of the Nightscout site the read used, as it was saved: https,
 * the origin and the path, without the key, the query nor a user (M27).
 * Only to connect it again with a new key. Same rules as the email.
 */
export const glucoseAddressSchema = z
  .string()
  .min(1)
  .max(2048)
  .optional()
  .catch(undefined)

/**
 * The server of a Dexcom account: the United States, or the rest of the
 * world (M27). The same values as DexcomRegion of dexcom.ts.
 */
export const DEXCOM_REGIONS = ['us', 'ous'] as const

export type DexcomRegion = (typeof DEXCOM_REGIONS)[number]

/**
 * The server of the Dexcom account the read used, only to connect it again
 * with the same one. Same rules as the email.
 */
export const glucoseRegionSchema = z
  .enum(DEXCOM_REGIONS)
  .optional()
  .catch(undefined)

/** 200: the last reading, or null if the sensor has none right now. */
export const glucoseSuccessSchema = z.object({
  ok: z.literal(true),
  reading: readingSchema.nullable(),
  email: accountEmailSchema,
  source: glucoseSourceSchema,
  site: glucoseSiteSchema,
  address: glucoseAddressSchema,
  region: glucoseRegionSchema,
})

/** 200 of connect and disconnect: the account was saved or removed. */
export const libreActionSuccessSchema = z.object({ ok: z.literal(true) })

/** What a call to glucose-latest asks for. */
export type GlucoseRequest =
  | { kind: 'read' }
  | { kind: 'connect'; credentials: { email: string; password: string } }
  | { kind: 'disconnect' }
  | { kind: 'connectNightscout'; url: string; secret: string }
  | {
      kind: 'connectDexcom'
      account: {
        username: string
        password: string
        region: DexcomRegion
      }
    }

const connectRequestSchema = z.object({
  action: z.literal('connect'),
  email: z.string().trim().min(1).max(254),
  // The password goes as typed: spaces may be part of it.
  password: z.string().min(1).max(256),
})

const connectNightscoutRequestSchema = z.object({
  action: z.literal('connect_nightscout'),
  // The address as pasted: siteAddress.ts reads it.
  url: z.string().min(1).max(2048),
  // The key is optional (empty) and goes as typed.
  secret: z.string().max(256),
})

const connectDexcomRequestSchema = z.object({
  action: z.literal('connect_dexcom'),
  username: z.string().trim().min(1).max(254),
  // The password goes as typed: spaces may be part of it.
  password: z.string().min(1).max(256),
  region: z.enum(DEXCOM_REGIONS),
})

/**
 * The body of a call: empty or without `action` reads the glucose (the
 * `{}` of pg_cron too); `connect` brings the LibreLinkUp account,
 * `connect_nightscout` the address and key of a Nightscout site,
 * `connect_dexcom` the Dexcom account and its server, and
 * `disconnect` removes them. Null if it is not a valid request.
 */
export function parseGlucoseRequest(text: string): GlucoseRequest | null {
  if (text.trim() === '') return { kind: 'read' }
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return null
  }
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return null
  }
  if (!('action' in body)) return { kind: 'read' }
  if (body.action === 'disconnect') return { kind: 'disconnect' }
  if (body.action === 'connect_nightscout') {
    const site = connectNightscoutRequestSchema.safeParse(body)
    if (!site.success) return null
    const { url, secret } = site.data
    return { kind: 'connectNightscout', url, secret }
  }
  if (body.action === 'connect_dexcom') {
    const dexcom = connectDexcomRequestSchema.safeParse(body)
    if (!dexcom.success) return null
    const { username, password, region } = dexcom.data
    return { kind: 'connectDexcom', account: { username, password, region } }
  }
  const connect = connectRequestSchema.safeParse(body)
  if (!connect.success) return null
  const { email, password } = connect.data
  return { kind: 'connect', credentials: { email, password } }
}
