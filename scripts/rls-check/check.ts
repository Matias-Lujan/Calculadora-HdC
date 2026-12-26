// Isolation check for the Supabase project in .env.local (plan, stage 2).
// Signs in as two test users, A and B, through the same API the app uses,
// and checks that neither can see or change the other's data, plus the
// column privileges and the main safety-net CHECKs.
//
// Needs in .env.local: VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY,
// RLS_CHECK_A_EMAIL, RLS_CHECK_A_PASSWORD, RLS_CHECK_B_EMAIL,
// RLS_CHECK_B_PASSWORD. Both users are throwaway: create them in the
// dashboard (Auto Confirm User) before running, delete them afterwards and
// their rows go with them (on delete cascade). Keep the variables: to run it
// again, create the users again with the same emails and passwords.
// Never use a real account here.
//
// Run: node --env-file=.env.local scripts/rls-check/check.ts
// Update it whenever a table or a policy is added (CLAUDE.md, rule 1).

import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import {
  CALC_VERSION,
  calculateMeal,
  type MealItemInput,
} from '../../src/domain/dose/index.ts'

function env(name: string): string {
  const value = process.env[name]
  if (!value) {
    console.error(`Falta ${name} en .env.local`)
    process.exit(1)
  }
  return value
}

const url = env('VITE_SUPABASE_URL')
const key = env('VITE_SUPABASE_PUBLISHABLE_KEY')
const BUCKET = 'food-photos'
// Smallest valid JPEG: the bucket only accepts image/jpeg.
const JPEG = Uint8Array.from(
  Buffer.from(
    '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/yQALCAABAAEBAREA/8wABgAQEAX/2gAIAQEAAD8A0s8g/9k=',
    'base64',
  ),
)

function client(): SupabaseClient {
  return createClient(url, key, { auth: { persistSession: false } })
}

async function signIn(prefix: 'A' | 'B') {
  const supabase = client()
  const { data, error } = await supabase.auth.signInWithPassword({
    email: env(`RLS_CHECK_${prefix}_EMAIL`),
    password: env(`RLS_CHECK_${prefix}_PASSWORD`),
  })
  if (error || !data.user || !data.session) {
    console.error(`No se pudo iniciar sesión como ${prefix}: ${error?.message}`)
    process.exit(1)
  }
  return { supabase, id: data.user.id, token: data.session.access_token }
}

let failures = 0
function check(description: string, ok: boolean, detail = '') {
  if (!ok) failures++
  console.log(
    `${ok ? '✓' : '✗'} ${description}${ok || !detail ? '' : `  → ${detail}`}`,
  )
}

/** Fails with the setup error, since nothing after it would be meaningful. */
function must<T>(
  result: { data: T; error: { message: string } | null },
  what: string,
): NonNullable<T> {
  if (result.error || result.data === null || result.data === undefined) {
    console.error(
      `Falla al preparar los datos (${what}): ${result.error?.message}`,
    )
    process.exit(1)
  }
  return result.data
}

const a = await signIn('A')
const b = await signIn('B')
const anon = client()

// --- Setup: data owned by A ------------------------------------------------

const foodA = must(
  await a.supabase
    .from('foods')
    .insert({
      name: 'rls-check arroz',
      source: 'manual',
      notes: 'rls-check',
      state: 'raw_cooked',
      carbs_per_100g: 78,
      cooking_factor: 2.6,
    })
    .select()
    .single(),
  'food de A',
)
const mealA = must(
  await a.supabase
    .from('meals')
    .insert({
      eaten_at: new Date().toISOString(),
      carb_ratio_g_per_unit: 15,
      total_carbs_g: 75,
      calculated_dose_units: 5,
      calc_version: '1',
    })
    .select()
    .single(),
  'meal de A',
)
const itemA = must(
  await a.supabase
    .from('meal_items')
    .insert({
      meal_id: mealA.id,
      food_id: foodA.id,
      position: 0,
      food_name: 'rls-check arroz',
      food_source: 'manual',
      food_state: 'raw_cooked',
      quantity_mode: 'grams',
      grams: 250,
      carbs_per_100g: 78,
      cooking_factor: 2.6,
      effective_carbs_per_100g: 30,
      carbs_g: 75,
    })
    .select()
    .single(),
  'meal_item de A',
)
must(
  await a.supabase
    .from('vision_requests')
    .insert({ status: 'rls-check' })
    .select()
    .single(),
  'vision_request de A',
)
const photoA = `${a.id}/rls-check.jpg`
must(
  await a.supabase.storage
    .from(BUCKET)
    .upload(photoA, JPEG, { contentType: 'image/jpeg' }),
  'foto de A',
)

// --- B cannot see A's data ---------------------------------------------------

console.log('\nB no ve los datos de A')
for (const [table, column, value] of [
  ['user_settings', 'user_id', a.id],
  ['foods', 'id', foodA.id],
  ['meals', 'id', mealA.id],
  ['meal_items', 'id', itemA.id],
  ['vision_requests', 'user_id', a.id],
] as const) {
  const { data, error } = await b.supabase
    .from(table)
    .select('*')
    .eq(column, value)
  check(
    `${table}: B no ve filas de A`,
    !error && data?.length === 0,
    error?.message ?? `${data?.length} filas`,
  )
}
{
  const { data } = await b.supabase.from('user_settings').select('user_id')
  check(
    'user_settings: B ve solo su propia fila',
    data?.length === 1 && data[0]?.user_id === b.id,
  )
}

// --- B cannot write A's data -------------------------------------------------

console.log('\nB no puede escribir datos de A')
{
  const { error } = await b.supabase.from('foods').insert({
    user_id: a.id,
    name: 'intruso',
    source: 'manual',
    notes: 'x',
    state: 'as_eaten',
    carbs_per_100g: 10,
  })
  check('foods: B no puede insertar con el user_id de A', error !== null)
}
{
  const { error } = await b.supabase.from('meals').insert({
    user_id: a.id,
    eaten_at: new Date().toISOString(),
    carb_ratio_g_per_unit: 15,
    total_carbs_g: 0,
    calculated_dose_units: 0,
    calc_version: '1',
  })
  check('meals: B no puede insertar con el user_id de A', error !== null)
}
{
  const { data } = await b.supabase
    .from('foods')
    .update({ name: 'cambiado por B' })
    .eq('id', foodA.id)
    .select()
  const { data: still } = await a.supabase
    .from('foods')
    .select('name')
    .eq('id', foodA.id)
    .single()
  check(
    'foods: B no puede modificar un alimento de A',
    (data?.length ?? 0) === 0 && still?.name === 'rls-check arroz',
  )
}
{
  const { data } = await b.supabase
    .from('user_settings')
    .update({ carb_ratio_g_per_unit: 1 })
    .eq('user_id', a.id)
    .select()
  const { data: still } = await a.supabase
    .from('user_settings')
    .select('carb_ratio_g_per_unit')
    .single()
  check(
    'user_settings: B no puede modificar la configuración de A',
    (data?.length ?? 0) === 0 && Number(still?.carb_ratio_g_per_unit) === 15,
  )
}
{
  // The usage notice (plan M7): B can neither read nor accept it for A, and
  // A can accept their own.
  const readOther = await b.supabase
    .from('user_settings')
    .select('usage_notice_accepted_at')
    .eq('user_id', a.id)
  check(
    'user_settings: B no ve si A aceptó el aviso de uso',
    readOther.error === null && readOther.data?.length === 0,
    readOther.error?.message ?? `${readOther.data?.length} filas`,
  )
  const readOwn = async () =>
    a.supabase.from('user_settings').select('usage_notice_accepted_at').single()
  const before = await readOwn()
  const { data } = await b.supabase
    .from('user_settings')
    .update({ usage_notice_accepted_at: '2000-01-01T00:00:00Z' })
    .eq('user_id', a.id)
    .select()
  const after = await readOwn()
  check(
    'user_settings: B no puede aceptar el aviso de uso por A',
    (data?.length ?? 0) === 0 &&
      before.error === null &&
      after.error === null &&
      after.data?.usage_notice_accepted_at ===
        before.data?.usage_notice_accepted_at,
  )
  const acceptedAt = new Date().toISOString()
  const own = await a.supabase
    .from('user_settings')
    .update({ usage_notice_accepted_at: acceptedAt })
    .eq('user_id', a.id)
    .select('usage_notice_accepted_at')
  check(
    'user_settings: A sí puede aceptar su aviso de uso',
    own.error === null &&
      own.data?.length === 1 &&
      Date.parse(String(own.data[0]?.usage_notice_accepted_at)) ===
        Date.parse(acceptedAt),
    own.error?.message,
  )
}
{
  // The preferences (plan M19): B cannot change A's; A can change their own
  // and then leaves them as they were, so the run can be repeated.
  const columns =
    'chart_default_period, chart_show_extremes, range_low_mgdl, range_high_mgdl, low_line_mgdl, rapid_insulin_name, basal_insulin_name, reference_tables'
  const readOwn = async () =>
    a.supabase.from('user_settings').select(columns).single()
  const changed = {
    chart_default_period: 'day',
    chart_show_extremes: false,
    range_low_mgdl: 90,
    range_high_mgdl: 200,
    low_line_mgdl: 60,
    rapid_insulin_name: 'rls-check rápida',
    basal_insulin_name: 'rls-check lenta',
    reference_tables: ['ciqual', 'usda_fndds', 'cofid'],
  }
  const before = await readOwn()
  const { data } = await b.supabase
    .from('user_settings')
    .update(changed)
    .eq('user_id', a.id)
    .select()
  const after = await readOwn()
  check(
    'user_settings: B no puede cambiar las preferencias de A',
    (data?.length ?? 0) === 0 &&
      before.error === null &&
      after.error === null &&
      JSON.stringify(after.data) === JSON.stringify(before.data),
    before.error?.message ?? after.error?.message,
  )
  const own = await a.supabase
    .from('user_settings')
    .update(changed)
    .eq('user_id', a.id)
    .select(columns)
    .single()
  check(
    'user_settings: A sí puede cambiar sus preferencias',
    own.error === null && JSON.stringify(own.data) === JSON.stringify(changed),
    own.error?.message,
  )
  if (before.data) {
    const restore = await a.supabase
      .from('user_settings')
      .update(before.data)
      .eq('user_id', a.id)
    check(
      'user_settings: A deja sus preferencias como estaban',
      restore.error === null,
      restore.error?.message,
    )
  }
}
{
  const { data } = await b.supabase
    .from('meals')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', mealA.id)
    .select()
  check(
    'meals: B no puede borrar (lógicamente) una comida de A',
    (data?.length ?? 0) === 0,
  )
}
{
  const { error } = await b.supabase.from('foods').delete().eq('id', foodA.id)
  check('foods: B no puede borrar un alimento de A', error !== null)
}

