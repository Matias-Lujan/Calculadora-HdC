import { FunctionsHttpError } from '@supabase/supabase-js'
import { skipToken, useQuery, type QueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import {
  accountEmailSchema,
  glucoseAddressSchema,
  glucoseRegionSchema,
  glucoseSiteSchema,
  glucoseSourceSchema,
  glucoseSuccessSchema,
  type GlucoseReading,
} from '../../supabase/functions/glucose-latest/contract.ts'
import {
  GLUCOSE_ERROR_CODES,
  GlucoseError,
  UnauthorizedError,
  type GlucoseOrigin,
} from './errors.ts'
import { supabase } from './supabase.ts'

// The last reading of the sensor (spec §6.9, §9.8), shared by Hoy, Comida
// and the settings (where the sensor is connected: LibreLink, Nightscout or
// Dexcom).

/**
 * The last reading of the sensor, as glucose-latest answers it (spec §9.8).
 * Only shown: it never goes into the calculation nor into a meal
 * (CLAUDE.md, rule 7).
 */
export type { GlucoseReading }

/**
 * The body of an expected error of glucose-latest. A code the app does not
 * know (INTERNAL_ERROR included) does not match: it is an unexpected error.
 */
export const glucoseErrorSchema = z.object({
  ok: z.literal(false),
  error: z.object({
    code: z.enum(GLUCOSE_ERROR_CODES),
    retryable: z.boolean(),
    // While waiting after a failed login: when it logs in again.
    retry_at: z.iso.datetime().optional(),
  }),
  // The account or the site of the read, in its errors (UX-205, M27).
  email: accountEmailSchema,
  source: glucoseSourceSchema,
  site: glucoseSiteSchema,
  address: glucoseAddressSchema,
  region: glucoseRegionSchema,
})

/**
 * glucose-latest makes four calls to LibreLinkUp at most, of up to 10 s
 * each (spec §9.8): the client waits a bit longer.
 */
export const GLUCOSE_TIMEOUT_MS = 45_000

/**
 * The error to throw for a failed call to glucose-latest: a 401 (from the
 * function or the platform, whatever its body) is UnauthorizedError; an
 * expected error of §9.8 is a GlucoseError; anything else (INTERNAL_ERROR,
 * a body that is not JSON, the network) is thrown as it came.
 */
export async function glucoseFailure(error: unknown): Promise<unknown> {
  if (!(error instanceof FunctionsHttpError)) return error
  const response: unknown = error.context
  if (!(response instanceof Response)) return error
  if (response.status === 401) return new UnauthorizedError()
  const body: unknown = await response.json().catch(() => null)
  const parsed = glucoseErrorSchema.safeParse(body)
  if (!parsed.success) return error
  const { code, retryable, retry_at } = parsed.data.error
  const { email, source, site, address, region } = parsed.data
  return new GlucoseError(code, retryable, retry_at ?? null, {
    email: email ?? null,
    source: source ?? null,
    site: site ?? null,
    address: address ?? null,
    region: region ?? null,
  })
}

/**
 * What a read of glucose-latest gives: the last reading (null if the sensor
 * has none right now) and where it came from (each null if the function did
 * not send it), only to show it in "Sensor de glucosa".
 */
export type LatestGlucose = { reading: GlucoseReading | null } & GlucoseOrigin

/**
 * The last reading of the sensor (spec §6.9, §9.8) and its account,
 * validated with zod. A 200 with another shape throws.
 */
export async function fetchLatestGlucose(): Promise<LatestGlucose> {
  const { data, error } = await supabase.functions.invoke('glucose-latest', {
    timeout: GLUCOSE_TIMEOUT_MS,
  })
  if (error) throw await glucoseFailure(error)
  const parsed = glucoseSuccessSchema.parse(data as unknown)
  return {
    reading: parsed.reading,
    email: parsed.email ?? null,
    source: parsed.source ?? null,
    site: parsed.site ?? null,
    address: parsed.address ?? null,
    region: parsed.region ?? null,
  }
}

const NO_ORIGIN: GlucoseOrigin = {
  source: null,
  email: null,
  site: null,
  address: null,
  region: null,
}

/**
 * Where the glucose of the connected sensor comes from (UX-205, M27): the
 * origin of an error of the account or the site, which is newer than the
 * last reading kept; else the one of the last read; each null if none came.
 * It goes whole, so the email of LibreLink does not stay next to a
 * Nightscout site connected later, nor the region of a Dexcom account next
 * to another sensor.
 */
export function glucoseOrigin(
  data: LatestGlucose | undefined,
  error: unknown,
): GlucoseOrigin {
  if (
    error instanceof GlucoseError &&
    (error.source !== null || error.email !== null || error.site !== null)
  ) {
    const { source, email, site, address, region } = error
    return { source, email, site, address, region }
  }
  if (data === undefined) return NO_ORIGIN
  const { source, email, site, address, region } = data
  return { source, email, site, address, region }
}

// Everything of the glucose. Outside mealsKeys.all: saving a meal does not
// change the last reading.
const glucoseAll = ['glucose'] as const

export const glucoseKeys = {
  all: glucoseAll,
  // The last reading of the sensor (spec §6.9).
  latest: [...glucoseAll, 'latest'] as const,
  // How its last read failed (useLastGlucoseError). Under `latest`, so a
  // sensor connected or disconnected resets both.
  latestError: [...glucoseAll, 'latest', 'error'] as const,
  // The saved readings of the last 24 hours, for the chart and the small
  // chart of the card of Hoy (spec §6.9 and §6.10).
  day: [...glucoseAll, 'day'] as const,
  // The saved readings of the window of a meal (UX-56), by its time.
  meal: (eatenAt: string) => [...glucoseAll, 'meal', eatenAt] as const,
}

/**
 * fetchLatestGlucose, keeping how it failed for useLastGlucoseError. A read
 * dropped on the way (the sensor changed, the session closed) keeps nothing.
 * `signal` is only looked at after the read: react-query cancels the reads
 * that take it from the start when the screen is left.
 */
export async function readLatestGlucose(context: {
  client: QueryClient
  signal: AbortSignal
}): Promise<LatestGlucose> {
  const keep = (error: unknown) => {
    if (!context.signal.aborted)
      context.client.setQueryData(glucoseKeys.latestError, error)
  }
  try {
    const latest = await fetchLatestGlucose()
    keep(null)
    return latest
  } catch (error) {
    keep(error)
    throw error
  }
}

/**
 * How the last read of the sensor failed, or null. react-query forgets the
 * error of a read without data as soon as it reads again; this one stays
 * until that read answers, so what Hoy says of the sensor does not go away
 * and come back every minute, nor when going back to Hoy (UX-238).
 */
export function useLastGlucoseError(): Error | null {
  const { data } = useQuery<Error | null>({
    queryKey: glucoseKeys.latestError,
    queryFn: skipToken,
  })
  return data ?? null
}

/** How often the glucose is read again while Hoy or Comida is in sight. */
export const GLUCOSE_REFETCH_MS = 60_000

/**
 * Every minute, also after an error. The errors of the LibreLink account
 * (wrong password, terms to accept, not shared) keep it going too, so the
 * box gets well on its own once the user fixes them: the function logs in
 * once every 15 min at most, whatever the app asks. Only a user without
 * the glucose set up stops it.
 */
export function glucoseRefetchInterval(error: unknown): number | false {
  if (error instanceof GlucoseError && error.code === 'GLUCOSE_NOT_CONFIGURED')
    return false
  return GLUCOSE_REFETCH_MS
}

/**
 * The last reading of the sensor, read again every minute while the app is
 * in sight and when going back to it (refetchOnWindowFocus, on by
 * default). Without retries: the next minute is the retry, and each one
 * could log in to LibreLinkUp. A 401 goes to the login (global QueryCache).
 */
export function useLatestGlucose({ live = true }: { live?: boolean } = {}) {
  return useQuery({
    queryKey: glucoseKeys.latest,
    queryFn: readLatestGlucose,
    // `live: false` (the detail of a complete meal, #127): read only to know
    // whether the glucose is set up, without the call every minute.
    refetchInterval: (query) =>
      live ? glucoseRefetchInterval(query.state.error) : false,
    refetchIntervalInBackground: false,
    retry: false,
    select: readingOf,
  })
}

function readingOf(data: LatestGlucose): GlucoseReading | null {
  return data.reading
}

/**
 * Where the glucose of the connected sensor comes from (UX-205, M27), from
 * the same read of the glucose (without the call every minute); each null
 * while it is not known or if the function did not send it.
 */
export function useGlucoseOrigin(): GlucoseOrigin {
  const query = useQuery({
    queryKey: glucoseKeys.latest,
    queryFn: readLatestGlucose,
    refetchInterval: false,
    refetchIntervalInBackground: false,
    retry: false,
  })
  return glucoseOrigin(query.data, query.error)
}
