import {
  isAuthApiError,
  isAuthRetryableFetchError,
} from '@supabase/supabase-js'
import {
  withUnitsWord,
  type CarbsPer100gError,
  type ItemErrorCode,
  type PositiveNumberError,
  type QuantityMode,
  type TypedNumberNotice,
} from '../domain/dose/index.ts'
import type {
  DexcomRegion,
  GlucoseSource,
} from '../../supabase/functions/glucose-latest/contract.ts'
import type { SiteAddressError } from '../../supabase/functions/glucose-latest/siteAddress.ts'
import {
  RANGE_MAX_MGDL,
  LOW_LINE_MGDL,
  RANGE_MIN_MGDL,
  type RangeError,
} from './glucoseRange.ts'

// Single place where error codes become Spanish messages (CLAUDE.md,
// "Manejo de errores en la UI"). Only codes are inspected, never the raw
// message, which is never shown to the user.

// A Map (not an object literal) so codes like "toString" or "__proto__"
// don't resolve to inherited prototype members.
const SIGN_IN_MESSAGES = new Map<string, string>([
  ['invalid_credentials', 'El email o la contraseña no son correctos.'],
  [
    'over_request_rate_limit',
    'Hiciste demasiados intentos. Esperá unos minutos y volvé a probar.',
  ],
])

const CONNECTION_MESSAGE =
  'No se pudo conectar. Revisá la conexión y reintentá.'
const SIGN_IN_FALLBACK = 'No se pudo iniciar sesión. Reintentá en un momento.'

export function authErrorMessage(error: unknown): string {
  if (isAuthRetryableFetchError(error)) return CONNECTION_MESSAGE
  if (isAuthApiError(error) && error.code !== undefined) {
    const message = SIGN_IN_MESSAGES.get(error.code)
    if (message !== undefined) return message
  }
  return SIGN_IN_FALLBACK
}

const UNAUTHORIZED_AUTH_CODES = new Set([
  'session_expired',
  'session_not_found',
  'refresh_token_not_found',
  'refresh_token_already_used',
  'bad_jwt',
  // The user of the session no longer exists (for example, it was deleted).
  'user_not_found',
])

// PostgREST JWT errors (missing, invalid or expired token).
const UNAUTHORIZED_POSTGREST_CODES = new Set([
  'PGRST301',
  'PGRST302',
  'PGRST303',
])

/**
 * The session is missing or no longer valid, found outside supabase-js
 * errors: a 401 from the transcribe-label function, or no session when
 * uploading a photo.
 */
export class UnauthorizedError extends Error {
  constructor() {
    super('Unauthorized')
    this.name = 'UnauthorizedError'
  }
}

// True when the session is no longer valid and the user has to log in again.
export function isUnauthorized(error: unknown): boolean {
  if (error instanceof UnauthorizedError) return true
  if (isAuthApiError(error)) {
    return error.code !== undefined && UNAUTHORIZED_AUTH_CODES.has(error.code)
  }
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const { code } = error
    return typeof code === 'string' && UNAUTHORIZED_POSTGREST_CODES.has(code)
  }
  return false
}

/**
 * PostgREST "permission denied" (42501). It is what a call without a user
 * gets (anon has no permissions, spec §7.3), but RLS or a column grant can
 * give it with a valid user too, so it is not a 401 by itself
 * (src/lib/session.ts asks the server).
 */
export function isPermissionDenied(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === '42501'
  )
}

const TYPED_NUMBER_NOTICES: Record<TypedNumberNotice, string> = {
  DECIMAL_DOT: 'Los decimales van con coma.',
  REJECTED: 'Solo se pueden ingresar números, con coma para los decimales.',
}

// Notice under a number field when an edit was not taken as typed
// (spec §8.7). It is not an error: the field keeps a valid text.
export function typedNumberNoticeMessage(notice: TypedNumberNotice): string {
  return TYPED_NUMBER_NOTICES[notice]
}

const POSITIVE_NUMBER_ERRORS: Record<PositiveNumberError, string> = {
  REQUIRED: 'Completá este campo.',
  INVALID_NUMBER:
    'Escribí un número completo, con coma para los decimales (por ejemplo, 12,5).',
  NOT_POSITIVE: 'Tiene que ser mayor que 0.',
}

// Validation error of a field that needs a number > 0.
export function positiveNumberErrorMessage(code: PositiveNumberError): string {
  return POSITIVE_NUMBER_ERRORS[code]
}

/**
 * The error of the quantity of a meal item (spec §6.6): an empty field says
 * what to write, in grams or in units; the rest, as any number > 0.
 */
export function quantityErrorMessage(
  code: PositiveNumberError,
  mode: QuantityMode,
): string {
  if (code !== 'REQUIRED') return positiveNumberErrorMessage(code)
  return mode === 'units'
    ? 'Poné cuántas unidades comiste.'
    : 'Poné cuántos gramos comiste.'
}

