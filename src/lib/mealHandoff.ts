import { z } from 'zod'
import { mealFoodSchema, type MealFood } from './foods.ts'

// "Con foto" and "Agregar a mano" from Comida (spec §6.1, §6.3, §6.6, §14
// #61). The two features talk through the router's navigation state, so
// neither imports the other's internals:
// - Comida opens /foods/label or /foods/new with fromMealState() (the
//   manual one, with what was searched as the name to start with);
// - the screen, opened that way, goes back to Comida after saving with
//   addToMealState(food), and Comida adds that food to the meal. The
//   detail of a food does the same ("Usar en una comida"), also with one of
//   the tables not saved yet (`id` null, spec §6.5).
// The sheet "Editar" (M24) opens them the same way, with its own path as
// `returnTo`: they go back to it instead, and it adds the food to the
// edit. Only "/meal" and "/history/<guid>/edit" are paths to go back to;
// anything else goes back to "/meal".
// The navigation state survives a reload (history.state), so it enters as
// `unknown` and is validated here.

export const FROM_MEAL_STATE = { fromMeal: true } as const

const fromMealSchema = z.object({
  fromMeal: z.literal(true),
  name: z.string().optional(),
  returnTo: z.string().optional(),
})

/** Where "Anotar" is: the default way back. */
export const MEAL_PATH = '/meal'

/** Whether `path` is the sheet "Editar" of an entry ("/history/<guid>/edit"). */
export function isEditPath(path: string): boolean {
  const match = /^\/history\/([^/]+)\/edit$/.exec(path)
  return match !== null && z.guid().safeParse(match[1]).success
}

/**
 * The state that opens a new food screen for the meal; `name`, the name
 * the manual one starts with (what was searched); `returnTo`, the sheet to
 * go back to ("/meal" if not given).
 */
export function fromMealState(
  name?: string,
  returnTo?: string,
): {
  fromMeal: true
  name?: string
  returnTo?: string
} {
  return {
    fromMeal: true,
    ...(name === undefined ? {} : { name }),
    ...(returnTo === undefined ? {} : { returnTo }),
  }
}

/**
 * The sheet a screen opened for the meal goes back to: its `returnTo` if
 * it is the sheet "Editar" of an entry, "/meal" otherwise.
 */
export function mealReturnPath(state: unknown): string {
  const parsed = fromMealSchema.safeParse(state)
  const returnTo = parsed.success ? parsed.data.returnTo : undefined
  return returnTo !== undefined && isEditPath(returnTo) ? returnTo : MEAL_PATH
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

const addToMealSchema = z.object({ addToMeal: mealFoodSchema })

/** The navigation state that asks Inicio to add a food. */
export function addToMealState(food: MealFood): { addToMeal: MealFood } {
  return { addToMeal: food }
}

/** The food Inicio has to add, or null if the state does not carry one. */
export function foodToAddToMeal(state: unknown): MealFood | null {
  const parsed = addToMealSchema.safeParse(state)
  return parsed.success ? parsed.data.addToMeal : null
}
