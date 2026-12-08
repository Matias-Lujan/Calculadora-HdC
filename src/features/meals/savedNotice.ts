import { z } from 'zod'
import {
  formatCarbsWhole,
  formatDoseCompact,
  unitsWord,
} from '../../domain/dose/index.ts'
import type { EmphasizedMessage } from '../../lib/errors.ts'
import type { InsulinNames } from '../../lib/insulins.ts'
import { eatenDay, theDayText, todayAndYesterday } from './eatenAt.ts'
import { insulinName } from './history.ts'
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
 * Under the notice, when the meal is not of today (and so not in "Comidas
 * de hoy"): "Está en el historial, el lunes 09/11."; null for a meal of
 * today, in Buenos Aires at `now`.
 */
export function savedElsewhereText(
  notice: { eatenAt: string },
  now: Date,
): string | null {
  const day = eatenDay(notice.eatenAt)
  const [today] = todayAndYesterday(now)
  return day === today ? null : `Está en el historial, ${theDayText(day, now)}.`
}

// The notice after saving in "Anotar" (M18): one notice for everything
// saved together, with its parts in order. It travels in the key
// `savedEntry` of the navigation state.

/** One part of what was saved, as the notice says it. */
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
  /** The record it corrected, or null. */
  replaced: string | null
  /**
   * For a correction, whether the corrected record could be deleted; null
   * for a new one (SavedEntryResult).
   */
  replacedDeleted: boolean | null
}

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
  replaced: z.string().nullable(),
  replacedDeleted: z.boolean().nullable(),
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
    replaced: saved.replaces,
    replacedDeleted: result.replacedDeleted,
  }
}

/** The first word of the notice: "Corregido" for a correction. */
export function entrySavedTitle(notice: EntrySavedNotice): string {
  return notice.replaced === null ? 'Guardado' : 'Corregido'
}

/**
 * How the notice says one part, with the units in bold: "104,0 g de HC",
 * "Comida sin conteo", "Insulina rápida **7** unidades" ("Fiasp **7**
 * unidades" with a brand, insulinName). The notice keeps only the type, so
 * the name is the one of the settings when it shows.
 */
export function entryNoticePartText(
  part: EntryNoticePart,
  names?: InsulinNames,
): EmphasizedMessage {
  switch (part.kind) {
    case 'counted':
      return {
        before: `${formatCarbsWhole(part.totalCarbsG)} g de HC`,
        strong: '',
        after: '',
      }
    case 'unknown_carbs':
      return { before: 'Comida sin conteo', strong: '', after: '' }
    case 'insulin': {
      const units = formatDoseCompact(part.units)
      return {
        before: `${insulinName(part.insulinType, names)} `,
        strong: units,
        // The same space that does not break as withUnitsWord.
        after: ` ${unitsWord(units)}`,
      }
    }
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

/**
 * A correction saved whose corrected record could not be deleted: the
 * amber notice, with the link to the corrected one.
 */
export function entryDeleteOfReplacedFailed(notice: EntrySavedNotice): boolean {
  return notice.replaced !== null && notice.replacedDeleted === false
}