/** The error of the units of a dose of insulin alone (M17, spec §6.6), greater than 0. */
export function insulinUnitsErrorMessage(code: PositiveNumberError): string {
  return code === 'REQUIRED'
    ? 'Falta la cantidad de unidades.'
    : positiveNumberErrorMessage(code)
}

/** The error of the ratio in Configuración (spec §6.8). */
export function ratioErrorMessage(code: PositiveNumberError): string {
  return code === 'REQUIRED'
    ? 'Poné tu ratio.'
    : positiveNumberErrorMessage(code)
}

/** The error of a field of "Rango objetivo" in Configuración (spec §6.8, UX-164). */
export function rangeErrorMessage(error: RangeError): string {
  switch (error.code) {
    case 'REQUIRED':
      return POSITIVE_NUMBER_ERRORS.REQUIRED
    case 'HAS_COMMA':
      return 'Poné un número sin coma.'
    case 'OUT_OF_BOUNDS':
      return `Tiene que estar entre ${RANGE_MIN_MGDL} y ${RANGE_MAX_MGDL}.`
    case 'LOW_NOT_BELOW_HIGH':
      return `Tiene que ser mayor que el mínimo, ${error.low}.`
    case 'LOW_UNDER_LINE':
      return `No puede ser menor que ${LOW_LINE_MGDL}.`
  }
}

/**
 * Validation errors of the food form fields (src/features/foods/foodForm.ts).
 * Declared here, and not in the feature, because lib does not import
 * features.
 */
export type FoodFieldError =
  | PositiveNumberError
  | CarbsPer100gError
  | 'NAME_REQUIRED'
  | 'STATE_REQUIRED'
  | 'UNIT_WEIGHT_REQUIRED'
  | 'FACTOR_NOT_COMPUTABLE'
  // The label confirmation (src/features/foods/labelForm.ts, spec §6.1).
  | 'CARBS_EXCEED_PORTION'
  | 'FIBER_EXCEEDS_CARBS'
  | 'COLUMN_REQUIRED'
  | 'BASIS_REQUIRED'

const FOOD_FIELD_ERRORS: Record<FoodFieldError, string> = {
  ...POSITIVE_NUMBER_ERRORS,
  ABOVE_100: 'No puede ser más de 100 g cada 100 g.',
  NAME_REQUIRED: 'Poné el nombre del alimento.',
  STATE_REQUIRED: 'Elegí si se cocina antes de comer.',
  UNIT_WEIGHT_REQUIRED: 'Completá el peso de la unidad, o borrá el nombre.',
  FACTOR_NOT_COMPUTABLE:
    'Con estos pesos no se puede calcular cuánto rinde. Revisalos.',
  CARBS_EXCEED_PORTION: 'No puede ser más que la porción.',
  FIBER_EXCEEDS_CARBS: 'No puede ser más que los HC.',
  COLUMN_REQUIRED: 'Elegí qué columna usar.',
  BASIS_REQUIRED: 'Elegí si los HC son de una porción o cada 100 g.',
}

/**
 * The number fields of a food form that are required, each with its own
 * message when it is empty, in the words of its label (UX-14).
 */
export type RequiredFoodField =
  'carbsPer100g' | 'rawWeight' | 'cookedWeight' | 'portion' | 'portionCarbs'

const REQUIRED_FOOD_FIELDS: Record<RequiredFoodField, string> = {
  carbsPer100g: 'Poné cuántos g de HC tiene cada 100 g.',
  rawWeight: 'Poné el peso crudo.',
  cookedWeight: 'Poné el peso cocido.',
  portion: 'Poné cuántos gramos es la porción.',
  portionCarbs: 'Poné cuántos g de HC tiene la porción.',
}

/**
 * The message of an error of a food form field. An empty field (REQUIRED)
 * says what to write in it if `field` is given; otherwise, "Completá este
 * campo.".
 */
export function foodFieldErrorMessage(
  code: FoodFieldError,
  field?: RequiredFoodField,
): string {
  if (code === 'REQUIRED' && field !== undefined) {
    return REQUIRED_FOOD_FIELDS[field]
  }
  return FOOD_FIELD_ERRORS[code]
}

// Confirmation asked before saving a cooking factor outside 1–4 (spec §6.4),
// said as how much 100 g raw yield. Receives the cooked grams already
// formatted (foodForm.ts, unusualYieldText).
export function cookingFactorUnusualMessage(cookedGrams: string): string {
  return `Con estos datos, 100 g crudos rinden ${cookedGrams} g cocidos, y lo habitual es entre 100 y 400 g. Puede ser un error de tipeo. ¿Lo guardás igual?`
}

/**
 * Errors of a meal item that come from its food, not from the quantity
 * (spec §8.4). They are shown in the item right away; INVALID_QUANTITY is
 * the quantity field error, shown on blur with positiveNumberErrorMessage.
 */
