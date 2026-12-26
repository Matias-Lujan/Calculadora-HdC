// The invented data of the screenshots (scripts/ux-screens): what the
// in-memory Supabase of fakeSupabase.ts starts with before each state. Not
// part of the app. Everything is invented (CLAUDE.md, rule 5), except the
// values of the reference tables, which are the public ones of USDA and
// Ciqual (as in the seed migrations).
//
// The same as the demo user of dev had (capture.ts loaded it before
// decisiones #235): 8 foods, meals today, yesterday and on 3 other days
// (Buenos Aires days), with the calculation of src/domain/dose, and
// yesterday also rapid insulin alone, basal insulin alone and a meal not
// counted. No sensor, readings, workouts or shortcut key: the states that
// show them load them.

import {
  CALC_VERSION,
  calculateMeal,
  needsCookingFactor,
  parseNonNegativeUserNumber,
  parseUserNumber,
  type FoodState,
  type MealItemInput,
  type QuantityMode,
} from '../../src/domain/dose/index.ts'
import { eatenAtFromInput, eatenDay } from '../../src/features/meals/eatenAt.ts'
import type { Tables } from '../../src/lib/database.types.ts'
import type { FakeState, FakeUser } from './fakeSupabase.ts'

export const DEMO_USER: FakeUser = {
  id: '5e0c3a2d-7b1f-4c9e-8a6d-2f4b9c1e7a30',
  email: 'demo@ejemplo.com',
}

/** The dose alert of the demo user, so the warnings show up. */
export const DOSE_ALERT_UNITS = 15

/** When the demo foods and settings were saved (invented, fixed). */
const SAVED_AT = '2026-11-01T12:00:00.000Z'

/**
 * A fixed id, the same on every reset (the routes of the foods and meals do
 * not change): a group per table and a number.
 */
function demoId(group: number, number: number): string {
  return `00000000-0000-4000-8${group.toString(16).padStart(3, '0')}-${number.toString(16).padStart(12, '0')}`
}

export type DemoFood = Tables<'foods'>

/** The demo foods each state needs, by what they are. */
export type DemoFoods = {
  /** With a weight per unit (Alfajor de chocolate). */
  units: DemoFood
  /** Cooked, with how much it yields (Arroz largo fino). */
  cooked: DemoFood
  /** Cooked, without how much it yields (Fideos tirabuzón). */
  missingYield: DemoFood
  /** A copy of the USDA table (Banana). */
  table: DemoFood
  /** Plain, with brand (Yogur bebible de frutilla). */
  yogurt: DemoFood
  /** Plain, without brand and with a note (Pan de campo). */
  bread: DemoFood
  /** Plain, with brand (Pan lactal integral). */
  sliced: DemoFood
}

// --- Reference tables ---------------------------------------------------------

type ReferenceValues = [
  db: string,
  code: string,
  original: string,
  name: string,
  state: FoodState,
  carbs: number,
  total: number,
  fiber: number,
]

// usda_fdc and ciqual (the tables on by default), with the values of the
// seed migrations. One raw_cooked row (rice, raw), which the meal screen
// leaves out (it reads only as_eaten).
const REFERENCE_VALUES: ReferenceValues[] = [
  [
    'usda_fdc',
    '173944',
    'Bananas, raw',
    'Banana',
    'as_eaten',
    20.24,
    22.84,
    2.6,
  ],
  [
    'usda_fdc',
    '171688',
    "Apples, raw, with skin (Includes foods for USDA's Food Distribution Program)",
    'Manzana con cáscara',
    'as_eaten',
    11.41,
    13.81,
    2.4,
  ],
  [
    'usda_fdc',
    '169097',
    'Oranges, raw, all commercial varieties',
    'Naranja',
    'as_eaten',
    9.35,
    11.75,
    2.4,
  ],
  ['usda_fdc', '169118', 'Pears, raw', 'Pera', 'as_eaten', 12.13, 15.23, 3.1],
  [
    'usda_fdc',
    '168878',
    'Rice, white, long-grain, regular, enriched, cooked',
    'Arroz blanco hervido',
    'as_eaten',
    27.77,
    28.17,
    0.4,
  ],
  [
    'usda_fdc',
    '170440',
    'Potatoes, boiled, cooked without skin, flesh, without salt',
    'Papa hervida sin cáscara',
    'as_eaten',
    18.21,
    20.01,
    1.8,
  ],
  [
    'usda_fdc',
    '172675',
    'Bread, french or vienna (includes sourdough)',
    'Pan francés',
    'as_eaten',
    49.68,
    51.88,
    2.2,
  ],
  [
    'usda_fdc',
    '169756',
    'Rice, white, long-grain, regular, raw, enriched',
    'Arroz blanco crudo',
    'raw_cooked',
    78.65,
    79.95,
    1.3,
  ],
  [
    'ciqual',
    '7002',
    'Pain au levain',
    'Pan de masa madre',
    'as_eaten',
    53.1,
    55.2,
    2.1,
  ],
  [
    'ciqual',
    '7100',
    'Pain de campagne',
    'Pan de campo',
    'as_eaten',
    50,
    54.3,
    4.3,
  ],
  [
    'ciqual',
    '7111',
    'Pain de mie complet, préemballé',
    'Pan lactal integral, envasado',
    'as_eaten',
    41.8,
    49.1,
    7.3,
  ],
  [
    'ciqual',
    '7615',
    'Croissant ordinaire, artisanal',
    'Medialuna común, de panadería',
    'as_eaten',
    47.6,
    49.4,
    1.8,
  ],
]

