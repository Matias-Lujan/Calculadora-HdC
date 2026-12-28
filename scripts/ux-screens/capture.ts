// Screenshots of the app for a design review (improvement M1). Not part of
// the app. It starts the app with Vite (or uses --url) against an invented
// Supabase (fakeSupabase.ts, with the invented data of demoData.ts), which
// answers in the browser every request of the app to Supabase, without
// network, and takes a screenshot of each screen and state with Playwright
// WebKit, emulating an iPhone. The data starts again before each state.
//
// Needs no environment nor .env.local (decisiones #235): it sets
// VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY itself, whatever they
// say. Never runs against prod: a --url of prod stops it before starting,
// and any request to prod is blocked.
//
// Run: node scripts/ux-screens/capture.ts
//        [--device "iPhone 15"] [--url <url>] [--out <folder>] [--sin-alerta] [--oscuro] [--solo <state,state>]
// See README.md in this folder.

import { randomUUID } from 'node:crypto'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { parseArgs, stripVTControlCharacters } from 'node:util'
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
  type MealItemInput,
} from '../../src/domain/dose/index.ts'
import { eatenDay } from '../../src/features/meals/eatenAt.ts'
import type { Tables } from '../../src/lib/database.types.ts'
import {
  DEMO_FOODS,
  DEMO_SETTINGS,
  DEMO_USER,
  DOSE_ALERT_UNITS,
  demoSeed,
  type DemoFood,
} from './demoData.ts'
import { DEMO_LABELS, type DemoLabel } from './demoLabels.ts'
import {
  createFakeSupabase,
  type FakeLabel,
  type FakeState,
  type FakeSupabase,
} from './fakeSupabase.ts'

const PROD_REF = 'zoxlvutjqolwfjcsbtog'
const PROD_APP_HOST = 'calculadora-hdc.vercel.app'
const PORT = 5180
const DEFAULT_DEVICE = 'iPhone 15'
const TIME_ZONE = 'America/Argentina/Buenos_Aires'
const ROOT = path.resolve(import.meta.dirname, '..', '..')
// The key of the meal in progress (src/lib/mealDraftStorage.ts).
const MEAL_DRAFT_KEY = 'meal-draft'
// The invented Supabase: the app always gets this URL and an invented key.
const FAKE_SUPABASE_URL = 'http://localhost:54321'
const FAKE_PUBLISHABLE_KEY = 'sb_publishable_invented-for-screenshots'
// Typed in the login: the invented Supabase accepts any password.
const DEMO_PASSWORD = 'invented-password'

const USAGE =
  'Uso: node scripts/ux-screens/capture.ts [--device "<nombre>"] [--url <url>] [--out <carpeta>] [--sin-alerta] [--oscuro] [--solo <estado,estado>]'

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
    fail('--url apunta a la app de prod. Este script nunca corre contra prod.')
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

// The app always runs against the invented Supabase, whatever the
// environment or .env.local say: Vite gives process.env priority over the
// .env files. Nothing is read from the environment.
process.env.VITE_SUPABASE_URL = FAKE_SUPABASE_URL
process.env.VITE_SUPABASE_PUBLISHABLE_KEY = FAKE_PUBLISHABLE_KEY
const backend = createFakeSupabase({
  origin: FAKE_SUPABASE_URL,
  user: DEMO_USER,
  seed: () => demoSeed(now),
})