export type MealItemFoodError = Exclude<ItemErrorCode, 'INVALID_QUANTITY'>

const MEAL_ITEM_ERRORS: Record<MealItemFoodError, string> = {
  INVALID_CARBS:
    'Los HC cada 100 g de este alimento no son válidos. Revisalo en “Alimentos”.',
  MISSING_COOKING_FACTOR:
    'Falta cuánto rinde al cocinarlo. Cargalo en “Alimentos” para usar este alimento.',
  INVALID_COOKING_FACTOR:
    'Lo que rinde al cocinarlo no es válido. Revisalo en “Alimentos”.',
  MISSING_UNIT_WEIGHT:
    'Este alimento no tiene peso por unidad. Cargá la cantidad en gramos.',
  UNITS_NOT_ALLOWED_FOR_RAW_COOKED:
    'Este alimento se carga en gramos cocidos, no en unidades.',
  EFFECTIVE_CARBS_OVER_100:
    'Con lo que rinde al cocinarlo, este alimento da más de 100 g de HC cada 100 g. Revisá en “Alimentos” cuánto rinde.',
}

export function mealItemErrorMessage(code: MealItemFoodError): string {
  return MEAL_ITEM_ERRORS[code]
}

/**
 * A warning of a meal (spec §8.5), shown in sight as soon as it appears,
 * with its values already formatted (src/features/meals/mealDraft.ts:
 * itemWarnings, appliedDoseWarning and calculatedDoseWarning).
 * Declared here, and not in the feature, because lib does
 * not import features.
 */
export type MealSaveWarning =
  | {
      code: 'ITEM_GRAMS_ABOVE_THRESHOLD'
      foodName: string
      grams: string
      threshold: string
    }
  | {
      code: 'COOKING_FACTOR_UNUSUAL'
      foodName: string
      /** How much 100 g raw yield, formatted; null if it cannot be shown. */
      cookedGrams: string | null
    }
  // A dose above the alert: the one the calculation gives (in the dose
  // display, UX-244) or the rapid insulin typed (under its field), with the
  // same text.
  | { code: 'DOSE_ABOVE_THRESHOLD'; dose: string; threshold: string }

/**
 * A message with the number to check in bold: `before`, then `strong` (in
 * bold, empty if there is none) and `after`.
 */
export type EmphasizedMessage = {
  before: string
  strong: string
  after: string
}

/**
 * A warning in sight as soon as it appears, without waiting for "Guardar"
 * (spec §6.6): the ones of an item go under its quantity, so they do not
 * repeat its name; the dose one goes next to its number: in the dose
 * display (the calculation) or under "Rápida" (the dose typed).
 */
export function mealLiveWarningMessage(warning: MealSaveWarning): string {
  switch (warning.code) {
    case 'ITEM_GRAMS_ABOVE_THRESHOLD':
      return `Más que tu alerta de ${warning.threshold} g por alimento.`
    case 'COOKING_FACTOR_UNUSUAL':
      return warning.cookedGrams === null
        ? 'Lo que rinde al cocinarlo está muy lejos de lo habitual.'
        : `100 g crudos rinden ${warning.cookedGrams} g cocidos, y lo habitual es entre 100 y 400 g.`
    case 'DOSE_ABOVE_THRESHOLD':
      return `Más que tu alerta de ${withUnitsWord(warning.threshold)}.`
  }
}

/**
 * The expected errors of the transcribe-label function (spec §9.3) that
 * the app shows with their own message. UNAUTHORIZED goes to the login
 * (UnauthorizedError), and INTERNAL_ERROR, like any other failure, is an
 * unexpected error (READ_ERROR_MESSAGE).
 */
export const VISION_ERROR_CODES = [
  'VISION_QUOTA_EXCEEDED',
  'DAILY_CAP_REACHED',
  'VISION_UNAVAILABLE',
  'VISION_BAD_RESPONSE',
  'INVALID_REQUEST',
] as const

export type VisionErrorCode = (typeof VISION_ERROR_CODES)[number]

/** An expected error of transcribe-label, with its code and retryable. */
export class VisionError extends Error {
  readonly code: VisionErrorCode
  readonly retryable: boolean

  constructor(code: VisionErrorCode, retryable: boolean) {
    super(code)
    this.name = 'VisionError'
    this.code = code
    this.retryable = retryable
  }
}

