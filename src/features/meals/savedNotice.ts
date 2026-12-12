import { z } from 'zod'
import { eatenDay, theDayText, todayAndYesterday } from './eatenAt.ts'
import {
  INSULIN_TYPES,
  type EntryToSave,
  type InsulinType,
  type SavedEntryResult,
} from './types.ts'

// The notice after saving (spec §6.6, UX-59): the sheet goes to Hoy,
// replacing its entry of the browser history, and the notice travels in
// the navigation state. It survives a reload (history.state), so it enters
// as `unknown` and is validated; Hoy takes it out of the state as soon as
// it reads it, so it goes away when leaving Hoy.

/**
 * What the notice says, in one line: "Guardado" for a meal of today, in
 * Buenos Aires at `now`; "Guardado el lunes 09/11" for one of another day
 * (always the weekday and the date, also for yesterday), which then carries
 * "Ver" (`otherDay`).
 */
export function savedNoticeText(
  notice: { eatenAt: string },
  now: Date,
): { text: string; otherDay: boolean } {
  const day = eatenDay(notice.eatenAt)
  const [today] = todayAndYesterday(now)
  return day === today
    ? { text: 'Guardado', otherDay: false }
    : { text: `Guardado ${theDayText(day, now)}`, otherDay: true }
}

// The notice after saving in "Anotar" (M18): one notice for everything
// saved together. It travels in the key `savedEntry` of the navigation
// state, with its parts in order; since #214 the notice does not show them,
// but the state keeps its shape.

/** One part of what was saved. */
export type EntryNoticePart =
  | { kind: 'counted'; totalCarbsG: number }
  | { kind: 'unknown_carbs' }
  | { kind: 'insulin'; insulinType: InsulinType; units: number }

/** What the notice says of what "Anotar" just saved. */
export type EntrySavedNotice = {
  /** The ids of the records saved, in the order of `parts`. */
  ids: string[]
  eatenAt: string
  parts: EntryNoticePart[]
}

// A state saved before M24 also carries `replaced` and `replacedDeleted`
// (the old correction): z.object drops them, so it is still read.
const entrySavedNoticeSchema = z.object({
  ids: z.array(z.string()).min(1),
  eatenAt: z.iso.datetime({ offset: true }),
  parts: z
    .array(
      z.discriminatedUnion('kind', [
        z.object({
          kind: z.literal('counted'),
          totalCarbsG: z.number().nonnegative(),
        }),
        z.object({ kind: z.literal('unknown_carbs') }),
        z.object({
          kind: z.literal('insulin'),
          insulinType: z.enum(INSULIN_TYPES),
          units: z.number().positive(),
        }),
      ]),
    )
    .min(1),
}) satisfies z.ZodType<EntrySavedNotice>

const entrySavedNoticeStateSchema = z.object({
  savedEntry: entrySavedNoticeSchema,
})

/**
 * The notice of what `saved` saved, with the result saveEntry gave: the
 * same for a save of this sheet and for one an earlier sheet started.
 */
export function entrySavedNoticeOf(
  saved: EntryToSave,
  result: SavedEntryResult,
): EntrySavedNotice {
  return {
    ids: result.ids,
    eatenAt: saved.eatenAt,
    parts: saved.records.map((record): EntryNoticePart => {
      if (!('kind' in record)) {
        return { kind: 'counted', totalCarbsG: record.meal.total_carbs_g }
      }
      return record.kind === 'insulin_only'
        ? {
            kind: 'insulin',
            insulinType: record.insulin_type,
            units: record.applied_dose_units,
          }
        : { kind: 'unknown_carbs' }
    }),
  }
}

/** The navigation state that takes the notice of "Anotar" to Hoy. */
export function entrySavedNoticeState(notice: EntrySavedNotice): {
  savedEntry: EntrySavedNotice
} {
  return { savedEntry: notice }
}

/** The notice of "Anotar" the state of Hoy carries, or null. */
export function entrySavedNoticeFromState(
  state: unknown,
): EntrySavedNotice | null {
  const parsed = entrySavedNoticeStateSchema.safeParse(state)
  return parsed.success ? parsed.data.savedEntry : null
}