console.log('\nB no puede colgar datos de los de A')
{
  const ownMeal = must(
    await b.supabase
      .from('meals')
      .insert({
        eaten_at: new Date().toISOString(),
        carb_ratio_g_per_unit: 15,
        total_carbs_g: 75,
        calculated_dose_units: 5,
        calc_version: '1',
      })
      .select()
      .single(),
    'meal de B',
  )
  const item = {
    position: 0,
    food_name: 'x',
    food_source: 'manual',
    food_state: 'raw_cooked',
    quantity_mode: 'grams',
    grams: 250,
    carbs_per_100g: 78,
    cooking_factor: 2.6,
    effective_carbs_per_100g: 30,
    carbs_g: 75,
  }
  const toForeignMeal = await b.supabase
    .from('meal_items')
    .insert({ ...item, meal_id: mealA.id, food_id: foodA.id })
  check(
    'meal_items: B no puede agregar un ítem a una comida de A',
    toForeignMeal.error !== null,
  )
  const toForeignFood = await b.supabase
    .from('meal_items')
    .insert({ ...item, meal_id: ownMeal.id, food_id: foodA.id })
  check(
    'meal_items: B no puede usar un alimento de A en su comida',
    toForeignFood.error !== null,
  )
}

// --- Storage -----------------------------------------------------------------

console.log('\nFotos')
{
  const list = await b.supabase.storage.from(BUCKET).list(a.id)
  check('B no puede listar la carpeta de A', (list.data?.length ?? 0) === 0)
  const download = await b.supabase.storage.from(BUCKET).download(photoA)
  check('B no puede descargar una foto de A', download.error !== null)
  const upload = await b.supabase.storage
    .from(BUCKET)
    .upload(`${a.id}/intruso.jpg`, JPEG, { contentType: 'image/jpeg' })
  check('B no puede subir a la carpeta de A', upload.error !== null)
  const remove = await b.supabase.storage.from(BUCKET).remove([photoA])
  const stillThere = await a.supabase.storage.from(BUCKET).download(photoA)
  check(
    'B no puede borrar una foto de A',
    (remove.data?.length ?? 0) === 0 && stillThere.error === null,
  )
  const own = await b.supabase.storage
    .from(BUCKET)
    .upload(`${b.id}/rls-check.jpg`, JPEG, { contentType: 'image/jpeg' })
  check(
    'B sí puede subir a su propia carpeta',
    own.error === null,
    own.error?.message,
  )
  const notJpeg = await b.supabase.storage
    .from(BUCKET)
    .upload(`${b.id}/x.png`, JPEG, { contentType: 'image/png' })
  check('El bucket rechaza lo que no es JPEG', notJpeg.error !== null)
}

// --- reference_foods -----------------------------------------------------------

console.log('\nreference_foods')
{
  const read = await b.supabase.from('reference_foods').select('*').limit(1)
  check(
    'Un usuario puede leer reference_foods',
    read.error === null,
    read.error?.message,
  )
  const write = await b.supabase.from('reference_foods').insert({
    reference_db: 'usda_fdc',
    reference_code: 'x',
    description_original: 'x',
    name_es: 'x',
    state: 'as_eaten',
    carbs_per_100g: 1,
    total_carbs_per_100g: 1,
    fiber_per_100g: 0,
  })
  check('Nadie puede escribir en reference_foods', write.error !== null)

  // USDA seed (spec §14 #50). Without a grant PostgREST answers with an
  // error; with a grant but no policy, with 0 rows. Either way nothing may
  // change, so the checks look at the data afterwards too.
  const countSeed = async () =>
    b.supabase
      .from('reference_foods')
      .select('id', { count: 'exact', head: true })
      .eq('reference_db', 'usda_fdc')
  const seeded = await countSeed()
  check(
    'reference_foods: tiene el seed de USDA',
    seeded.error === null && (seeded.count ?? 0) > 0,
    seeded.error?.message ?? `${seeded.count} filas`,
  )
  const ciqual = await b.supabase
    .from('reference_foods')
    .select('id', { count: 'exact', head: true })
    .eq('reference_db', 'ciqual')
  check(
    'reference_foods: tiene el seed de Ciqual',
    ciqual.error === null && (ciqual.count ?? 0) > 0,
    ciqual.error?.message ?? `${ciqual.count} filas`,
  )
  for (const [db, name] of [
    ['usda_fndds', 'USDA FNDDS'],
    ['cofid', 'CoFID'],
  ]) {
    const seed = await b.supabase
      .from('reference_foods')
      .select('id', { count: 'exact', head: true })
      .eq('reference_db', db)
    check(
      `reference_foods: tiene el seed de ${name}`,
      seed.error === null && (seed.count ?? 0) > 0,
      seed.error?.message ?? `${seed.count} filas`,
    )
  }
  const update = await b.supabase
    .from('reference_foods')
    .update({ name_es: 'rls-check' })
    .eq('reference_db', 'usda_fdc')
    .select('id')
  const renamed = await b.supabase
    .from('reference_foods')
    .select('id', { count: 'exact', head: true })
    .eq('name_es', 'rls-check')
  check(
    'Nadie puede modificar reference_foods',
    (update.error !== null || (update.data?.length ?? 0) === 0) &&
      renamed.error === null &&
      renamed.count === 0,
    update.error ? undefined : `${update.data?.length} filas cambiadas`,
  )
  const remove = await b.supabase
    .from('reference_foods')
    .delete()
    .eq('reference_db', 'usda_fdc')
    .select('id')
  const afterDelete = await countSeed()
  check(
    'Nadie puede borrar reference_foods',
    (remove.error !== null || (remove.data?.length ?? 0) === 0) &&
      afterDelete.error === null &&
      afterDelete.count === seeded.count,
    `${seeded.count} filas antes, ${afterDelete.count} después`,
  )
}

// --- Column privileges: records are not edited ---------------------------------

console.log('\nRegistros inmutables (privilegios por columna)')
{
  const editMeal = await a.supabase
    .from('meals')
    .update({ total_carbs_g: 1 })
    .eq('id', mealA.id)
  check(
    'meals: A no puede editar otra columna que deleted_at',
    editMeal.error !== null,
  )
  const softDelete = await a.supabase
    .from('meals')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', mealA.id)
    .select()
  check(
    'meals: A sí puede borrar lógicamente su comida',
    softDelete.error === null && softDelete.data?.length === 1,
    softDelete.error?.message,
  )
  const deleteMeal = await a.supabase.from('meals').delete().eq('id', mealA.id)
  check('meals: nadie puede borrar físicamente', deleteMeal.error !== null)
  const editItem = await a.supabase
    .from('meal_items')
    .update({ grams: 1 })
    .eq('id', itemA.id)
  check('meal_items: no se pueden editar', editItem.error !== null)
  const deleteItem = await a.supabase
    .from('meal_items')
    .delete()
    .eq('id', itemA.id)
  check('meal_items: no se pueden borrar', deleteItem.error !== null)
  const deleteFood = await a.supabase.from('foods').delete().eq('id', foodA.id)
  check('foods: no se pueden borrar (se archivan)', deleteFood.error !== null)
  const resetCap = await a.supabase
    .from('vision_requests')
    .delete()
    .eq('user_id', a.id)
  check(
    'vision_requests: no se pueden borrar (el tope no se resetea)',
    resetCap.error !== null,
  )
  const changeOwner = await a.supabase
    .from('user_settings')
    .update({ user_id: b.id })
    .eq('user_id', a.id)
  check(
    'user_settings: no se puede cambiar el user_id',
    changeOwner.error !== null,
  )
}

// --- libre_sessions: only the Edge Function, with the secret key ---------------
// authenticated has no privileges at all, so every call must fail (an empty
// result would also pass on an empty table and hide a wrong grant).

console.log('\nlibre_sessions: ningún usuario la lee ni la escribe')
{
  const read = await a.supabase.from('libre_sessions').select('*')
  check(
    'libre_sessions: A no lee nada (ni su propia fila)',
    read.error !== null,
    `${read.data?.length} filas`,
  )
  const insert = await a.supabase.from('libre_sessions').insert({
    user_id: a.id,
    login_error: 'rls-check',
  })
  check('libre_sessions: A no puede insertar su fila', insert.error !== null)
  const update = await a.supabase
    .from('libre_sessions')
    .update({ login_error: 'rls-check' })
    .eq('user_id', a.id)
    .select()
  check('libre_sessions: A no puede actualizar', update.error !== null)
  const remove = await a.supabase
    .from('libre_sessions')
    .delete()
    .eq('user_id', a.id)
    .select()
  check('libre_sessions: A no puede borrar', remove.error !== null)
}

// --- libre_accounts: only the Edge Function, with the secret key ---------------
// Same as libre_sessions: it holds the encrypted LibreLink credentials, and
// authenticated has no privileges at all.