const VISION_ERRORS: Record<VisionErrorCode, string> = {
  VISION_QUOTA_EXCEEDED:
    'Se alcanzó el límite gratuito de lecturas de etiquetas. Podés cargar los datos a mano o probar de nuevo más tarde.',
  DAILY_CAP_REACHED:
    'Llegaste al máximo de lecturas automáticas de hoy. Podés cargar los datos a mano.',
  VISION_UNAVAILABLE:
    'El servicio de lectura no responde en este momento. Podés cargar los datos a mano o reintentar.',
  VISION_BAD_RESPONSE:
    'No se pudo interpretar la lectura de la etiqueta. Podés cargar los datos a mano o reintentar.',
  INVALID_REQUEST:
    'No se pudo leer la foto. Podés sacar otra o cargar los datos a mano.',
}

export function visionErrorMessage(code: VisionErrorCode): string {
  return VISION_ERRORS[code]
}

// The photo of a label (spec §6.1, §9.4).
export const NOT_A_LABEL_MESSAGE = 'La foto no parece una tabla nutricional.'
export const READ_ERROR_MESSAGE =
  'No se pudo leer la etiqueta. Revisá la conexión y reintentá.'
export const PHOTO_UPLOAD_ERROR_MESSAGE =
  'No se pudo subir la foto. Revisá la conexión y reintentá.'
export const PHOTO_OPEN_ERROR_MESSAGE =
  'No se pudo abrir la foto. Probá con otra.'
export const PHOTO_LOAD_ERROR_MESSAGE = 'No se pudo cargar la foto.'

// "Guardar" in "Anotar" (M18) with nothing written: no field to go to.
export const NOTHING_TO_SAVE_MESSAGE =
  'Escribí qué comiste o cuánta insulina te pusiste.'

// "Guardar" on a meal whose only problem is the total or the dose (shown
// under "Rápida"), with no field to go to.
export const MEAL_BLOCKED_MESSAGE =
  'Corregí los datos marcados para poder guardar.'

/**
 * The first thing to fix when "Guardar" finds errors (spec §6.6), in
 * the order of the screen (src/features/meals/mealDraft.ts,
 * entryToSave). Declared here, and not in the feature, because lib
 * does not import features.
 */
export type MealProblem =
  | { code: 'QUANTITY'; foodName: string; error: PositiveNumberError }
  | { code: 'FOOD'; foodName: string }
  | { code: 'MEAL' }
  // "Anotar" (M18): a row of insulin with something typed that is not a
  // number greater than 0 (empty is not an error: it is not saved).
  | {
      code: 'INSULIN'
      insulinType: 'rapid' | 'basal'
      error: PositiveNumberError
    }
  // "Anotar" (M18): nothing to save, neither what was eaten nor insulin.
  | { code: 'NOTHING' }

/**
 * The message next to "Guardar" that names the first problem: what
 * is missing ("Falta la cantidad de Banana.") or, if something was written
 * but is not valid, what to check ("Revisá la cantidad de Banana.").
 */
export function mealProblemMessage(problem: MealProblem): string {
  switch (problem.code) {
    case 'QUANTITY':
      return problem.error === 'REQUIRED'
        ? `Falta la cantidad de ${problem.foodName}.`
        : `Revisá la cantidad de ${problem.foodName}.`
    case 'FOOD':
      return `Revisá ${problem.foodName}.`
    case 'MEAL':
      return MEAL_BLOCKED_MESSAGE
    case 'INSULIN':
      return problem.insulinType === 'basal'
        ? 'Revisá la insulina lenta.'
        : 'Revisá la insulina rápida.'
    case 'NOTHING':
      return NOTHING_TO_SAVE_MESSAGE
  }
}

/**
 * Why an item of a saved meal is not brought back by "Editar" (spec §6.6;
 * src/features/meals/mealCopy.ts). Declared here, and not in the feature,
 * because lib does not import features.
 */
export type MealCopySkipReason =
  'NOT_IN_CATALOG' | 'MISSING_COOKING_FACTOR' | 'NO_UNIT_WEIGHT'

/**
 * An item of a saved meal that "Editar" could not bring (M24, UX-183),
 * shown in its place: saving leaves the meal without it.
 */
export function editSkippedMessage(reason: MealCopySkipReason): string {
  switch (reason) {
    case 'NOT_IN_CATALOG':
      return 'Ya no está en Alimentos: al guardar, la comida queda sin él.'
    case 'MISSING_COOKING_FACTOR':
      return 'Falta cuánto rinde al cocinarlo: al guardar, la comida queda sin él.'
    case 'NO_UNIT_WEIGHT':
      return 'Ya no tiene peso por unidad: al guardar, la comida queda sin él.'
  }
}

// The meal total when the ratio is not valid (INVALID_RATIO, spec §8.4).
export const INVALID_RATIO_MESSAGE =
  'El ratio de Configuración no es válido. Revisalo en Configuración.'

// The meal total when every item is valid but the total carbs or the dose
// overflow (meal-level INVALID_QUANTITY, spec §8.4).
export const MEAL_OUT_OF_RANGE_MESSAGE =
  'El total o la dosis dan un número demasiado grande. Revisá las cantidades y el ratio de Configuración.'

