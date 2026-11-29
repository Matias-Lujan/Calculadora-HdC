import { z } from 'zod'
import { eatenDay, theDayText, todayAndYesterday } from './eatenAt.ts'

// The notice after saving a meal (spec §6.6, UX-59): Comida goes to Hoy,
// replacing its entry of the browser history, and the notice travels in
// the navigation state. It survives a reload (history.state), so it enters
// as `unknown` and is validated; Hoy takes it out of the state as soon as
// it reads it, so it goes away when leaving Hoy.

/** What the notice says of the meal just saved. */
export type SavedNotice = {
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

const savedNoticeStateSchema = z.object({
  savedMeal: z.object({
    id: z.string(),
    eatenAt: z.iso.datetime({ offset: true }),
    totalCarbsG: z.number().nonnegative(),
    appliedDoseUnits: z.number().nonnegative(),
    replaced: z.string().nullable(),
    replacedDeleted: z.boolean().nullable(),
  }),
}) satisfies z.ZodType<{ savedMeal: SavedNotice }>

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
  return notice.replaced !== null && notice.replacedDeleted === false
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
