import { z } from 'zod'

// "Agregar a mano" when the search of Mis alimentos finds nothing (spec
// §6.5, UX-67): the new food starts with what was searched as its name. It
// is not for the meal (src/lib/mealHandoff.ts), so saving and cancelling
// stay in Mis alimentos. The navigation state survives a reload, so it
// enters as `unknown` and is validated here.

const newFoodNameSchema = z.object({ newFoodName: z.string() })

/** The navigation state that opens /foods/new with a name to start with. */
export function newFoodNameState(name: string): { newFoodName: string } {
  return { newFoodName: name }
}

/** The name the new food starts with, or "" if the state does not carry one. */
export function newFoodName(state: unknown): string {
  const parsed = newFoodNameSchema.safeParse(state)
  return parsed.success ? parsed.data.newFoodName : ''
}