// Unexpected errors (network down, 500): the form keeps what was entered
// and the user retries.
export const LOAD_ERROR_MESSAGE =
  'No se pudo cargar. Revisá la conexión y reintentá.'
export const SAVE_ERROR_MESSAGE =
  'No se pudo guardar. Revisá la conexión y reintentá.'
export const ARCHIVE_ERROR_MESSAGE =
  'No se pudo archivar. Revisá la conexión y reintentá.'
export const DELETE_ERROR_MESSAGE =
  'No se pudo borrar. Revisá la conexión y reintentá.'
export const SIGN_OUT_ERROR_MESSAGE = 'No se pudo cerrar la sesión. Reintentá.'

/**
 * The expected errors of the glucose-latest function (spec §9.8) that the
 * app knows. UNAUTHORIZED goes to the login (UnauthorizedError), and
 * INTERNAL_ERROR, like any other failure, is an unexpected error.
 */
export const GLUCOSE_ERROR_CODES = [
  'GLUCOSE_NOT_CONFIGURED',
  'GLUCOSE_LOGIN_FAILED',
  'GLUCOSE_ACTION_NEEDED',
  'GLUCOSE_NOT_SHARED',
  'GLUCOSE_UNAVAILABLE',
] as const

export type GlucoseErrorCode = (typeof GLUCOSE_ERROR_CODES)[number]

/**
 * Where a read of glucose-latest came from (M27): LibreLink or Nightscout,
 * the email of the LibreLink account (UX-205) and the name of the Nightscout
 * site; each null if the function did not send it. Only to show it.
 */
export type GlucoseOrigin = {
  source: GlucoseSource | null
  email: string | null
  site: string | null
  /**
   * The saved address of the Nightscout site (without the key), to connect
   * it again with a new key (UX-219).
   */
  address: string | null
  /**
   * The server of the Dexcom account (M27), to connect it again with the
   * same one.
   */
  region: DexcomRegion | null
}

/**
 * An expected error of glucose-latest, with its code and retryable,
 * retryAt (ISO) while the function waits after a failed login, and where
 * the read came from, if the function sent it.
 */
export class GlucoseError extends Error implements GlucoseOrigin {
  readonly code: GlucoseErrorCode
  readonly retryable: boolean
  readonly retryAt: string | null
  readonly source: GlucoseSource | null
  /** The LibreLink account of the read, if the function sent it (UX-205). */
  readonly email: string | null
  /** The Nightscout site of the read, if the function sent it (M27). */
  readonly site: string | null
  /** The saved address of the Nightscout site, if the function sent it. */
  readonly address: string | null
  /** The server of the Dexcom account, if the function sent it (M27). */
  readonly region: DexcomRegion | null

  constructor(
    code: GlucoseErrorCode,
    retryable: boolean,
    retryAt: string | null = null,
    origin: Partial<GlucoseOrigin> = {},
  ) {
    super(code)
    this.name = 'GlucoseError'
    this.code = code
    this.retryable = retryable
    this.retryAt = retryAt
    this.source = origin.source ?? null
    this.email = origin.email ?? null
    this.site = origin.site ?? null
    this.address = origin.address ?? null
    this.region = origin.region ?? null
  }
}

/** When the glucose could not be read and there is none to show. */
export const GLUCOSE_READ_ERROR_MESSAGE =
  'No se pudo leer la glucosa. Se vuelve a probar sola.'

// GLUCOSE_NOT_CONFIGURED is never shown: without it, the box does not appear
// (spec §6.9).
const GLUCOSE_ERRORS: Record<
  Exclude<GlucoseErrorCode, 'GLUCOSE_NOT_CONFIGURED'>,
  string
> = {
  GLUCOSE_LOGIN_FAILED:
    'La contraseña guardada ya no funciona. Si la cambiaste en LibreLink, volvé a conectar.',
  GLUCOSE_ACTION_NEEDED:
    'Falta aceptar las condiciones en LibreLinkUp. Abrí la app, entrá y aceptalas.',
  GLUCOSE_NOT_SHARED:
    'Tu cuenta no está compartiendo la glucosa. Revisalo en LibreLink, en Aplicaciones conectadas.',
  GLUCOSE_UNAVAILABLE: GLUCOSE_READ_ERROR_MESSAGE,
}

// Nightscout refused the key saved, or asks for one and none was saved.
const NIGHTSCOUT_LOGIN_FAILED_MESSAGE =
  'Nightscout no deja leer la glucosa. Si cambiaste la clave, volvé a conectar.'

// Dexcom refused the account saved (UX-229).
const DEXCOM_LOGIN_FAILED_MESSAGE =
  'La contraseña guardada ya no funciona. Si la cambiaste en Dexcom, volvé a conectar.'

