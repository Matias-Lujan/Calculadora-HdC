import { z } from 'zod'

// "Insulina" on Hoy opens the sheet of the meal (`/meal`) with this
// navigation state (M17). It survives a reload, so it enters as `unknown`
// and is validated.

export const INSULIN_SHEET_STATE = { sheet: 'insulin' } as const

const insulinSheetSchema = z.object({ sheet: z.literal('insulin') })

/** Whether the sheet opens for a dose of insulin alone. */
export function isInsulinSheetState(state: unknown): boolean {
  return insulinSheetSchema.safeParse(state).success
}