console.log('\nlibre_accounts: ningún usuario la lee ni la escribe')
{
  const read = await a.supabase.from('libre_accounts').select('*')
  check(
    'libre_accounts: A no lee nada (ni su propia fila)',
    read.error !== null,
    `${read.data?.length} filas`,
  )
  const insert = await a.supabase.from('libre_accounts').insert({
    user_id: a.id,
    iv: 'x',
    ciphertext: 'x',
  })
  check('libre_accounts: A no puede insertar su fila', insert.error !== null)
  const update = await a.supabase
    .from('libre_accounts')
    .update({ iv: 'x' })
    .eq('user_id', a.id)
    .select()
  check('libre_accounts: A no puede actualizar', update.error !== null)
  const remove = await a.supabase
    .from('libre_accounts')
    .delete()
    .eq('user_id', a.id)
    .select()
  check('libre_accounts: A no puede borrar', remove.error !== null)
}

// --- nightscout_accounts: only the Edge Function, with the secret key ----------
// Same as libre_accounts: it holds the encrypted Nightscout site and key, and
// authenticated has no privileges at all.

console.log('\nnightscout_accounts: ningún usuario la lee ni la escribe')
{
  const read = await a.supabase.from('nightscout_accounts').select('*')
  check(
    'nightscout_accounts: A no lee nada (ni su propia fila)',
    read.error !== null,
    `${read.data?.length} filas`,
  )
  const insert = await a.supabase.from('nightscout_accounts').insert({
    user_id: a.id,
    iv: 'x',
    ciphertext: 'x',
  })
  check(
    'nightscout_accounts: A no puede insertar su fila',
    insert.error !== null,
  )
  const update = await a.supabase
    .from('nightscout_accounts')
    .update({ iv: 'x' })
    .eq('user_id', a.id)
    .select()
  check('nightscout_accounts: A no puede actualizar', update.error !== null)
  const remove = await a.supabase
    .from('nightscout_accounts')
    .delete()
    .eq('user_id', a.id)
    .select()
  check('nightscout_accounts: A no puede borrar', remove.error !== null)
}

// --- dexcom_accounts: only the Edge Function, with the secret key ----------
// Same as libre_accounts: it holds the encrypted Dexcom account and the
// session, and authenticated has no privileges at all.

console.log('\ndexcom_accounts: ningún usuario la lee ni la escribe')
{
  const read = await a.supabase.from('dexcom_accounts').select('*')
  check(
    'dexcom_accounts: A no lee nada (ni su propia fila)',
    read.error !== null,
    `${read.data?.length} filas`,
  )
  const insert = await a.supabase.from('dexcom_accounts').insert({
    user_id: a.id,
    iv: 'x',
    ciphertext: 'x',
  })
  check('dexcom_accounts: A no puede insertar su fila', insert.error !== null)
  const update = await a.supabase
    .from('dexcom_accounts')
    .update({ iv: 'x' })
    .eq('user_id', a.id)
    .select()
  check('dexcom_accounts: A no puede actualizar', update.error !== null)
  const remove = await a.supabase
    .from('dexcom_accounts')
    .delete()
    .eq('user_id', a.id)
    .select()
  check('dexcom_accounts: A no puede borrar', remove.error !== null)
}

// --- glucose_readings: the user reads their own; only the function writes ----
// Only glucose-latest inserts rows, so the table may be empty for A: B
// reading A's rows must give none without error, and every write of A must
// fail (authenticated only has select).

console.log('\nglucose_readings: cada uno lee las suyas y nadie escribe')
{
  const readA = await a.supabase
    .from('glucose_readings')
    .select('*')
    .eq('user_id', a.id)
  check(
    'glucose_readings: A lee las suyas sin error',
    readA.error === null,
    readA.error?.message,
  )
  const readB = await b.supabase
    .from('glucose_readings')
    .select('*')
    .eq('user_id', a.id)
  check(
    'glucose_readings: B no ve las de A',
    readB.error === null && readB.data.length === 0,
    readB.error?.message ?? `${readB.data?.length} filas`,
  )
  const insert = await a.supabase.from('glucose_readings').insert({
    user_id: a.id,
    measured_at: new Date().toISOString(),
    mgdl: 100,
  })
  check('glucose_readings: A no puede insertar', insert.error !== null)
  const update = await a.supabase
    .from('glucose_readings')
    .update({ mgdl: 101 })
    .eq('user_id', a.id)
    .select()
  check('glucose_readings: A no puede actualizar', update.error !== null)
  const remove = await a.supabase
    .from('glucose_readings')
    .delete()
    .eq('user_id', a.id)
    .select()
  check('glucose_readings: A no puede borrar', remove.error !== null)
}

// --- prune_glucose_readings: only the function --------------------------------
// It deletes the readings older than the cutoff outside the window of each
// meal (#123), and only glucose-latest (service_role) may call it. The cutoff
// is far in the past, so even if a call got through it would delete nothing.

console.log('\nprune_glucose_readings: solo la función')
{
  const cutoff = '1970-01-01T00:00:00Z'
  const own = await a.supabase.rpc('prune_glucose_readings', {
    target_user: a.id,
    cutoff,
  })
  check(
    'prune_glucose_readings: A no puede llamarla con su id',
    own.error !== null,
  )
  const other = await a.supabase.rpc('prune_glucose_readings', {
    target_user: b.id,
    cutoff,
  })
  check(
    'prune_glucose_readings: A no puede llamarla con el id de B',
    other.error !== null,
  )
  const anonymous = await anon.rpc('prune_glucose_readings', {
    target_user: a.id,
    cutoff,
  })
  check(
    'prune_glucose_readings: sin sesión no se puede llamar',
    anonymous.error !== null,
  )
}

// --- glucose-latest without a user --------------------------------------------
// It is deployed without the platform's JWT check (spec §9.8): only the
// secret key is the scheduled sync, so the publishable key alone gets a 401.

console.log('\nglucose-latest: sin usuario')
{
  const response = await fetch(`${url}/functions/v1/glucose-latest`, {
    method: 'POST',
    headers: { apikey: key, 'content-type': 'application/json' },
    body: '{}',
  })
  check(
    'glucose-latest: con la key publicable y sin sesión da 401',
    response.status === 401,
    `HTTP ${response.status}`,
  )
}

// --- glucose-latest with B, who has no LibreLink account -------------------------
// Connecting with made-up credentials is not tested: it would call
// LibreLinkUp. Disconnecting without an account is harmless.

console.log('\nglucose-latest: B sin cuenta de LibreLink')
{
  async function callAsB(body?: string) {
    const response = await fetch(`${url}/functions/v1/glucose-latest`, {
      method: 'POST',
      headers: {
        apikey: key,
        authorization: `Bearer ${b.token}`,
        'content-type': 'application/json',
      },
      body,
    })
    const json: unknown = await response.json().catch(() => null)
    return { status: response.status, json }
  }
  function errorCode(json: unknown) {
    if (typeof json !== 'object' || json === null || !('error' in json)) return
    const { error } = json
    if (typeof error !== 'object' || error === null || !('code' in error))
      return
    return error.code
  }

  const latest = await callAsB()
  check(
    'glucose-latest: B sin cuenta da 503 GLUCOSE_NOT_CONFIGURED',
    latest.status === 503 &&
      errorCode(latest.json) === 'GLUCOSE_NOT_CONFIGURED',
    `HTTP ${latest.status} ${JSON.stringify(latest.json)}`,
  )
  const disconnect = await callAsB('{"action":"disconnect"}')
  check(
    'glucose-latest: B puede desconectar aunque no tenga cuenta',
    disconnect.status === 200 &&
      typeof disconnect.json === 'object' &&
      disconnect.json !== null &&
      'ok' in disconnect.json &&
      disconnect.json.ok === true,
    `HTTP ${disconnect.status} ${JSON.stringify(disconnect.json)}`,
  )
  const unknownAction = await callAsB('{"action":"nope"}')
  check(
    'glucose-latest: una acción desconocida da 400 INVALID_REQUEST',
    unknownAction.status === 400 &&
      errorCode(unknownAction.json) === 'INVALID_REQUEST',
    `HTTP ${unknownAction.status} ${JSON.stringify(unknownAction.json)}`,
  )
  const emptyEmail = await callAsB(
    '{"action":"connect","email":"","password":"x"}',
  )
  check(
    'glucose-latest: conectar sin email da 400 INVALID_REQUEST',
    emptyEmail.status === 400 &&
      errorCode(emptyEmail.json) === 'INVALID_REQUEST',
    `HTTP ${emptyEmail.status} ${JSON.stringify(emptyEmail.json)}`,
  )
}

// --- workout_keys: each user sees and replaces only their own key ---------------
// Regenerating deletes the row and inserts a new one (there is no update).

console.log('\nworkout_keys: cada uno ve y cambia solo su clave')
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const workoutKeyA = must(
  await a.supabase.rpc('regenerate_workout_key'),
  'clave de ejercicio de A',
) as string
{
  check(
    'workout_keys: A regenera y recibe un uuid',
    UUID.test(workoutKeyA),
    String(workoutKeyA),
  )
}
const secondKeyA = must(
  await a.supabase.rpc('regenerate_workout_key'),
  'segunda clave de ejercicio de A',
) as string
const workoutKeyB = must(
  await b.supabase.rpc('regenerate_workout_key'),
  'clave de ejercicio de B',
) as string
{
  const rows = await a.supabase
    .from('workout_keys')
    .select('user_id, key')
    .eq('user_id', a.id)
  check(
    'workout_keys: al regenerar otra vez recibe otra clave y queda una sola fila',
    UUID.test(secondKeyA) &&
      secondKeyA !== workoutKeyA &&
      rows.error === null &&
      rows.data.length === 1 &&
      rows.data[0]?.key === secondKeyA,
    rows.error?.message ?? `${rows.data?.length} filas`,
  )
  check(
    'workout_keys: A lee su clave',
    rows.error === null && rows.data.length === 1,
    rows.error?.message,
  )
  const readB = await b.supabase
    .from('workout_keys')
    .select('*')
    .eq('user_id', a.id)
  check(
    'workout_keys: B no ve la de A',
    readB.error === null && readB.data.length === 0,
    readB.error?.message ?? `${readB.data?.length} filas`,
  )
  const insertB = await b.supabase
    .from('workout_keys')
    .insert({ user_id: a.id })
  check(
    'workout_keys: B no puede insertar con el user_id de A',
    insertB.error !== null,
  )
  await b.supabase.from('workout_keys').delete().eq('user_id', a.id)
  const after = await a.supabase
    .from('workout_keys')
    .select('key')
    .eq('user_id', a.id)
  check(
    'workout_keys: B no puede borrar la de A (sigue estando)',
    after.error === null &&
      after.data.length === 1 &&
      after.data[0]?.key === secondKeyA,
    after.error?.message ?? `${after.data?.length} filas`,
  )
  const update = await a.supabase
    .from('workout_keys')
    .update({ key: crypto.randomUUID() })
    .eq('user_id', a.id)
    .select()
  check(
    'workout_keys: A no puede cambiar su clave con update',
    update.error !== null,
  )
  const anonymous = await anon.rpc('regenerate_workout_key')
  check(
    'workout_keys: sin sesión no se puede llamar a regenerate_workout_key',
    anonymous.error !== null,
  )
}

