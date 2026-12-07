import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { parseWorkout, parseWorkoutKey } from './workout.ts'

// HTTP entry point of record-workout (docs/spec.md §9.9). The only file that
// uses Deno; the logic it calls is tested with Vitest. The shortcut of the
// iPhone sends one workout per POST, with the user's personal key in the
// x-workout-key header (no JWT: deployed with --no-verify-jwt). Logs carry
// technical codes only: never the key nor data of the workout.

/** Error codes of the HTTP contract (spec §9.9). */
const ERRORS = {
  INVALID_REQUEST: { status: 400, retryable: false },
  UNAUTHORIZED: { status: 401, retryable: false },
  INTERNAL_ERROR: { status: 500, retryable: true },
} as const

type ErrorCode = keyof typeof ERRORS

/** The platform injects the keys as `{"default": "<key>"}`. */
const keysSchema = z.object({ default: z.string().min(1) })

const keyRowSchema = z.object({ user_id: z.string().min(1) }).nullable()

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function fail(code: ErrorCode): Response {
  const { status, retryable } = ERRORS[code]
  return json(status, { ok: false, error: { code, retryable } })
}

function internalError(reason: string): Response {
  console.error(`record-workout: ${reason}`)
  return fail('INTERNAL_ERROR')
}

function platformKey(name: string): string | null {
  const raw = Deno.env.get(name)
  if (raw === undefined) return null
  try {
    const keys = keysSchema.safeParse(JSON.parse(raw))
    return keys.success ? keys.data.default : null
  } catch {
    return null
  }
}

function adminClient(supabaseUrl: string, secretKey: string): SupabaseClient {
  return createClient(supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

async function handle(request: Request): Promise<Response> {
  if (request.method !== 'POST') return fail('INVALID_REQUEST')

  const key = parseWorkoutKey(request.headers.get('x-workout-key'))
  if (key === null) {
    console.error('record-workout: UNAUTHORIZED')
    return fail('UNAUTHORIZED')
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const secretKey = platformKey('SUPABASE_SECRET_KEYS')
  if (supabaseUrl === undefined || secretKey === null) {
    return internalError('MISSING_SUPABASE_ENV')
  }
  const admin = adminClient(supabaseUrl, secretKey)

  // Whose key it is. A user without a key row has none yet: 401.
  const { data: keyData, error: keyError } = await admin
    .from('workout_keys')
    .select('user_id')
    .eq('key', key)
    .maybeSingle()
  if (keyError !== null) return internalError('KEY_READ_FAILED')
  const keyRow = keyRowSchema.safeParse(keyData)
  if (!keyRow.success) return internalError('KEY_READ_FAILED')
  if (keyRow.data === null) {
    console.error('record-workout: UNAUTHORIZED')
    return fail('UNAUTHORIZED')
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return fail('INVALID_REQUEST')
  }
  const workout = parseWorkout(body)
  if (!workout.ok) return fail('INVALID_REQUEST')

  // The same workout arrives several times: the last one is kept.
  const { error: saveError } = await admin
    .from('workouts')
    .upsert(
      { user_id: keyRow.data.user_id, ...workout.row },
      { onConflict: 'user_id,external_id' },
    )
  if (saveError !== null) return internalError('SAVE_FAILED')
  return json(200, { ok: true })
}

Deno.serve(async (request) => {
  try {
    return await handle(request)
  } catch (error) {
    const name = error instanceof Error ? error.name : 'unknown'
    return internalError(`UNEXPECTED_EXCEPTION ${name}`)
  }
})