const REFERENCE_FOODS: Tables<'reference_foods'>[] = REFERENCE_VALUES.map(
  ([db, code, original, name, state, carbs, total, fiber], index) => ({
    id: demoId(2, index + 1),
    reference_db: db,
    reference_code: code,
    description_original: original,
    name_es: name,
    state,
    carbs_per_100g: carbs,
    total_carbs_per_100g: total,
    fiber_per_100g: fiber,
  }),
)

// --- Foods ----------------------------------------------------------------------

type FoodValues = Pick<
  DemoFood,
  'name' | 'source' | 'state' | 'carbs_per_100g'
> &
  Partial<DemoFood>

let foodCount = 0

/** A food row as the base leaves it, created a minute after the one before. */
function foodRow(values: FoodValues): DemoFood {
  foodCount += 1
  const createdAt = new Date(
    Date.parse(SAVED_AT) + foodCount * 60_000,
  ).toISOString()
  return {
    id: demoId(1, foodCount),
    user_id: DEMO_USER.id,
    brand: null,
    cooking_factor: null,
    unit_weight_g: null,
    unit_label: null,
    reference_db: null,
    reference_code: null,
    reference_description: null,
    notes: null,
    photo_path: null,
    label_transcription: null,
    archived_at: null,
    created_at: createdAt,
    updated_at: createdAt,
    ...values,
  }
}

/** The copy of a reference table food, as tableFoodCopy makes it. */
function tableCopy(code: string): DemoFood {
  const ref = REFERENCE_FOODS.find(
    (row) => row.reference_db === 'usda_fdc' && row.reference_code === code,
  )
  if (ref === undefined) throw new Error(`No reference food ${code}`)
  return foodRow({
    name: ref.name_es,
    source: 'reference',
    state: ref.state,
    carbs_per_100g: ref.carbs_per_100g,
    reference_db: ref.reference_db,
    reference_code: ref.reference_code,
    reference_description: ref.description_original,
  })
}

// The note of a manual food is optional (spec §14 #49).
const UNITS = foodRow({
  name: 'Alfajor de chocolate',
  brand: 'Dulcería Ejemplo',
  source: 'manual',
  state: 'as_eaten',
  carbs_per_100g: 58,
  unit_weight_g: 50,
  unit_label: 'alfajor',
})
const YOGURT = foodRow({
  name: 'Yogur bebible de frutilla',
  brand: 'Lácteos Ejemplo',
  source: 'manual',
  state: 'as_eaten',
  carbs_per_100g: 12.5,
})
const SLICED = foodRow({
  name: 'Pan lactal integral',
  brand: 'Panificadora Ejemplo',
  source: 'manual',
  state: 'as_eaten',
  carbs_per_100g: 41,
})
const BREAD = foodRow({
  name: 'Pan de campo',
  source: 'manual',
  state: 'as_eaten',
  carbs_per_100g: 52,
  notes: 'De la panadería del barrio',
})
const COOKED = foodRow({
  name: 'Arroz largo fino',
  brand: 'Molinos Ejemplo',
  source: 'manual',
  state: 'raw_cooked',
  carbs_per_100g: 78,
  cooking_factor: 2.6,
})
// Without how much it yields: "Falta cuánto rinde".
const MISSING_YIELD = foodRow({
  name: 'Fideos tirabuzón',
  brand: 'Pastas Ejemplo',
  source: 'manual',
  state: 'raw_cooked',
  carbs_per_100g: 72,
})
// Banana and Manzana con cáscara of SR Legacy.
const BANANA = tableCopy('173944')
const APPLE = tableCopy('171688')

const FOODS: DemoFood[] = [
  UNITS,
  YOGURT,
  SLICED,
  BREAD,
  COOKED,
  MISSING_YIELD,
  BANANA,
  APPLE,
]