// --- workouts: the user reads their own; only the function writes ---------------

console.log('\nworkouts: cada uno lee los suyos y nadie escribe')
{
  const readA = await a.supabase
    .from('workouts')
    .select('*')
    .eq('user_id', a.id)
  check(
    'workouts: A lee los suyos sin error',
    readA.error === null,
    readA.error?.message,
  )
  const insert = await a.supabase.from('workouts').insert({
    user_id: a.id,
    external_id: 'rls-check-insert',
    activity_type: 'Caminata',
    started_at: '2026-01-01T10:00:00Z',
    ended_at: '2026-01-01T10:30:00Z',
  })
  check('workouts: A no puede insertar', insert.error !== null)
  const update = await a.supabase
    .from('workouts')
    .update({ active_kcal: 1 })
    .eq('user_id', a.id)
    .select()
  check('workouts: A no puede actualizar', update.error !== null)
  const remove = await a.supabase
    .from('workouts')
    .delete()
    .eq('user_id', a.id)
    .select()
  check('workouts: A no puede borrar', remove.error !== null)
}

// --- record-workout: the shortcut, with the personal key --------------------------
// Users cannot delete their workouts, so each run uses its own ids.

console.log('\nrecord-workout: solo con la clave de su dueño')
{
  const runId = `rls-check-${Date.now()}`
  const post = (workoutKey: string | null, body: unknown) =>
    fetch(`${url}/functions/v1/record-workout`, {
      method: 'POST',
      headers: {
        apikey: key,
        'content-type': 'application/json',
        ...(workoutKey === null ? {} : { 'x-workout-key': workoutKey }),
      },
      body: JSON.stringify(body),
    })
  const workout = (id: string, activeKcal: number) => ({
    id,
    type: 'Caminata',
    start: '2026-01-01T10:00:00-03:00',
    end: '2026-01-01T10:45:00-03:00',
    active_kcal: activeKcal,
    distance_km: 3.2,
  })
  const rowsOf = (supabase: SupabaseClient, id: string) =>
    supabase
      .from('workouts')
      .select('user_id, active_kcal')
      .eq('external_id', id)

  const noHeader = await post(null, workout(runId, 100))
  check(
    'record-workout: sin header da 401',
    noHeader.status === 401,
    `HTTP ${noHeader.status}`,
  )
  const unknownKey = await post(crypto.randomUUID(), workout(runId, 100))
  check(
    'record-workout: con una clave inventada da 401',
    unknownKey.status === 401,
    `HTTP ${unknownKey.status}`,
  )
  const notUuid = await post('no-es-una-clave', workout(runId, 100))
  check(
    'record-workout: con un header que no es uuid da 401',
    notUuid.status === 401,
    `HTTP ${notUuid.status}`,
  )
  const replacedKey = await post(workoutKeyA, workout(runId, 100))
  check(
    'record-workout: con la clave anterior de A (ya regenerada) da 401',
    replacedKey.status === 401,
    `HTTP ${replacedKey.status}`,
  )

  const first = await post(secondKeyA, workout(runId, 100))
  const seenByA = await rowsOf(a.supabase, runId)
  const seenByB = await rowsOf(b.supabase, runId)
  check(
    'record-workout: con la clave de A da 200 y A lo ve',
    first.status === 200 &&
      seenByA.data?.length === 1 &&
      seenByA.data[0]?.user_id === a.id,
    `HTTP ${first.status}, ${seenByA.error?.message ?? seenByA.data?.length} filas`,
  )
  check(
    'record-workout: B no ve el entrenamiento de A',
    seenByB.error === null && seenByB.data.length === 0,
    seenByB.error?.message ?? `${seenByB.data?.length} filas`,
  )

  const second = await post(secondKeyA, workout(runId, 250))
  const afterSecond = await rowsOf(a.supabase, runId)
  check(
    'record-workout: el mismo id dos veces deja una fila, con lo último',
    second.status === 200 &&
      afterSecond.data?.length === 1 &&
      afterSecond.data[0]?.active_kcal === 250,
    `HTTP ${second.status}, ${JSON.stringify(afterSecond.data)}`,
  )

  const fromB = await post(workoutKeyB, workout(runId, 80))
  const ofB = await rowsOf(b.supabase, runId)
  const ofA = await rowsOf(a.supabase, runId)
  check(
    'record-workout: B manda el mismo id y queda una fila suya, sin tocar la de A',
    fromB.status === 200 &&
      ofB.data?.length === 1 &&
      ofB.data[0]?.user_id === b.id &&
      ofB.data[0]?.active_kcal === 80 &&
      ofA.data?.length === 1 &&
      ofA.data[0]?.active_kcal === 250,
    `HTTP ${fromB.status}, B ${JSON.stringify(ofB.data)}, A ${JSON.stringify(ofA.data)}`,
  )

  const invalidId = `${runId}-invalido`
  const invalid = await post(secondKeyA, { id: invalidId, type: 'Caminata' })
  const reversedId = `${runId}-al-reves`
  const reversed = await post(secondKeyA, {
    ...workout(reversedId, 100),
    start: '2026-01-01T11:00:00-03:00',
    end: '2026-01-01T10:00:00-03:00',
  })
  const leftovers = await a.supabase
    .from('workouts')
    .select('external_id')
    .in('external_id', [invalidId, reversedId])
  check(
    'record-workout: un cuerpo inválido da 400 y no deja fila',
    invalid.status === 400 &&
      leftovers.error === null &&
      !leftovers.data.some((row) => row.external_id === invalidId),
    `HTTP ${invalid.status}`,
  )
  check(
    'record-workout: un fin anterior al inicio da 400 y no deja fila',
    reversed.status === 400 &&
      leftovers.error === null &&
      !leftovers.data.some((row) => row.external_id === reversedId),
    `HTTP ${reversed.status}`,
  )

  // The run's keys must not stay valid.
  await a.supabase.rpc('regenerate_workout_key')
  await b.supabase.rpc('regenerate_workout_key')
}

// --- Anonymous access -----------------------------------------------------------

console.log('\nSin sesión')
for (const table of [
  'user_settings',
  'foods',
  'reference_foods',
  'meals',
  'meal_items',
  'vision_requests',
  'libre_sessions',
  'libre_accounts',
  'nightscout_accounts',
  'dexcom_accounts',
  'glucose_readings',
  'workouts',
  'workout_keys',
]) {
  const { data, error } = await anon.from(table).select('*').limit(1)
  check(
    `${table}: sin sesión no se lee nada`,
    error !== null || data?.length === 0,
  )
}

// --- Safety-net CHECKs ----------------------------------------------------------

