// Screenshots of the app for a design review (improvement M1). Not part of
// the app. It signs in as a throwaway demo user of dev, makes sure that user
// has invented demo data (foods, meals on several days, the dose alert),
// starts the app with Vite (or uses --url) and takes a screenshot of each
// screen and state with Playwright WebKit, emulating an iPhone.
//
// Needs in the environment (.env.local): VITE_SUPABASE_URL,
// VITE_SUPABASE_PUBLISHABLE_KEY, UX_DEMO_EMAIL and UX_DEMO_PASSWORD. Never
// runs against prod, and never with a real account. The data goes through
// the same API the app uses, signed in as the demo user (RLS applies; no
// service_role).
//
// Run: node --env-file=.env.local scripts/ux-screens/capture.ts
//        [--device "iPhone 15"] [--url <url>] [--out <folder>] [--sin-alerta] [--oscuro]
// See README.md in this folder.

import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { parseArgs, stripVTControlCharacters } from 'node:util'
import { createClient } from '@supabase/supabase-js'
import {
  devices,
  webkit,
  type Browser,
  type BrowserContext,
  type Locator,
  type Page,
} from 'playwright'
import { createServer, type ViteDevServer } from 'vite'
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
import type {
  Database,
  Tables,
  TablesInsert,
} from '../../src/lib/database.types.ts'

const PROD_REF = 'zoxlvutjqolwfjcsbtog'
const PROD_APP_HOST = 'calculadora-hdc.vercel.app'
const PORT = 5180
const DEFAULT_DEVICE = 'iPhone 15'
const TIME_ZONE = 'America/Argentina/Buenos_Aires'
const ROOT = path.resolve(import.meta.dirname, '..', '..')
// The key of the meal in progress (src/lib/mealDraftStorage.ts).
const MEAL_DRAFT_KEY = 'meal-draft'
// The dose alert set when the demo user has none, so warnings show up.
const DOSE_ALERT_UNITS = 15

const USAGE =
  'Uso: node --env-file=.env.local scripts/ux-screens/capture.ts [--device "<nombre>"] [--url <url>] [--out <carpeta>] [--sin-alerta] [--oscuro] [--solo <estado,estado>]'

function fail(message: string): never {
  console.error(message)
  process.exit(1)
}

// --- Arguments and environment ------------------------------------------------

function readArgs() {
  try {
    return parseArgs({
      options: {
        device: { type: 'string', default: DEFAULT_DEVICE },
        url: { type: 'string' },
        out: { type: 'string' },
        'sin-alerta': { type: 'boolean', default: false },
        oscuro: { type: 'boolean', default: false },
        solo: { type: 'string' },
        help: { type: 'boolean', short: 'h', default: false },
      },
    }).values
  } catch (error) {
    return fail(
      `${error instanceof Error ? error.message : String(error)}\n${USAGE}`,
    )
  }
}

const args = readArgs()
if (args.help) {
  console.log(USAGE)
  process.exit(0)
}

// The prod guard goes first: nothing else runs with a prod URL.
const supabaseUrl = process.env.VITE_SUPABASE_URL ?? ''
if (supabaseUrl.toLowerCase().includes(PROD_REF)) {
  fail(
    'VITE_SUPABASE_URL apunta al proyecto de prod. Este script corre solo contra dev (.env.local).',
  )
}
const missing = [
  'VITE_SUPABASE_URL',
  'VITE_SUPABASE_PUBLISHABLE_KEY',
  'UX_DEMO_EMAIL',
  'UX_DEMO_PASSWORD',
].filter((name) => !process.env[name])
if (missing.length > 0) {
  fail(
    `Falta ${missing.join(', ')} en el entorno (.env.local, ver .env.example).\n${USAGE}`,
  )
}
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? ''
const demoEmail = process.env.UX_DEMO_EMAIL ?? ''
const demoPassword = process.env.UX_DEMO_PASSWORD ?? ''

const deviceName = args.device
const device = devices[deviceName]
if (device === undefined) {
  const iphones = Object.keys(devices).filter((name) =>
    name.startsWith('iPhone'),
  )
  fail(
    `Playwright no tiene el dispositivo "${deviceName}". Algunos: ${iphones.slice(-8).join(', ')}.`,
  )
}

let remoteUrl: string | null = null
if (args.url !== undefined) {
  let parsed: URL
  try {
    parsed = new URL(args.url)
  } catch {
    fail(`--url no es una URL válida: ${args.url}`)
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    fail('--url tiene que empezar con http:// o https://.')
  }
  if (parsed.hostname === PROD_APP_HOST || parsed.hostname.includes(PROD_REF)) {
    fail('--url apunta a la app de prod. Este script corre solo contra dev.')
  }
  remoteUrl = parsed.origin
}

const now = new Date()
const outDir =
  args.out !== undefined
    ? path.resolve(args.out)
    : path.join(ROOT, 'scripts', 'ux-screens', 'out', folderStamp(now))

/** "2026-11-16_14-05-09", in Buenos Aires time. */
function folderStamp(date: Date): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  })
    .format(date)
    .replace(' ', '_')
    .replaceAll(':', '-')
}

// What must never reach the console or index.json.
const secrets = [demoPassword]

/** The message of an error, without colors, secrets or long call logs. */
function clean(error: unknown): string {
  let text = stripVTControlCharacters(
    error instanceof Error ? error.message : String(error),
  )
  for (const secret of secrets) {
    if (secret !== '') text = text.split(secret).join('***')
  }
  return text.split('\n').slice(0, 6).join('\n').trim()
}

// --- Demo data (supabase-js, signed in as the demo user) ----------------------

