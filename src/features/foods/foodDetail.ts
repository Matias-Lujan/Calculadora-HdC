import {
  carbsPerUnit,
  cookedGramsPer100gRaw,
  formatCarbs,
  formatGrams,
  formatUserNumber,
  needsCookingFactor,
} from '../../domain/dose/index.ts'
import type { Food } from '../../lib/foods.ts'

// The texts and the main action of the food detail (spec §6.5, UX-17, UX-68). They
// only format: the numbers go through src/domain/dose.

/**
 * The carbs of a food, in the list of foods (UX-67): "78,0 g" and, under it,
 * "cada 100 g", or "cada 100 g crudos" for a food eaten cooked.
 */
export function foodKeyFigure(food: Pick<Food, 'state' | 'carbs_per_100g'>): {
  amount: string
  rest: string
} {
  return {
    amount: `${formatCarbs(food.carbs_per_100g)} g`,
    rest: food.state === 'raw_cooked' ? 'cada 100 g crudos' : 'cada 100 g',
  }
}

/** A row of the card of the detail: its label and its value. */
export type FoodDetailRow = {
  label: string
  /** null: how much it yields is missing (the "Falta cuánto rinde" mark). */
  value: string | null
  /** The carbs go in bold. */
  strong: boolean
}

/**
 * The rows of the card of the detail (spec §6.5, UX-68): the carbs every
 * 100 g ("Cada 100 g crudos" for a food eaten cooked), how it is eaten ("Se
 * cocina · No", or how much it yields cooked), its unit with its carbs
 * ("1 alfajor · 50 g = 29,0 g de HC"; the weight exact) and its note. A food
 * eaten cooked without how much it yields has the row "Al cocinarlo" with
 * no value: the detail shows the "Falta cuánto rinde" mark in it. Only a food eaten as it is
 * shows its unit, the only one that can go in a meal in units (spec §6.6).
 */
export function foodDetailRows(
  food: Pick<
    Food,
    | 'state'
    | 'carbs_per_100g'
    | 'cooking_factor'
    | 'unit_weight_g'
    | 'unit_label'
    | 'notes'
  >,
): FoodDetailRow[] {
  const rows: FoodDetailRow[] = [
    {
      label: food.state === 'raw_cooked' ? 'Cada 100 g crudos' : 'Cada 100 g',
      value: `${formatCarbs(food.carbs_per_100g)} g de HC`,
      strong: true,
    },
  ]
  if (food.state === 'as_eaten') {
    rows.push({ label: 'Se cocina', value: 'No', strong: false })
  } else if (food.cooking_factor === null) {
    rows.push({ label: 'Al cocinarlo', value: null, strong: false })
  } else {
    const cooked = cookedGramsPer100gRaw(food.cooking_factor)
    rows.push({
      label: 'Al cocinarlo',
      value:
        cooked === null
          ? 'No se puede mostrar cuánto rinde. Revisalo con “Editar”.'
          : `100 g rinden ${formatGrams(cooked)} g`,
      strong: false,
    })
  }
  if (food.state === 'as_eaten' && food.unit_weight_g !== null) {
    const grams = `${formatUserNumber(food.unit_weight_g)} g`
    const carbs = carbsPerUnit(food.unit_weight_g, food.carbs_per_100g)
    rows.push({
      label: `1 ${food.unit_label ?? 'unidad'}`,
      value:
        carbs === null ? grams : `${grams} = ${formatCarbs(carbs)} g de HC`,
      strong: true,
    })
  }
  if (food.notes !== null) {
    rows.push({ label: 'Nota', value: food.notes, strong: false })
  }
  return rows
}

/**
 * The main button of the detail: "Usar en una comida" (`use`); "Cargar
 * cuánto rinde" (`load-yield`) for a food eaten cooked that still needs it,
 * which until then is only noted raw (spec §6.4); none for an archived food, which
 * cannot be used any more.
 */
export function foodDetailMainAction(
  food: Pick<Food, 'state' | 'cooking_factor' | 'archived_at'>,
): 'use' | 'load-yield' | null {
  if (food.archived_at !== null) return null
  return needsCookingFactor(food.state, food.cooking_factor)
    ? 'load-yield'
    : 'use'
}
