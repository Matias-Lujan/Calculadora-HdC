import type { LatestOutcome, LatestResult } from './latest.ts'
import type { GraphReading, LibreSession } from './provider.ts'

// When glucose-latest saves the graph of LibreLinkUp (or the history of a
// Nightscout site) in glucose_readings and
// which readings it keeps (docs/spec.md §9.8, M10), without Deno nor the
// database. index.ts reads and saves.

/** The graph is saved at most once every 15 min. */
export const GRAPH_SYNC_MS = 15 * 60 * 1000

/**
 * The live reading is saved at most once every 5 min (docs/decisiones.md
 * #110): real readings of the sensor, so the chart does not lose any while
 * the graph comes late. With the app open all day, about 288 rows plus the
 * ~96 of the graph.
 */
export const LATEST_SAVE_MS = 5 * 60 * 1000

/**
 * Only the last 24 hours are saved and kept, except the readings from 1 h
 * before to 4 h after a meal that is not deleted (docs/decisiones.md #123):
 * those are not deleted. The 1 h and 4 h live in the SQL function
 * prune_glucose_readings, not here; whatever shows the readings of a meal
 * (M11, batch 3) has to use the same ones.
 */
export const KEEP_MS = 24 * 60 * 60 * 1000

/** A reading a little ahead of the server clock is kept; more, it is not. */
export const FUTURE_MS = 5 * 60 * 1000

/**
 * True if the graph has to be saved: never saved, 15 min or more since the
 * last time, or a last time in the future (a wrong clock must not stop it).
 */
export function isGraphDue(syncedAt: number | null, now: number): boolean {
  return syncedAt === null || syncedAt > now || now - syncedAt >= GRAPH_SYNC_MS
}

/**
 * What to read the graph with, or null if this call must not read it: only
 * after a good read of a connection, with a session, when it is due, and
 * never in a call that logged in, so a call never makes more than the four
 * calls the app waits for (spec §9.8).
 */
export function shouldSyncGraph(
  outcome: Pick<LatestOutcome, 'result' | 'state' | 'loggedIn'>,
  syncedAt: number | null,
  now: number,
): { patientId: string; session: LibreSession } | null {
  const { result, state, loggedIn } = outcome
  if (!result.ok || result.patientId === null) return null
  if (state.session === null || loggedIn) return null
  if (!isGraphDue(syncedAt, now)) return null
  return { patientId: result.patientId, session: state.session }
}

/**
 * The readings to save: those of the last 24 hours (the border included)
 * and up to 5 min ahead, once per time (the first one wins).
 */
export function readingsToKeep(
  readings: readonly GraphReading[],
  now: number,
): GraphReading[] {
  const seen = new Set<number>()
  const kept: GraphReading[] = []
  for (const reading of readings) {
    const ms = Date.parse(reading.measured_at)
    if (Number.isNaN(ms) || ms < now - KEEP_MS || ms > now + FUTURE_MS) {
      continue
    }
    if (seen.has(ms)) continue
    seen.add(ms)
    kept.push(reading)
  }
  return kept
}

/**
 * The live reading of a good read, as a reading to save, or null: none, or
 * outside the readings kept (24 h back, 5 min ahead). The graph of
 * LibreLinkUp comes 15 to 30 min late, so without it the last stretch of
 * the chart would be missing (docs/decisiones.md #110).
 */
export function latestToKeep(
  result: LatestResult,
  now: number,
): GraphReading | null {
  if (!result.ok || result.reading === null) return null
  const { measured_at, mgdl } = result.reading
  return readingsToKeep([{ measured_at, mgdl }], now)[0] ?? null
}

/**
 * True if the live reading has to be saved: no saved reading of the user,
 * or the newest one LATEST_SAVE_MS or more before it. At most one every
 * 5 min, so the app open all day does not save one a minute.
 */
export function shouldSaveLatest(
  latestMeasuredAt: number,
  newestSavedAt: number | null,
): boolean {
  return (
    newestSavedAt === null || latestMeasuredAt - newestSavedAt >= LATEST_SAVE_MS
  )
}