console.log('\nControles de la base (red de seguridad)')
{
  const base = {
    meal_id: mealA.id,
    food_id: foodA.id,
    food_name: 'x',
    food_source: 'manual',
    food_state: 'raw_cooked',
    carbs_per_100g: 78,
    cooking_factor: 2.6,
    effective_carbs_per_100g: 30,
  }
  const units = await a.supabase.from('meal_items').insert({
    ...base,
    position: 1,
    quantity_mode: 'units',
    units: 2,
    unit_weight_g: 50,
    grams: 100,
    carbs_g: 30,
  })
  check(
    'meal_items: rechaza unidades en un alimento raw_cooked',
    units.error !== null,
  )
  const wrongCarbs = await a.supabase.from('meal_items').insert({
    ...base,
    position: 2,
    quantity_mode: 'grams',
    grams: 250,
    carbs_g: 80,
  })
  check(
    'meal_items: rechaza HC que no coinciden con gramos × HC/100 g',
    wrongCarbs.error !== null,
  )
  const wrongEffective = await a.supabase.from('meal_items').insert({
    ...base,
    position: 3,
    quantity_mode: 'grams',
    grams: 100,
    effective_carbs_per_100g: 78,
    carbs_g: 78,
  })
  check(
    'meal_items: rechaza un HC efectivo que ignora el factor',
    wrongEffective.error !== null,
  )
  const wrongDose = await a.supabase.from('meals').insert({
    eaten_at: new Date().toISOString(),
    carb_ratio_g_per_unit: 15,
    total_carbs_g: 75,
    calculated_dose_units: 6,
    calc_version: '1',
  })
  check(
    'meals: rechaza una dosis que no coincide con HC ÷ ratio',
    wrongDose.error !== null,
  )
  const factorAsEaten = await a.supabase.from('foods').insert({
    name: 'x',
    source: 'manual',
    notes: 'x',
    state: 'as_eaten',
    carbs_per_100g: 10,
    cooking_factor: 2,
  })
  check(
    'foods: rechaza factor de cocción en un alimento as_eaten',
    factorAsEaten.error !== null,
  )
  const carbsOver100 = await a.supabase.from('foods').insert({
    name: 'x',
    source: 'manual',
    notes: 'x',
    state: 'as_eaten',
    carbs_per_100g: 101,
  })
  check(
    'foods: rechaza más de 100 g de HC por 100 g',
    carbsOver100.error !== null,
  )
  // Positive case (spec §14 #49): the note of a manual food is optional.
  // The row is removed with the test user, like the rest of A's data.
  const manualWithoutNote = await a.supabase.from('foods').insert({
    name: 'x',
    source: 'manual',
    state: 'as_eaten',
    carbs_per_100g: 10,
  })
  check(
    'foods: acepta un alimento manual sin nota',
    manualWithoutNote.error === null,
    manualWithoutNote.error?.message,
  )
  // The preferences (plan M19): each wrong value is rejected, so A's row
  // does not change.
  for (const [description, values] of [
    ['un período del gráfico que no existe', { chart_default_period: '48' }],
    [
      'un rango con el primero mayor que el segundo',
      { range_low_mgdl: 200, range_high_mgdl: 150 },
    ],
    [
      'la línea roja por encima del comienzo de la franja',
      { range_low_mgdl: 80, range_high_mgdl: 170, low_line_mgdl: 90 },
    ],
    ['un rango fuera de 40 a 300', { range_high_mgdl: 301 }],
    ['un nombre de insulina vacío', { rapid_insulin_name: '' }],
    [
      'un nombre de insulina con espacios al principio',
      { rapid_insulin_name: ' x' },
    ],
    ['cambiar updated_at', { updated_at: '2020-01-01T00:00:00Z' }],
    [
      'un nombre de insulina de más de 24 caracteres',
      { basal_insulin_name: 'x'.repeat(25) },
    ],
    [
      'una tabla de referencia que no se ofrece',
      { reference_tables: ['argenfoods'] },
    ],
    ['una tabla de referencia que no existe', { reference_tables: ['x'] }],
  ] as const) {
    const wrong = await a.supabase
      .from('user_settings')
      .update(values)
      .eq('user_id', a.id)
    check(`user_settings: rechaza ${description}`, wrong.error !== null)
  }
}

// --- create_meal (spec §7.2) ---------------------------------------------------