/** The rows as demoSeed loads them: copy them before changing them. */
export const DEMO_FOODS: DemoFoods = {
  units: UNITS,
  cooked: COOKED,
  missingYield: MISSING_YIELD,
  table: BANANA,
  yogurt: YOGURT,
  bread: BREAD,
  sliced: SLICED,
}

// --- Settings ---------------------------------------------------------------------

/** The settings row as demoSeed loads it: copy it before changing it. */
export const DEMO_SETTINGS: Tables<'user_settings'> = {
  user_id: DEMO_USER.id,
  carb_ratio_g_per_unit: 10,
  max_dose_warning_units: DOSE_ALERT_UNITS,
  max_item_grams_warning: 500,
  // Accepted: otherwise its window would cover every screen.
  usage_notice_accepted_at: SAVED_AT,
  chart_default_period: '24',
  chart_show_extremes: true,
  range_low_mgdl: 80,
  range_high_mgdl: 170,
  low_line_mgdl: 70,
  rapid_insulin_name: 'Humalog',
  basal_insulin_name: 'Lantus',
  reference_tables: ['usda_fdc', 'ciqual'],
  updated_at: SAVED_AT,
}

// --- Meals ------------------------------------------------------------------------

type ItemSpec = { food: DemoFood; mode: QuantityMode; quantity: string }
type MealSpec = {
  /** Wall-clock time in Buenos Aires, "HH:mm". */
  time: string
  items: ItemSpec[]
  /**
   * The applied dose: undefined follows the calculated dose (as the field
   * does until it is edited), a text is what the user typed, and null is a
   * meal without applied dose (the history shows "Aplicada —").
   */
  applied?: string | null
}

const BREAKFAST: MealSpec = {
  time: '08:30',
  items: [
    { food: YOGURT, mode: 'grams', quantity: '200' },
    { food: SLICED, mode: 'grams', quantity: '50' },
  ],
}
const LUNCH: MealSpec = {
  time: '13:15',
  items: [
    { food: COOKED, mode: 'grams', quantity: '250' },
    { food: BANANA, mode: 'grams', quantity: '120' },
  ],
  applied: '7',
}
const SNACK: MealSpec = {
  time: '17:30',
  items: [{ food: UNITS, mode: 'units', quantity: '1' }],
  applied: null,
}
const DINNER: MealSpec = {
  time: '21:00',
  items: [
    { food: COOKED, mode: 'grams', quantity: '200' },
    { food: BREAD, mode: 'grams', quantity: '40' },
  ],
}

function foodState(food: DemoFood): FoodState {
  if (food.state === 'as_eaten' || food.state === 'raw_cooked')
    return food.state
  throw new Error(`Unknown food state: ${food.state}`)
}

/** The Buenos Aires day `count` days before `day` ("YYYY-MM-DD"). */
function daysBefore(day: string, count: number): string {
  const [year = NaN, month = NaN, dayOfMonth = NaN] = day.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, dayOfMonth - count))
    .toISOString()
    .slice(0, 10)
}

function instantAt(day: string, time: string): string {
  const instant = eatenAtFromInput(`${day}T${time}`)
  if (instant === null) throw new Error(`Invalid date: ${day} ${time}`)
  return instant
}

/**
 * The data before each state, for the instant `now`: always the same for
 * the same `now` (fixed ids). Fresh rows on every call, so a state that
 * changes them does not change the next one.
 */
