import { z } from 'zod'

// What record-workout receives (docs/spec.md §9.9), without Deno so it is
// tested with Vitest. The shortcut sends one workout per POST, as a flat JSON
// object: the typed fields go to their columns and everything else, as it
// arrives, to `details`.

/** Largest `details`, serialized as JSON (bytes of UTF-8). */
export const DETAILS_MAX_BYTES = 16 * 1024

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** The key of the x-workout-key header, in lowercase, or null if it is not a uuid. */
export function parseWorkoutKey(header: string | null): string | null {
  if (header === null) return null
  const key = header.trim()
  return UUID.test(key) ? key.toLowerCase() : null
}

const TYPED_FIELDS = ['id', 'type', 'start', 'end', 'active_kcal'] as const

const workoutSchema = z.object({
  id: z.string().trim().min(1).max(100),
  type: z.string().trim().min(1).max(100),
  start: z.iso.datetime({ offset: true }),
  end: z.iso.datetime({ offset: true }),
  active_kcal: z.number().nonnegative().nullable().optional(),
})

/** The row of `workouts`, without user_id (the function adds it). */
export type WorkoutRow = {
  external_id: string
  activity_type: string
  started_at: string
  ended_at: string
  active_kcal: number | null
  details: Record<string, unknown>
}

export type ParsedWorkout = { ok: true; row: WorkoutRow } | { ok: false }

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** The body of a POST as a row of `workouts`, or an error if it is invalid. */
export function parseWorkout(body: unknown): ParsedWorkout {
  if (!isPlainObject(body)) return { ok: false }
  const parsed = workoutSchema.safeParse(body)
  if (!parsed.success) return { ok: false }
  const { id, type, start, end, active_kcal } = parsed.data

  const startMs = Date.parse(start)
  const endMs = Date.parse(end)
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < startMs) {
    return { ok: false }
  }

  // fromEntries defines own properties, also a "__proto__" key.
  const details: Record<string, unknown> = Object.fromEntries(
    Object.entries(body).filter(
      ([field]) => !(TYPED_FIELDS as readonly string[]).includes(field),
    ),
  )
  const size = new TextEncoder().encode(JSON.stringify(details)).length
  if (size > DETAILS_MAX_BYTES) return { ok: false }

  return {
    ok: true,
    row: {
      external_id: id,
      activity_type: type,
      // In UTC and to the millisecond, so the base compares the same
      // instants that were checked here.
      started_at: new Date(startMs).toISOString(),
      ended_at: new Date(endMs).toISOString(),
      active_kcal: active_kcal ?? null,
      details,
    },
  }
}