/**
 * The message of an error of the glucose, by where it is read from (M27).
 * Nightscout and Dexcom only give a refused login (GLUCOSE_LOGIN_FAILED) or
 * that it could not be read: the other errors of the account are of
 * LibreLink. Without a source (the function before M27), the ones of
 * LibreLink.
 */
export function glucoseErrorMessage(
  code: Exclude<GlucoseErrorCode, 'GLUCOSE_NOT_CONFIGURED'>,
  source: GlucoseSource | null = null,
): string {
  switch (source) {
    case 'nightscout':
      return code === 'GLUCOSE_LOGIN_FAILED'
        ? NIGHTSCOUT_LOGIN_FAILED_MESSAGE
        : GLUCOSE_READ_ERROR_MESSAGE
    case 'dexcom':
      return code === 'GLUCOSE_LOGIN_FAILED'
        ? DEXCOM_LOGIN_FAILED_MESSAGE
        : GLUCOSE_READ_ERROR_MESSAGE
    default:
      return GLUCOSE_ERRORS[code]
  }
}

// The glucose could not be read again, but the last one is still shown.
export const GLUCOSE_UPDATE_ERROR_MESSAGE = 'No se pudo actualizar.'

// In the line of the time of "Anotar" (UX-237), without a reading to show:
// short, whatever the error.
export const GLUCOSE_SHEET_ERROR_MESSAGE = 'Glucosa: no se pudo leer.'

/**
 * The errors of the fields of the LibreLink account in "Sensor de glucosa"
 * (UX-198): empty, or an email without "@" or without anything after it.
 */
export type LibreFieldError = 'REQUIRED' | 'INCOMPLETE_EMAIL'

const LIBRE_FIELD_ERRORS: Record<LibreFieldError, string> = {
  REQUIRED: POSITIVE_NUMBER_ERRORS.REQUIRED,
  INCOMPLETE_EMAIL: 'Escribí el email completo, como nombre@ejemplo.com.',
}

export function libreFieldErrorMessage(code: LibreFieldError): string {
  return LIBRE_FIELD_ERRORS[code]
}

// Connecting LibreLink (UX-216): the account is right but the user has to
// accept the terms in LibreLinkUp (it is saved anyway).
export const LIBRE_ACTION_NEEDED_MESSAGE =
  'La cuenta quedó guardada. Falta aceptar las condiciones en LibreLinkUp: abrí la app, entrá y aceptalas.'

// The end of connecting, in the sheet (UX-216): "Listo", or "Falta un paso"
// when LibreLink is saved with the terms not accepted yet.
export const NIGHTSCOUT_CONNECTED_TITLE = 'Nightscout conectado'
export const LIBRE_CONNECTED_TITLE = 'LibreLink conectado'
export const SENSOR_CONNECTED_MESSAGE = 'La glucosa se muestra en Hoy.'
export const DEXCOM_CONNECTED_TITLE = 'Dexcom conectado'
/** Connecting one sensor deletes the other one saved (M27). */
export const LIBRE_REMOVED_MESSAGE = 'Se borró la cuenta de LibreLink.'
export const NIGHTSCOUT_REMOVED_MESSAGE = 'Se borró el sitio de Nightscout.'
export const DEXCOM_REMOVED_MESSAGE = 'Se borró la cuenta de Dexcom.'

/**
 * What connecting deletes, by the sensor saved before (UX-232), not the one
 * being connected: in the last step, before "Conectar".
 */
export function removesMessage(saved: GlucoseSource): string {
  switch (saved) {
    case 'librelink':
      return 'Al conectar, se borra la cuenta de LibreLink guardada.'
    case 'nightscout':
      return 'Al conectar, se borra el sitio de Nightscout guardado.'
    case 'dexcom':
      return 'Al conectar, se borra la cuenta de Dexcom guardada.'
  }
}

/** What connecting deleted, by the sensor saved before (UX-232), in "Listo". */
export function removedMessage(saved: GlucoseSource): string {
  switch (saved) {
    case 'librelink':
      return LIBRE_REMOVED_MESSAGE
    case 'nightscout':
      return NIGHTSCOUT_REMOVED_MESSAGE
    case 'dexcom':
      return DEXCOM_REMOVED_MESSAGE
  }
}
export const LAST_READING_LOADING_MESSAGE = 'Buscando la última lectura…'
export const NO_READINGS_YET_MESSAGE = 'Todavía no hay lecturas.'
/** Under NO_READINGS_YET_MESSAGE, when Dexcom is connected (UX-228). */
export const DEXCOM_NO_READINGS_HINT =
  'Si en unos minutos no aparece ninguna, revisá que Compartir esté prendido en la app de Dexcom y que tengas al menos un seguidor.'
export const ACTION_NEEDED_TITLE = 'Falta un paso'

// Disconnecting (UX-201, UX-219).
export const LIBRE_DISCONNECTED_MESSAGE =
  'LibreLink desconectado. Se borraron el email y la contraseña.'