function demoClient() {
  return createClient<Database>(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
type Supabase = ReturnType<typeof demoClient>

const FOOD_COLUMNS =
  'id, name, brand, source, state, carbs_per_100g, cooking_factor, unit_weight_g, unit_label, reference_db, reference_code'
type Food = Pick<
  Tables<'foods'>,
  | 'id'
  | 'name'
  | 'brand'
  | 'source'
  | 'state'
  | 'carbs_per_100g'
  | 'cooking_factor'
  | 'unit_weight_g'
  | 'unit_label'
  | 'reference_db'
  | 'reference_code'
>

const SETTINGS_COLUMNS =
  'carb_ratio_g_per_unit, max_dose_warning_units, max_item_grams_warning'
type Settings = Pick<
  Tables<'user_settings'>,
  'carb_ratio_g_per_unit' | 'max_dose_warning_units' | 'max_item_grams_warning'
>

// Invented foods. The note of a manual food is optional (spec §14 #49).
const MANUAL_FOODS: TablesInsert<'foods'>[] = [
  {
    name: 'Alfajor de chocolate',
    brand: 'Dulcería Ejemplo',
    source: 'manual',
    state: 'as_eaten',
    carbs_per_100g: 58,
    unit_weight_g: 50,
    unit_label: 'alfajor',
  },
  {
    name: 'Yogur bebible de frutilla',
    brand: 'Lácteos Ejemplo',
    source: 'manual',
    state: 'as_eaten',
    carbs_per_100g: 12.5,
  },
  {
    name: 'Pan lactal integral',
    brand: 'Panificadora Ejemplo',
    source: 'manual',
    state: 'as_eaten',
    carbs_per_100g: 41,
  },
  {
    name: 'Pan de campo',
    brand: null,
    source: 'manual',
    state: 'as_eaten',
    carbs_per_100g: 52,
    notes: 'De la panadería del barrio',
  },
  {
    name: 'Arroz largo fino',
    brand: 'Molinos Ejemplo',
    source: 'manual',
    state: 'raw_cooked',
    carbs_per_100g: 78,
    cooking_factor: 2.6,
  },
  {
    // Without how much it yields: "Falta cuánto rinde".
    name: 'Fideos tirabuzón',
    brand: 'Pastas Ejemplo',
    source: 'manual',
    state: 'raw_cooked',
    carbs_per_100g: 72,
  },
]
// SR Legacy fdc_id of the reference table foods copied to the catalog:
// Banana and Manzana con cáscara. Any other two are used if they are gone.
const TABLE_CODES = ['173944', '171688']

function foodState(food: Food): FoodState {
  if (food.state === 'as_eaten' || food.state === 'raw_cooked') {
    return food.state
  }
  throw new Error(`Estado de alimento desconocido: ${food.state}`)
}

/**
 * The id of the user's copy of a reference table food, inserting it if there
 * is none: the same lookup as findOrCreateTableFood in
 * src/features/meals/api.ts (spec §6.2, §14 #51).
 */
async function findOrCreateTableFood(
  supabase: Supabase,
  copy: TablesInsert<'foods'> & { reference_code: string },
): Promise<string> {
  const found = await supabase
    .from('foods')
    .select('id')
    .eq('source', 'reference')
    .eq('reference_db', 'usda_fdc')
    .eq('reference_code', copy.reference_code)
    .is('archived_at', null)
    .order('created_at')
    .limit(1)
    .maybeSingle()
  if (found.error) throw new Error(found.error.message)
  if (found.data !== null) return found.data.id
  const inserted = await supabase
    .from('foods')
    .insert(copy)
    .select('id')
    .single()
  if (inserted.error) throw new Error(inserted.error.message)
  return inserted.data.id
}

/** Loads the demo foods if the user has none. Returns how many it loaded. */
async function ensureFoods(supabase: Supabase): Promise<number> {
  const existing = await supabase
    .from('foods')
    .select('id', { count: 'exact', head: true })
  if (existing.error) {
    throw new Error(
      `No se pudieron leer los alimentos: ${existing.error.message}`,
    )
  }
  if ((existing.count ?? 0) > 0) return 0

  const manual = await supabase.from('foods').insert(MANUAL_FOODS)
  if (manual.error) {
    throw new Error(
      `No se pudieron cargar los alimentos: ${manual.error.message}`,
    )
  }
  // The reference table as the meal screen reads it (fetchReferenceFoods).
  const table = await supabase
    .from('reference_foods')
    .select(
      'reference_code, description_original, name_es, state, carbs_per_100g',
    )
    .eq('reference_db', 'usda_fdc')
    .eq('state', 'as_eaten')
  if (table.error) {
    throw new Error(
      `No se pudo leer la tabla de alimentos: ${table.error.message}`,
    )
  }
  const chosen = [
    ...table.data.filter((ref) => TABLE_CODES.includes(ref.reference_code)),
    ...table.data.filter((ref) => !TABLE_CODES.includes(ref.reference_code)),
  ].slice(0, 2)
  for (const ref of chosen) {
    // The copy as tableFoodCopy makes it: named as in the table, no brand.
    await findOrCreateTableFood(supabase, {
      name: ref.name_es,
      brand: null,
      source: 'reference',
      state: ref.state,
      carbs_per_100g: ref.carbs_per_100g,
      reference_db: 'usda_fdc',
      reference_code: ref.reference_code,
      reference_description: ref.description_original,
    })
  }
  return MANUAL_FOODS.length + chosen.length
}

async function activeFoods(supabase: Supabase): Promise<Food[]> {
  const { data, error } = await supabase
    .from('foods')
    .select(FOOD_COLUMNS)
    .is('archived_at', null)
    .order('created_at')
    .order('name')
  if (error)
    throw new Error(`No se pudieron leer los alimentos: ${error.message}`)
  return data
}

/** The demo foods each state needs, by what they are (and by name first). */
type DemoFoods = {
  units: Food | undefined
  cooked: Food | undefined
  missingYield: Food | undefined
  table: Food | undefined
  yogurt: Food | undefined
  bread: Food | undefined
  sliced: Food | undefined
}

function demoFoods(foods: Food[]): DemoFoods {
  const pick = (name: string, fits: (food: Food) => boolean) =>
    foods.find((food) => food.name === name && fits(food)) ?? foods.find(fits)
  const plain = (food: Food) =>
    food.state === 'as_eaten' &&
    food.unit_weight_g === null &&
    food.source !== 'reference'
  return {
    units: pick(
      'Alfajor de chocolate',
      (food) => food.state === 'as_eaten' && food.unit_weight_g !== null,
    ),
    cooked: pick(
      'Arroz largo fino',
      (food) => food.state === 'raw_cooked' && food.cooking_factor !== null,
    ),
    missingYield: pick('Fideos tirabuzón', (food) =>
      needsCookingFactor(foodState(food), food.cooking_factor),
    ),
    table: pick(
      'Banana',
      (food) => food.source === 'reference' && food.reference_db === 'usda_fdc',
    ),
    yogurt: pick('Yogur bebible de frutilla', plain),
    bread: pick('Pan de campo', plain),
    sliced: pick('Pan lactal integral', plain),
  }
}

/** The settings, with a dose alert: without one there are no dose warnings. */
async function ensureDoseAlert(
  supabase: Supabase,
  userId: string,
): Promise<Settings> {
  const { data, error } = await supabase
    .from('user_settings')
    .select(SETTINGS_COLUMNS)
    .single()
  if (error)
    throw new Error(`No se pudo leer la configuración: ${error.message}`)
  if (data.max_dose_warning_units !== null) return data
  return setDoseAlert(supabase, userId, DOSE_ALERT_UNITS)
}

/**
 * Accepts the usage notice of the demo user (plan M7) if it has not been
 * accepted yet: otherwise its window would cover every screen.
 */
async function ensureUsageNoticeAccepted(
  supabase: Supabase,
  userId: string,
): Promise<void> {
  const { error } = await supabase
    .from('user_settings')
    .update({ usage_notice_accepted_at: new Date().toISOString() })
    .eq('user_id', userId)
    .is('usage_notice_accepted_at', null)
  if (error) {
    throw new Error(`No se pudo aceptar el aviso de uso: ${error.message}`)
  }
}

async function setDoseAlert(
  supabase: Supabase,
  userId: string,
  units: number | null,
): Promise<Settings> {
  const { data, error } = await supabase
    .from('user_settings')
    .update({ max_dose_warning_units: units })
    .eq('user_id', userId)
    .select(SETTINGS_COLUMNS)
    .single()
  if (error) {
    throw new Error(`No se pudo cambiar la alerta de dosis: ${error.message}`)
  }
  return data
}

type ItemSpec = { food: Food | undefined; mode: QuantityMode; quantity: string }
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

function mealSpecs(foods: DemoFoods) {
  const breakfast: MealSpec = {
    time: '08:30',
    items: [
      { food: foods.yogurt, mode: 'grams', quantity: '200' },
      { food: foods.sliced, mode: 'grams', quantity: '50' },
    ],
  }
  const lunch: MealSpec = {
    time: '13:15',
    items: [
      { food: foods.cooked, mode: 'grams', quantity: '250' },
      { food: foods.table, mode: 'grams', quantity: '120' },
    ],
    applied: '7',
  }
  const snack: MealSpec = {
    time: '17:30',
    items: [{ food: foods.units, mode: 'units', quantity: '1' }],
    applied: null,
  }
  const dinner: MealSpec = {
    time: '21:00',
    items: [
      { food: foods.cooked, mode: 'grams', quantity: '200' },
      { food: foods.bread, mode: 'grams', quantity: '40' },
    ],
  }
  return { breakfast, lunch, snack, dinner }
}

/**
 * Saves a meal with create_meal, as the app does (toNewMealRecord and
 * createMeal in src/features/meals): the values come from calculateMeal,
 * unrounded, and each item carries a copy of its food. Items without a food
 * (or that cannot be calculated) are left out. Returns whether it saved.
 */
async function saveMeal(
  supabase: Supabase,
  settings: Settings,
  spec: MealSpec,
  eatenAt: string,
): Promise<boolean> {
  const items = spec.items.flatMap(({ food, mode, quantity }) =>
    food !== undefined &&
    !needsCookingFactor(foodState(food), food.cooking_factor)
      ? [{ food, mode, quantity }]
      : [],
  )
  if (items.length === 0) return false
  const inputs: MealItemInput[] = items.map(({ food, mode, quantity }) => ({
    foodState: foodState(food),
    carbsPer100g: food.carbs_per_100g,
    cookingFactor: food.cooking_factor,
    unitWeightG: food.unit_weight_g,
    quantityMode: mode,
    quantity: parseUserNumber(quantity),
  }))
  const result = calculateMeal(inputs, {
    carbRatioGPerUnit: settings.carb_ratio_g_per_unit,
    maxDoseWarningUnits: settings.max_dose_warning_units,
    maxItemGramsWarning: settings.max_item_grams_warning,
  })
  if (!result.ok) throw new Error('Una comida de demo no se pudo calcular.')

  let applied: number | null
  if (spec.applied === undefined) {
    applied = result.doseUnits
  } else if (spec.applied === null) {
    applied = null
  } else {
    const typed = parseNonNegativeUserNumber(spec.applied)
    if ('error' in typed) throw new Error('Dosis aplicada de demo inválida.')
    applied = typed.value
  }

  const payload = {
    meal: {
      eaten_at: eatenAt,
      carb_ratio_g_per_unit: settings.carb_ratio_g_per_unit,
      total_carbs_g: result.totalCarbsG,
      calculated_dose_units: result.doseUnits,
      applied_dose_units: applied,
      calc_version: CALC_VERSION,
    },
    items: items.map(({ food, mode }, position) => {
      const calc = result.items[position]
      const input = inputs[position]
      if (calc === undefined || input === undefined) {
        throw new Error('El cálculo no coincide con los ítems.')
      }
      const inUnits = mode === 'units'
      return {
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
        cooking_factor:
          food.state === 'raw_cooked' ? food.cooking_factor : null,
        effective_carbs_per_100g: calc.effectiveCarbsPer100g,
        carbs_g: calc.carbsG,
      }
    }),
  }
  const { error } = await supabase.rpc('create_meal', { payload })
  if (error)
    throw new Error(`No se pudo guardar una comida de demo: ${error.message}`)
  return true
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
  if (instant === null) throw new Error(`Fecha inválida: ${day} ${time}`)
  return instant
}

/**
 * Makes sure yesterday has a record of rapid insulin alone, one of basal
 * insulin alone (M18) and one eaten without
 * counting (M17, spec §6.6), for the history and their details. Yesterday,
 * not today: the most recent record of today stays a counted meal, which
 * the states of the meal detail open. Returns how many it added.
 */
async function ensureOtherKinds(supabase: Supabase): Promise<number> {
  const yesterday = daysBefore(eatenDay(new Date().toISOString()), 1)
  const { data, error } = await supabase
    .from('meals')
    .select('kind, insulin_type')
    .is('deleted_at', null)
    .in('kind', ['insulin_only', 'unknown_carbs'])
    .gte('eaten_at', instantAt(yesterday, '00:00'))
    .lte('eaten_at', instantAt(yesterday, '23:59'))
  if (error)
    throw new Error(`No se pudieron leer los registros: ${error.message}`)
  const kinds = new Set(data.map((row) => `${row.kind} ${row.insulin_type}`))
  const records = [
    {
      kind: 'insulin_only',
      insulin_type: 'rapid',
      eaten_at: instantAt(yesterday, '10:30'),
      applied_dose_units: 2,
    },
    {
      kind: 'insulin_only',
      insulin_type: 'basal',
      eaten_at: instantAt(yesterday, '22:00'),
      applied_dose_units: 18,
    },
    {
      kind: 'unknown_carbs',
      insulin_type: 'rapid',
      eaten_at: instantAt(yesterday, '17:00'),
      applied_dose_units: 3,
      notes: 'Dos empanadas de carne\ny un café con leche',
    },
  ].filter((record) => !kinds.has(`${record.kind} ${record.insulin_type}`))
  for (const meal of records) {
    const { error: saveError } = await supabase.rpc('create_meal', {
      payload: { meal, items: [] },
    })
    if (saveError) {
      throw new Error(
        `No se pudo guardar un registro de demo: ${saveError.message}`,
      )
    }
  }
  return records.length
}

/**
 * Makes sure the history has meals today, yesterday and on at least 3 other
 * days (Buenos Aires days, as the history groups them). Adds 1 to 3 meals to
 * each missing day; if none is missing, adds nothing.
 */
async function ensureMeals(
  supabase: Supabase,
  settings: Settings,
  foods: DemoFoods,
): Promise<{ meals: number; days: number }> {
  // As the history lists them: not deleted, with at least one item.
  const { data, error } = await supabase
    .from('meals')
    .select('eaten_at, meal_items!inner(id)')
    .is('deleted_at', null)
    .order('eaten_at', { ascending: false })
    .limit(1000)
  if (error)
    throw new Error(`No se pudieron leer las comidas: ${error.message}`)
  const days = new Set(data.map((meal) => eatenDay(meal.eaten_at)))
  const today = eatenDay(now.toISOString())
  const yesterday = daysBefore(today, 1)
  const { breakfast, lunch, snack, dinner } = mealSpecs(foods)

  const plan: { spec: MealSpec; eatenAt: string }[][] = []
  if (!days.has(today)) {
    // Today, before now (a future meal would be odd under "Hoy"), but not
    // before today's midnight.
    const start = Date.parse(instantAt(today, '00:01'))
    const at = (minutesAgo: number, minutesAfterStart: number) =>
      new Date(
        Math.max(
          now.getTime() - minutesAgo * 60_000,
          start + minutesAfterStart * 60_000,
        ),
      ).toISOString()
    plan.push([
      { spec: breakfast, eatenAt: at(180, 0) },
      { spec: lunch, eatenAt: at(45, 1) },
    ])
  }
  if (!days.has(yesterday)) {
    plan.push(
      [breakfast, lunch, dinner].map((spec) => ({
        spec,
        eatenAt: instantAt(yesterday, spec.time),
      })),
    )
  }
  const olderDays = [...days].filter((day) => day < yesterday).length
  let needed = Math.max(0, 3 - olderDays)
  const rotation = [[lunch], [breakfast, snack], [breakfast, lunch, dinner]]
  for (const offset of [2, 4, 7, 10, 14, 21, 30]) {
    if (needed === 0) break
    const day = daysBefore(today, offset)
    if (days.has(day)) continue
    const specs = rotation[needed % rotation.length] ?? [lunch]
    plan.push(
      specs.map((spec) => ({ spec, eatenAt: instantAt(day, spec.time) })),
    )
    needed -= 1
  }

  let meals = 0
  let addedDays = 0
  for (const day of plan) {
    let saved = 0
    for (const { spec, eatenAt } of day) {
      if (await saveMeal(supabase, settings, spec, eatenAt)) saved += 1
    }
    meals += saved
    if (saved > 0) addedDays += 1
  }
  return { meals, days: addedDays }
}

// --- Screenshots ----------------------------------------------------------------

type Capture = {
  file: string
  route: string
  description: string
  kind: 'viewport' | 'full'
}
type Failure = {
  state: string
  route: string | null
  description: string
  error: string
}
type Omitted = { state: string; description: string; reason: string }

type State = {
  /** "pantalla-estado", the file name after the number. */
  name: string
  /** What the screenshot shows, in Spanish, for the reviewer. */
  description: string
  /** Taken without a session, in a context of its own. */
  anonymous?: boolean
  /** Not taken in this run, and why. */
  omitted?: string
  /** Takes the page to the state (from any screen). */
  run: (page: Page) => Promise<void>
}

const index = {
  createdAt: now.toISOString(),
  baseUrl: null as string | null,
  device: deviceName,
  viewport: device.viewport,
  notes: [
    'Capturas de Playwright WebKit (no Safari de iOS) emulando el dispositivo: tamaño de pantalla, densidad, toque y user agent.',
    'No imitan la app agregada a la pantalla de inicio (sin las barras de Safari la pantalla es más alta), el teclado de iOS (los estados con un campo enfocado lo tendrían abierto) ni las safe areas reales (notch y barra de inicio). Las fuentes pueden no ser las de iOS.',
    'Los datos son inventados, de un usuario de demo de dev.',
  ],
  captures: [] as Capture[],
  failed: [] as Failure[],
  omitted: [] as Omitted[],
  error: null as string | null,
}

/**
 * Waits until the screen is drawn: no "Cargando…" nor gray loading shapes
 * ([data-loading]), requests done, fonts.
 */
async function settle(page: Page) {
  await page.waitForFunction(
    "!document.body.innerText.includes('Cargando…') && document.querySelector('[data-loading]') === null",
    undefined,
    { timeout: 20_000 },
  )
  await page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => {})
  await page.evaluate('document.fonts.ready.then(() => true)')
  await page.waitForTimeout(200)
}

/** What is on screen and, if the page is longer, the whole page. */
async function shoot(page: Page, base: string): Promise<Capture['kind'][]> {
  await settle(page)
  await page.screenshot({
    path: path.join(outDir, `${base}.png`),
    scale: 'css',
    animations: 'disabled',
  })
  const longer = await page.evaluate<boolean>(
    'document.documentElement.scrollHeight > window.innerHeight + 1',
  )
  if (!longer) return ['viewport']
  await page.screenshot({
    path: path.join(outDir, `${base}-full.png`),
    scale: 'css',
    animations: 'disabled',
    fullPage: true,
  })
  return ['viewport', 'full']
}

function need(food: Food | undefined, what: string): Food {
  if (food === undefined) {
    throw new Error(`El usuario de demo no tiene un alimento ${what}.`)
  }
  return food
}

function firstWord(text: string): string {
  return text.split(/\s+/)[0] ?? text
}

function buildStates(
  baseUrl: string,
  foods: DemoFoods,
  settings: Settings,
  clearDoseAlert: () => Promise<void>,
  // The states after the --sin-alerta ones need the dose alert back.
  putDoseAlertBack: () => Promise<void>,
): State[] {
  // The search over the whole screen, inside the sheet of the meal (also a
  // dialog).
  const searchDialog = (page: Page) =>
    page.getByRole('dialog', { name: 'Agregar alimento' })

  const go = async (page: Page, route: string) => {
    await page.goto(`${baseUrl}${route}`)
  }

  // The sheet of the meal over Hoy (`/meal`, M17) with an empty meal: the meal in progress lives
  // in sessionStorage (spec §6.6), so it is removed and the page reloaded.
  const emptyMeal = async (page: Page) => {
    await go(page, '/meal')
    await page.evaluate(`sessionStorage.removeItem('${MEAL_DRAFT_KEY}')`)
    await page.reload()
    await page.locator('#meal-food-search-open').waitFor()
  }

  // Opens the search over the whole screen (UX-08): the field of an empty
  // Inicio, or "+ Agregar alimento".
  const openSearch = async (page: Page) => {
    const field = page.locator('#meal-food-search-open')
    if (await field.isVisible()) {
      await field.click()
    } else {
      await page.getByRole('button', { name: 'Agregar alimento' }).click()
    }
    await searchDialog(page).waitFor()
  }

  const itemCard = (page: Page, food: Food) =>
    page
      .locator('li')
      .filter({ has: page.getByText(food.name, { exact: true }) })
      .first()

  // Picks a food in the search of Inicio and types its quantity, as a user.
  const addItem = async (page: Page, food: Food, quantity: string) => {
    await openSearch(page)
    await page.locator('#meal-food-search').fill(food.name)
    await page
      .getByRole('dialog', { name: 'Agregar alimento' })
      .getByRole('button', { name: food.name })
      .first()
      .click()
    // Picking closes the search and leaves its entry of the browser history.
    await searchDialog(page).waitFor({ state: 'detached' })
    await page.waitForFunction(
      '!(history.state && history.state.usr && history.state.usr.foodSearch)',
    )
    const field = itemCard(page, food).locator('input[id$="-quantity"]')
    await field.pressSequentially(quantity)
    await field.blur()
  }

  // A meal of three items: one in units, one cooked and one of the table.
  const buildMeal = async (page: Page, cookedGrams = '250') => {
    await emptyMeal(page)
    await addItem(page, need(foods.units, 'con peso por unidad'), '1')
    await addItem(
      page,
      need(foods.cooked, 'que se cocina, con cuánto rinde'),
      cookedGrams,
    )
    await addItem(page, need(foods.table, 'copiado de la tabla'), '120')
  }

  const clearField = async (field: Locator) => {
    await field.click()
    await field.press('ControlOrMeta+a')
    await field.press('Backspace')
    if ((await field.inputValue()) !== '') {
      throw new Error('No se pudo vaciar el campo.')
    }
  }

  // At the top of the page, as when it opens: ScrollRestoration may have
  // restored the place a former state left (the key of a new load is
  // always "default").
  // The meal scrolls inside its sheet (M17); the other screens, the page.
  const toTop = (page: Page) =>
    page.evaluate(
      "window.scrollTo(0, 0); document.getElementById('meal-sheet-scroll')?.scrollTo(0, 0)",
    )

  // "Guardar" in Comida and in the other screens.
  const saveButton = (page: Page) =>
    page.getByRole('button', { name: /^Guardar( comida)?$/ })

  // Puts an element in the middle of the screen: scrollIntoViewIfNeeded
  // does nothing if a corner already shows, and the fixed bar at the
  // bottom can cover the rest.
  const center = (locator: Locator) =>
    locator.evaluate((element) => element.scrollIntoView({ block: 'center' }))

  const foodDetail = async (page: Page, food: Food) => {
    await go(page, `/foods/${food.id}`)
    await page.getByRole('link', { name: 'Editar' }).waitFor()
  }

  // The open days of the history live in its entry of the browser history,
  // and going to /history while on it keeps them: a day is only toggled if
  // it is closed.
  // The days of the history, by position: 0 is today, 1 yesterday (the demo
  // data has records on both). Their titles are dates (#186), and only the
  // days have aria-expanded on that screen.
  const openDay = async (page: Page, day: number) => {
    const button = page.locator('button[aria-expanded]').nth(day)
    if ((await button.getAttribute('aria-expanded')) !== 'true') {
      await button.click()
    }
  }

  // The most recent meal of today, opened from the history list.
  const todayMeal = async (page: Page) => {
    await go(page, '/history')
    await openDay(page, 0)
    await page.locator('a[href^="/history/"]').first().click()
    // The title is the date (UX-66); its name for VoiceOver starts with "Comida".
    await page
      .getByRole('heading', { level: 1, name: /^Comida de hoy, / })
      .waitFor()
  }

  // The most recent meal of today, as todayMeal, but its time can be moved
  // to yesterday (fakeMealGlucose); "Glucosa antes y después" on top.
  const openMealGlucose = async (page: Page) => {
    await go(page, '/history')
    await openDay(page, 0)
    await page.locator('a[href^="/history/"]').first().click()
    const title = page.getByRole('heading', {
      name: 'Glucosa antes y después',
    })
    await title.waitFor()
    await settle(page)
    await title.evaluate((element) =>
      element.scrollIntoView({ block: 'start' }),
    )
  }

  // Hoy with the real meals of the demo user and the workouts of
  // fakeWorkouts, on the period asked for, once a ribbon is there.
  const chartWithWorkouts = async (page: Page, period: string) => {
    await page.unroute(MEALS_ROUTE)
    await go(page, '/')
    await page.getByRole('button', { name: period }).click()
    await page.getByRole('slider', { name: 'Lecturas de glucosa' }).waitFor()
    await page
      .getByRole('button', { name: /Ver detalle\.$/ })
      .first()
      .waitFor()
  }

  const breadQuery = firstWord(foods.bread?.name ?? 'pan').toLowerCase()

  // Cooked grams of a food that, alone, give more than the dose alert with
  // the demo ratio: the meal of buildMeal adds two more foods, so its dose
  // is above the alert. Only to type the quantity; the app calculates.
  const cookedGramsAbove = (food: Food) => {
    const alert = settings.max_dose_warning_units ?? DOSE_ALERT_UNITS
    const perGram = food.carbs_per_100g / (food.cooking_factor ?? 1) / 100
    if (!(perGram > 0)) {
      throw new Error(`«${food.name}» no tiene HC: no sirve para la alerta.`)
    }
    return Math.ceil((alert * settings.carb_ratio_g_per_unit) / perGram) + 1
  }

  return [
    {
      name: 'login',
      description: 'Inicio de sesión, sin sesión iniciada.',
      anonymous: true,
      run: async (page) => {
        await go(page, '/login')
        await page.getByRole('button', { name: 'Entrar' }).waitFor()
      },
    },

    // --- Inicio (spec §6.6) ---
    {
      name: 'inicio-vacio',
      description: 'Inicio sin alimentos en la comida: el campo de búsqueda.',
      run: emptyMeal,
    },
    {
      name: 'inicio-buscador',
      description: `Inicio con el buscador en el lugar de la hoja, escribiendo «${breadQuery}»: los resultados en una sola lista (propios y de la tabla) y, debajo, «Alimento nuevo».`,
      run: async (page) => {
        await emptyMeal(page)
        await openSearch(page)
        await page.locator('#meal-food-search').fill(breadQuery)
        await page.getByRole('heading', { name: 'Alimento nuevo' }).waitFor()
      },
    },
    {
      name: 'inicio-falta-rinde',
      description:
        'Inicio con el buscador en el lugar de la hoja, buscando un alimento que se cocina y no tiene cargado cuánto rinde: no se puede elegir, con «Falta cuánto rinde» y «Cargar cuánto rinde».',
      run: async (page) => {
        const food = need(foods.missingYield, 'que se cocina sin cuánto rinde')
        await emptyMeal(page)
        await openSearch(page)
        await page
          .locator('#meal-food-search')
          .fill(firstWord(food.name).toLowerCase())
        await page
          .getByRole('link', { name: 'Cargar cuánto rinde' })
          .first()
          .waitFor()
      },
    },
    {
      name: 'inicio-items',
      description:
        'Anotar con tres alimentos y sus cantidades (uno en unidades, uno cocido y uno de la tabla), cada uno con sus hidratos, «Agregar alimento», «Insulina» con «la cuenta da…» bajo «Rápida», y «Guardar» (M18).',
      run: async (page) => {
        await buildMeal(page)
        await page
          .getByRole('heading', { name: 'Comida', exact: true })
          .scrollIntoViewIfNeeded()
      },
    },
    {
      name: 'inicio-ver-la-cuenta',
      description:
        'Inicio con la cuenta del alimento cocido abierta en el globo, desde sus HC (UX-60).',
      run: async (page) => {
        await buildMeal(page)
        const cooked = need(foods.cooked, 'que se cocina, con cuánto rinde')
        // The carbs of the item are the button of its calculation.
        await itemCard(page, cooked)
          .getByRole('button', { name: /Ver la cuenta de/ })
          .click()
      },
    },
    {
      name: 'inicio-error-cantidad',
      description:
        'Inicio con «0» en la cantidad de un alimento, después de salir del campo: «Tiene que ser mayor que 0.» y, bajo «Rápida», por qué no hay cuenta (un campo vacío no muestra el error hasta tocar «Guardar»).',
      run: async (page) => {
        await buildMeal(page)
        const field = itemCard(
          page,
          need(foods.table, 'copiado de la tabla'),
        ).locator('input[id$="-quantity"]')
        await clearField(field)
        await field.pressSequentially('0')
        await field.blur()
        await page.getByText('Tiene que ser mayor que 0.').waitFor()
        await center(field)
      },
    },
    {
      name: 'inicio-advertencias',
      description:
        'Anotar con un alimento por encima de la alerta de gramos: el aviso en vivo debajo de su cantidad. Ya no pide confirmación al guardar (decisiones #169).',
      run: async (page) => {
        // More grams than the alert, so at least that warning shows up.
        await buildMeal(
          page,
          String(Math.ceil(settings.max_item_grams_warning) + 150),
        )
        const warning = page.getByText(
          /^Más que tu alerta de .* g por alimento.$/,
        )
        await warning.first().waitFor()
        await center(warning.first())
      },
    },
    {
      name: 'inicio-rapida',
      description:
        'Anotar con tres alimentos y 8,5 en «Rápida» (M18): encima, «la cuenta da…», y «Lenta» vacía.',
      run: async (page) => {
        await buildMeal(page)
        const dose = page.locator('#entry-rapid-units')
        await dose.pressSequentially('8,5')
        await dose.blur()
        await center(dose)
      },
    },
    {
      name: 'hoy-comida-guardada',
      description:
        'Hoy después de guardar una comida desde la hoja (se guarda de verdad; UX-59): «Guardado», los hidratos y la dosis, arriba del gráfico.',
      run: async (page) => {
        await buildMeal(page)
        await saveButton(page).click()
        const saved = page.getByText('Guardado', { exact: true })
        await saved.waitFor({ timeout: 30_000 })
        await saved.scrollIntoViewIfNeeded()
      },
    },
    {
      name: 'anotar',
      description:
        'La hoja «Anotar», desde el botón de Hoy (M18, UX-125): «Comida» con «Buscar alimento» y la casilla «Sin contar hidratos», e «Insulina» con «Rápida» y «Lenta» vacías; nada enfocado y sin el teclado.',
      run: async (page) => {
        await go(page, '/')
        await page.getByRole('button', { name: /^Anotar/ }).click()
        await page.getByRole('heading', { name: 'Anotar' }).waitFor()
      },
    },
    {
      name: 'insulina-lenta',
      description:
        'Anotar con 18 en «Lenta» (M18): por encima de la alerta, pero la lenta no avisa. Debajo, «Última: …» (UX-109), y «Guardar».',
      run: async (page) => {
        await go(page, '/')
        await page.getByRole('button', { name: /^Anotar/ }).click()
        await page.getByRole('heading', { name: 'Anotar' }).waitFor()
        await page.locator('#entry-basal-units').pressSequentially('18')
        await page.getByText('Última:').waitFor()
      },
    },
    {
      name: 'hidratos-desconocidos',
      description:
        'Anotar con «Sin contar hidratos» tildada (M18): el buscador deja su lugar al campo «Qué comiste (opcional)», sin teclado, y la insulina debajo.',
      run: async (page) => {
        await emptyMeal(page)
        await page
          .getByRole('checkbox', { name: 'Sin contar hidratos' })
          .click()
        await page.getByLabel('Qué comiste (opcional)').waitFor()
      },
    },

    // --- Alimentos (spec §6.5) ---
    {
      name: 'alimentos',
      description: 'Alimentos sin búsqueda: la lista completa, a la vista.',
      run: async (page) => {
        await go(page, '/foods')
        await page.locator('li a[href^="/foods/"]').first().waitFor()
      },
    },
    {
      name: 'alimentos-busqueda',
      description: `Alimentos buscando «${breadQuery}», con resultados.`,
      run: async (page) => {
        await go(page, '/foods')
        await page.locator('#food-search').fill(breadQuery)
      },
    },
    {
      name: 'alimentos-sin-resultados',
      description: 'Alimentos buscando «milanesa», sin resultados.',
      run: async (page) => {
        await go(page, '/foods')
        await page.locator('#food-search').fill('milanesa')
        await page.getByText('No hay alimentos que coincidan').waitFor()
      },
    },
    {
      name: 'alimento-tabla',
      description:
        'Detalle de un alimento copiado de la tabla de alimentos: «De la tabla de alimentos» con su ⓘ.',
      run: (page) => foodDetail(page, need(foods.table, 'copiado de la tabla')),
    },
    {
      name: 'alimento-cocido',
      description:
        'Detalle de un alimento que se cocina, con cuánto rinde cargado.',
      run: (page) =>
        foodDetail(page, need(foods.cooked, 'que se cocina, con cuánto rinde')),
    },
    {
      name: 'alimento-unidad',
      description: 'Detalle de un alimento con marca y peso por unidad.',
      run: (page) => foodDetail(page, need(foods.units, 'con peso por unidad')),
    },
    {
      name: 'alimento-falta-rinde',
      description:
        'Detalle de un alimento que se cocina sin cuánto rinde: la marca «Falta cuánto rinde».',
      run: (page) =>
        foodDetail(
          page,
          need(foods.missingYield, 'que se cocina sin cuánto rinde'),
        ),
    },
    {
      name: 'alimento-archivar',
      description:
        'Detalle de un alimento sin marca y con nota, con la confirmación de «Archivar» abierta (sin confirmar).',
      run: async (page) => {
        await foodDetail(page, need(foods.bread ?? foods.yogurt, 'manual'))
        // Only the first "Archivar": the one in the box would archive it.
        await page
          .getByRole('button', { name: 'Archivar alimento', exact: true })
          .click()
        await center(page.getByText('¿Archivar'))
      },
    },
    {
      name: 'alimento-editar',
      description:
        'Editar un alimento que se cocina, con cuánto rinde cargado.',
      run: async (page) => {
        const food = need(foods.cooked, 'que se cocina, con cuánto rinde')
        await go(page, `/foods/${food.id}/edit`)
        await page
          .getByRole('button', { name: 'Guardar', exact: true })
          .waitFor()
      },
    },
    {
      name: 'alimento-agregar-a-mano',
      description: 'Agregar un alimento a mano, con «Más opciones» abierto.',
      run: async (page) => {
        await go(page, '/foods/new')
        const more = page.getByRole('button', { name: 'Más opciones' })
        if ((await more.getAttribute('aria-expanded')) !== 'true') {
          await more.click()
        }
      },
    },
    {
      name: 'alimento-foto',
      description:
        'Agregar con una foto sin una foto elegida: lo que queda de la pantalla intermedia, que solo se ve si se abre por URL o se recarga (desde «Foto de la etiqueta» del buscador se abre directo la cámara o la galería, UX-16; el script no elige fotos).',
      run: async (page) => {
        await go(page, '/foods/label')
        await page.getByText('Sacar o elegir la foto').waitFor()
      },
    },

    // --- Historial (spec §6.7) ---
    {
      name: 'historial',
      description:
        'Historial con todos los días plegados, como al entrar (#172).',
      run: async (page) => {
        await go(page, '/history')
        await page.locator('button[aria-expanded]').first().waitFor()
        // Only the days have aria-expanded on this screen.
        const open = page.locator('button[aria-expanded="true"]')
        for (let i = 0; i < 50 && (await open.count()) > 0; i++) {
          await open.first().click()
        }
      },
    },
    {
      name: 'historial-hoy-ayer',
      description:
        'Historial con hoy y ayer abiertos; ayer tiene los tres tipos de registro (M17).',
      run: async (page) => {
        await go(page, '/history')
        await openDay(page, 0)
        await openDay(page, 1)
      },
    },
    {
      name: 'comida-detalle',
      description: 'Detalle de una comida guardada (la más reciente de hoy).',
      run: todayMeal,
    },
    {
      name: 'insulina-detalle',
      description:
        'Detalle de un registro de solo insulina rápida (de ayer, M17): la dosis, «Insulina rápida, sin comida.», la glucosa y «Borrar insulina».',
      run: async (page) => {
        await go(page, '/history')
        await openDay(page, 1)
        await page
          .locator('a[href^="/history/"][aria-label*=". Insulina rápida. "]')
          .first()
          .click()
        await page
          .getByRole('heading', {
            level: 1,
            name: /^Insulina rápida de ayer, /,
          })
          .waitFor()
      },
    },
    {
      name: 'sin-conteo-detalle',
      description:
        'Detalle de una comida sin conteo (de ayer, M17): «Sin conteo», la dosis, «No se calculó la dosis.», la descripción en dos renglones y la glucosa.',
      run: async (page) => {
        await go(page, '/history')
        await openDay(page, 1)
        await page
          .locator('a[href^="/history/"][aria-label*=". Sin conteo. "]')
          .first()
          .click()
        await page
          .getByRole('heading', {
            level: 1,
            name: /^Comida sin conteo de ayer, /,
          })
          .waitFor()
      },
    },
    {
      name: 'comida-ver-la-cuenta',
      description:
        'Detalle de una comida con la cuenta del primer alimento abierta en el globo, desde sus HC (UX-60; solo se abre un globo por vez).',
      run: async (page) => {
        await todayMeal(page)
        await page
          .getByRole('button', { name: /Ver la cuenta de/ })
          .first()
          .click()
      },
    },
    {
      name: 'comida-borrar',
      description:
        'Detalle de una comida con la confirmación de «Borrar comida» abierta (sin confirmar).',
      run: async (page) => {
        await todayMeal(page)
        await page
          .getByRole('button', { name: 'Borrar comida', exact: true })
          .click()
        await center(page.getByText('¿Borrar la comida'))
      },
    },

    // --- Configuración (spec §6.8) ---
    {
      name: 'configuracion',
      description: 'Configuración, con la alerta de dosis máxima cargada.',
      run: async (page) => {
        await go(page, '/settings')
        await page.getByRole('button', { name: 'Cerrar sesión' }).waitFor()
      },
    },
    {
      name: 'ejercicio',
      description:
        'Ejercicio (desde Configuración): los cinco pasos para armar el atajo, con la clave si ya hay una.',
      run: async (page) => {
        await go(page, '/settings/exercise')
        await page.getByText('Hacé que corra solo').waitFor()
        await page
          .getByRole('button', { name: /^(Copiar|Crear clave)$/ })
          .waitFor()
      },
    },
    {
      name: 'ejercicio-recibido',
      description:
        'Ejercicio con una clave inventada y un entrenamiento inventado ya recibido («Running», hace unas 3 h): arriba, «Último entrenamiento recibido» y de qué hora a qué hora; el paso 2 con la clave, «Copiar» y «Generar otra clave»; el paso 4 queda solo con su texto (UX-155, UX-156).',
      run: async (page) => {
        await fakeWorkoutKey(page)
        await fakeWorkouts(page, [RUN_WORKOUT])
        await go(page, '/settings/exercise')
        await page.getByText('Último entrenamiento recibido').waitFor()
        await page.getByRole('button', { name: 'Copiar' }).waitFor()
        // Already on screen: the states that follow read the real ones.
        await page.unroute(WORKOUTS_ROUTE)
        await page.unroute(WORKOUT_KEY_ROUTE)
      },
    },
    {
      name: 'ejercicio-llego',
      description:
        'Ejercicio abierto sin entrenamientos, con una clave inventada; después llega uno inventado («Running», recién terminado) y, al volver a la app, el paso 4 muestra el aviso verde «Llegó.» (UX-155).',
      run: async (page) => {
        await fakeWorkoutKey(page)
        await fakeWorkouts(page, [])
        await go(page, '/settings/exercise')
        await page.getByText('Si entrenaste en las últimas 24 horas').waitFor()
        // As if the shortcut sent one while the user was in Atajos: the
        // next read finds it, and going back to the app reads again.
        await fakeWorkouts(page, [JUST_DONE_WORKOUT])
        // react-query listens on window, where the browser's bubbles up to.
        await page.evaluate(
          "window.dispatchEvent(new Event('visibilitychange'))",
        )
        await center(page.getByText('Llegó.'))
        await page.unroute(WORKOUTS_ROUTE)
        await page.unroute(WORKOUT_KEY_ROUTE)
      },
    },

    // --- Without the dose alert (--sin-alerta), last so numbers do not move ---
    {
      name: 'inicio-sin-alerta',
      description:
        'Inicio vacío sin la alerta de dosis máxima configurada: el aviso ámbar con «Ir a Configuración».',
      omitted: args['sin-alerta'] ? undefined : 'Se captura con --sin-alerta.',
      run: async (page) => {
        await clearDoseAlert()
        await emptyMeal(page)
        await page
          .getByText('Todavía no configuraste la alerta de dosis máxima')
          .waitFor()
      },
    },
    {
      name: 'configuracion-sin-alerta',
      description:
        'Configuración sin la alerta de dosis máxima: el aviso «Para empezar, completá hasta cuántas unidades de rápida avisar…» arriba de «Dosis» y «Completar» en el renglón «Alerta de dosis».',
      omitted: args['sin-alerta'] ? undefined : 'Se captura con --sin-alerta.',
      run: async (page) => {
        await clearDoseAlert()
        await go(page, '/settings')
        await page
          .getByText(/^Para empezar, completá hasta cuántas unidades/)
          .waitFor()
      },
    },

    // --- Added in tanda 2 of M1, at the end so the numbers above do not
    // move. None of them saves anything. ---
    {
      name: 'configuracion-cambiar-ratio',
      description:
        'La hoja «Ratio» después de escribir otro ratio y tocar «Guardar»: el recuadro «¿Cambiar el ratio…?», en lugar de «Guardar», con «Cambiar el ratio» y «No cambiar», sin confirmar (no se guarda nada).',
      run: async (page) => {
        await putDoseAlertBack()
        await go(page, '/settings')
        await page.getByRole('button', { name: /^Ratio/ }).click()
        const field = page.locator('#settings-carb_ratio_g_per_unit')
        await field.waitFor()
        await clearField(field)
        await field.pressSequentially(
          settings.carb_ratio_g_per_unit === 12 ? '15' : '12',
        )
        await field.blur()
        await saveButton(page).click()
        await page.getByRole('button', { name: 'No cambiar' }).waitFor()
        await center(page.getByText('¿Cambiar el ratio de'))
      },
    },
    {
      name: 'inicio-alerta-dosis',
      description:
        'Inicio con una comida cuya dosis calculada supera la alerta de dosis máxima: debajo de «Insulina», «Más que tu alerta de … unidades.» (sin tocar «Guardar»).',
      run: async (page) => {
        await putDoseAlertBack()
        await buildMeal(
          page,
          String(cookedGramsAbove(need(foods.cooked, 'que se cocina'))),
        )
        await page
          .getByText(/Más que tu alerta de [\d.,]+\sunidad/)
          .first()
          .waitFor()
        await toTop(page)
      },
    },
    {
      name: 'alimento-rinde-raro',
      description:
        'Editar un alimento que se cocina con un rinde fuera de lo habitual (100 g crudo, 600 g cocido) y tocar «Guardar»: el recuadro en lugar de «Guardar» y «Cancelar», con «Revisar» (principal) y «Guardar igual», sin confirmar (no se guarda nada).',
      run: async (page) => {
        const food = need(foods.cooked, 'que se cocina, con cuánto rinde')
        await go(page, `/foods/${food.id}/edit`)
        await saveButton(page).waitFor()
        // How much it yields is at sight, outside "Más opciones" (UX-69).
        const raw = page.locator('#food-rawWeight')
        const cooked = page.locator('#food-cookedWeight')
        await clearField(raw)
        await raw.pressSequentially('100')
        await clearField(cooked)
        await cooked.pressSequentially('600')
        await cooked.blur()
        await saveButton(page).click()
        await page.getByRole('button', { name: 'Guardar igual' }).waitFor()
        await center(page.getByRole('button', { name: 'Revisar' }))
      },
    },

    // --- Added in tanda 3 of M1, at the end so the numbers above do not
    // move. It saves nothing. ---
    {
      name: 'inicio-deshacer',
      description:
        'Inicio después de quitar un alimento con su ✕: en el lugar de su tarjeta, «Quitaste {nombre}.» con «Deshacer» (con el foco), que dura 5 segundos (no se toca).',
      run: async (page) => {
        await buildMeal(page)
        const table = need(foods.table, 'copiado de la tabla')
        await page
          .getByRole('button', { name: `Quitar ${table.name}`, exact: true })
          .click()
        const undo = page.getByRole('button', { name: 'Deshacer' })
        await undo.waitFor()
        await center(undo)
      },
    },
    {
      name: 'inicio-guardar-con-error',
      description:
        'Inicio con la cantidad de un alimento vacía y la página bajada del todo, después de tocar «Guardar»: la pantalla salta a esa cantidad, con el foco, y junto al botón «Falta la cantidad de {nombre}.» (no se guarda).',
      run: async (page) => {
        await buildMeal(page)
        const field = itemCard(
          page,
          need(foods.table, 'copiado de la tabla'),
        ).locator('input[id$="-quantity"]')
        await clearField(field)
        await page.evaluate(
          "document.getElementById('meal-sheet-scroll')?.scrollTo(0, 1e6)",
        )
        await saveButton(page).click()
        await page.getByText(/^Falta la cantidad de /).waitFor()
      },
    },
    {
      name: 'inicio-cantidad-larga',
      description:
        'Inicio con «1.250,5» en la cantidad de un alimento que se cocina, con el foco en el campo: el contorno de foco y el número entero junto a «g cocidos».',
      run: async (page) => {
        await emptyMeal(page)
        const cooked = need(foods.cooked, 'que se cocina, con cuánto rinde')
        await addItem(page, cooked, '1250,5')
        const field = itemCard(page, cooked).locator('input[id$="-quantity"]')
        await field.focus()
        // The focus selects the whole number (UX-15): the caret goes to the
        // end, so the screenshot shows the number as it reads.
        await page.waitForTimeout(50)
        await page.evaluate(
          "(() => { const input = document.activeElement; if (input && 'setSelectionRange' in input) input.setSelectionRange(input.value.length, input.value.length) })()",
        )
        await center(field)
      },
    },

    // --- Added in tanda 4 of M1 (UX-08 to UX-10), at the end so the
    // numbers above do not move. None of them saves anything. ---
    {
      name: 'inicio-buscador-pantalla-completa',
      description:
        'Inicio después de tocar el campo de búsqueda: el buscador en el lugar de la hoja, sin nada escrito, con los alimentos de siempre y la cantidad de la última vez.',
      run: async (page) => {
        await emptyMeal(page)
        await openSearch(page)
      },
    },
    {
      name: 'inicio-corrigiendo',
      description:
        'Inicio después de tocar «Corregir» en el detalle de la comida más reciente de hoy (reemplazando la comida a medio cargar, si había): arriba, en un renglón, «Reemplaza a la de…» con su ⓘ y «Cancelar» (UX-63), y la comida con su fecha y hora y su dosis aplicada (no se guarda).',
      run: async (page) => {
        await todayMeal(page)
        await page
          .getByRole('button', { name: 'Corregir', exact: true })
          .click()
        const replace = page.getByRole('button', {
          name: 'Reemplazar',
          exact: true,
        })
        const correcting = page.getByText(/^Reemplaza a la /)
        await replace.or(correcting).first().waitFor()
        if (await replace.isVisible()) await replace.click()
        await correcting.waitFor()
        await toTop(page)
      },
    },

    // --- Added in M10 (the 24-hour glucose chart, spec §6.10), at the end
    // so the numbers above do not move. The demo user has no sensor: the
    // first two answer the glucose with invented readings, in the browser
    // only (nothing is saved). ---
    {
      name: 'glucosa',
      description:
        'Gráfico de la glucosa de las últimas 24 horas (lecturas inventadas, con un hueco de dos horas sin lecturas): el valor actual arriba, el selector de horas, la franja de 80 a 170, el valor en la franja de color arriba, las guías, el más bajo y el más alto, el punto de ahora y un ícono por cada comida guardada en esas horas.',
      run: async (page) => {
        await fakeGlucose(page)
        await go(page, '/')
        await page
          .getByRole('slider', { name: 'Lecturas de glucosa' })
          .waitFor()
      },
    },
    {
      name: 'glucosa-baja',
      description:
        'Hoy con una baja (62, bajando): la franja en rojo lleno con el número y los íconos en blanco (UX-80).',
      run: async (page) => {
        await fakeGlucose(page, { mgdl: 62, trend: 'falling', minutesAgo: 1 })
        await go(page, '/')
        await page
          .getByRole('slider', { name: 'Lecturas de glucosa' })
          .waitFor()
      },
    },
    {
      name: 'glucosa-alta',
      description:
        'Hoy fuera de la franja (212, subiendo): la franja en miel (UX-80).',
      run: async (page) => {
        await fakeGlucose(page, { mgdl: 212, trend: 'rising', minutesAgo: 1 })
        await go(page, '/')
        await page
          .getByRole('slider', { name: 'Lecturas de glucosa' })
          .waitFor()
      },
    },
    {
      name: 'glucosa-muy-alta',
      description:
        'Hoy muy alta (284, subiendo rápido): la franja en naranja (UX-80).',
      run: async (page) => {
        await fakeGlucose(page, {
          mgdl: 284,
          trend: 'rising_fast',
          minutesAgo: 1,
        })
        await go(page, '/')
        await page
          .getByRole('slider', { name: 'Lecturas de glucosa' })
          .waitFor()
      },
    },
    {
      name: 'glucosa-vieja',
      description:
        'Hoy con la última lectura de hace 22 min: la franja sin color, el número en gris, sin flecha, y «Hace 22 min · puede no ser la actual» (UX-81).',
      run: async (page) => {
        await fakeGlucose(page, { mgdl: 143, trend: 'steady', minutesAgo: 22 })
        await go(page, '/')
        await page
          .getByRole('slider', { name: 'Lecturas de glucosa' })
          .waitFor()
      },
    },
    {
      name: 'glucosa-dia',
      description:
        'Gráfico de la glucosa con el período "Día": las lecturas de hoy desde las 0, con las horas debajo según cuánto va del día.',
      run: async (page) => {
        await fakeGlucose(page)
        await go(page, '/')
        await page.getByRole('button', { name: 'Hoy, desde las 0' }).click()
        await page
          .getByRole('slider', { name: 'Lecturas de glucosa' })
          .waitFor()
      },
    },
    {
      name: 'glucosa-sin-lecturas',
      description:
        'Hoy sin sensor configurado (el usuario de demo no tiene): la franja neutra con «Hoy» y, en el panel, «Todavía no conectaste tu sensor.» (UX-81, UX-84).',
      run: async (page) => {
        await realGlucose(page)
        await go(page, '/')
        await page.getByText('Todavía no conectaste tu sensor.').waitFor()
      },
    },
    // Added in the design batch of revision 2 (UX-29).
    {
      name: 'glucosa-toque',
      description:
        'Gráfico de la glucosa en 6 horas, con el dedo apoyado sobre la línea a un poco más de la mitad: la línea vertical, el punto, el valor arriba como texto y su hora abajo, en lugar de las horas del eje (#116).',
      run: async (page) => {
        await fakeGlucose(page)
        await go(page, '/')
        await page.getByRole('button', { name: '6 horas' }).click()
        const chart = page.getByRole('slider', { name: 'Lecturas de glucosa' })
        await chart.waitFor()
        const box = await chart.boundingBox()
        if (box === null) throw new Error('El gráfico no está a la vista.')
        // Held down: letting go takes the mark away (#114).
        await page.mouse.move(box.x + box.width * 0.6, box.y + box.height / 2)
        await page.mouse.down()
        await page.getByTestId('chart-readout').waitFor()
      },
    },
    // Added in the detail batch of revision 2 (UX-42): the ⓘ opens a
    // bubble over the screen.
    {
      name: 'alimento-tabla-info',
      description:
        'Detalle de un alimento de la tabla con el ⓘ de «De la tabla de alimentos» abierto (UX-42).',
      run: async (page) => {
        await foodDetail(page, need(foods.table, 'copiado de la tabla'))
        await openInfo(page)
      },
    },
    {
      name: 'configuracion-info',
      description: 'Configuración con su primer ⓘ abierto (UX-42).',
      omitted: 'Configuración ya no tiene ⓘ (UX-173).',
      run: async (page) => {
        await go(page, '/settings')
        await page.getByRole('button', { name: 'Cerrar sesión' }).waitFor()
        await openInfo(page)
      },
    },

    // --- Added in tanda 3 of M11 (UX-56 and UX-57), at the end so the
    // numbers above do not move. The most recent meal of today, with its
    // time moved and invented readings, in the browser only (nothing is
    // saved). ---
    {
      name: 'comida-glucosa-reciente',
      description:
        'Detalle de una comida de hace 1 h 40 min (hora cambiada en el navegador) con «Glucosa antes y después»: la línea hasta la última lectura con el punto de ahora, el resto de las 4 horas con la franja y sin línea, «Al comer» y «Más alta», y «Se completa a las…» (lecturas inventadas).',
      run: async (page) => {
        await fakeMealGlucose(page, { minutesAgo: 100 })
        await openMealGlucose(page)
      },
    },
    {
      name: 'comida-glucosa-completa',
      description:
        'Detalle de una comida de hace 6 horas con «Glucosa antes y después» completa: de 1 h antes a 4 h después, la línea continua de esta comida, la marca de otra comida de esas horas (se toca y la abre), una bajada debajo de 70 en rojo y, debajo, «Al comer», «Más alta» y «● Más baja» (lecturas inventadas).',
      run: async (page) => {
        await fakeMealGlucose(page, {
          minutesAgo: 360,
          low: true,
          otherMeal: true,
        })
        await openMealGlucose(page)
      },
    },
    {
      name: 'comida-glucosa-hueco',
      description:
        'Detalle de una comida de hace 6 horas con un hueco de casi una hora sin lecturas: la línea cortada y la punteada fina del hueco, y «Faltan lecturas entre las … y las …» (lecturas inventadas).',
      run: async (page) => {
        await fakeMealGlucose(page, { minutesAgo: 360, gap: [65, 125] })
        await openMealGlucose(page)
      },
    },
    {
      name: 'comida-glucosa-sin-lecturas',
      description:
        'Detalle de una comida de hace 6 horas sin lecturas guardadas (con la glucosa configurada): la tarjeta con su alto y «No hay lecturas guardadas de esta comida.».',
      run: async (page) => {
        await fakeMealGlucose(page, { minutesAgo: 360, none: true })
        await openMealGlucose(page)
      },
    },
    {
      name: 'glucosa-comidas-juntas',
      description:
        'Gráfico de la glucosa de 24 horas con dos comidas a 20 minutos y una aparte (comidas y lecturas inventadas, en el navegador): las dos juntas en una marca con «2», abierta, con el globo de una fila por comida («13:05 · Milanesa, Puré ›»); la otra, con sus cubiertos (UX-57).',
      run: async (page) => {
        await fakeGlucose(page)
        await fakeDayMeals(page)
        await go(page, '/')
        await page
          .getByRole('slider', { name: 'Lecturas de glucosa' })
          .waitFor()
        await page
          .getByRole('button', { name: /^Comida de las .* y comida de las / })
          .click()
        await page.locator('[popover]:popover-open').waitFor()
      },
    },

    // --- Added with the fixes of the verification of batch 4 of M11. ---
    {
      name: 'hoy-guardada-glucosa',
      description:
        'Hoy después de guardar una comida con la glucosa (se guarda de verdad; lecturas inventadas): el aviso flotando sobre la barra de pestañas (UX-82).',
      run: async (page) => {
        await fakeGlucose(page)
        await buildMeal(page)
        await saveButton(page).click()
        const saved = page.getByText('Guardado', { exact: true })
        await saved.waitFor({ timeout: 30_000 })
        await page
          .getByRole('slider', { name: 'Lecturas de glucosa' })
          .waitFor()
        await toTop(page)
      },
    },

    // --- Added in batch 3 of M19 (UX-162, UX-163, UX-165), at the end so
    // the numbers above do not move. Nothing is saved: the browser answers
    // each change with the saved row plus the change. ---
    {
      name: 'configuracion-grafico',
      description:
        'Configuración, grupo «Gráfico», después de elegir «Día» en «Período predeterminado» y apagar «Mostrar máximo y mínimo»: «Día» en el renglón, el interruptor apagado y «✓ Guardado» junto al título (se va a los 2 segundos; no se guarda nada).',
      run: async (page) => {
        await fakeSettingsSave(page)
        await go(page, '/settings')
        await page
          .getByRole('combobox', { name: 'Período predeterminado' })
          .selectOption('day')
        const toggle = page.getByRole('switch', {
          name: 'Mostrar máximo y mínimo',
        })
        await toggle.click()
        await page
          .getByRole('switch', {
            name: 'Mostrar máximo y mínimo',
            checked: false,
          })
          .waitFor()
        await center(page.getByRole('heading', { name: 'Gráfico' }))
      },
    },

    // --- Added in batch 3 of M19, part 3 (UX-164). Nothing is saved. ---
    {
      name: 'configuracion-rango',
      description:
        'Configuración con la hoja «Rango objetivo» abierta (UX-176): el gráfico de ejemplo de 120 px sin horas, «Mínimo» y «Máximo» con los números del usuario, la nota y «Guardar».',
      run: async (page) => {
        await go(page, '/settings')
        await page.getByRole('button', { name: /^Rango objetivo/ }).click()
        await page
          .getByRole('dialog', { name: 'Rango objetivo' })
          .getByRole('img', { name: /^Ejemplo/ })
          .waitFor()
      },
    },
    {
      name: 'configuracion-rango-error',
      description:
        'La hoja «Rango objetivo» (UX-176) con el mínimo en 60, debajo de 70, después de salir del campo: el error debajo del renglón y el gráfico de ejemplo como estaba (no se guarda nada).',
      run: async (page) => {
        await go(page, '/settings')
        await page.getByRole('button', { name: /^Rango objetivo/ }).click()
        const sheet = page.getByRole('dialog', { name: 'Rango objetivo' })
        const low = sheet.getByLabel('Mínimo')
        await clearField(low)
        await low.pressSequentially('60')
        await low.blur()
        await sheet.getByText(/^No puede ser menor que 70/).waitFor()
      },
    },

    // --- Added in batch 3 of M19, part 4 (UX-160). Nothing is saved. ---
    {
      name: 'configuracion-insulinas',
      description:
        'La hoja «Otra insulina» (UX-177), abierta desde «Otra…» de «Insulina rápida»: «‹ Insulina rápida», «Nombre» con un nombre escrito y «Hasta 24 letras.» (sin tocar «Guardar»: no se guarda nada).',
      run: async (page) => {
        await go(page, '/settings')
        await page.getByRole('button', { name: /^Rápida/ }).click()
        await page
          .getByRole('dialog', { name: 'Insulina rápida' })
          .getByRole('radio', { name: /^Otra/ })
          .click()
        const sheet = page.getByRole('dialog', { name: 'Otra insulina' })
        const name = sheet.getByLabel('Nombre', { exact: true })
        await clearField(name)
        await name.pressSequentially('Mi pluma')
      },
    },

    // --- Added in batch 4 of M19 (verification, revision 8 §8). Nothing is
    // saved. ---
    {
      name: 'configuracion-insulinas-lista',
      description:
        'La hoja «Insulina rápida» recién abierta (UX-177): el título fijo, «Ninguna», las marcas con su nombre genérico debajo, «Otra… ›» y la tilde a la derecha de la elegida.',
      run: async (page) => {
        await go(page, '/settings')
        await page.getByRole('button', { name: /^Rápida/ }).click()
        await page
          .getByRole('dialog', { name: 'Insulina rápida' })
          .getByRole('radio', { name: 'Ninguna' })
          .waitFor()
      },
    },
    {
      name: 'configuracion-alerta-dosis',
      description:
        'La hoja «Alerta de dosis» recién abierta (UX-175): «Avisar con más de» y el campo con «unidades», enfocado, la nota y «Guardar».',
      run: async (page) => {
        await putDoseAlertBack()
        await go(page, '/settings')
        await page.getByRole('button', { name: /^Alerta de dosis/ }).click()
        await page.locator('#settings-max_dose_warning_units:focus').waitFor()
      },
    },
    {
      name: 'configuracion-alerta-alimento',
      description:
        'La hoja «Alerta por alimento» recién abierta (UX-175): «Avisar con más de» y el campo angosto con «g», enfocado, la nota y «Guardar».',
      run: async (page) => {
        await go(page, '/settings')
        await page.getByRole('button', { name: /^Alerta por alimento/ }).click()
        await page.locator('#settings-max_item_grams_warning:focus').waitFor()
      },
    },
    {
      name: 'configuracion-ratio-error',
      description:
        'La hoja «Ratio» con el campo vacío, después de salir de él: el error dentro de la tarjeta, debajo del campo, como en las hojas del rango (no se guarda nada).',
      run: async (page) => {
        await go(page, '/settings')
        await page.getByRole('button', { name: /^Ratio/ }).click()
        const field = page.locator('#settings-carb_ratio_g_per_unit')
        await field.waitFor()
        await clearField(field)
        await field.blur()
        await page
          .getByRole('dialog', { name: 'Ratio' })
          .locator('#settings-carb_ratio_g_per_unit-error')
          .waitFor()
      },
    },

    // --- Added in batch 3 of M22 (revision 6, UX-138 to UX-141): the
    // workouts on the glucose charts, invented in the browser (nothing
    // reaches the base), with the real meals of the demo user. ---
    {
      name: 'glucosa-ejercicio',
      description:
        'Gráfico de la glucosa en 6 horas con un entrenamiento inventado («Running» de HealthKit, 42 min, hace 3 h 30 min): el fondo violeta detrás de la línea y la cinta debajo del eje, tocada, con el globo «Correr», de qué hora a qué hora, cuánto duró y «380 calorías · 5,2 km» (UX-138, UX-139).',
      run: async (page) => {
        await fakeGlucose(page)
        await fakeWorkouts(page, [RUN_WORKOUT])
        await chartWithWorkouts(page, '6 horas')
        await page
          .getByRole('button', { name: /^Correr, .*Ver detalle\.$/ })
          .click()
        await page.locator('[popover]:popover-open').waitFor()
      },
    },
    {
      name: 'glucosa-ejercicio-24h',
      description:
        'Gráfico de la glucosa de 24 horas con tres entrenamientos inventados: «Walking» que empezó antes del período (la cinta arranca en el borde) y, hace unas 3 horas, «Running» y uno de fuerza a 10 minutos, juntos en un solo botón («2 ejercicios»); sin globo abierto (UX-138).',
      run: async (page) => {
        await fakeGlucose(page)
        await fakeWorkouts(page, [
          {
            activityType: 'Walking',
            startedMinutesAgo: 24 * 60 + 40,
            minutes: 80,
          },
          RUN_WORKOUT,
          {
            activityType: 'TraditionalStrengthTraining',
            startedMinutesAgo:
              RUN_WORKOUT.startedMinutesAgo - RUN_WORKOUT.minutes - 10,
            minutes: 30,
            activeKcal: 150,
          },
        ])
        await chartWithWorkouts(page, '24 horas')
        await page
          .getByRole('button', { name: /^2 ejercicios: .*Ver detalle\.$/ })
          .waitFor()
        await toTop(page)
      },
    },
    {
      name: 'glucosa-ejercicio-toque',
      description:
        'Gráfico de la glucosa en 6 horas con el dedo apoyado sobre la línea en el medio del entrenamiento inventado de hace 3 h 30 min: el valor arriba y, abajo, su hora con «· Correr» (UX-140).',
      run: async (page) => {
        await fakeGlucose(page)
        await fakeWorkouts(page, [RUN_WORKOUT])
        await chartWithWorkouts(page, '6 horas')
        const ribbon = await page
          .getByRole('button', { name: /^Correr, .*Ver detalle\.$/ })
          .boundingBox()
        const chart = await page
          .getByRole('slider', { name: 'Lecturas de glucosa' })
          .boundingBox()
        if (ribbon === null || chart === null) {
          throw new Error('El gráfico no está a la vista.')
        }
        // Held down over the middle of the ribbon: letting go takes the
        // mark away (#114).
        await page.mouse.move(
          ribbon.x + ribbon.width / 2,
          chart.y + chart.height / 2,
        )
        await page.mouse.down()
        await page.getByTestId('chart-readout').waitFor()
      },
    },
    {
      name: 'comida-glucosa-ejercicio',
      description:
        'Detalle de una comida de hace 6 horas con «Glucosa antes y después» y una caminata inventada («Walking», 45 min, de 1 h 30 min a 2 h 15 min después de comer): el fondo violeta y la cinta en el gráfico de la comida y, en el resumen, el renglón «Ejercicio: Caminar de … a …» (lecturas inventadas, UX-141).',
      run: async (page) => {
        await fakeMealGlucose(page, { minutesAgo: 360 })
        await fakeWorkouts(page, [
          {
            activityType: 'Walking',
            startedMinutesAgo: 360 - 90,
            minutes: 45,
            activeKcal: 160,
          },
        ])
        await openMealGlucose(page)
      },
    },
  ]
}

/**
 * Answers each save of the settings with the saved row plus the change,
 * without saving it: the row is read with the same request as a GET.
 */
async function fakeSettingsSave(page: Page): Promise<void> {
  await page.route('**/rest/v1/user_settings*', async (route) => {
    const request = route.request()
    if (request.method() !== 'PATCH') {
      await route.fallback()
      return
    }
    const current = await route.fetch({ method: 'GET', postData: '' })
    const row = (await current.json()) as Record<string, unknown>
    const change = request.postDataJSON() as Record<string, unknown>
    await route.fulfill({ response: current, json: { ...row, ...change } })
  })
}

// The meals of the glucose charts (UX-56, UX-57): the requests of the
// detail of a meal and of the marks, answered or changed in the browser.
const MEALS_ROUTE = '**/rest/v1/meals?*'

// The marks read `id, eaten_at, kind, insulin_type, notes,
// applied_dose_units, meal_items(...)` (M17); the other reads of meals ask
// for other columns (the list puts total_carbs_g before applied_dose_units).
const isMarksRequest = (url: URL) =>
  (url.searchParams.get('select') ?? '').startsWith(
    'id,eaten_at,kind,insulin_type,notes,applied_dose_units,meal_items',
  )

// Invented ids of invented meals: tapping their marks finds nothing.
const FAKE_MEAL_IDS = [
  '00000000-0000-4000-8000-00000000f001',
  '00000000-0000-4000-8000-00000000f002',
  '00000000-0000-4000-8000-00000000f003',
]

type FakeMealGlucose = {
  /** How long ago the meal was eaten. */
  minutesAgo: number
  /** A dip under 70 about 3 h 20 min after the meal. */
  low?: boolean
  /** Minutes after the meal without readings. */
  gap?: [number, number]
  /** No readings at all. */
  none?: boolean
  /** Another meal 2 h 30 min after, with its own mark. */
  otherMeal?: boolean
}

// The detail opened next (todayMeal) gets its time moved to `minutesAgo`,
// the marks around it are that meal (and maybe another one), and the
// readings are one every 15 min from 1 hour before up to 4 hours after or
// now, invented. glucose-latest answers the last one.
async function fakeMealGlucose(
  page: Page,
  {
    minutesAgo,
    low = false,
    gap,
    none = false,
    otherMeal = false,
  }: FakeMealGlucose,
): Promise<void> {
  await realGlucose(page)
  await page.unroute(MEALS_ROUTE)
  const eaten = Date.now() - minutesAgo * 60_000
  const eatenAt = new Date(eaten).toISOString()
  let names: { position: number; food_name: string }[] = []
  let mealId: string | null = null

  await page.route(MEALS_ROUTE, async (route) => {
    const url = new URL(route.request().url())
    if (url.searchParams.has('id')) {
      // The detail: the real meal, eaten `minutesAgo` ago. maybeSingle()
      // asks for an array in a GET and picks the row in the client.
      const response = await route.fetch()
      const body: unknown = await response.json()
      const row: unknown = Array.isArray(body) ? body[0] : body
      if (typeof row === 'object' && row !== null && 'id' in row) {
        const meal = row as {
          id: string
          eaten_at: string
          meal_items: { position: number; food_name: string }[]
        }
        meal.eaten_at = eatenAt
        mealId = meal.id
        names = meal.meal_items.map(({ position, food_name }) => ({
          position,
          food_name,
        }))
      }
      await route.fulfill({ response, json: body })
      return
    }
    if (isMarksRequest(url) && mealId !== null) {
      const marks = [
        { kind: 'counted', id: mealId, eaten_at: eatenAt, meal_items: names },
      ]
      if (otherMeal) {
        marks.push({
          kind: 'counted',
          id: FAKE_MEAL_IDS[0] ?? '',
          eaten_at: new Date(eaten + 150 * 60_000).toISOString(),
          meal_items: [{ position: 0, food_name: 'Yogur con granola' }],
        })
      }
      await route.fulfill({ json: marks })
      return
    }
    await route.fallback()
  })

  const readings: { measured_at: string; mgdl: number }[] = []
  const last = Math.min(240, minutesAgo - 3)
  for (let minute = -60; !none && minute <= last; minute += 15) {
    if (gap !== undefined && minute > gap[0] && minute < gap[1]) continue
    const rise = 85 * Math.exp(-(((minute - 70) / 45) ** 2))
    const dip = low ? 55 * Math.exp(-(((minute - 200) / 18) ** 2)) : 0
    readings.push({
      measured_at: new Date(eaten + minute * 60_000).toISOString(),
      mgdl: Math.round(108 + rise - dip + 4 * Math.sin(minute / 11)),
    })
  }
  const latest = readings.at(-1)
  await page.route(LATEST_GLUCOSE_ROUTE, (route) =>
    route.fulfill({
      json: {
        ok: true,
        reading:
          latest === undefined
            ? null
            : {
                mgdl: latest.mgdl,
                trend: 'steady',
                measured_at: latest.measured_at,
              },
      },
    }),
  )
  await page.route(SAVED_GLUCOSE_ROUTE, (route) =>
    route.fulfill({ json: readings }),
  )
}

// The marks of the 24-hour chart: two meals 20 minutes apart about 14
// hours ago (one mark with "2") and one about 4 hours ago.
async function fakeDayMeals(page: Page): Promise<void> {
  await page.unroute(MEALS_ROUTE)
  const at = (minutesAgo: number) =>
    new Date(Date.now() - minutesAgo * 60_000).toISOString()
  const meals = [
    {
      kind: 'counted',
      id: FAKE_MEAL_IDS[0] ?? '',
      eaten_at: at(14 * 60),
      meal_items: [
        { position: 0, food_name: 'Milanesa' },
        { position: 1, food_name: 'Puré' },
      ],
    },
    {
      kind: 'counted',
      id: FAKE_MEAL_IDS[1] ?? '',
      eaten_at: at(14 * 60 - 20),
      meal_items: [{ position: 0, food_name: 'Flan' }],
    },
    {
      kind: 'counted',
      id: FAKE_MEAL_IDS[2] ?? '',
      eaten_at: at(4 * 60),
      meal_items: [{ position: 0, food_name: 'Yogur con granola' }],
    },
  ]
  await page.route(MEALS_ROUTE, async (route) => {
    if (isMarksRequest(new URL(route.request().url()))) {
      await route.fulfill({ json: meals })
      return
    }
    await route.fallback()
  })
}

// The glucose of the demo user, which has no sensor, answered in the
// browser with invented readings: the last one in glucose-latest and one
// every 15 min of the last 24 hours in glucose_readings, with a gap of two
// hours so the cut line shows. Nothing reaches the base.
const LATEST_GLUCOSE_ROUTE = '**/functions/v1/glucose-latest'
const SAVED_GLUCOSE_ROUTE = '**/rest/v1/glucose_readings*'

// Opens the first ⓘ of the screen and waits for its bubble.
async function openInfo(page: Page): Promise<void> {
  const button = page.getByRole('button', { name: 'Más información' }).first()
  await button.click()
  await page.locator('[popover]:popover-open').waitFor()
}

async function realGlucose(page: Page): Promise<void> {
  await page.unroute(LATEST_GLUCOSE_ROUTE)
  await page.unroute(SAVED_GLUCOSE_ROUTE)
  await page.unroute(WORKOUTS_ROUTE)
}

// The workouts of the charts (M22, UX-138 to UX-141), answered in the
// browser with invented ones, with the type in English as HealthKit sends
// it, so the translation shows. Each read (the day of Hoy and the window
// of a meal) gets the ones its filters ask for (`ended_at` after,
// `started_at` before), oldest first, as the base would. Nothing reaches
// the base.
const WORKOUTS_ROUTE = '**/rest/v1/workouts*'

type FakeWorkout = {
  activityType: string
  /** How long ago it started. */
  startedMinutesAgo: number
  minutes: number
  activeKcal?: number
  details?: Record<string, string | number>
}

async function fakeWorkouts(
  page: Page,
  workouts: readonly FakeWorkout[],
): Promise<void> {
  await page.unroute(WORKOUTS_ROUTE)
  const now = Date.now()
  const rows = workouts
    .map((workout, index) => {
      const started = now - workout.startedMinutesAgo * 60_000
      return {
        external_id: `fake-workout-${index}`,
        activity_type: workout.activityType,
        started_at: new Date(started).toISOString(),
        ended_at: new Date(started + workout.minutes * 60_000).toISOString(),
        active_kcal: workout.activeKcal ?? null,
        details: workout.details ?? {},
      }
    })
    .sort((a, b) => Date.parse(a.started_at) - Date.parse(b.started_at))
  // A filter like `ended_at=gt.2026-…` as a time; null without it.
  const bound = (url: URL, column: string, operator: string) => {
    const value = url.searchParams.get(column)
    if (value === null || !value.startsWith(`${operator}.`)) return null
    return Date.parse(value.slice(operator.length + 1))
  }
  await page.route(WORKOUTS_ROUTE, async (route) => {
    const url = new URL(route.request().url())
    const endedAfter = bound(url, 'ended_at', 'gt')
    const startedBefore = bound(url, 'started_at', 'lt')
    await route.fulfill({
      json: rows.filter(
        (row) =>
          (endedAfter === null || Date.parse(row.ended_at) > endedAfter) &&
          (startedBefore === null ||
            Date.parse(row.started_at) < startedBefore),
      ),
    })
  })
}

// A run of 42 minutes 3 h 30 min ago (in 6 hours), out of the gap of
// fakeGlucose (8 to 10 hours ago).
const RUN_WORKOUT = {
  activityType: 'Running',
  startedMinutesAgo: 210,
  minutes: 42,
  activeKcal: 380,
  details: { totalDistance: '5.2 km' },
} satisfies FakeWorkout

// A run that ended a few minutes ago, for the "Llegó." of Ejercicio.
const JUST_DONE_WORKOUT = {
  activityType: 'Running',
  startedMinutesAgo: 50,
  minutes: 42,
  activeKcal: 380,
} satisfies FakeWorkout

// The key of the exercise shortcut (UX-154, UX-156), invented in the
// browser: the demo user has none, and creating one would write to the
// base. Only the read is answered.
const WORKOUT_KEY_ROUTE = '**/rest/v1/workout_keys*'

async function fakeWorkoutKey(page: Page): Promise<void> {
  await page.route(WORKOUT_KEY_ROUTE, (route) =>
    route.fulfill({
      json: [{ key: '3f2a9c4e-7b1d-4e8a-9c6f-1d2e3b4a5c6d' }],
    }),
  )
}

/** The last reading of fakeGlucose, when a state needs a given level. */
type FakeLatest = {
  mgdl: number
  trend: 'falling_fast' | 'falling' | 'steady' | 'rising' | 'rising_fast'
  minutesAgo: number
}

async function fakeGlucose(page: Page, latest?: FakeLatest): Promise<void> {
  await realGlucose(page)
  const end = Date.now() - (latest?.minutesAgo ?? 3) * 60_000
  const readings: { measured_at: string; mgdl: number }[] = []
  for (let i = 95; i >= 0; i--) {
    // The gap: from 8 to 10 hours ago.
    if (i >= 32 && i < 40) continue
    const time = end - i * 15 * 60_000
    const mgdl = Math.round(135 + 55 * Math.sin(i / 7) + 25 * Math.sin(i / 2.3))
    readings.push({ measured_at: new Date(time).toISOString(), mgdl })
  }
  const newest = readings.at(-1)
  if (latest !== undefined && newest !== undefined) newest.mgdl = latest.mgdl
  const last = readings.at(-1)
  await page.route(LATEST_GLUCOSE_ROUTE, (route) =>
    route.fulfill({
      json: {
        ok: true,
        reading:
          last === undefined
            ? null
            : {
                mgdl: last.mgdl,
                trend: latest?.trend ?? 'steady',
                measured_at: last.measured_at,
              },
      },
    }),
  )
  await page.route(SAVED_GLUCOSE_ROUTE, (route) =>
    route.fulfill({ json: readings }),
  )
}

async function signInThroughUi(page: Page, baseUrl: string) {
  await page.goto(`${baseUrl}/login`)
  await page.getByLabel('Email').fill(demoEmail)
  await page.getByLabel('Contraseña').fill(demoPassword)
  await page.getByRole('button', { name: 'Entrar' }).click()
  // Hoy, the glucose chart (#139).
  await page.waitForURL(`${baseUrl}/`)
}

async function startVite(): Promise<ViteDevServer> {
  const server = await createServer({
    root: ROOT,
    configFile: path.join(ROOT, 'vite.config.ts'),
    logLevel: 'warn',
    clearScreen: false,
    server: { host: '127.0.0.1', port: PORT, strictPort: true },
  })
  try {
    await server.listen()
  } catch (error) {
    await server.close()
    throw error
  }
  return server
}

// --- Main -------------------------------------------------------------------------

let server: ViteDevServer | null = null
let browser: Browser | null = null
// Set by --sin-alerta when it clears the dose alert (in a closure: the cast
// keeps TypeScript from narrowing it to null).
let restoreDoseAlert = null as (() => Promise<void>) | null
let prodRequests = 0

try {
  await mkdir(outDir, { recursive: true })

  // Demo data, signed in as the demo user.
  const supabase = demoClient()
  const signIn = await supabase.auth.signInWithPassword({
    email: demoEmail,
    password: demoPassword,
  })
  if (signIn.error || !signIn.data.user) {
    throw new Error(
      `No se pudo iniciar sesión como usuario de demo: ${signIn.error?.message ?? 'sin usuario'}`,
    )
  }
  const userId = signIn.data.user.id
  await ensureUsageNoticeAccepted(supabase, userId)
  const loadedFoods = await ensureFoods(supabase)
  const foods = demoFoods(await activeFoods(supabase))
  const settings = await ensureDoseAlert(supabase, userId)
  const added = await ensureMeals(supabase, settings, foods)
  const otherKinds = await ensureOtherKinds(supabase)
  if (otherKinds > 0) {
    console.log(`Datos de demo: ${otherKinds} registros sin conteo agregados.`)
  }
  console.log(
    `Datos de demo: ${loadedFoods > 0 ? `${loadedFoods} alimentos cargados` : 'los alimentos ya estaban'}; ${added.meals > 0 ? `${added.meals} comidas agregadas en ${added.days} días` : 'las comidas ya estaban'}.`,
  )

  const clearDoseAlert = async () => {
    if (restoreDoseAlert !== null) return
    const previous = settings.max_dose_warning_units
    await setDoseAlert(supabase, userId, null)
    restoreDoseAlert = async () => {
      await setDoseAlert(supabase, userId, previous)
    }
  }
  const putDoseAlertBack = async () => {
    if (restoreDoseAlert === null) return
    await restoreDoseAlert()
    restoreDoseAlert = null
  }

  // The app: the Vite dev server, or the URL given.
  if (remoteUrl === null) {
    server = await startVite()
  }
  const baseUrl = remoteUrl ?? `http://127.0.0.1:${PORT}`
  index.baseUrl = baseUrl

  const launched = await webkit.launch()
  browser = launched
  const contextOptions = {
    ...device,
    locale: 'es-AR',
    timezoneId: TIME_ZONE,
    // --oscuro: the dark mode of the iPhone (UX-21).
    colorScheme: args.oscuro ? ('dark' as const) : ('light' as const),
  }
  // Nothing in the browser may reach prod (for example, a --url whose app
  // uses the prod project).
  const newContext = async (): Promise<BrowserContext> => {
    const context = await launched.newContext(contextOptions)
    context.setDefaultTimeout(15_000)
    context.setDefaultNavigationTimeout(60_000)
    await context.route(
      (url) => url.hostname.includes(PROD_REF),
      async (route) => {
        prodRequests += 1
        await route.abort()
      },
    )
    return context
  }
  const anonymousPage = await (await newContext()).newPage()
  const userPage = await (await newContext()).newPage()

  // The first load compiles the app: done once before the screenshots.
  await anonymousPage
    .goto(`${baseUrl}/login`, { waitUntil: 'networkidle' })
    .catch(() => {})

  let blocked: string | null = null
  try {
    await signInThroughUi(userPage, baseUrl)
  } catch (error) {
    blocked = `No se pudo iniciar sesión en la app: ${clean(error)}`
  }
  if (prodRequests > 0) {
    blocked =
      'La app pidió datos al proyecto de prod (bloqueado): no se captura.'
  }

  const states = buildStates(
    baseUrl,
    foods,
    settings,
    clearDoseAlert,
    putDoseAlertBack,
  )
  // --solo: only the named states (without their number). The others are
  // listed as omitted, so the numbers do not move. A state that needs one
  // before it may fail alone: then run without --solo.
  const only =
    args.solo === undefined
      ? null
      : new Set(args.solo.split(',').map((name) => name.trim()))
  if (only !== null) {
    const unknown = [...only].filter(
      (name) => !states.some((state) => state.name === name),
    )
    if (unknown.length > 0) {
      fail(`--solo: no existe el estado ${unknown.join(', ')}.\n${USAGE}`)
    }
  }
  for (const [position, state] of states.entries()) {
    const base = `${String(position + 1).padStart(2, '0')}-${state.name}`
    if (only !== null && !only.has(state.name)) {
      index.omitted.push({
        state: base,
        description: state.description,
        reason: 'No se pidió con --solo.',
      })
      continue
    }
    if (state.omitted !== undefined) {
      index.omitted.push({
        state: base,
        description: state.description,
        reason: state.omitted,
      })
      continue
    }
    const page = state.anonymous ? anonymousPage : userPage
    try {
      if (blocked !== null && !state.anonymous) throw new Error(blocked)
      await state.run(page)
      const route = new URL(page.url()).pathname
      for (const kind of await shoot(page, base)) {
        index.captures.push({
          file: kind === 'full' ? `${base}-full.png` : `${base}.png`,
          route,
          description:
            kind === 'full'
              ? `${state.description} (Página completa.)`
              : state.description,
          kind,
        })
      }
      console.log(`✓ ${base}`)
    } catch (error) {
      const message = clean(error)
      index.failed.push({
        state: base,
        route:
          page.url() === 'about:blank' ? null : new URL(page.url()).pathname,
        description: state.description,
        error: message,
      })
      console.log(`✗ ${base}: ${message.split('\n')[0] ?? ''}`)
    }
  }
  if (prodRequests > 0) {
    index.error = `La app intentó ${prodRequests} pedido(s) al proyecto de prod; se bloquearon.`
  }
} catch (error) {
  index.error = clean(error)
  console.error(index.error)
} finally {
  if (restoreDoseAlert !== null) {
    await restoreDoseAlert().catch((error: unknown) => {
      console.error(
        `No se pudo volver a poner la alerta de dosis: ${clean(error)}`,
      )
    })
  }
  await browser?.close().catch(() => {})
  await server?.close().catch(() => {})
}

await writeFile(
  path.join(outDir, 'index.json'),
  `${JSON.stringify(index, null, 2)}\n`,
).catch((error: unknown) => {
  console.error(`No se pudo escribir index.json: ${clean(error)}`)
})

const failedCount = index.failed.length
console.log(
  `\n${index.captures.length} capturas${failedCount > 0 ? `, ${failedCount} estado(s) fallaron (ver index.json)` : ''}${index.omitted.length > 0 ? `, ${index.omitted.length} omitido(s)` : ''}.`,
)
console.log(`Salida: ${outDir}`)
process.exit(index.error !== null || failedCount > 0 ? 1 : 0)