export function demoSeed(now: Date): FakeState {
  const settings = structuredClone(DEMO_SETTINGS)
  const meals: Tables<'meals'>[] = []
  const items: Tables<'meal_items'>[] = []
  let mealCount = 0
  let itemCount = 0

  /** A record as create_meal leaves it, noted when it was eaten. */
  function mealRow(
    values: Partial<Tables<'meals'>> & Pick<Tables<'meals'>, 'eaten_at'>,
  ): Tables<'meals'> {
    mealCount += 1
    return {
      id: demoId(3, mealCount),
      user_id: DEMO_USER.id,
      kind: 'counted',
      insulin_type: 'rapid',
      carb_ratio_g_per_unit: null,
      total_carbs_g: null,
      calculated_dose_units: null,
      applied_dose_units: null,
      calc_version: null,
      notes: null,
      client_key: null,
      created_at: values.eaten_at,
      deleted_at: null,
      ...values,
    }
  }

  /**
   * A counted meal, as saveMeal in capture.ts saved it with create_meal:
   * the values come from calculateMeal, unrounded, each item carries a copy
   * of its food, and the applied dose goes in the meal.
   */
  function addMeal(spec: MealSpec, eatenAt: string): void {
    const inputs: MealItemInput[] = spec.items.map(
      ({ food, mode, quantity }) => {
        if (needsCookingFactor(foodState(food), food.cooking_factor)) {
          throw new Error(
            `A demo meal has ${food.name}, without how much it yields`,
          )
        }
        return {
          foodState: foodState(food),
          carbsPer100g: food.carbs_per_100g,
          weighedAs: 'cooked',
          cookingFactor: food.cooking_factor,
          unitWeightG: food.unit_weight_g,
          quantityMode: mode,
          quantity: parseUserNumber(quantity),
        }
      },
    )
    const result = calculateMeal(inputs, {
      carbRatioGPerUnit: settings.carb_ratio_g_per_unit,
      maxDoseWarningUnits: settings.max_dose_warning_units,
      maxItemGramsWarning: settings.max_item_grams_warning,
    })
    if (!result.ok) throw new Error('A demo meal could not be calculated')

    let applied: number | null
    if (spec.applied === undefined) {
      applied = result.doseUnits
    } else if (spec.applied === null) {
      applied = null
    } else {
      const typed = parseNonNegativeUserNumber(spec.applied)
      if ('error' in typed) throw new Error('Invalid demo applied dose')
      applied = typed.value
    }

    const meal = mealRow({
      eaten_at: eatenAt,
      carb_ratio_g_per_unit: settings.carb_ratio_g_per_unit,
      total_carbs_g: result.totalCarbsG,
      calculated_dose_units: result.doseUnits,
      applied_dose_units: applied,
      calc_version: CALC_VERSION,
    })
    meals.push(meal)
    spec.items.forEach(({ food, mode }, position) => {
      const calc = result.items[position]
      const input = inputs[position]
      if (calc === undefined || input === undefined) {
        throw new Error('The calculation does not match the items')
      }
      const inUnits = mode === 'units'
      itemCount += 1
      items.push({
        id: demoId(4, itemCount),
        user_id: DEMO_USER.id,
        meal_id: meal.id,
        food_id: food.id,
        position,
        food_name: food.name,
        food_brand: food.brand,
        food_source: food.source,
        food_state: food.state,
        quantity_mode: mode,
        units: inUnits ? input.quantity : null,
        unit_weight_g: inUnits ? food.unit_weight_g : null,
        grams: calc.grams,
        carbs_per_100g: food.carbs_per_100g,
        weighed_as: 'cooked',
        cooking_factor:
          food.state === 'raw_cooked' ? food.cooking_factor : null,
        effective_carbs_per_100g: calc.effectiveCarbsPer100g,
        carbs_g: calc.carbsG,
      })
    })
  }

  const today = eatenDay(now.toISOString())
  const yesterday = daysBefore(today, 1)

  // Today, before now (a future meal would be odd under "Hoy"), but not
  // before today's midnight.
  const start = Date.parse(instantAt(today, '00:01'))
  const todayAt = (minutesAgo: number, minutesAfterStart: number) =>
    new Date(
      Math.max(
        now.getTime() - minutesAgo * 60_000,
        start + minutesAfterStart * 60_000,
      ),
    ).toISOString()
  addMeal(BREAKFAST, todayAt(180, 0))
  addMeal(LUNCH, todayAt(45, 1))

  for (const spec of [BREAKFAST, LUNCH, DINNER]) {
    addMeal(spec, instantAt(yesterday, spec.time))
  }

  // Three older days, with the rotation capture.ts used on an empty base.
  const older: [number, MealSpec[]][] = [
    [2, [LUNCH]],
    [4, [BREAKFAST, LUNCH, DINNER]],
    [7, [BREAKFAST, SNACK]],
  ]
  for (const [offset, specs] of older) {
    const day = daysBefore(today, offset)
    for (const spec of specs) addMeal(spec, instantAt(day, spec.time))
  }

  // Yesterday, not today: the most recent record of today stays a counted
  // meal, which the states of the meal detail open.
  meals.push(
    mealRow({
      kind: 'insulin_only',
      eaten_at: instantAt(yesterday, '10:30'),
      applied_dose_units: 2,
    }),
    mealRow({
      kind: 'insulin_only',
      insulin_type: 'basal',
      eaten_at: instantAt(yesterday, '22:00'),
      applied_dose_units: 18,
    }),
    mealRow({
      kind: 'unknown_carbs',
      eaten_at: instantAt(yesterday, '17:00'),
      applied_dose_units: 3,
      notes: 'Dos empanadas de carne\ny un café con leche',
    }),
  )

  return {
    db: {
      foods: structuredClone(FOODS),
      reference_foods: structuredClone(REFERENCE_FOODS),
      user_settings: [settings],
      meals,
      meal_items: items,
      glucose_readings: [],
      workouts: [],
      workout_keys: [],
    },
    sensor: null,
    label: null,
  }
}