console.log('\ncreate_meal')
{
  // A valid meal of one item: 250 g of A's rice, 75 g HC, ratio 15, dose 5.
  const mealOf = (foodId: string) => ({
    meal: {
      eaten_at: new Date().toISOString(),
      carb_ratio_g_per_unit: 15,
      total_carbs_g: 75,
      calculated_dose_units: 5,
      applied_dose_units: 5,
      calc_version: '1',
    },
    items: [
      {
        food_id: foodId,
        position: 0,
        food_name: 'rls-check arroz',
        food_brand: null,
        food_source: 'manual',
        food_state: 'raw_cooked',
        quantity_mode: 'grams',
        units: null,
        unit_weight_g: null,
        grams: 250,
        carbs_per_100g: 78,
        cooking_factor: 2.6,
        effective_carbs_per_100g: 30,
        carbs_g: 75,
      },
    ],
  })
  const countMeals = async (who: typeof a) => {
    const { count } = await who.supabase
      .from('meals')
      .select('id', { count: 'exact', head: true })
    return count
  }

  const created = await a.supabase.rpc('create_meal', {
    payload: mealOf(foodA.id),
  })
  const createdId = typeof created.data === 'string' ? created.data : ''
  const saved = await a.supabase
    .from('meals')
    .select('user_id, meal_items(id)')
    .eq('id', createdId)
    .maybeSingle()
  check(
    'create_meal: A guarda una comida con su ítem',
    created.error === null &&
      saved.data?.user_id === a.id &&
      saved.data.meal_items.length === 1,
    created.error?.message ?? saved.error?.message,
  )

  const foodB = must(
    await b.supabase
      .from('foods')
      .insert({
        name: 'rls-check arroz de B',
        source: 'manual',
        state: 'raw_cooked',
        carbs_per_100g: 78,
        cooking_factor: 2.6,
      })
      .select()
      .single(),
    'food de B',
  )
  const withOwner = mealOf(foodB.id)
  const spoofed = await b.supabase.rpc('create_meal', {
    payload: { ...withOwner, meal: { ...withOwner.meal, user_id: a.id } },
  })
  const spoofedId = typeof spoofed.data === 'string' ? spoofed.data : ''
  const seenByA = await a.supabase
    .from('meals')
    .select('id')
    .eq('id', spoofedId)
  const seenByB = await b.supabase
    .from('meals')
    .select('user_id')
    .eq('id', spoofedId)
    .maybeSingle()
  check(
    'create_meal: ignora un user_id en el payload (la comida es de quien la guarda)',
    spoofed.error === null &&
      seenByA.data?.length === 0 &&
      seenByB.data?.user_id === b.id,
    spoofed.error?.message,
  )

  const bBefore = await countMeals(b)
  const foreignFood = await b.supabase.rpc('create_meal', {
    payload: mealOf(foodA.id),
  })
  check(
    'create_meal: B no puede usar un alimento de A, y no queda la comida',
    foreignFood.error !== null && (await countMeals(b)) === bBefore,
  )

  const aBefore = await countMeals(a)
  const valid = mealOf(foodA.id)
  const [item] = valid.items
  if (item === undefined) throw new Error('no item')
  const rejected: [string, unknown][] = [
    [
      'rechaza un total que no es la suma de los ítems',
      {
        ...valid,
        meal: { ...valid.meal, total_carbs_g: 90, calculated_dose_units: 6 },
      },
    ],
    [
      'rechaza una dosis que no coincide con HC ÷ ratio',
      { ...valid, meal: { ...valid.meal, calculated_dose_units: 6 } },
    ],
    ['rechaza una comida sin ítems', { ...valid, items: [] }],
    ['rechaza un payload sin ítems', { meal: valid.meal }],
    [
      'rechaza un ratio de 0 (no divide por cero)',
      { ...valid, meal: { ...valid.meal, carb_ratio_g_per_unit: 0 } },
    ],
    [
      // The total and the dose match the items, but the second item breaks
      // a CHECK of meal_items: the meal and the first item are not kept.
      'si falla un ítem no queda nada (atómica)',
      {
        meal: {
          ...valid.meal,
          total_carbs_g: 155,
          calculated_dose_units: 155 / 15,
        },
        items: [item, { ...item, position: 1, carbs_g: 80 }],
      },
    ],
  ]
  for (const [description, payload] of rejected) {
    const { error } = await a.supabase.rpc('create_meal', { payload })
    check(`create_meal: ${description}`, error !== null)
  }
  check(
    'create_meal: las llamadas rechazadas no dejaron comidas',
    (await countMeals(a)) === aBefore,
  )

  const anonymous = await anon.rpc('create_meal', { payload: valid })
  check('create_meal: sin sesión no se puede llamar', anonymous.error !== null)

  // A meal as the app builds it: the numbers come from calculateMeal, as
  // unrounded doubles (grams, units and cooked), and the ratio does not
  // divide evenly. They have to be saved and read back exactly.
  const ratio = 13
  const inputs: MealItemInput[] = [
    {
      foodState: 'as_eaten',
      carbsPer100g: 20.2,
      weighedAs: 'cooked',
      cookingFactor: null,
      unitWeightG: null,
      quantityMode: 'grams',
      quantity: 120,
    },
    {
      foodState: 'as_eaten',
      carbsPer100g: 58,
      weighedAs: 'cooked',
      cookingFactor: null,
      unitWeightG: 45,
      quantityMode: 'units',
      quantity: 0.5,
    },
    {
      foodState: 'raw_cooked',
      carbsPer100g: 78,
      weighedAs: 'cooked',
      cookingFactor: 2.6,
      unitWeightG: null,
      quantityMode: 'grams',
      quantity: 250,
    },
  ]
  const result = calculateMeal(inputs, {
    carbRatioGPerUnit: ratio,
    maxDoseWarningUnits: null,
    maxItemGramsWarning: 500,
  })
  if (!result.ok) throw new Error('the meal of the check does not calculate')
  const appItems = inputs.map((input, position) => {
    const calculated = result.items[position]
    if (calculated === undefined) throw new Error('no calculated item')
    return {
      food_id: foodA.id,
      position,
      food_name: `rls-check ítem ${position}`,
      food_brand: null,
      food_source: 'manual',
      food_state: input.foodState,
      quantity_mode: input.quantityMode,
      units: input.quantityMode === 'units' ? input.quantity : null,
      unit_weight_g: input.quantityMode === 'units' ? input.unitWeightG : null,
      grams: calculated.grams,
      carbs_per_100g: input.carbsPer100g,
      weighed_as: input.weighedAs,
      cooking_factor: input.cookingFactor,
      effective_carbs_per_100g: calculated.effectiveCarbsPer100g,
      carbs_g: calculated.carbsG,
    }
  })
  const appMeal = await a.supabase.rpc('create_meal', {
    payload: {
      meal: {
        eaten_at: new Date().toISOString(),
        carb_ratio_g_per_unit: ratio,
        total_carbs_g: result.totalCarbsG,
        calculated_dose_units: result.doseUnits,
        applied_dose_units: result.doseUnits,
        calc_version: CALC_VERSION,
      },
      items: appItems,
    },
  })
  const appMealId = typeof appMeal.data === 'string' ? appMeal.data : ''
  const savedMeal = await a.supabase
    .from('meals')
    .select('total_carbs_g, calculated_dose_units, applied_dose_units')
    .eq('id', appMealId)
    .maybeSingle()
  const savedItems = await a.supabase
    .from('meal_items')
    .select(
      'position, quantity_mode, units, grams, effective_carbs_per_100g, carbs_g',
    )
    .eq('meal_id', appMealId)
    .order('position')
  check(
    'create_meal: guarda una comida de 3 ítems como la arma la app, sin redondear y en orden',
    appMeal.error === null &&
      savedMeal.data?.total_carbs_g === result.totalCarbsG &&
      savedMeal.data.calculated_dose_units === result.doseUnits &&
      savedMeal.data.applied_dose_units === result.doseUnits &&
      JSON.stringify(savedItems.data) ===
        JSON.stringify(
          appItems.map((row) => ({
            position: row.position,
            quantity_mode: row.quantity_mode,
            units: row.units,
            grams: row.grams,
            effective_carbs_per_100g: row.effective_carbs_per_100g,
            carbs_g: row.carbs_g,
          })),
        ),
    appMeal.error?.message ??
      JSON.stringify({ sent: result, saved: savedMeal.data, savedItems }),
  )

  // Weighed raw (UX-255): the carbs of the raw food as they are, without a
  // factor. 100 g of rice are 78 g HC.
  const rawItem = {
    ...item,
    grams: 100,
    weighed_as: 'raw',
    cooking_factor: null,
    effective_carbs_per_100g: 78,
    carbs_g: 78,
  }
  type WeighedItem = Omit<typeof item, 'cooking_factor'> & {
    cooking_factor: number | null
    weighed_as?: string | null
  }
  const mealWith = (row: WeighedItem) => ({
    meal: {
      ...valid.meal,
      total_carbs_g: row.carbs_g,
      calculated_dose_units: row.carbs_g / 15,
    },
    items: [row],
  })
  const savedWeighing = async (id: unknown) => {
    const { data } = await a.supabase
      .from('meal_items')
      .select('weighed_as, cooking_factor, effective_carbs_per_100g')
      .eq('meal_id', typeof id === 'string' ? id : '')
      .maybeSingle()
    return data
  }
  const rawMeal = await a.supabase.rpc('create_meal', {
    payload: mealWith(rawItem),
  })
  const rawSaved = await savedWeighing(rawMeal.data)
  check(
    'create_meal: guarda un ítem pesado crudo, sin factor',
    rawMeal.error === null &&
      rawSaved?.weighed_as === 'raw' &&
      rawSaved.cooking_factor === null &&
      rawSaved.effective_carbs_per_100g === 78,
    rawMeal.error?.message,
  )
  // `item` has no weighed_as, like the items of the version before UX-255.
  const unsaidMeal = await a.supabase.rpc('create_meal', {
    payload: mealWith(item),
  })
  const unsaidSaved = await savedWeighing(unsaidMeal.data)
  check(
    'create_meal: un ítem que no dice cómo se pesó se guarda como cocido',
    unsaidMeal.error === null &&
      unsaidSaved?.weighed_as === 'cooked' &&
      unsaidSaved.cooking_factor === 2.6,
    unsaidMeal.error?.message,
  )
  // Each one is valid but for the rule it breaks. 23514 is a CHECK violation.
  const rejectedWeighings: [string, WeighedItem][] = [
    ['un ítem crudo con factor', { ...rawItem, cooking_factor: 2.6 }],
    ['un ítem cocido sin factor', { ...rawItem, weighed_as: 'cooked' }],
    [
      'un ítem sin factor que no dice cómo se pesó',
      { ...rawItem, weighed_as: null },
    ],
    ['un ítem as_eaten pesado crudo', { ...rawItem, food_state: 'as_eaten' }],
    [
      'un ítem crudo con los HC del cocido',
      { ...rawItem, effective_carbs_per_100g: 30, carbs_g: 30 },
    ],
    ['otra forma de pesar', { ...rawItem, weighed_as: 'frozen' }],
  ]
  const beforeWeighings = await countMeals(a)
  for (const [description, row] of rejectedWeighings) {
    const { error } = await a.supabase.rpc('create_meal', {
      payload: mealWith(row),
    })
    check(
      `create_meal: rechaza ${description}`,
      error?.code === '23514',
      error?.message,
    )
  }
  check(
    'create_meal: los ítems rechazados por cómo se pesaron no dejaron comidas',
    (await countMeals(a)) === beforeWeighings,
  )

  const withoutApplied = mealOf(foodA.id)
  const noApplied = await a.supabase.rpc('create_meal', {
    payload: {
      ...withoutApplied,
      meal: { ...withoutApplied.meal, applied_dose_units: null },
    },
  })
  const noAppliedSaved = await a.supabase
    .from('meals')
    .select('applied_dose_units')
    .eq('id', typeof noApplied.data === 'string' ? noApplied.data : '')
    .maybeSingle()
  check(
    'create_meal: acepta una comida sin dosis aplicada (queda null)',
    noApplied.error === null &&
      noAppliedSaved.data !== null &&
      noAppliedSaved.data.applied_dose_units === null,
    noApplied.error?.message,
  )

  // The item is a copy of the food (spec §6.6): archiving the food after
  // choosing it does not stop the meal from being saved.
  const archived = must(
    await a.supabase
      .from('foods')
      .insert({
        name: 'rls-check archivado',
        source: 'manual',
        state: 'raw_cooked',
        carbs_per_100g: 78,
        cooking_factor: 2.6,
      })
      .select()
      .single(),
    'food archivado de A',
  )
  const archive = await a.supabase
    .from('foods')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', archived.id)
  const withArchived = await a.supabase.rpc('create_meal', {
    payload: mealOf(archived.id),
  })
  check(
    'create_meal: acepta un ítem de un alimento ya archivado',
    archive.error === null && withArchived.error === null,
    archive.error?.message ?? withArchived.error?.message,
  )

  // The key of the meal (M3 and M4): the same meal saved twice with the same
  // key is a single meal; another user with the same key gets their own.
  const clientKey = crypto.randomUUID()
  const keyed = mealOf(foodA.id)
  const withKey = { ...keyed, meal: { ...keyed.meal, client_key: clientKey } }
  const beforeKeyed = await countMeals(a)
  const [first, second] = await Promise.all([
    a.supabase.rpc('create_meal', { payload: withKey }),
    a.supabase.rpc('create_meal', { payload: withKey }),
  ])
  const third = await a.supabase.rpc('create_meal', { payload: withKey })
  const keyedRows = await a.supabase
    .from('meals')
    .select('id, meal_items(id)')
    .eq('client_key', clientKey)
  check(
    'create_meal: con la misma clave (también dos a la vez) devuelve el mismo id y deja una sola comida',
    first.error === null &&
      second.error === null &&
      third.error === null &&
      typeof first.data === 'string' &&
      first.data === second.data &&
      first.data === third.data &&
      keyedRows.data?.length === 1 &&
      keyedRows.data[0]?.id === first.data &&
      keyedRows.data[0].meal_items.length === 1 &&
      (await countMeals(a)) === (beforeKeyed ?? 0) + 1,
    first.error?.message ??
      second.error?.message ??
      third.error?.message ??
      JSON.stringify(keyedRows.data),
  )

  const fromB = mealOf(foodB.id)
  const sameKeyB = await b.supabase.rpc('create_meal', {
    payload: { ...fromB, meal: { ...fromB.meal, client_key: clientKey } },
  })
  const keyedByB = await b.supabase
    .from('meals')
    .select('id, user_id')
    .eq('client_key', clientKey)
  check(
    'create_meal: B con la misma clave que A crea su propia comida y no recibe ni ve la de A',
    sameKeyB.error === null &&
      typeof sameKeyB.data === 'string' &&
      sameKeyB.data !== first.data &&
      keyedByB.data?.length === 1 &&
      keyedByB.data[0]?.id === sameKeyB.data &&
      keyedByB.data[0].user_id === b.id,
    sameKeyB.error?.message ?? JSON.stringify(keyedByB.data),
  )

  // A meal saved and then deleted with that key: saving it again returns
  // its id and does not create another one (spec §14 #85).
  const deletedKey = crypto.randomUUID()
  const toDelete = {
    ...keyed,
    meal: { ...keyed.meal, client_key: deletedKey },
  }
  const savedToDelete = await a.supabase.rpc('create_meal', {
    payload: toDelete,
  })
  const deleted = await a.supabase
    .from('meals')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', typeof savedToDelete.data === 'string' ? savedToDelete.data : '')
  const beforeAgain = await countMeals(a)
  const again = await a.supabase.rpc('create_meal', { payload: toDelete })
  check(
    'create_meal: con la clave de una comida borrada devuelve su id, sin crear otra',
    savedToDelete.error === null &&
      deleted.error === null &&
      again.error === null &&
      again.data === savedToDelete.data &&
      (await countMeals(a)) === beforeAgain,
    savedToDelete.error?.message ??
      deleted.error?.message ??
      again.error?.message,
  )

  // The key cannot be changed after saving (update is only deleted_at).
  const changeKey = await a.supabase
    .from('meals')
    .update({ client_key: crypto.randomUUID() })
    .eq('id', typeof first.data === 'string' ? first.data : '')
  check('meals: la clave no se puede cambiar', changeKey.error !== null)

  // --- Kinds of record (M17): insulin only, and eaten without counting ---
  const insulinOnly = {
    meal: {
      kind: 'insulin_only',
      eaten_at: new Date().toISOString(),
      applied_dose_units: 2,
    },
    items: [],
  }
  const uncounted = {
    meal: {
      kind: 'unknown_carbs',
      eaten_at: new Date().toISOString(),
      applied_dose_units: 3,
      notes: 'rls-check empanadas',
    },
    items: [],
  }
  const kindColumns =
    'user_id, kind, insulin_type, carb_ratio_g_per_unit, total_carbs_g, calculated_dose_units, applied_dose_units, calc_version, notes, meal_items(id)'
  const readKind = (id: unknown) =>
    a.supabase
      .from('meals')
      .select(kindColumns)
      .eq('id', typeof id === 'string' ? id : '')
      .maybeSingle()

  const insulinSaved = await a.supabase.rpc('create_meal', {
    payload: insulinOnly,
  })
  const insulinRow = await readKind(insulinSaved.data)
  check(
    'create_meal: A guarda solo insulina, sin valores del cálculo ni ítems',
    insulinSaved.error === null &&
      insulinRow.data?.user_id === a.id &&
      insulinRow.data.kind === 'insulin_only' &&
      // Without insulin_type (the published version): rapid (M18).
      insulinRow.data.insulin_type === 'rapid' &&
      insulinRow.data.carb_ratio_g_per_unit === null &&
      insulinRow.data.total_carbs_g === null &&
      insulinRow.data.calculated_dose_units === null &&
      insulinRow.data.calc_version === null &&
      insulinRow.data.notes === null &&
      insulinRow.data.applied_dose_units === 2 &&
      insulinRow.data.meal_items.length === 0,
    insulinSaved.error?.message ?? JSON.stringify(insulinRow.data),
  )

  const uncountedSaved = await a.supabase.rpc('create_meal', {
    payload: uncounted,
  })
  const uncountedRow = await readKind(uncountedSaved.data)
  check(
    'create_meal: A guarda algo comido sin contar, con descripción',
    uncountedSaved.error === null &&
      uncountedRow.data?.kind === 'unknown_carbs' &&
      uncountedRow.data.notes === 'rls-check empanadas' &&
      uncountedRow.data.applied_dose_units === 3 &&
      uncountedRow.data.total_carbs_g === null &&
      uncountedRow.data.calc_version === null &&
      uncountedRow.data.meal_items.length === 0,
    uncountedSaved.error?.message ?? JSON.stringify(uncountedRow.data),
  )

  const bare = await a.supabase.rpc('create_meal', {
    payload: {
      meal: { kind: 'unknown_carbs', eaten_at: new Date().toISOString() },
      items: [],
    },
  })
  const bareRow = await readKind(bare.data)
  check(
    'create_meal: acepta algo comido sin contar sin dosis ni descripción',
    bare.error === null &&
      bareRow.data?.applied_dose_units === null &&
      bareRow.data.notes === null,
    bare.error?.message,
  )

  // The published version sends no kind: it is a counted meal.
  const withoutKind = await a.supabase.rpc('create_meal', {
    payload: mealOf(foodA.id),
  })
  const withoutKindRow = await readKind(withoutKind.data)
  check(
    'create_meal: un payload sin tipo se guarda como comida contada',
    withoutKind.error === null &&
      withoutKindRow.data?.kind === 'counted' &&
      withoutKindRow.data.insulin_type === 'rapid' &&
      withoutKindRow.data.meal_items.length === 1,
    withoutKind.error?.message,
  )

  // Rapid or basal (M18, #152): basal only for insulin alone.
  const basalSaved = await a.supabase.rpc('create_meal', {
    payload: {
      ...insulinOnly,
      meal: { ...insulinOnly.meal, insulin_type: 'basal' },
    },
  })
  const basalRow = await readKind(basalSaved.data)
  check(
    'create_meal: A guarda solo insulina lenta',
    basalSaved.error === null &&
      basalRow.data?.kind === 'insulin_only' &&
      basalRow.data.insulin_type === 'basal',
    basalSaved.error?.message ?? JSON.stringify(basalRow.data),
  )
  const rapidSaved = await a.supabase.rpc('create_meal', {
    payload: {
      ...insulinOnly,
      meal: { ...insulinOnly.meal, insulin_type: 'rapid' },
    },
  })
  const rapidRow = await readKind(rapidSaved.data)
  check(
    'create_meal: A guarda solo insulina rápida',
    rapidSaved.error === null && rapidRow.data?.insulin_type === 'rapid',
    rapidSaved.error?.message ?? JSON.stringify(rapidRow.data),
  )
  const changeType = await a.supabase
    .from('meals')
    .update({ insulin_type: 'rapid' })
    .eq('id', typeof basalSaved.data === 'string' ? basalSaved.data : '')
  check(
    'meals: el tipo de insulina no se puede cambiar',
    changeType.error !== null,
  )

  const counted = mealOf(foodA.id)
  const [countedItem] = counted.items
  if (countedItem === undefined) throw new Error('no item')
  const beforeKinds = await countMeals(a)
  const rejectedKinds: [string, unknown][] = [
    [
      'rechaza solo insulina sin dosis aplicada',
      {
        ...insulinOnly,
        meal: { ...insulinOnly.meal, applied_dose_units: null },
      },
    ],
    [
      'rechaza solo insulina con dosis 0',
      { ...insulinOnly, meal: { ...insulinOnly.meal, applied_dose_units: 0 } },
    ],
    [
      'rechaza solo insulina con un ítem',
      { ...insulinOnly, items: [countedItem] },
    ],
    [
      'rechaza solo insulina con total de HC',
      { ...insulinOnly, meal: { ...insulinOnly.meal, total_carbs_g: 0 } },
    ],
    [
      'rechaza solo insulina con descripción',
      { ...insulinOnly, meal: { ...insulinOnly.meal, notes: 'x' } },
    ],
    [
      'rechaza algo comido sin contar con un ítem',
      { ...uncounted, items: [countedItem] },
    ],
    [
      'rechaza algo comido sin contar con ratio, total y dosis',
      {
        ...uncounted,
        meal: {
          ...uncounted.meal,
          carb_ratio_g_per_unit: 15,
          total_carbs_g: 75,
          calculated_dose_units: 5,
        },
      },
    ],
    [
      'rechaza algo comido sin contar con descripción vacía',
      { ...uncounted, meal: { ...uncounted.meal, notes: '' } },
    ],
    [
      'rechaza algo comido sin contar con descripción de 501 caracteres',
      { ...uncounted, meal: { ...uncounted.meal, notes: 'x'.repeat(501) } },
    ],
    [
      'rechaza algo comido sin contar con dosis negativa',
      { ...uncounted, meal: { ...uncounted.meal, applied_dose_units: -1 } },
    ],
    [
      'rechaza una comida contada sin tipo y sin ítems',
      { meal: { ...counted.meal }, items: [] },
    ],
    [
      'rechaza una comida contada con tipo y sin ítems',
      { meal: { ...counted.meal, kind: 'counted' }, items: [] },
    ],
    [
      'rechaza insulina lenta en una comida contada',
      {
        ...counted,
        meal: { ...counted.meal, kind: 'counted', insulin_type: 'basal' },
      },
    ],
    [
      'rechaza insulina lenta en algo comido sin contar',
      {
        ...uncounted,
        meal: { ...uncounted.meal, insulin_type: 'basal' },
      },
    ],
    [
      'rechaza un tipo de insulina desconocido',
      {
        ...insulinOnly,
        meal: { ...insulinOnly.meal, insulin_type: 'other' },
      },
    ],
    [
      'rechaza un tipo desconocido',
      // Without items or calculation values, so only the kind CHECK rejects it.
      { ...insulinOnly, meal: { ...insulinOnly.meal, kind: 'other' } },
    ],
  ]
  for (const [description, payload] of rejectedKinds) {
    const { error } = await a.supabase.rpc('create_meal', { payload })
    check(`create_meal: ${description}`, error !== null)
  }
  const direct = await a.supabase.from('meals').insert({
    kind: 'insulin_only',
    eaten_at: new Date().toISOString(),
    applied_dose_units: 2,
    total_carbs_g: 10,
  })
  check(
    'meals: rechaza un insert directo de solo insulina con total de HC',
    direct.error !== null,
  )
  const directBasal = await a.supabase.from('meals').insert({
    kind: 'unknown_carbs',
    eaten_at: new Date().toISOString(),
    insulin_type: 'basal',
  })
  check(
    'meals: rechaza un insert directo de insulina lenta en algo comido sin contar',
    directBasal.error !== null,
  )
  check(
    'create_meal: las llamadas rechazadas de otros tipos no dejaron registros',
    (await countMeals(a)) === beforeKinds,
  )

  const insulinNullItems = await a.supabase.rpc('create_meal', {
    payload: { meal: insulinOnly.meal, items: null },
  })
  check(
    'create_meal: acepta solo insulina con items null',
    insulinNullItems.error === null,
    insulinNullItems.error?.message,
  )

  const insulinKey = crypto.randomUUID()
  const keyedInsulin = {
    ...insulinOnly,
    meal: { ...insulinOnly.meal, client_key: insulinKey },
  }
  const firstInsulin = await a.supabase.rpc('create_meal', {
    payload: keyedInsulin,
  })
  const secondInsulin = await a.supabase.rpc('create_meal', {
    payload: keyedInsulin,
  })
  const insulinRows = await a.supabase
    .from('meals')
    .select('id')
    .eq('client_key', insulinKey)
  check(
    'create_meal: solo insulina con la misma clave dos veces devuelve el mismo id y deja un registro',
    firstInsulin.error === null &&
      secondInsulin.error === null &&
      typeof firstInsulin.data === 'string' &&
      firstInsulin.data === secondInsulin.data &&
      insulinRows.data?.length === 1,
    firstInsulin.error?.message ?? secondInsulin.error?.message,
  )

  const insulinByB = await b.supabase
    .from('meals')
    .select('id')
    .eq('id', typeof insulinSaved.data === 'string' ? insulinSaved.data : '')
  check(
    'meals: B no lee el registro de solo insulina de A',
    insulinByB.data?.length === 0,
  )

  const uncountedId =
    typeof uncountedSaved.data === 'string' ? uncountedSaved.data : ''
  const changeKind = await a.supabase
    .from('meals')
    .update({ kind: 'counted' })
    .eq('id', uncountedId)
  const changeNotes = await a.supabase
    .from('meals')
    .update({ notes: 'otra' })
    .eq('id', uncountedId)
  check(
    'meals: el tipo y la descripción no se pueden cambiar',
    changeKind.error !== null && changeNotes.error !== null,
  )
}