/**
 * Two consecutive points of the graph at most this far apart cover the
 * saved readings between them (docs/decisiones.md #115).
 */
export const COVER_MS = 20 * 60 * 1000

/**
 * The saved times (as given, to delete them with the same strings) that the
 * graph now covers: not the time of a graph point, and between two
 * consecutive graph points COVER_MS or less apart. The graph is smoothed
 * and the live readings are not, so mixing them draws a saw. A real gap of
 * the graph, or what is newer than its last point, keeps the live readings.
 */
export function coveredByGraph(
  savedTimes: readonly string[],
  graph: readonly GraphReading[],
): string[] {
  const points = graph
    .map((reading) => Date.parse(reading.measured_at))
    .filter((ms) => !Number.isNaN(ms))
    .sort((a, b) => a - b)
  const pointSet = new Set(points)
  return savedTimes.filter((iso) => {
    const ms = Date.parse(iso)
    if (Number.isNaN(ms) || pointSet.has(ms)) return false
    const next = points.findIndex((point) => point > ms)
    if (next <= 0) return false
    const before = points[next - 1]
    const after = points[next]
    return (
      before !== undefined && after !== undefined && after - before <= COVER_MS
    )
  })
}

/**
 * Readings measured before this time (ISO) are deleted, except the window of
 * each meal (prune_glucose_readings, #123).
 */
export function cutoffIso(now: number): string {
  return new Date(now - KEEP_MS).toISOString()
}

/**
 * True if the request comes from the scheduled sync: its `apikey` header is
 * the secret key of the project. Compared in constant time, so the answer
 * time does not tell how much of a guess was right.
 */
export function isTaskRequest(
  apikey: string | null,
  secretKey: string,
): boolean {
  if (apikey === null || secretKey === '') return false
  const given = new TextEncoder().encode(apikey)
  const expected = new TextEncoder().encode(secretKey)
  let difference = given.length ^ expected.length
  for (let index = 0; index < expected.length; index++) {
    difference |= (given[index] ?? 0) ^ (expected[index] ?? 0)
  }
  return difference === 0
}

/**
 * The history of a Nightscout site is saved with one reading per fixed slot
 * of 5 min: Nightscout may give one a minute, and LibreLinkUp gives about
 * one every 15.
 */
export const SLOT_MS = 5 * 60 * 1000

/**
 * The history of a Nightscout site is asked from this long before the last
 * save, so a reading that reached the site late is not lost.
 */
export const HISTORY_OVERLAP_MS = 30 * 60 * 1000

/**
 * The first reading (the oldest) of each fixed slot of 5 min, oldest
 * first, whatever the order they come in. The slots are fixed, so two
 * calls that overlap keep the same points; a reading with an invalid time
 * is skipped.
 */
export function oneEvery5Min(
  readings: readonly GraphReading[],
): GraphReading[] {
  const firstOfSlot = new Map<number, { ms: number; reading: GraphReading }>()
  for (const reading of readings) {
    const ms = Date.parse(reading.measured_at)
    if (Number.isNaN(ms)) continue
    const slot = Math.floor(ms / SLOT_MS)
    const kept = firstOfSlot.get(slot)
    if (kept === undefined || ms < kept.ms) {
      firstOfSlot.set(slot, { ms, reading })
    }
  }
  return [...firstOfSlot.values()]
    .sort((a, b) => a.ms - b.ms)
    .map(({ reading }) => reading)
}

/**
 * Since when (ms) to ask the history of a Nightscout site: 30 min before the
 * last save, but never more than 24 hours back; 24 hours back if it was
 * never saved or its time is invalid or in the future. Rounded down to the
 * start of its slot of 5 min, so the first slot comes whole and gives the
 * same point as the call before.
 */
export function historySince(syncedAt: string | null, now: number): number {
  const dayBack = now - KEEP_MS
  const synced = syncedAt === null ? Number.NaN : Date.parse(syncedAt)
  const since =
    Number.isNaN(synced) || synced > now
      ? dayBack
      : Math.max(dayBack, synced - HISTORY_OVERLAP_MS)
  return Math.floor(since / SLOT_MS) * SLOT_MS
}