export const NIGHTSCOUT_DISCONNECT_QUESTION = '¿Desconectar Nightscout?'
export const NIGHTSCOUT_DISCONNECT_WARNING =
  'Hoy deja de mostrar la glucosa y se borran la dirección y la clave guardadas.'
export const NIGHTSCOUT_DISCONNECTED_MESSAGE =
  'Nightscout desconectado. Se borraron la dirección y la clave.'
export const DEXCOM_DISCONNECT_QUESTION = '¿Desconectar Dexcom?'
export const DEXCOM_DISCONNECT_WARNING =
  'Hoy deja de mostrar la glucosa y se borran el usuario y la contraseña guardados.'
export const DEXCOM_DISCONNECTED_MESSAGE =
  'Dexcom desconectado. Se borraron el usuario y la contraseña.'
export const LIBRE_DISCONNECT_ERROR_MESSAGE =
  'No se pudo desconectar. Revisá la conexión y reintentá.'

// "Volver a conectar" in one step (UX-219): a failed try keeps what was saved.
export const RECONNECT_NOTE = 'Si no conecta, no se cambia nada.'
export const NIGHTSCOUT_NEW_KEY_TITLE = 'Pegá la clave nueva'

/** The help of the new key, with the name of the site (UX-219). */
export function nightscoutNewKeyHelp(site: string): string {
  return `De ${site}. Mejor una de solo lectura (token); también sirve la principal del sitio (API_SECRET).`
}

/**
 * The sensor is connected, but its last reading is more than an hour old
 * (UX-220). Without a source (the function before M27), LibreLink.
 */
export function staleSensorMessage(source: GlucoseSource | null): string {
  switch (source) {
    case 'nightscout':
      return 'Tu sitio no recibe lecturas nuevas. Revisá la app que le manda la glucosa.'
    case 'dexcom':
      return 'No llegan lecturas nuevas de Dexcom. Revisá el teléfono del sensor: que la app de Dexcom no esté cerrada y que Compartir siga prendido.'
    default:
      return 'No llegan lecturas nuevas de LibreLink. Revisá el sensor y la app LibreLink.'
  }
}

/**
 * The sensor screen, when Dexcom is connected without an error and has no
 * reading at all (UX-229): sharing may be off, which Dexcom does not tell,
 * so before the steps again.
 */
export const DEXCOM_NO_READINGS_MESSAGE =
  'Dexcom no manda lecturas. Si no estás compartiendo la glucosa, revisá estos dos pasos:'

/** The note of the sensor screen without a sensor (UX-231). */
export const NO_SENSOR_NOTE =
  'Funciona con Dexcom, LibreLink (FreeStyle Libre) o un sitio Nightscout. La glucosa se muestra en Hoy y no se usa para calcular la dosis.'

/**
 * The sensor screen, when the account does not share the glucose: before
 * the steps again (UX-200). Hoy says it otherwise, without the steps (UX-203).
 */
export const LIBRE_NOT_SHARED_STEPS_MESSAGE =
  'LibreLink no está compartiendo la glucosa con esta app. Revisá estos dos pasos:'

// The time to try connecting again, in Argentina, without seconds.
const retryMinuteClock = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  numberingSystem: 'latn',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

const MINUTE_MS = 60_000

/**
 * The time of retryAt in Argentina, rounded up to the minute, so it is not
 * tried a second early ("15:21"); null without a valid retryAt.
 */
function retryClock(retryAt: string | null): string | null {
  const time = retryAt === null ? NaN : Date.parse(retryAt)
  if (Number.isNaN(time)) return null
  return retryMinuteClock.format(Math.ceil(time / MINUTE_MS) * MINUTE_MS)
}

const CHECK_ACCOUNT_ERROR_MESSAGE =
  'No se pudo comprobar la cuenta. Revisá tu conexión a internet y reintentá.'

/**
 * Why connecting LibreLink failed (UX-199), with nothing saved: a wrong
 * email or password, LibreLink that does not answer or asked to wait
 * (with the time rounded up to the minute), or anything else (the network,
 * an unexpected error). GLUCOSE_ACTION_NEEDED is not a failure: the account
 * is saved (LIBRE_ACTION_NEEDED_MESSAGE).
 */
export function libreConnectErrorMessage(error: unknown): string {
  if (error instanceof GlucoseError) {
    if (error.code === 'GLUCOSE_LOGIN_FAILED') {
      return 'Email o contraseña incorrectos.'
    }
    if (error.code === 'GLUCOSE_UNAVAILABLE') {
      const clock = retryClock(error.retryAt)
      return clock === null
        ? 'LibreLink no responde. Probá de nuevo en unos minutos.'
        : `LibreLink pidió esperar. Probá de nuevo a las ${clock}.`
    }
  }
  return CHECK_ACCOUNT_ERROR_MESSAGE
}