// --- create_entry (M18, "Anotar", spec §7.2) -----------------------------------

console.log('\ncreate_entry')
{
  const countMeals = async (who: typeof a) => {
    const { count } = await who.supabase
      .from('meals')
      .select('id', { count: 'exact', head: true })
    return count
  }
  // Each record brings its own eaten_at, which the entry replaces.
  const otherTime = '2020-01-01T00:00:00.000Z'
  const countedOf = (foodId: string) => ({
    meal: {
      kind: 'counted',
      eaten_at: otherTime,
      carb_ratio_g_per_unit: 15,
      total_carbs_g: 75,
      calculated_dose_units: 5,
      calc_version: '1',
    },
    items: [
      {
        food_id: foodId,
        position: 0,
        food_name: 'rls-check arroz',
        food_brand: null,
        food_source: 'manual',
        food_state: 'raw_cooked',
        quantity_mode: 'grams',
        units: null,
        unit_weight_g: null,
        grams: 250,
        carbs_per_100g: 78,
        cooking_factor: 2.6,
        effective_carbs_per_100g: 30,
        carbs_g: 75,
      },
    ],
  })
  const insulinOf = (insulinType: 'rapid' | 'basal', units: number) => ({
    meal: {
      kind: 'insulin_only',
      insulin_type: insulinType,
      eaten_at: otherTime,
      applied_dose_units: units,
    },
    items: [],
  })
  const entryOf = (records: unknown[], clientKey = crypto.randomUUID()) => ({
    eaten_at: new Date().toISOString(),
    client_key: clientKey,
    records,
  })
  const idsOf = (data: unknown): string[] =>
    Array.isArray(data) && data.every((id) => typeof id === 'string')
      ? data
      : []

  const full = entryOf([
    countedOf(foodA.id),
    insulinOf('rapid', 7),
    insulinOf('basal', 18),
  ])
  const saved = await a.supabase.rpc('create_entry', { payload: full })
  const savedIds = idsOf(saved.data)
  const rows = await a.supabase
    .from('meals')
    .select(
      'id, user_id, kind, insulin_type, eaten_at, applied_dose_units, meal_items(id)',
    )
    .in('id', savedIds)
  const byId = (id: string | undefined) =>
    rows.data?.find((row) => row.id === id)
  const [mealId, rapidId, basalId] = savedIds
  const meal = byId(mealId)
  const rapid = byId(rapidId)
  const basal = byId(basalId)
  check(
    'create_entry: A guarda comida contada, rápida y lenta en una llamada, con el mismo momento',
    saved.error === null &&
      savedIds.length === 3 &&
      rows.data?.length === 3 &&
      rows.data.every(
        (row) =>
          row.user_id === a.id &&
          Date.parse(row.eaten_at) === Date.parse(full.eaten_at),
      ) &&
      meal?.kind === 'counted' &&
      meal.insulin_type === 'rapid' &&
      meal.applied_dose_units === null &&
      meal.meal_items.length === 1 &&
      rapid?.kind === 'insulin_only' &&
      rapid.insulin_type === 'rapid' &&
      rapid.applied_dose_units === 7 &&
      basal?.kind === 'insulin_only' &&
      basal.insulin_type === 'basal' &&
      basal.applied_dose_units === 18,
    saved.error?.message ?? JSON.stringify(rows.data),
  )

  const beforeRetry = await countMeals(a)
  const [retry1, retry2] = await Promise.all([
    a.supabase.rpc('create_entry', { payload: full }),
    a.supabase.rpc('create_entry', { payload: full }),
  ])
  const retry3 = await a.supabase.rpc('create_entry', { payload: full })
  check(
    'create_entry: el mismo pedido otra vez (también dos a la vez) devuelve los mismos ids y no crea filas',
    retry1.error === null &&
      retry2.error === null &&
      retry3.error === null &&
      [retry1, retry2, retry3].every(
        (retry) =>
          JSON.stringify(idsOf(retry.data)) === JSON.stringify(savedIds),
      ) &&
      (await countMeals(a)) === beforeRetry,
    retry1.error?.message ?? retry2.error?.message ?? retry3.error?.message,
  )

  const uncountedOnly = await a.supabase.rpc('create_entry', {
    payload: entryOf([
      {
        meal: { kind: 'unknown_carbs', eaten_at: otherTime, notes: 'x' },
        items: [],
      },
    ]),
  })
  check(
    'create_entry: acepta un solo registro (algo comido sin contar)',
    uncountedOnly.error === null && idsOf(uncountedOnly.data).length === 1,
    uncountedOnly.error?.message,
  )

  const foodB = must(
    await b.supabase
      .from('foods')
      .insert({
        name: 'rls-check arroz de B (entry)',
        source: 'manual',
        state: 'raw_cooked',
        carbs_per_100g: 78,
        cooking_factor: 2.6,
      })
      .select()
      .single(),
    'food de B (create_entry)',
  )
  const counted = countedOf(foodA.id)
  const aBefore = await countMeals(a)
  const rejected: [string, unknown][] = [
    [
      'todo o nada: un total mal sumado no deja la insulina',
      entryOf([
        insulinOf('rapid', 7),
        {
          ...counted,
          meal: {
            ...counted.meal,
            total_carbs_g: 90,
            calculated_dose_units: 6,
          },
        },
      ]),
    ],
    [
      'todo o nada: una lenta en una comida no deja nada',
      entryOf([
        insulinOf('rapid', 7),
        { ...counted, meal: { ...counted.meal, insulin_type: 'basal' } },
      ]),
    ],
    [
      'todo o nada: un alimento de B en el pedido de A no deja nada',
      entryOf([insulinOf('basal', 18), countedOf(foodB.id)]),
    ],
    [
      'rechaza dos rápidas',
      entryOf([insulinOf('rapid', 7), insulinOf('rapid', 2)]),
    ],
    [
      'rechaza dos comidas',
      entryOf([
        countedOf(foodA.id),
        { meal: { kind: 'unknown_carbs', eaten_at: otherTime }, items: [] },
      ]),
    ],
    [
      'rechaza una comida contada con dosis aplicada',
      entryOf([
        { ...counted, meal: { ...counted.meal, applied_dose_units: 5 } },
      ]),
    ],
    [
      'rechaza algo comido sin contar con dosis aplicada',
      entryOf([
        {
          meal: {
            kind: 'unknown_carbs',
            eaten_at: otherTime,
            applied_dose_units: 3,
          },
          items: [],
        },
      ]),
    ],
    ['rechaza un pedido sin registros', entryOf([])],
    [
      'rechaza un pedido con 4 registros',
      entryOf([
        countedOf(foodA.id),
        insulinOf('rapid', 7),
        insulinOf('basal', 18),
        insulinOf('rapid', 1),
      ]),
    ],
    ['rechaza un registro sin meal', entryOf([{ items: [] }])],
    [
      'rechaza un pedido sin eaten_at',
      { ...entryOf([insulinOf('rapid', 7)]), eaten_at: null },
    ],
    [
      'rechaza un pedido sin client_key',
      { ...entryOf([insulinOf('rapid', 7)]), client_key: null },
    ],
  ]
  for (const [description, payload] of rejected) {
    const { error } = await a.supabase.rpc('create_entry', { payload })
    check(`create_entry: ${description}`, error !== null)
  }
  check(
    'create_entry: las llamadas rechazadas no dejaron registros',
    (await countMeals(a)) === aBefore,
  )

  const fromB = await b.supabase.rpc('create_entry', {
    payload: {
      ...full,
      records: [countedOf(foodB.id), insulinOf('rapid', 7)],
    },
  })
  const fromBIds = idsOf(fromB.data)
  const seenByB = await b.supabase
    .from('meals')
    .select('id, user_id')
    .in('id', [...savedIds, ...fromBIds])
  check(
    'create_entry: B con la misma clave que A crea sus propios registros y no ve los de A',
    fromB.error === null &&
      fromBIds.length === 2 &&
      !fromBIds.some((id) => savedIds.includes(id)) &&
      seenByB.data?.length === 2 &&
      seenByB.data.every(
        (row) => row.user_id === b.id && fromBIds.includes(row.id),
      ),
    fromB.error?.message ?? JSON.stringify(seenByB.data),
  )

  const rapidOwner = insulinOf('rapid', 4)
  const spoofed = await b.supabase.rpc('create_entry', {
    payload: entryOf([
      { ...rapidOwner, meal: { ...rapidOwner.meal, user_id: a.id } },
    ]),
  })
  const spoofedIds = idsOf(spoofed.data)
  const spoofedByA = await a.supabase
    .from('meals')
    .select('id')
    .in('id', spoofedIds)
  const spoofedByB = await b.supabase
    .from('meals')
    .select('user_id')
    .in('id', spoofedIds)
  check(
    'create_entry: ignora un user_id en el pedido (los registros son de quien guarda)',
    spoofed.error === null &&
      spoofedIds.length === 1 &&
      spoofedByA.data?.length === 0 &&
      spoofedByB.data?.length === 1 &&
      spoofedByB.data[0]?.user_id === b.id,
    spoofed.error?.message,
  )

  const anonymous = await anon.rpc('create_entry', {
    payload: entryOf([insulinOf('rapid', 7)]),
  })
  check('create_entry: sin sesión no se puede llamar', anonymous.error !== null)

  // create_meal keeps working as before, next to create_entry.
  const single = await a.supabase.rpc('create_meal', {
    payload: { ...counted, meal: { ...counted.meal, applied_dose_units: 5 } },
  })
  check(
    'create_entry: create_meal sigue guardando una comida con dosis aplicada',
    single.error === null && typeof single.data === 'string',
    single.error?.message,
  )
}

// --- Cleanup: files are not deleted with the users -------------------------------

await a.supabase.storage.from(BUCKET).remove([photoA])
await b.supabase.storage.from(BUCKET).remove([`${b.id}/rls-check.jpg`])

console.log(
  failures === 0
    ? '\nTodo OK. Borrá los dos usuarios de prueba desde el panel: sus filas se borran con ellos.'
    : `\n${failures} chequeo(s) fallaron.`,
)
process.exit(failures === 0 ? 0 : 1)
