import { z } from 'zod'
import { foodSchema, type Food } from './foods.ts'

// "Con foto" and "Agregar a mano" from Comida (spec §6.1, §6.3, §6.6, §14
// #61). The two features talk through the router's navigation state, so
// neither imports the other's internals:
// - Comida opens /foods/label or /foods/new with fromMealState() (the
//   manual one, with what was searched as the name to start with);
// - the screen, opened that way, goes back to Comida after saving with
//   addToMealState(food), and Comida adds that food to the meal. The 24-hour
//   chart opened with FROM_MEAL_STATE goes back to Comida too (UX-55).
// The navigation state survives a reload (history.state), so it enters as
// `unknown` and is validated here.

export const FROM_MEAL_STATE = { fromMeal: true } as const

const fromMealSchema = z.object({
  fromMeal: z.literal(true),
  name: z.string().optional(),
})

/**
 * The state that opens a new food screen for the meal; `name`, the name
 * the manual one starts with (what was searched).
 */
export function fromMealState(name?: string): {
  fromMeal: true
  name?: string
} {
  return { fromMeal: true, ...(name === undefined ? {} : { name }) }
}

/** Whether the screen was opened for the meal (from Comida). */
export function isFromMeal(state: unknown): boolean {
  return fromMealSchema.safeParse(state).success
}

/** The name a new food starts with when opened for the meal, or "". */
export function nameFromMeal(state: unknown): string {
  const parsed = fromMealSchema.safeParse(state)
  return parsed.success ? (parsed.data.name ?? '') : ''
}

const addToMealSchema = z.object({ addToMeal: foodSchema })

/** The navigation state that asks Inicio to add a just saved food. */
export function addToMealState(food: Food): { addToMeal: Food } {
  return { addToMeal: food }
}

/** The food Inicio has to add, or null if the state does not carry one. */
export function foodToAddToMeal(state: unknown): Food | null {
  const parsed = addToMealSchema.safeParse(state)
  return parsed.success ? parsed.data.addToMeal : null
}