/** The message of an error, without colors or long call logs. */
function clean(error: unknown): string {
  const text = stripVTControlCharacters(
    error instanceof Error ? error.message : String(error),
  )
  return text.split('\n').slice(0, 6).join('\n').trim()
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
    'Los datos son inventados (scripts/ux-screens/demoData.ts): el script responde en el navegador todos los pedidos a Supabase, sin red.',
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

function firstWord(text: string): string {
  return text.split(/\s+/)[0] ?? text
}

/** A food of the demo tables without a copy among the demo foods: «Pera». */
const UNSAVED_FOOD_PATH = '/foods/table/usda_fdc/169118'

// Each state starts from the seed (backend.reset() before its run): what a
// state needs beyond it, it loads in backend.state before opening its
// screen.
function buildStates(baseUrl: string, backend: FakeSupabase): State[] {
  const foods = DEMO_FOODS
  const settings = DEMO_SETTINGS

  // The search over the whole screen, inside the sheet of the meal (also a
  // dialog).
  const searchDialog = (page: Page) =>
    page.getByRole('dialog', { name: 'Agregar alimento' })

  const go = async (page: Page, route: string) => {
    await page.goto(`${baseUrl}${route}`)
  }

  // The sheet of the meal over Hoy (`/meal`, M17) with an empty meal: the meal in progress lives
  // in sessionStorage (spec §6.6), so it is removed and the page reloaded.
  // The search left open by a state before lives in the history entry of
  // /meal, which WebKit keeps when going to the same URL: it goes too.
  const emptyMeal = async (page: Page) => {
    await go(page, '/meal')
    await page.evaluate(
      `sessionStorage.removeItem('${MEAL_DRAFT_KEY}'); history.replaceState(null, '')`,
    )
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

  const itemCard = (page: Page, food: DemoFood) =>
    page
      .locator('li')
      .filter({ has: page.getByText(food.name, { exact: true }) })
      .first()

  // Picks a food in the search of Inicio and types its quantity, as a user.
  const addItem = async (page: Page, food: DemoFood, quantity: string) => {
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

  // Changes the only item weighed cooked to raw, from its unit (UX-255).
  const chooseRaw = async (page: Page) => {
    await page
      .getByRole('button', { name: 'Cantidad en gramos cocidos. Cambiar' })
      .click()
    await page.getByRole('button', { name: 'Crudo', exact: true }).click()
    await page.locator('[popover]:popover-open').waitFor({ state: 'detached' })
  }

  // A meal of three items: one in units, one cooked and one of the table.
  const buildMeal = async (page: Page, cookedGrams = '250') => {
    await emptyMeal(page)
    await addItem(page, foods.units, '1')
    await addItem(page, foods.cooked, cookedGrams)
    await addItem(page, foods.table, '120')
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

  const foodDetail = async (page: Page, food: DemoFood) => {
    await go(page, `/foods/${food.id}`)
    await page.getByRole('link', { name: 'Editar' }).waitFor()
  }

  // The screen of a day of the history (UX-190), opened from the list. The
  // days by position: 0 is today, 1 yesterday (the demo data has records on
  // both). Its rows are the only links to /history/<id> on that screen.
  const openDay = async (page: Page, day: number) => {
    await go(page, '/history')
    await page.locator('a[href^="/history/day/"]').nth(day).click()
    await page.waitForURL(/\/history\/day\//)
    await page.locator('a[href^="/history/"]').first().waitFor()
  }

  // The most recent meal of today, opened from its day in the history.
  const todayMeal = async (page: Page) => {
    await openDay(page, 0)
    await page.locator('a[href^="/history/"]').first().click()
    // The title is the date (UX-66); its name for VoiceOver starts with "Comida".
    await page
      .getByRole('heading', { level: 1, name: /^Comida de hoy, / })
      .waitFor()
  }

  // The meal of fakeMealGlucose, by its id: with its time moved, it may no
  // longer be the first of today (or be of yesterday). "Glucosa antes y
  // después" on top.
  const openMealGlucose = async (page: Page, id: string) => {
    await go(page, `/history/${id}`)
    const title = page.getByRole('heading', {
      name: 'Glucosa antes y después',
    })
    await title.waitFor()
    await settle(page)
    await title.evaluate((element) =>
      element.scrollIntoView({ block: 'start' }),
    )
  }

  // Hoy with the meals of the invented data and the workouts of
  // fakeWorkouts, on the period asked for, once a ribbon is there.
  const chartWithWorkouts = async (page: Page, period: string) => {
    await go(page, '/')
    await page.getByRole('button', { name: period }).click()
    await page.getByRole('slider', { name: 'Lecturas de glucosa' }).waitFor()
    await page
      .getByRole('button', { name: /Ver detalle\.$/ })
      .first()
      .waitFor()
  }

  // The picture of a label as a JPEG, drawn once in a page of its own: the
  // app gets a photo, as from the camera.
  const labelJpegs = new Map<DemoLabel, Buffer>()
  const labelJpeg = async (page: Page, label: DemoLabel): Promise<Buffer> => {
    const drawn = labelJpegs.get(label)
    if (drawn !== undefined) return drawn
    const canvas = await page.context().newPage()
    try {
      await canvas.setViewportSize({ width: 1200, height: 1600 })
      await canvas.setContent(
        `<meta name="viewport" content="width=1200"><style>body{margin:0}svg{display:block}</style>${label.photo}`,
      )
      const jpeg = await canvas
        .locator('svg')
        .screenshot({ type: 'jpeg', quality: 90, scale: 'css' })
      labelJpegs.set(label, jpeg)
      return jpeg
    } finally {
      await canvas.close()
    }
  }

  // The photo of a label (spec §6.1): picked in its own screen, which goes on
  // as if it had been opened from "Con foto". What Storage and the reading
  // answer is of the state, the transcription of the label by default.
  const pickPhoto = async (
    page: Page,
    label: DemoLabel,
    answer: Partial<NonNullable<FakeLabel>> = {},
  ) => {
    backend.state.label = {
      photo: label.photo,
      reading: label.transcription,
      ...answer,
    }
    const photo = await labelJpeg(page, label)
    await go(page, '/foods/label')
    // In development React runs the effects of a new screen twice, and the
    // second run ends the attempt of a photo picked before it.
    await settle(page)
    await page.locator('input[type="file"]').setInputFiles({
      name: 'etiqueta.jpg',
      mimeType: 'image/jpeg',
      buffer: photo,
    })
  }

  // "Revisá los números", with the label read (UX-250).
  const openReview = async (page: Page, label: DemoLabel) => {
    await pickPhoto(page, label)
    await page.getByRole('heading', { name: 'Revisá los números' }).waitFor()
    await toTop(page)
  }

  const continueButton = (page: Page) =>
    page.getByRole('button', { name: 'Continuar', exact: true })

  // The second screen, "Nuevo alimento", with the numbers as they were read.
  const openFoodStep = async (page: Page, label: DemoLabel) => {
    await openReview(page, label)
    await continueButton(page).click()
    await page.getByRole('heading', { name: 'Nuevo alimento' }).waitFor()
    await toTop(page)
  }

  // "¿Se cocina antes de comer?" The radio itself is not seen (segmented).
  const answerCooked = (page: Page, answer: 'Sí' | 'No') =>
    page
      .getByRole('group', { name: '¿Se cocina antes de comer?' })
      .getByRole('radio', { name: answer, exact: true })
      .check({ force: true })

  const breadQuery = firstWord(foods.bread.name).toLowerCase()

  // Cooked grams of a food that, alone, give more than the dose alert with
  // the demo ratio: the meal of buildMeal adds two more foods, so its dose
  // is above the alert. Only to type the quantity; the app calculates.
  const cookedGramsAbove = (food: DemoFood) => {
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
      description: `Inicio con el buscador en el lugar de la hoja, escribiendo «${breadQuery}»: arriba, «Con foto» y «A mano» (UX-259) y, debajo, los resultados en una sola lista, con sus hidratos a la derecha como en Alimentos (UX-256).`,
      run: async (page) => {
        await emptyMeal(page)
        await openSearch(page)
        await page.locator('#meal-food-search').fill(breadQuery)
        await page.getByRole('list', { name: 'Resultados' }).waitFor()
      },
    },
    {
      name: 'inicio-falta-rinde',
      description:
        'Inicio con el buscador en el lugar de la hoja, buscando un alimento que se cocina y no tiene cargado cuánto rinde: se elige como los demás y dice «Solo en crudo» (UX-255).',
      run: async (page) => {
        const food = foods.missingYield
        await emptyMeal(page)
        await openSearch(page)
        await page
          .locator('#meal-food-search')
          .fill(firstWord(food.name).toLowerCase())
        await page.getByText('Solo en crudo').first().waitFor()
      },
    },
    {
      name: 'inicio-items',
      description:
        'Anotar con tres alimentos y sus cantidades (uno en unidades, uno cocido y uno de la tabla), cada uno con sus hidratos, el visor de la dosis arriba (hidratos, «La cuenta da» y el ratio con su flecha, UX-233), «Agregar alimento», «Insulina» y «Guardar» (M18).',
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
        const cooked = foods.cooked
        // The carbs of the item are the button of its calculation.
        await itemCard(page, cooked)
          .getByRole('button', { name: /Ver la cuenta de/ })
          .click()
      },
    },
    {
      name: 'inicio-error-cantidad',
      description:
        'Inicio con «0» en la cantidad de un alimento, después de salir del campo: «Tiene que ser mayor que 0.» y, en el visor, «—» en los dos números y «Se calcula al completar los alimentos.» (un campo vacío no muestra el error hasta tocar «Guardar»).',
      run: async (page) => {
        await buildMeal(page)
        const field = itemCard(page, foods.table).locator(
          'input[id$="-quantity"]',
        )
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
        'Anotar con tres alimentos y 8,5 en «Rápida» (M18): lo que da la cuenta, en el visor de arriba, y «Lenta» vacía.',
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
        'Hoy después de guardar una comida desde la hoja (se guarda en los datos inventados; UX-59, #214): la píldora «✓ Guardado» arriba de la barra de anotar (se va sola a los 2,5 s).',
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
      description: `Alimentos buscando «${breadQuery}»: los mismos resultados que en «Anotar», guardados o no (UX-257).`,
      run: async (page) => {
        await go(page, '/foods')
        await page.locator('#food-search').fill(breadQuery)
        await page.getByRole('list', { name: 'Resultados' }).waitFor()
      },
    },
    {
      name: 'alimentos-sin-resultados',
      description:
        'Alimentos buscando «locro», sin resultados: el mismo texto que en «Anotar» (UX-257).',
      run: async (page) => {
        await go(page, '/foods')
        await page.locator('#food-search').fill('locro')
        await page.getByText('Sin resultados para “locro”.').waitFor()
      },
    },
    {
      name: 'alimento-tabla',
      description:
        'Detalle de un alimento copiado de la tabla de alimentos: «De la tabla de alimentos» con su ⓘ.',
      run: (page) => foodDetail(page, foods.table),
    },
    {
      name: 'alimento-sin-guardar',
      description:
        'Detalle de un alimento de las tablas que todavía no está en Alimentos: sin «Archivar alimento» (UX-257).',
      run: async (page) => {
        await go(page, UNSAVED_FOOD_PATH)
        await page.getByRole('link', { name: 'Editar' }).waitFor()
      },
    },
    {
      name: 'alimento-sin-guardar-editar',
      description:
        'Editar un alimento de las tablas que todavía no está en Alimentos, con los datos puestos (UX-257).',
      run: async (page) => {
        await go(page, `${UNSAVED_FOOD_PATH}/edit`)
        await page
          .getByRole('button', { name: 'Guardar', exact: true })
          .waitFor()
      },
    },
    {
      name: 'alimento-cocido',
      description:
        'Detalle de un alimento que se cocina, con cuánto rinde cargado.',
      run: (page) => foodDetail(page, foods.cooked),
    },
    {
      name: 'alimento-unidad',
      description: 'Detalle de un alimento con marca y peso por unidad.',
      run: (page) => foodDetail(page, foods.units),
    },
    {
      name: 'alimento-falta-rinde',
      description:
        'Detalle de un alimento que se cocina sin cuánto rinde: la marca «Falta cuánto rinde».',
      run: (page) => foodDetail(page, foods.missingYield),
    },
    {
      name: 'alimento-archivar',
      description:
        'Detalle de un alimento sin marca y con nota, con la confirmación de «Archivar» abierta (sin confirmar).',
      run: async (page) => {
        await foodDetail(page, foods.bread)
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
        const food = foods.cooked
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
        'Nuevo alimento con foto, sin una foto elegida: lo que queda de la pantalla intermedia, que solo se ve si se abre por URL o se recarga (desde «Con foto» del buscador se abre directo la cámara o la galería, UX-16). Con una foto elegida, los estados `foto-*`.',
      run: async (page) => {
        await go(page, '/foods/label')
        await page.getByText('Sacar o elegir la foto').waitFor()
      },
    },

    // --- Historial (spec §6.7) ---
    {
      name: 'historial',
      description: 'Historial: los días en tarjetas por semana (M25, UX-189).',
      run: async (page) => {
        await go(page, '/history')
        await page.locator('a[href^="/history/day/"]').first().waitFor()
      },
    },
    {
      name: 'historial-dia',
      description:
        'La pantalla de un día del historial (ayer, con los tres tipos de registro; M25, UX-190).',
      run: async (page) => {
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
        'Detalle de un registro de solo insulina rápida (de ayer, M17): «Insulina» con su renglón, la glucosa y «Borrar»; arriba, «Editar».',
      run: async (page) => {
        // Right after the time: a meal with its rapid says it at the end.
        await openDay(page, 1)
        await page
          .getByRole('link', { name: /^\d\d:\d\d\. Insulina rápida, / })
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
        'Detalle de una comida sin conteo (de ayer, M17): el visor con «Sin conteo» y la rápida de antes de M18, sin renglón de abajo, la descripción en dos renglones y la glucosa.',
      run: async (page) => {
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
        'Detalle de una comida con la confirmación de «Borrar» abierta (sin confirmar): borra todo lo anotado a esa hora (UX-188).',
      run: async (page) => {
        await todayMeal(page)
        await page.getByRole('button', { name: 'Borrar', exact: true }).click()
        await center(page.getByText(/^¿Borrar l/))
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
        fakeWorkoutKey(backend.state)
        fakeWorkouts(backend.state, [RUN_WORKOUT])
        await go(page, '/settings/exercise')
        await page.getByText('Último entrenamiento recibido').waitFor()
        await page.getByRole('button', { name: 'Copiar' }).waitFor()
      },
    },
    {
      name: 'ejercicio-llego',
      description:
        'Ejercicio abierto sin entrenamientos, con una clave inventada; después llega uno inventado («Running», recién terminado) y, al volver a la app, el paso 4 muestra el aviso verde «Llegó.» (UX-155).',
      run: async (page) => {
        fakeWorkoutKey(backend.state)
        fakeWorkouts(backend.state, [])
        await go(page, '/settings/exercise')
        await page.getByText('Si entrenaste en las últimas 24 horas').waitFor()
        // As if the shortcut sent one while the user was in Atajos: the
        // next read finds it, and going back to the app reads again.
        fakeWorkouts(backend.state, [JUST_DONE_WORKOUT])
        // react-query listens on window, where the browser's bubbles up to.
        await page.evaluate(
          "window.dispatchEvent(new Event('visibilitychange'))",
        )
        await center(page.getByText('Llegó.'))
      },
    },

    // --- Without the dose alert (--sin-alerta), last so numbers do not move ---
    {
      name: 'inicio-sin-alerta',
      description:
        'Inicio vacío sin la alerta de dosis máxima configurada: el aviso ámbar con «Ir a Configuración».',
      omitted: args['sin-alerta'] ? undefined : 'Se captura con --sin-alerta.',
      run: async (page) => {
        for (const row of backend.state.db.user_settings)
          row.max_dose_warning_units = null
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
        for (const row of backend.state.db.user_settings)
          row.max_dose_warning_units = null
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
        'Inicio con una comida cuya dosis calculada supera la alerta de dosis máxima y una dosis por encima de la alerta escrita en «Rápida»: «Más que tu alerta de … unidades.» dos veces, en el visor (la cuenta, UX-244) y debajo de «Rápida» (sin tocar «Guardar»).',
      run: async (page) => {
        await buildMeal(page, String(cookedGramsAbove(foods.cooked)))
        // Each warning next to its number: the calculation's in the
        // display, and the one of a dose above the alert typed in
        // "Rápida" under it (the last one).
        const alert = settings.max_dose_warning_units ?? DOSE_ALERT_UNITS
        const dose = page.locator('#entry-rapid-units')
        // The focus selects the whole field a moment later (UX-15): typing
        // before that would replace the first digit.
        await dose.focus()
        await page.waitForTimeout(50)
        await dose.pressSequentially(String(alert + 5))
        await dose.blur()
        const warning = page
          .getByText(/Más que tu alerta de [\d.,]+\sunidad/)
          .last()
        await warning.waitFor()
        await center(warning)
      },
    },
    {
      name: 'alimento-rinde-raro',
      description:
        'Editar un alimento que se cocina con un rinde fuera de lo habitual (100 g crudo, 600 g cocido) y tocar «Guardar»: el recuadro en lugar de «Guardar», con «Revisar» (principal) y «Guardar igual», sin confirmar (no se guarda nada).',
      run: async (page) => {
        const food = foods.cooked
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
        const table = foods.table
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
        const field = itemCard(page, foods.table).locator(
          'input[id$="-quantity"]',
        )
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
        const cooked = foods.cooked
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
      // Until M24 this was «inicio-corrigiendo» (correcting in «Anotar»).
      name: 'detalle-editar',
      description:
        'La hoja «Editar» encima del detalle de la comida más reciente de hoy (UX-182, UX-183): «Cancelar» arriba a la izquierda, el título «Editar» con el día y la hora, la comida y su insulina juntas y «Guardar» (no se guarda).',
      run: async (page) => {
        await todayMeal(page)
        await page
          .getByRole('button', { name: 'Editar comida', exact: true })
          .click()
        await page
          .getByRole('button', { name: 'Cancelar', exact: true })
          .waitFor()
      },
    },

    // --- Added in M10 (the 24-hour glucose chart, spec §6.10), at the end
    // so the numbers above do not move. The invented data has no sensor:
    // the states that show the glucose load invented readings and a sensor
    // (fakeGlucose). ---
    {
      name: 'glucosa',
      description:
        'Gráfico de la glucosa de las últimas 24 horas (lecturas inventadas, con un hueco de dos horas sin lecturas): el valor actual arriba, el selector de horas, la franja de 80 a 170, el valor en la franja de color arriba, las guías, el más bajo y el más alto, el punto de ahora y un ícono por cada comida guardada en esas horas.',
      run: async (page) => {
        fakeGlucose(backend.state)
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
        fakeGlucose(backend.state, {
          mgdl: 62,
          trend: 'falling',
          minutesAgo: 1,
        })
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
        fakeGlucose(backend.state, {
          mgdl: 212,
          trend: 'rising',
          minutesAgo: 1,
        })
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
        fakeGlucose(backend.state, {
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
        fakeGlucose(backend.state, {
          mgdl: 143,
          trend: 'steady',
          minutesAgo: 22,
        })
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
        fakeGlucose(backend.state)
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
        'Hoy sin sensor configurado: el título «Hoy», la lista de lo anotado hoy y, al final, «Sensor de glucosa · No conectado» (UX-238).',
      run: async (page) => {
        await go(page, '/')
        await page.getByText('No conectado').waitFor()
      },
    },
    // Added in the design batch of revision 2 (UX-29).
    {
      name: 'glucosa-toque',
      description:
        'Gráfico de la glucosa en 6 horas, con el dedo apoyado sobre la línea a un poco más de la mitad: la línea vertical, el punto, el valor arriba como texto y su hora abajo, en lugar de las horas del eje (#116).',
      run: async (page) => {
        fakeGlucose(backend.state)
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
        await foodDetail(page, foods.table)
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
    // time moved and invented readings (fakeMealGlucose). ---
    {
      name: 'comida-glucosa-reciente',
      description:
        'Detalle de una comida de hace 1 h 40 min (hora cambiada en los datos inventados) con «Glucosa antes y después»: la línea hasta la última lectura con el punto de ahora, el resto de las 4 horas con la franja y sin línea, «Al comer» y «Más alta», y «Se completa a las…» (lecturas inventadas).',
      run: async (page) => {
        const meal = fakeMealGlucose(backend.state, { minutesAgo: 100 })
        await openMealGlucose(page, meal)
      },
    },
    {
      name: 'comida-glucosa-completa',
      description:
        'Detalle de una comida de hace 6 horas con «Glucosa antes y después» completa: de 1 h antes a 4 h después, la línea continua de esta comida, la marca de otra comida de esas horas (se toca y la abre), una bajada debajo de 70 en rojo y, debajo, «Al comer», «Más alta» y «● Más baja» (lecturas inventadas).',
      run: async (page) => {
        const meal = fakeMealGlucose(backend.state, {
          minutesAgo: 360,
          low: true,
          otherMeal: true,
        })
        await openMealGlucose(page, meal)
      },
    },
    {
      name: 'comida-glucosa-hueco',
      description:
        'Detalle de una comida de hace 6 horas con un hueco de casi una hora sin lecturas: la línea cortada y la punteada fina del hueco, y «Faltan lecturas entre las … y las …» (lecturas inventadas).',
      run: async (page) => {
        const meal = fakeMealGlucose(backend.state, {
          minutesAgo: 360,
          gap: [65, 125],
        })
        await openMealGlucose(page, meal)
      },
    },
    {
      name: 'comida-glucosa-sin-lecturas',
      description:
        'Detalle de una comida de hace 6 horas sin lecturas guardadas (con la glucosa configurada): la tarjeta con su alto y «No hay lecturas guardadas de esta comida.».',
      run: async (page) => {
        const meal = fakeMealGlucose(backend.state, {
          minutesAgo: 360,
          none: true,
        })
        await openMealGlucose(page, meal)
      },
    },
    {
      name: 'glucosa-comidas-juntas',
      description:
        'Gráfico de la glucosa de 24 horas con dos comidas a 20 minutos y una aparte (comidas y lecturas inventadas, en el navegador): las dos juntas en una marca con «2», abierta, con el globo de una fila por comida («13:05 · Milanesa, Puré ›»); la otra, con sus cubiertos (UX-57).',
      run: async (page) => {
        fakeGlucose(backend.state)
        fakeDayMeals(backend.state)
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
        'Hoy después de guardar una comida con la glucosa (se guarda en los datos inventados; lecturas inventadas): el aviso flotando sobre la barra de pestañas (UX-82).',
      run: async (page) => {
        fakeGlucose(backend.state)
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
    // the numbers above do not move. Each change is saved in the invented
    // data, which starts again in the next state. ---
    {
      name: 'configuracion-grafico',
      description:
        'Configuración, grupo «Gráfico», después de elegir «Día» en «Período predeterminado» y apagar «Mostrar máximo y mínimo»: «Día» en el renglón, el interruptor apagado y «✓ Guardado» junto al título (se va a los 2 segundos; se guarda en los datos inventados).',
      run: async (page) => {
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
        'La hoja «Otra insulina» (UX-177), abierta desde «Otra…» de «Insulina rápida»: «‹ Atrás», «Nombre» con un nombre escrito y «Hasta 24 letras.» (sin tocar «Guardar»: no se guarda nada).',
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
    // workouts on the glucose charts, invented (fakeWorkouts), with the
    // meals of the invented data. ---
    {
      name: 'glucosa-ejercicio',
      description:
        'Gráfico de la glucosa en 6 horas con un entrenamiento inventado («Running» de HealthKit, 42 min, hace 3 h 30 min): el fondo violeta detrás de la línea y la cinta debajo del eje, tocada, con el globo «Correr», de qué hora a qué hora, cuánto duró y «380 calorías · 5,2 km» (UX-138, UX-139).',
      run: async (page) => {
        fakeGlucose(backend.state)
        fakeWorkouts(backend.state, [RUN_WORKOUT])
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
        fakeGlucose(backend.state)
        fakeWorkouts(backend.state, [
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
        fakeGlucose(backend.state)
        fakeWorkouts(backend.state, [RUN_WORKOUT])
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
        const meal = fakeMealGlucose(backend.state, { minutesAgo: 360 })
        fakeWorkouts(backend.state, [
          {
            activityType: 'Walking',
            startedMinutesAgo: 360 - 90,
            minutes: 45,
            activeKcal: 160,
          },
        ])
        await openMealGlucose(page, meal)
      },
    },

    // --- Added in M14 (the dose display of "Anotar", UX-233, UX-244) ---
    {
      name: 'anotar-visor-foco-rapida',
      description:
        'Anotar con tres alimentos y el foco en «Rápida», con la hoja desplazada hasta ella: el visor de la dosis sigue fijo arriba y «Rápida» queda justo debajo, sin que el visor la tape (UX-233).',
      run: async (page) => {
        await buildMeal(page)
        const dose = page.locator('#entry-rapid-units')
        await dose.focus()
        // Its scroll margin is the height of the display, measured in the
        // page: without it, the display could cover the field.
        const margin: unknown = await page.evaluate(
          "getComputedStyle(document.getElementById('entry-rapid-units')).scrollMarginTop",
        )
        if (margin === '0px') {
          throw new Error('«Rápida» no tiene el margen del visor.')
        }
        // As high as it goes: its scroll margin keeps it under the display.
        await dose.evaluate((element) =>
          element.scrollIntoView({ block: 'start' }),
        )
      },
    },
    {
      name: 'anotar-visor-alerta',
      description:
        'Anotar con una comida cuya cuenta pasa la alerta de dosis máxima (15 unidades en los datos inventados) y «Rápida» vacía: «Más que tu alerta de 15 unidades.» dentro del visor, debajo del ratio (UX-244).',
      run: async (page) => {
        await buildMeal(page, String(cookedGramsAbove(foods.cooked)))
        await page.getByText(/Más que tu alerta de [\d.,]+\sunidad/).waitFor()
        await toTop(page)
      },
    },

    // --- Added in M14, tanda 2 (each food of "Anotar", UX-233, UX-236) ---
    {
      name: 'anotar-unidad-globo',
      description:
        'Anotar con tres alimentos y el globo de la unidad del alimento en unidades abierto: «Unidades» con su tilde y «1 … = … g» debajo, y «Gramos» (UX-233 y UX-236, la unidad pegada al número).',
      run: async (page) => {
        await buildMeal(page)
        await toTop(page)
        await page
          .getByRole('button', { name: 'Cantidad en unidades. Cambiar' })
          .click()
        await page.locator('[popover]:popover-open').waitFor()
      },
    },

    // --- Added in M14, tanda 3 (the insulin, UX-235) ---
    {
      name: 'anotar-lenta-nombre-largo',
      description:
        'Anotar vacía, con una lenta con un nombre de 24 letras: el nombre en dos renglones sin correr el campo (UX-235).',
      run: async (page) => {
        for (const row of backend.state.db.user_settings)
          row.basal_insulin_name = 'Glargina del dispensario'
        await go(page, '/')
        await page.getByRole('button', { name: /^Anotar/ }).click()
        await page.getByRole('heading', { name: 'Anotar' }).waitFor()
      },
    },

    // --- Historial and detail since M18 (M14, session 2; UX-234) ---
    {
      name: 'historial-dia-rapida',
      description:
        'La pantalla de ayer con las comidas guardadas como desde M18: la cena sin dosis adentro y su rápida aparte, a la misma hora (una fila), y el desayuno sin rápida anotada.',
      run: async (page) => {
        separateRapid(backend.state)
        await openDay(page, 1)
      },
    },
    {
      name: 'comida-detalle-rapida',
      description:
        'Detalle de la cena de ayer guardada como desde M18: la comida y su rápida aparte, a la misma hora: en el visor, la rápida en grande y abajo lo que daba la cuenta (UX-234).',
      run: async (page) => {
        const { withRapid } = separateRapid(backend.state)
        await openDay(page, 1)
        await page.locator(`a[href="/history/${withRapid}"]`).click()
        await page
          .getByRole('heading', { level: 1, name: /^Comida de ayer, / })
          .waitFor()
      },
    },
    {
      name: 'comida-detalle-sin-rapida',
      description:
        'Detalle del desayuno de ayer guardado como desde M18, sin rápida anotada: el visor dice «No anotada» y abajo lo que daba la cuenta (UX-234).',
      run: async (page) => {
        const { withoutRapid } = separateRapid(backend.state)
        await openDay(page, 1)
        await page.locator(`a[href="/history/${withoutRapid}"]`).click()
        await page
          .getByRole('heading', { level: 1, name: /^Comida de ayer, / })
          .waitFor()
      },
    },
    {
      name: 'comida-detalle-rapida-lenta',
      description:
        'Detalle de la cena de ayer guardada como desde M18, con su rápida y una lenta a la misma hora: la rápida en el visor y la lenta sola en «Insulina» (UX-234).',
      run: async (page) => {
        const { withRapid } = separateRapid(backend.state)
        addBasalWith(backend.state, withRapid)
        await openDay(page, 1)
        await page.locator(`a[href="/history/${withRapid}"]`).click()
        await page
          .getByRole('heading', { level: 1, name: /^Comida de ayer, / })
          .waitFor()
      },
    },

    // --- Added in M14, session 3, tanda 2 (confirm and leave, UX-241) ---
    {
      name: 'sensor-desconectar',
      description:
        'Sensor de glucosa con LibreLink conectado y la pregunta de «Desconectar» abierta (sin confirmar; UX-241).',
      run: async (page) => {
        fakeGlucose(backend.state)
        await go(page, '/settings/sensor')
        await page
          .getByRole('button', { name: 'Desconectar', exact: true })
          .click()
        await page.getByText('¿Desconectar LibreLink?').waitFor()
      },
    },
    {
      name: 'ejercicio-otra-clave',
      description:
        'Ejercicio con una clave inventada y la pregunta de «Generar otra clave» abierta (sin confirmar; UX-241).',
      run: async (page) => {
        fakeWorkoutKey(backend.state)
        await go(page, '/settings/exercise')
        await page
          .getByRole('button', { name: 'Generar otra clave', exact: true })
          .click()
        await page.getByText('¿Generar otra clave?').waitFor()
      },
    },
    {
      name: 'alimento-editar-descartar',
      description:
        'Editar un alimento con el nombre cambiado y «‹» tocado: «Descartar cambios» o «Seguir editando», sobre el formulario (UX-241).',
      run: async (page) => {
        const food = foods.cooked
        await foodDetail(page, food)
        await page.getByRole('link', { name: 'Editar' }).click()
        await page.locator('form input').first().fill(`${food.name} casero`)
        await page.getByRole('link', { name: food.name }).click()
        await page
          .getByRole('button', { name: 'Descartar cambios', exact: true })
          .waitFor()
      },
    },

    // --- Added in M14, session 3, tanda 3 (the sheets, UX-239) ---
    {
      name: 'sensor-conectar',
      description:
        'La hoja de conectar un sensor en el primer paso, sin sensor conectado: «Paso 1 de 4», la pregunta y las tres opciones (UX-239).',
      run: async (page) => {
        await go(page, '/settings/sensor')
        await page
          .getByRole('button', { name: 'Conectar sensor', exact: true })
          .click()
        await page
          .getByRole('dialog', { name: '¿De dónde se lee tu glucosa?' })
          .waitFor()
      },
    },
    {
      name: 'sensor-conectar-paso-2',
      description:
        'La hoja de conectar un sensor en el segundo paso de LibreLink: «‹ Atrás», «Paso 2 de 3» y los dos pasos para compartir (UX-239).',
      run: async (page) => {
        await go(page, '/settings/sensor')
        await page
          .getByRole('button', { name: 'Conectar sensor', exact: true })
          .click()
        await page.getByRole('radio', { name: /^LibreLink/ }).click()
        await page.getByRole('button', { name: 'Seguir', exact: true }).click()
        await page.getByRole('button', { name: 'Atrás', exact: true }).waitFor()
      },
    },

    // --- Hoy without readings (M14, session 4; UX-238) ---
    {
      name: 'hoy-sin-sensor',
      description:
        'Hoy sin sensor conectado y con el día anotado como desde M18: una comida sin rápida, otra con su rápida a la misma hora y una lenta (UX-238).',
      run: async (page) => {
        noteToday(backend.state)
        await go(page, '/')
        await page.getByText('No conectado').waitFor()
      },
    },
    {
      name: 'hoy-sin-sensor-vacio',
      description:
        'Hoy sin sensor conectado y sin nada anotado hoy: la primera vez que se abre la app en el día (UX-238).',
      run: async (page) => {
        const today = eatenDay(now.toISOString())
        removeMeals(backend.state, (meal) => eatenDay(meal.eaten_at) === today)
        await go(page, '/')
        await page.getByText('No conectado').waitFor()
      },
    },
    {
      name: 'hoy-sin-lecturas',
      description:
        'Hoy con el sensor conectado pero sin ninguna lectura en 24 horas (por ejemplo, mientras se cambia el sensor), con el mismo día anotado que `hoy-sin-sensor` (UX-238).',
      run: async (page) => {
        noteToday(backend.state)
        setReadings(backend.state, [], 'steady')
        await go(page, '/')
        await page.getByText(NO_READINGS_TEXT).waitFor()
      },
    },
    {
      name: 'hoy-sin-sensor-largo',
      description:
        'Hoy sin sensor conectado y con un día largo (14 comidas inventadas), desplazado hasta el final: el renglón del sensor se ve entero, arriba de «Anotar», que sigue fijo (UX-238).',
      run: async (page) => {
        noteLongDay(backend.state)
        await go(page, '/')
        await page.getByText('No conectado').waitFor()
        await page.evaluate(
          'window.scrollTo(0, document.documentElement.scrollHeight)',
        )
      },
    },
    {
      name: 'hoy-lectura-vieja',
      description:
        'Hoy con el sensor conectado y su último valor de hace más de 24 horas: no se muestra, y queda como `hoy-sin-lecturas` (UX-249).',
      run: async (page) => {
        noteToday(backend.state)
        setReadings(
          backend.state,
          [
            {
              measured_at: new Date(
                Date.now() - 30 * 60 * 60_000,
              ).toISOString(),
              mgdl: 143,
            },
          ],
          'steady',
        )
        await go(page, '/')
        await page.getByText(NO_READINGS_TEXT).waitFor()
      },
    },

    // --- La foto de la etiqueta (spec §6.1, §9.4) ---
    {
      name: 'foto-leyendo',
      description: 'La espera: la foto ya subida, mientras se lee.',
      run: async (page) => {
        await pickPhoto(page, DEMO_LABELS.portion, { reading: 'waiting' })
        await page.getByText('Puede tardar unos segundos').waitFor()
      },
    },
    {
      name: 'foto-porcion',
      description:
        '«Revisá los números» como abre, con todo leído: una columna, por porción.',
      run: (page) => openReview(page, DEMO_LABELS.portion),
    },
    {
      name: 'foto-porcion-unidad',
      description:
        '«Nuevo alimento», con «¿Se cocina antes de comer?» en «No»: debajo, ofrece guardar también el peso de una unidad.',
      run: async (page) => {
        await openFoodStep(page, DEMO_LABELS.portion)
        await answerCooked(page, 'No')
        await page.getByRole('button', { name: 'Guardar también' }).waitFor()
        await toTop(page)
      },
    },
    {
      name: 'foto-porcion-desplazada',
      description:
        'La misma, desplazada hasta «Guardar», con «Más opciones» abierto (la marca leída y el peso de la unidad).',
      run: async (page) => {
        await openFoodStep(page, DEMO_LABELS.portion)
        await answerCooked(page, 'No')
        await page.getByRole('button', { name: 'Guardar también' }).click()
        await page.locator('#food-brand').waitFor()
        await center(saveButton(page))
      },
    },
    {
      name: 'foto-columnas',
      description:
        'Una etiqueta con dos columnas (100 g y porción), sin elegir ninguna: los números no se ven.',
      run: (page) => openReview(page, DEMO_LABELS.twoColumns),
    },
    {
      name: 'foto-columnas-elegida',
      description: 'La misma, con la columna de la porción elegida.',
      run: async (page) => {
        await openReview(page, DEMO_LABELS.twoColumns)
        await page.getByRole('radio', { name: /^Porción/ }).check()
        await page.locator('#label-portion').waitFor()
        await toTop(page)
      },
    },
    {
      name: 'foto-no-se-lee',
      description:
        'Un reflejo tapa la porción: el campo vacío y marcado, y lo que dijo la lectura.',
      run: (page) => openReview(page, DEMO_LABELS.hardToRead),
    },
    {
      name: 'foto-fibra',
      description:
        'Una etiqueta importada («Total Carbohydrate»), con la fibra cargada: el aviso y la cuenta que la resta.',
      run: async (page) => {
        await openReview(page, DEMO_LABELS.withFiber)
        await page.locator('#label-fiber').fill('4')
        await page.locator('#label-fiber').blur()
        await toTop(page)
      },
    },
    {
      name: 'foto-calorias',
      description:
        'Una coma que no se vio (la foto dice 12,5 g y se leyó 125 g): el aviso de las calorías.',
      run: (page) => openReview(page, DEMO_LABELS.misread),
    },
    {
      name: 'foto-calorias-confirmar',
      description:
        'La misma, después de tocar «Continuar»: pide confirmar antes de seguir, como queda la pantalla al tocar.',
      run: async (page) => {
        await openReview(page, DEMO_LABELS.misread)
        await continueButton(page).click()
        await page.getByRole('button', { name: 'Continuar igual' }).waitFor()
      },
    },
    {
      name: 'foto-sin-base',
      description:
        'La etiqueta no dice si los HC son de una porción o cada 100 g: la app lo pregunta y los números no se ven.',
      run: (page) => openReview(page, DEMO_LABELS.noBasis),
    },
    {
      name: 'foto-100g-se-cocina',
      description:
        'Una etiqueta cada 100 g de un alimento que se cocina («Sí»), con cuánto rinde para cargar.',
      run: async (page) => {
        await openFoodStep(page, DEMO_LABELS.per100g)
        await answerCooked(page, 'Sí')
        await toTop(page)
      },
    },
    {
      name: 'foto-errores',
      description:
        '«Continuar» con la porción sin completar: el error, y la pantalla en el campo.',
      run: async (page) => {
        await openReview(page, DEMO_LABELS.hardToRead)
        await continueButton(page).click()
        await page.locator('#label-portion-error').waitFor()
      },
    },
    {
      name: 'foto-entera',
      description: 'La foto agrandada en su lugar, con la lupa.',
      run: async (page) => {
        await openReview(page, DEMO_LABELS.portion)
        await page.getByRole('button', { name: 'Agrandar la foto' }).click()
        await page.getByRole('button', { name: 'Achicar la foto' }).waitFor()
      },
    },
    {
      name: 'foto-salir',
      description:
        'Salir de «Revisá los números» sin guardar: pregunta siempre.',
      run: async (page) => {
        await openReview(page, DEMO_LABELS.portion)
        await page.getByRole('link', { name: 'Alimentos' }).first().click()
        await page.getByRole('button', { name: 'Descartar cambios' }).waitFor()
      },
    },
    {
      name: 'foto-limite',
      description:
        'No se pudo leer: se llegó al máximo de lecturas del día (solo a mano).',
      run: async (page) => {
        await pickPhoto(page, DEMO_LABELS.portion, {
          reading: 'DAILY_CAP_REACHED',
        })
        await page.getByRole('button', { name: 'Cargar a mano' }).waitFor()
      },
    },
    {
      name: 'foto-no-responde',
      description:
        'No se pudo leer: el servicio no responde (a mano o reintentar).',
      run: async (page) => {
        await pickPhoto(page, DEMO_LABELS.portion, {
          reading: 'VISION_UNAVAILABLE',
        })
        await page.getByRole('button', { name: 'Reintentar' }).waitFor()
      },
    },
    {
      name: 'foto-no-es-etiqueta',
      description:
        'La foto no es de una tabla nutricional: lo que se vio, otra foto o a mano.',
      run: async (page) => {
        await pickPhoto(page, DEMO_LABELS.notALabel)
        await page.getByText('no parece una tabla nutricional').waitFor()
      },
    },
    {
      name: 'foto-a-mano',
      description:
        '«Cargar a mano» después de una lectura que falló: la confirmación vacía, con la foto.',
      run: async (page) => {
        await pickPhoto(page, DEMO_LABELS.portion, {
          reading: 'DAILY_CAP_REACHED',
        })
        await page.getByRole('button', { name: 'Cargar a mano' }).click()
        await page
          .getByRole('heading', { name: 'Revisá los números' })
          .waitFor()
        await toTop(page)
      },
    },
    {
      name: 'foto-no-sube',
      description: 'La foto no se pudo subir (sin conexión): reintentar.',
      run: async (page) => {
        await pickPhoto(page, DEMO_LABELS.portion, { uploadFails: true })
        await page.getByRole('button', { name: 'Reintentar' }).waitFor()
      },
    },
    {
      name: 'alimento-con-foto',
      description:
        'El detalle de un alimento cargado con la foto de la etiqueta.',
      run: async (page) => {
        const label = DEMO_LABELS.portion
        backend.state.label = {
          photo: label.photo,
          reading: label.transcription,
        }
        const food = backend.state.db.foods.find(
          (row) => row.id === foods.units.id,
        )
        if (food === undefined) throw new Error('Falta el alimento inventado.')
        food.source = 'label'
        food.photo_path = `${DEMO_USER.id}/foto-inventada.jpg`
        food.label_transcription = label.transcription
        await foodDetail(page, foods.units)
        await page.getByRole('img', { name: 'Foto de la etiqueta' }).waitFor()
      },
    },
    {
      name: 'foto-alimento',
      description:
        '«Nuevo alimento», la segunda pantalla, como abre: los HC ya revisados, el nombre leído y «Más opciones» abierto por la marca.',
      run: (page) => openFoodStep(page, DEMO_LABELS.portion),
    },
    {
      name: 'foto-alimento-errores',
      description:
        '«Guardar» en la segunda pantalla sin el nombre, que la foto no muestra: los errores.',
      run: async (page) => {
        await openReview(page, DEMO_LABELS.hardToRead)
        await page.locator('#label-portion').fill('40')
        await continueButton(page).click()
        await page.getByRole('heading', { name: 'Nuevo alimento' }).waitFor()
        await saveButton(page).click()
        await page.locator('#food-name-error').waitFor()
      },
    },

    // --- Added in M31 (cooked or raw, UX-255) ---
    {
      name: 'anotar-crudo',
      description:
        'Anotar con un alimento que se cocina pesado crudo, con «1.250,5» («g crudos» con su flecha), y uno de la tabla: el número entero y los campos del mismo ancho (UX-255).',
      run: async (page) => {
        await emptyMeal(page)
        await addItem(page, foods.cooked, '1250,5')
        await chooseRaw(page)
        await page
          .getByRole('button', { name: 'Cantidad en gramos crudos. Cambiar' })
          .waitFor()
        await addItem(page, foods.table, '120')
        await toTop(page)
      },
    },
    {
      name: 'anotar-crudo-globo',
      description:
        'Anotar con un alimento que se cocina y las dos opciones abiertas desde «g cocidos»: «Cocido» con su tilde y «Crudo» (UX-255).',
      run: async (page) => {
        await emptyMeal(page)
        await addItem(page, foods.cooked, '70')
        await toTop(page)
        await page
          .getByRole('button', { name: 'Cantidad en gramos cocidos. Cambiar' })
          .click()
        await page.locator('[popover]:popover-open').waitFor()
      },
    },
    {
      name: 'anotar-solo-crudo',
      description:
        'Anotar con un alimento que se cocina sin cuánto rinde: «g crudos» sin flecha y, debajo del campo, «Solo en crudo: falta cargar cuánto rinde.» (UX-255).',
      run: async (page) => {
        await emptyMeal(page)
        await addItem(page, foods.missingYield, '70')
        await page
          .getByText('Solo en crudo: falta cargar cuánto rinde.')
          .waitFor()
        await toTop(page)
      },
    },
    {
      name: 'anotar-crudo-cuenta',
      description:
        'Anotar con un alimento pesado crudo y su cuenta abierta: dos líneas, sin cuánto rinde (UX-255).',
      run: async (page) => {
        await emptyMeal(page)
        await addItem(page, foods.cooked, '70')
        await chooseRaw(page)
        await toTop(page)
        await itemCard(page, foods.cooked)
          .getByRole('button', { name: /Ver la cuenta de/ })
          .click()
        await page.locator('[popover]:popover-open').waitFor()
      },
    },

    // --- Added in M32 (one food search, UX-257) ---
    {
      name: 'alimentos-busqueda-sin-guardar',
      description:
        'Alimentos buscando «papa»: solo hay de las tablas, sin guardar, y se ven igual que los guardados (UX-257).',
      run: async (page) => {
        await go(page, '/foods')
        await page.locator('#food-search').fill('papa')
        await page.locator('li a[href^="/foods/table/"]').first().waitFor()
      },
    },
    {
      name: 'alimentos-vacio',
      description:
        'Alimentos sin nada guardado: el buscador también está y, debajo, «Todavía no guardaste alimentos.» (UX-257).',
      run: async (page) => {
        backend.state.db.foods = []
        await go(page, '/foods')
        await page.getByText('Todavía no guardaste alimentos.').waitFor()
      },
    },
    {
      name: 'alimentos-busqueda-error',
      description: `Alimentos buscando «${breadQuery}» sin haber podido cargar las tablas: los guardados que coinciden y, debajo, el error con «Reintentar» (UX-257).`,
      run: async (page) => {
        backend.state.tablesFail = true
        await go(page, '/foods')
        await page.locator('#food-search').fill(breadQuery)
        await searchError(page).waitFor(AFTER_RETRIES)
      },
    },
    {
      name: 'inicio-buscador-error',
      description: `El buscador de «Anotar» con «${breadQuery}» sin haber podido cargar las tablas: lo mismo que en Alimentos (UX-257).`,
      run: async (page) => {
        backend.state.tablesFail = true
        await emptyMeal(page)
        await openSearch(page)
        await page.locator('#meal-food-search').fill(breadQuery)
        await searchError(page).waitFor(AFTER_RETRIES)
      },
    },
  ]
}

/** The food search could not look in everything. */
const searchError = (page: Page) =>
  page.getByText('No se pudieron buscar todos los alimentos.')

/** The app asks again, up to three times, before it shows an error. */
const AFTER_RETRIES = { timeout: 40_000 }

// Opens the first ⓘ of the screen and waits for its bubble.
async function openInfo(page: Page): Promise<void> {
  const button = page.getByRole('button', { name: 'Más información' }).first()
  await button.click()
  await page.locator('[popover]:popover-open').waitFor()
}

// --- Invented data of the states -------------------------------------------------
// Each one changes the data of the state now (backend.state), before its
// screen opens or in the middle; the next state starts from the seed again.

/** Under "Hoy", with a sensor that gave nothing in 24 hours (UX-249). */
const NO_READINGS_TEXT = 'Glucosa: sin lecturas en las últimas 24 horas.'

// Fixed ids of the invented meals of the glucose charts.
const FAKE_MEAL_IDS = [
  '00000000-0000-4000-8000-00000000f001',
  '00000000-0000-4000-8000-00000000f002',
  '00000000-0000-4000-8000-00000000f003',
]
// The food of their items: none of the catalog (no state opens them).
const FAKE_FOOD_ID = '00000000-0000-4000-8000-00000000f0f0'

type InventedItem = { name: string; grams: number; carbsPer100g: number }

/**
 * Adds an invented counted meal and its items, as the app saves them: the
 * values come from calculateMeal with the ratio of the settings, unrounded,
 * and the applied dose is the calculated one.
 */
function addInventedMeal(
  state: FakeState,
  id: string,
  eatenAt: string,
  items: readonly InventedItem[],
): void {
  const settings = state.db.user_settings[0] ?? DEMO_SETTINGS
  const inputs: MealItemInput[] = items.map((item) => ({
    foodState: 'as_eaten',
    carbsPer100g: item.carbsPer100g,
    weighedAs: 'cooked',
    cookingFactor: null,
    unitWeightG: null,
    quantityMode: 'grams',
    quantity: item.grams,
  }))
  const result = calculateMeal(inputs, {
    carbRatioGPerUnit: settings.carb_ratio_g_per_unit,
    maxDoseWarningUnits: settings.max_dose_warning_units,
    maxItemGramsWarning: settings.max_item_grams_warning,
  })
  if (!result.ok) throw new Error('Una comida inventada no se pudo calcular.')
  state.db.meals.push({
    id,
    user_id: DEMO_USER.id,
    kind: 'counted',
    insulin_type: 'rapid',
    eaten_at: eatenAt,
    carb_ratio_g_per_unit: settings.carb_ratio_g_per_unit,
    total_carbs_g: result.totalCarbsG,
    calculated_dose_units: result.doseUnits,
    applied_dose_units: result.doseUnits,
    calc_version: CALC_VERSION,
    notes: null,
    client_key: null,
    created_at: eatenAt,
    deleted_at: null,
  })
  items.forEach((item, position) => {
    const calc = result.items[position]
    if (calc === undefined) {
      throw new Error('El cálculo no coincide con los ítems.')
    }
    state.db.meal_items.push({
      id: randomUUID(),
      user_id: DEMO_USER.id,
      meal_id: id,
      food_id: FAKE_FOOD_ID,
      position,
      food_name: item.name,
      food_brand: null,
      food_source: 'manual',
      food_state: 'as_eaten',
      quantity_mode: 'grams',
      units: null,
      unit_weight_g: null,
      grams: calc.grams,
      carbs_per_100g: item.carbsPer100g,
      weighed_as: 'cooked',
      cooking_factor: null,
      effective_carbs_per_100g: calc.effectiveCarbsPer100g,
      carbs_g: calc.carbsG,
    })
  })
}

// The rapid of yesterday's dinner, saved apart (separateRapid).
const SEPARATE_RAPID_ID = '00000000-0000-4000-8000-00000000f101'
// What the user typed in "Rápida" for that dinner (the calculation gives
// 8,08 with the demo ratio).
const SEPARATE_RAPID_UNITS = 8

/**
 * Yesterday's dinner and breakfast of the demo data as "Anotar" saves them
 * since M18 (create_entry, UX-123): the meal without applied dose and, for
 * the dinner, its rapid as its own record with the same eaten_at; the
 * breakfast without rapid. The demo meals are older, with the dose inside.
 */
function separateRapid(state: FakeState): {
  withRapid: string
  withoutRapid: string
} {
  const today = eatenDay(now.toISOString())
  const counted = state.db.meals
    .filter((meal) => meal.kind === 'counted')
    .sort((a, b) => b.eaten_at.localeCompare(a.eaten_at))
  const yesterday = counted.find((meal) => eatenDay(meal.eaten_at) !== today)
  if (yesterday === undefined) throw new Error('No hay comidas de ayer.')
  const day = eatenDay(yesterday.eaten_at)
  const ofDay = counted.filter((meal) => eatenDay(meal.eaten_at) === day)
  const dinner = ofDay[0]
  const breakfast = ofDay[ofDay.length - 1]
  if (dinner === undefined || breakfast === undefined || dinner === breakfast) {
    throw new Error('Ayer no tiene dos comidas.')
  }
  dinner.applied_dose_units = null
  breakfast.applied_dose_units = null
  state.db.meals.push({
    id: SEPARATE_RAPID_ID,
    user_id: DEMO_USER.id,
    kind: 'insulin_only',
    insulin_type: 'rapid',
    eaten_at: dinner.eaten_at,
    carb_ratio_g_per_unit: null,
    total_carbs_g: null,
    calculated_dose_units: null,
    applied_dose_units: SEPARATE_RAPID_UNITS,
    calc_version: null,
    notes: null,
    client_key: null,
    created_at: dinner.eaten_at,
    deleted_at: null,
  })
  return { withRapid: dinner.id, withoutRapid: breakfast.id }
}

// A basal saved with yesterday's dinner, at the same time (addBasalWith).
const SAME_TIME_BASAL_ID = '00000000-0000-4000-8000-00000000f102'
const SAME_TIME_BASAL_UNITS = 18

/** Adds a basal at the same time as the meal `mealId`, as "Anotar" saves it. */
function addBasalWith(state: FakeState, mealId: string): void {
  const meal = state.db.meals.find((row) => row.id === mealId)
  if (meal === undefined) throw new Error('No está la comida.')
  state.db.meals.push({
    id: SAME_TIME_BASAL_ID,
    user_id: DEMO_USER.id,
    kind: 'insulin_only',
    insulin_type: 'basal',
    eaten_at: meal.eaten_at,
    carb_ratio_g_per_unit: null,
    total_carbs_g: null,
    calculated_dose_units: null,
    applied_dose_units: SAME_TIME_BASAL_UNITS,
    calc_version: null,
    notes: null,
    client_key: null,
    created_at: meal.eaten_at,
    deleted_at: null,
  })
}

// The rapid of today's last meal and a basal, saved apart (noteToday).
const TODAY_RAPID_ID = '00000000-0000-4000-8000-00000000f103'
const TODAY_BASAL_ID = '00000000-0000-4000-8000-00000000f104'

/**
 * Today's meals of the demo data as "Anotar" saves them since M18: without
 * the dose inside, the last one with its rapid as its own record at the
 * same time, and a basal at the time of the first one.
 */
function noteToday(state: FakeState): void {
  const today = eatenDay(now.toISOString())
  const meals = state.db.meals
    .filter((meal) => eatenDay(meal.eaten_at) === today)
    .sort((a, b) => a.eaten_at.localeCompare(b.eaten_at))
  const first = meals[0]
  const last = meals.at(-1)
  if (first === undefined || last === undefined || first === last) {
    throw new Error('Hoy no tiene dos comidas.')
  }
  for (const meal of meals) meal.applied_dose_units = null
  const insulin = (
    id: string,
    type: 'rapid' | 'basal',
    eatenAt: string,
    units: number,
  ): Tables<'meals'> => ({
    id,
    user_id: DEMO_USER.id,
    kind: 'insulin_only',
    insulin_type: type,
    eaten_at: eatenAt,
    carb_ratio_g_per_unit: null,
    total_carbs_g: null,
    calculated_dose_units: null,
    applied_dose_units: units,
    calc_version: null,
    notes: null,
    client_key: null,
    created_at: eatenAt,
    deleted_at: null,
  })
  state.db.meals.push(
    insulin(TODAY_RAPID_ID, 'rapid', last.eaten_at, SEPARATE_RAPID_UNITS),
    insulin(TODAY_BASAL_ID, 'basal', first.eaten_at, SAME_TIME_BASAL_UNITS),
  )
}

/** Fourteen invented meals from 00:00 of today on, so Hoy has to scroll. */
function noteLongDay(state: FakeState): void {
  const today = eatenDay(now.toISOString())
  removeMeals(state, (meal) => eatenDay(meal.eaten_at) === today)
  const start = Date.parse(`${today}T00:00:00-03:00`)
  for (let index = 0; index < 14; index++) {
    addInventedMeal(
      state,
      `00000000-0000-4000-8000-00000000f2${String(index).padStart(2, '0')}`,
      new Date(start + index * 60_000).toISOString(),
      [{ name: 'Yogur con granola', grams: 150 + index, carbsPer100g: 18 }],
    )
  }
}

/** Takes out the records that `remove` picks, with their items. */
function removeMeals(
  state: FakeState,
  remove: (meal: Tables<'meals'>) => boolean,
): void {
  const gone = new Set(state.db.meals.filter(remove).map((meal) => meal.id))
  state.db.meals = state.db.meals.filter((meal) => !gone.has(meal.id))
  state.db.meal_items = state.db.meal_items.filter(
    (item) => !gone.has(item.meal_id),
  )
}

type Reading = { measured_at: string; mgdl: number }

/** The saved readings, and the sensor with the last one (null if none). */
function setReadings(
  state: FakeState,
  readings: readonly Reading[],
  trend: FakeLatest['trend'],
): void {
  state.db.glucose_readings = readings.map((reading) => ({
    user_id: DEMO_USER.id,
    ...reading,
  }))
  const last = readings.at(-1)
  state.sensor = {
    reading:
      last === undefined
        ? null
        : { mgdl: last.mgdl, trend, measured_at: last.measured_at },
  }
}

type FakeMealGlucose = {
  /** How long ago the meal was eaten. */
  minutesAgo: number
  /** A dip under 70 about 3 h 20 min after the meal. */
  low?: boolean
  /** Minutes after the meal without readings. */
  gap?: [number, number]
  /** No readings at all (the sensor connected, without a reading). */
  none?: boolean
  /** Another meal 2 h 30 min after, with its own mark. */
  otherMeal?: boolean
}

/**
 * Moves the most recent counted meal of today of the seed (and any record
 * of that same instant) to `minutesAgo` ago, and returns its id. The other
 * records of its window (1 hour before to 4 hours after) are taken out, so
 * only this meal (and the other one of `otherMeal`) has a mark, as before
 * the invented Supabase. The readings are one every 15 min from 1 hour
 * before up to 4 hours after or now, invented; the sensor has the last one.
 */
function fakeMealGlucose(
  state: FakeState,
  {
    minutesAgo,
    low = false,
    gap,
    none = false,
    otherMeal = false,
  }: FakeMealGlucose,
): string {
  const today = eatenDay(now.toISOString())
  const meal = state.db.meals
    .filter(
      (row) =>
        row.kind === 'counted' &&
        row.deleted_at === null &&
        eatenDay(row.eaten_at) === today,
    )
    .sort((a, b) => Date.parse(b.eaten_at) - Date.parse(a.eaten_at))[0]
  if (meal === undefined) {
    throw new Error('Los datos inventados no tienen una comida de hoy.')
  }
  const eaten = Date.now() - minutesAgo * 60_000
  const eatenAt = new Date(eaten).toISOString()
  const before = Date.parse(meal.eaten_at)
  const moved = new Set<string>()
  for (const row of state.db.meals) {
    if (Date.parse(row.eaten_at) !== before) continue
    row.eaten_at = eatenAt
    moved.add(row.id)
  }
  removeMeals(state, (row) => {
    const at = Date.parse(row.eaten_at)
    return (
      !moved.has(row.id) &&
      at >= eaten - 60 * 60_000 &&
      at <= eaten + 240 * 60_000
    )
  })
  if (otherMeal) {
    addInventedMeal(
      state,
      FAKE_MEAL_IDS[0] ?? '',
      new Date(eaten + 150 * 60_000).toISOString(),
      [{ name: 'Yogur con granola', grams: 200, carbsPer100g: 18 }],
    )
  }

  const readings: Reading[] = []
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
  setReadings(state, readings, 'steady')
  return meal.id
}

// The marks of the 24-hour chart: the records of the last 24 hours are
// replaced by two meals 20 minutes apart about 14 hours ago (one mark with
// "2") and one about 4 hours ago.
function fakeDayMeals(state: FakeState): void {
  const current = Date.now()
  removeMeals(
    state,
    (meal) => Date.parse(meal.eaten_at) > current - 24 * 60 * 60_000,
  )
  const at = (minutesAgo: number) =>
    new Date(current - minutesAgo * 60_000).toISOString()
  addInventedMeal(state, FAKE_MEAL_IDS[0] ?? '', at(14 * 60), [
    { name: 'Milanesa', grams: 150, carbsPer100g: 12 },
    { name: 'Puré', grams: 200, carbsPer100g: 14 },
  ])
  addInventedMeal(state, FAKE_MEAL_IDS[1] ?? '', at(14 * 60 - 20), [
    { name: 'Flan', grams: 120, carbsPer100g: 24 },
  ])
  addInventedMeal(state, FAKE_MEAL_IDS[2] ?? '', at(4 * 60), [
    { name: 'Yogur con granola', grams: 200, carbsPer100g: 18 },
  ])
}

// The workouts of the charts (M22, UX-138 to UX-141), invented, with the
// type in English as HealthKit sends it, so the translation shows. The
// invented Supabase filters and orders them as the base would.
type FakeWorkout = {
  activityType: string
  /** How long ago it started. */
  startedMinutesAgo: number
  minutes: number
  activeKcal?: number
  details?: Record<string, string | number>
}

/** Replaces the workouts: the ones of the list, received when they ended. */
function fakeWorkouts(
  state: FakeState,
  workouts: readonly FakeWorkout[],
): void {
  const current = Date.now()
  state.db.workouts = workouts.map((workout, index) => {
    const started = current - workout.startedMinutesAgo * 60_000
    const endedAt = new Date(started + workout.minutes * 60_000).toISOString()
    return {
      user_id: DEMO_USER.id,
      external_id: `fake-workout-${index}`,
      activity_type: workout.activityType,
      started_at: new Date(started).toISOString(),
      ended_at: endedAt,
      active_kcal: workout.activeKcal ?? null,
      details: workout.details ?? {},
      created_at: endedAt,
    }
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

/** The key of the exercise shortcut (UX-154, UX-156), invented. */
function fakeWorkoutKey(state: FakeState): void {
  state.db.workout_keys = [
    {
      user_id: DEMO_USER.id,
      key: '3f2a9c4e-7b1d-4e8a-9c6f-1d2e3b4a5c6d',
      created_at: new Date().toISOString(),
    },
  ]
}

/** The last reading of fakeGlucose, when a state needs a given level. */
type FakeLatest = {
  mgdl: number
  trend: 'falling_fast' | 'falling' | 'steady' | 'rising' | 'rising_fast'
  minutesAgo: number
}

// A sensor with invented readings: one every 15 min of the last 24 hours,
// with a gap of two hours so the cut line shows, and the last one as the
// reading of the sensor.
function fakeGlucose(state: FakeState, latest?: FakeLatest): void {
  const end = Date.now() - (latest?.minutesAgo ?? 3) * 60_000
  const readings: Reading[] = []
  for (let i = 95; i >= 0; i--) {
    // The gap: from 8 to 10 hours ago.
    if (i >= 32 && i < 40) continue
    const time = end - i * 15 * 60_000
    const mgdl = Math.round(135 + 55 * Math.sin(i / 7) + 25 * Math.sin(i / 2.3))
    readings.push({ measured_at: new Date(time).toISOString(), mgdl })
  }
  const newest = readings.at(-1)
  if (latest !== undefined && newest !== undefined) newest.mgdl = latest.mgdl
  setReadings(state, readings, latest?.trend ?? 'steady')
}

async function signInThroughUi(page: Page, baseUrl: string) {
  await page.goto(`${baseUrl}/login`)
  await page.getByLabel('Email').fill(DEMO_USER.email)
  await page.getByLabel('Contraseña').fill(DEMO_PASSWORD)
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

try {
  await mkdir(outDir, { recursive: true })

  // The app: the Vite dev server (with the invented Supabase, set above),
  // or the URL given.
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
    // A service worker would take the requests out of the routes.
    serviceWorkers: 'block' as const,
  }
  // The invented Supabase answers every request to its URL; nothing in the
  // browser may reach prod (for example, a --url whose app uses the prod
  // project) nor any other server.
  const newContext = async (): Promise<BrowserContext> => {
    const context = await launched.newContext(contextOptions)
    context.setDefaultTimeout(15_000)
    context.setDefaultNavigationTimeout(60_000)
    await backend.install(context, {
      appOrigin: baseUrl,
      isProd: (url) => url.hostname.includes(PROD_REF),
    })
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
  // What the first load and the sign-in asked for and got no invented
  // answer: the states that ask for it again fail with it.
  const startProblems = backend.takeProblems()
  if (blocked !== null && startProblems.length > 0) {
    blocked = `${blocked}\n${startProblems.join('\n')}`
  }
  for (const problem of startProblems) {
    console.log(`! Al iniciar sesión: ${problem}`)
  }
  if (backend.prodRequests > 0) {
    blocked =
      'La app pidió datos al proyecto de prod (bloqueado): no se captura.'
  }

  const states = buildStates(baseUrl, backend)
  // --solo: only the named states (without their number). The others are
  // listed as omitted, so the numbers do not move. Each state loads what it
  // needs, so it can run alone.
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
    const captures: Capture[] = []
    let error: string | null = null
    try {
      if (blocked !== null && !state.anonymous) throw new Error(blocked)
      // The invented data starts again: nothing of the state before.
      backend.reset()
      await state.run(page)
      const route = new URL(page.url()).pathname
      for (const kind of await shoot(page, base)) {
        captures.push({
          file: kind === 'full' ? `${base}-full.png` : `${base}.png`,
          route,
          description:
            kind === 'full'
              ? `${state.description} (Página completa.)`
              : state.description,
          kind,
        })
      }
    } catch (thrown) {
      error = clean(thrown)
    }
    // A request without an invented answer (or that the base would reject)
    // fails the state, even if its screen looks fine.
    const problems = backend.takeProblems()
    if (error === null && problems.length === 0) {
      index.captures.push(...captures)
      console.log(`✓ ${base}`)
      continue
    }
    // Its screenshots are not in the index: nor in the folder.
    for (const capture of captures) {
      await rm(path.join(outDir, capture.file), { force: true })
    }
    const message = [...problems, ...(error === null ? [] : [error])].join('\n')
    index.failed.push({
      state: base,
      route: page.url() === 'about:blank' ? null : new URL(page.url()).pathname,
      description: state.description,
      error: message,
    })
    console.log(`✗ ${base}: ${message.split('\n')[0] ?? ''}`)
  }
  if (backend.prodRequests > 0) {
    index.error = `La app intentó ${backend.prodRequests} pedido(s) al proyecto de prod; se bloquearon.`
  }
} catch (error) {
  index.error = clean(error)
  console.error(index.error)
} finally {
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
