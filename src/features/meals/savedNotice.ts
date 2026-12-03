import { z } from 'zod'
import { formatDoseCompact, withUnitsWord } from '../../domain/dose/index.ts'
import { eatenDay, theDayText, todayAndYesterday } from './eatenAt.ts'
import { insulinName } from './history.ts'
import {
  INSULIN_TYPES,
  type InsulinType,
  type MealToSave,
  type SavedMealResult,
} from './types.ts'

// The notice after saving a meal (spec §6.6, UX-59): Comida goes to Hoy,
// replacing its entry of the browser history, and the notice travels in
// the navigation state. It survives a reload (history.state), so it enters
// as `unknown` and is validated; Hoy takes it out of the state as soon as
// it reads it, so it goes away when leaving Hoy.

/** What the notice says of a counted meal just saved. */
export type CountedSavedNotice = {
  kind: 'counted'
  /** The id of the meal saved (the new one, for a correction). */
  id: string
  eatenAt: string
  totalCarbsG: number
  appliedDoseUnits: number
  /** The meal it corrected, or null. */
  replaced: string | null
  /**
   * For a correction, whether the corrected meal could be deleted; null
   * for a new meal (SavedMealResult).
   */
  replacedDeleted: boolean | null
}

/**
 * What the notice says of a record of another kind (M17, #145): insulin
 * alone, or a meal not counted (with its dose, if it has one). Never a
 * correction.
 */
export type OtherSavedNotice =
  | {
      kind: 'insulin_only'
      id: string
      eatenAt: string
      appliedDoseUnits: number
      insulinType: InsulinType
    }
  | {
      kind: 'unknown_carbs'
      id: string
      eatenAt: string
      appliedDoseUnits: number | null
    }

/** What the notice says of the record just saved. */
export type SavedNotice = CountedSavedNotice | OtherSavedNotice

const savedNoticeSchema = z.union([
  z.object({
    // Missing in a notice of before the other kinds: a counted meal.
    kind: z.literal('counted').default('counted'),
    id: z.string(),
    eatenAt: z.iso.datetime({ offset: true }),
    totalCarbsG: z.number().nonnegative(),
    appliedDoseUnits: z.number().nonnegative(),
    replaced: z.string().nullable(),
    replacedDeleted: z.boolean().nullable(),
  }),
  z.object({
    kind: z.literal('insulin_only'),
    id: z.string(),
    eatenAt: z.iso.datetime({ offset: true }),
    appliedDoseUnits: z.number().positive(),
    // Missing in a notice of before M18: rapid, as every record then.
    insulinType: z.enum(INSULIN_TYPES).default('rapid'),
  }),
  z.object({
    kind: z.literal('unknown_carbs'),
    id: z.string(),
    eatenAt: z.iso.datetime({ offset: true }),
    appliedDoseUnits: z.number().nonnegative().nullable(),
  }),
])

const savedNoticeStateSchema = z.object({
  savedMeal: savedNoticeSchema,
}) satisfies z.ZodType<{ savedMeal: SavedNotice }>

/**
 * The notice of what `saved` saved, with the result createMeal gave: the
 * same for a save of this sheet and for one an earlier sheet started.
 */
export function savedNoticeOf(
  saved: MealToSave,
  result: SavedMealResult,
): SavedNotice {
  const { record } = saved
  if (!('kind' in record)) {
    return {
      kind: 'counted',
      id: result.id,
      eatenAt: record.meal.eaten_at,
      totalCarbsG: record.meal.total_carbs_g,
      appliedDoseUnits: record.meal.applied_dose_units,
      replaced: saved.replaces,
      replacedDeleted: result.replacedDeleted,
    }
  }
  return record.kind === 'insulin_only'
    ? {
        kind: 'insulin_only',
        id: result.id,
        eatenAt: record.eaten_at,
        appliedDoseUnits: record.applied_dose_units,
        insulinType: record.insulin_type,
      }
    : {
        kind: 'unknown_carbs',
        id: result.id,
        eatenAt: record.eaten_at,
        appliedDoseUnits: record.applied_dose_units,
      }
}

/**
 * The line of the notice of another kind: "Guardado · Insulina rápida · 4
 * unidades" ("Insulina lenta", M18), or
 * "Guardado · Comida sin conteo" (with " · 4 unidades" if it has a dose).
 */
export function otherSavedText(notice: OtherSavedNotice): string {
  const dose =
    notice.appliedDoseUnits === null
      ? null
      : withUnitsWord(formatDoseCompact(notice.appliedDoseUnits))
  const parts =
    notice.kind === 'insulin_only'
      ? ['Guardado', insulinName(notice.insulinType), dose]
      : ['Guardado', 'Comida sin conteo', dose]
  return parts.filter((part) => part !== null).join(' · ')
}

/** The navigation state that takes the notice to Hoy. */
export function savedNoticeState(notice: SavedNotice): {
  savedMeal: SavedNotice
} {
  return { savedMeal: notice }
}

/** The notice the state of Hoy carries, or null. */
export function savedNoticeFromState(state: unknown): SavedNotice | null {
  const parsed = savedNoticeStateSchema.safeParse(state)
  return parsed.success ? parsed.data.savedMeal : null
}

/**
 * A correction saved whose corrected meal could not be deleted: the amber
 * notice, with the link to the corrected one.
 */
export function deleteOfReplacedFailed(notice: SavedNotice): boolean {
  return (
    notice.kind === 'counted' &&
    notice.replaced !== null &&
    notice.replacedDeleted === false
  )
}

/**
 * Under the notice, when the meal is not of today (and so not in "Comidas
 * de hoy"): "Está en el historial, el lunes 09/11."; null for a meal of
 * today, in Buenos Aires at `now`.
 */
export function savedElsewhereText(
  notice: SavedNotice,
  now: Date,
): string | null {
  const day = eatenDay(notice.eatenAt)
  const [today] = todayAndYesterday(now)
  return day === today ? null : `Está en el historial, ${theDayText(day, now)}.`
}