/** The Dexcom region, as the sheet names it (UX-227). */
export const REGION_LABEL: Record<DexcomRegion, string> = {
  ous: 'fuera de Estados Unidos',
  us: 'en Estados Unidos',
}

/**
 * Why connecting Dexcom failed (M27, UX-227), with nothing saved, in the
 * step of the account, one paragraph per line. A refused account may be the
 * other region (Dexcom does not tell them apart), so it names the region
 * chosen and offers "Cambiar la región" (`regionAction`), except in "Volver
 * a conectar" (`reconnect`), where the region is the saved one. A locked
 * account gives the time to wait (rounded up to the minute); without a valid
 * one, as Dexcom not answering. Anything else (the network, an unexpected
 * error), as LibreLink.
 */
export function dexcomConnectErrorMessage(
  error: unknown,
  region: DexcomRegion,
  reconnect: boolean,
): { lines: string[]; regionAction: boolean } {
  if (error instanceof GlucoseError) {
    if (error.code === 'GLUCOSE_LOGIN_FAILED') {
      const refused = 'Dexcom no aceptó el usuario o la contraseña.'
      return reconnect
        ? { lines: [refused], regionAction: false }
        : {
            lines: [
              refused,
              `Revisalos. Si están bien, puede ser la región: elegiste ${REGION_LABEL[region]}.`,
            ],
            regionAction: true,
          }
    }
    if (error.code === 'GLUCOSE_UNAVAILABLE') {
      const clock = retryClock(error.retryAt)
      return {
        lines: [
          clock === null
            ? 'Dexcom no responde. Probá de nuevo en unos minutos.'
            : `Dexcom frenó la cuenta por muchos intentos. Conviene esperar hasta las ${clock} antes de volver a probar; si probás antes, la espera puede alargarse.`,
        ],
        regionAction: false,
      }
    }
  }
  return { lines: [CHECK_ACCOUNT_ERROR_MESSAGE], regionAction: false }
}

/**
 * A question of the sheet (which sensor, whether the site asks for a key)
 * left without an answer (UX-217).
 */
export const CHOOSE_OPTION_ERROR_MESSAGE = 'Elegí una opción.'

const NIGHTSCOUT_ADDRESS_ERRORS: Record<SiteAddressError, string> = {
  REQUIRED: POSITIVE_NUMBER_ERRORS.REQUIRED,
  NOT_HTTPS: 'La dirección tiene que ser https, no http.',
  INVALID: 'Revisá la dirección: no parece la de un sitio.',
}

/** The error of the address of the Nightscout site, before connecting (M27). */
export function nightscoutAddressErrorMessage(code: SiteAddressError): string {
  return NIGHTSCOUT_ADDRESS_ERRORS[code]
}

// The address brings a key (UX-213): the strip offers to move it to the key,
// and "Seguir" without moving it says so, so the key is not lost in silence.
export const EMBEDDED_KEY_NOTICE = 'Esta dirección trae una clave.'
export const EMBEDDED_KEY_ACTION = 'Pasarla a Clave'
export const EMBEDDED_KEY_TAKEN_MESSAGE = 'Se tomó de la dirección.'
export const EMBEDDED_KEY_ERROR_MESSAGE =
  'Esta dirección trae una clave: tocá “Pasarla a Clave”.'

/** The step of the key left empty, before connecting (UX-217). */
export const NIGHTSCOUT_KEY_REQUIRED_MESSAGE = POSITIVE_NUMBER_ERRORS.REQUIRED

/**
 * The site refused the key (GLUCOSE_LOGIN_FAILED, UX-217): with a key
 * typed, it did not accept it; without one, the site asks for one.
 */
export function nightscoutKeyErrorMessage(hadKey: boolean): string {
  return hadKey ? 'El sitio no aceptó esa clave.' : 'Tu sitio pide una clave.'
}

/**
 * Why connecting Nightscout failed (M27, UX-217), with nothing saved: the
 * site refused the key (shown in the step of the key), the site could not
 * be read (down, not a Nightscout, an address that does not exist or is
 * blocked; in the step of the address), or anything else (the network, an
 * unexpected error; above the button). Nightscout has no wait, so no time
 * is named.
 */
export function nightscoutConnectErrorMessage(
  error: unknown,
  hadKey: boolean,
): string {
  if (error instanceof GlucoseError) {
    if (error.code === 'GLUCOSE_LOGIN_FAILED') {
      return nightscoutKeyErrorMessage(hadKey)
    }
    if (error.code === 'GLUCOSE_UNAVAILABLE') {
      return 'No se pudo leer la glucosa de ese sitio. Revisá que la dirección sea la de tu Nightscout y que esté andando.'
    }
  }
  return 'No se pudo comprobar el sitio. Revisá tu conexión a internet y reintentá.'
}
