// The texts of a workout of the watch (M22, UX-139): its name in Spanish,
// how long it lasted, its calories and its distance. Only shown on the
// charts of the glucose: never in the calculation nor near the dose
// (UX-143). Not a count of carbs nor of dose, so it lives here and not in
// domain/.

const MINUTE_MS = 60_000

// The names, by the type as HealthKit says it or as the shortcut may send
// it in Spanish, normalized (see `normalize`).
const NAMES: Record<string, string> = {
  running: 'Correr',
  correr: 'Correr',
  carrera: 'Correr',
  walking: 'Caminar',
  caminar: 'Caminar',
  caminata: 'Caminar',
  cycling: 'Bicicleta',
  bicicleta: 'Bicicleta',
  ciclismo: 'Bicicleta',
  swimming: 'Natación',
  natacion: 'Natación',
  traditionalstrengthtraining: 'Fuerza',
  functionalstrengthtraining: 'Fuerza',
  fuerza: 'Fuerza',
  entrenamientodefuerza: 'Fuerza',
  entrenamientodefuerzatradicional: 'Fuerza',
  entrenamientodefuerzafuncional: 'Fuerza',
  highintensityintervaltraining: 'Intervalos',
  hiit: 'Intervalos',
  intervalos: 'Intervalos',
  entrenamientodeintervalosdealtaintensidad: 'Intervalos',
  yoga: 'Yoga',
  pilates: 'Pilates',
  elliptical: 'Elíptico',
  eliptico: 'Elíptico',
  eliptica: 'Elíptico',
  rowing: 'Remo',
  remo: 'Remo',
  dance: 'Baile',
  socialdance: 'Baile',
  baile: 'Baile',
  danza: 'Baile',
  soccer: 'Fútbol',
  futbol: 'Fútbol',
  tennis: 'Tenis',
  tenis: 'Tenis',
  hiking: 'Caminata de montaña',
  senderismo: 'Caminata de montaña',
  caminatademontana: 'Caminata de montaña',
}

/** Lowercase, without accents, spaces, "_" nor "-" (nor HealthKit's prefix). */
function normalize(type: string): string {
  return type
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[\s_-]/g, '')
    .replace(/^hkworkoutactivitytype/, '')
}

/**
 * The short name of a workout in Spanish ("Correr"), from its type in
 * English (HealthKit) or in Spanish, without minding case nor spaces. One
 * not in the list, as it arrived with a capital first letter; an empty
 * one, "Ejercicio".
 */
export function workoutName(type: string): string {
  const name = NAMES[normalize(type)]
  if (name !== undefined) return name
  const trimmed = type.trim()
  if (trimmed === '') return 'Ejercicio'
  return trimmed.charAt(0).toLocaleUpperCase('es') + trimmed.slice(1)
}

/**
 * Whole minutes a workout lasted, rounded; at least 1 (a workout of a few
 * seconds does not say "0 min").
 */
export function workoutMinutes(startedAt: string, endedAt: string): number {
  const ms = Date.parse(endedAt) - Date.parse(startedAt)
  return Math.max(1, Math.round(ms / MINUTE_MS))
}

/** "42 min"; from 60, "1 h 5 min" (or "1 h"). */
export function durationText(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest} min`
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
}

/** For VoiceOver: "42 minutos", "1 hora 5 minutos". */
export function durationSpokenText(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  const minutesText = rest === 1 ? '1 minuto' : `${rest} minutos`
  if (hours === 0) return minutesText
  const hoursText = hours === 1 ? '1 hora' : `${hours} horas`
  return rest === 0 ? hoursText : `${hoursText} ${minutesText}`
}

const KM = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

// A distance only when it says it is in km: a text like "5.2 km" (or
// "5,2 km") under the distance, or a number under a key that says km. A
// bare number could be meters or miles, so it is not shown.
const DISTANCE_KEYS = new Set(['totaldistance', 'distance', 'distancia'])
const KM_KEYS = new Set([
  'totaldistancekm',
  'distancekm',
  'distanciakm',
  'distanciatotalkm',
])
const KM_TEXT = /^(\d+(?:[.,]\d+)?)\s*km$/i

/** The distance of `details` in km, only if it is unmistakably in km. */
export function workoutDistanceKm(
  details: Readonly<Record<string, unknown>>,
): number | null {
  for (const [field, value] of Object.entries(details)) {
    const key = normalize(field)
    let km: number | null = null
    if (KM_KEYS.has(key) && typeof value === 'number') km = value
    if (DISTANCE_KEYS.has(key) && typeof value === 'string') {
      const match = KM_TEXT.exec(value.trim())
      if (match?.[1] !== undefined) km = Number(match[1].replace(',', '.'))
    }
    if (km !== null && Number.isFinite(km) && km > 0) return km
  }
  return null
}

/**
 * The gray line of a workout: "380 calorías · 5,2 km", each one only if it
 * arrived (and is more than 0); null without any.
 */
export function workoutExtraText(
  activeKcal: number | null,
  details: Readonly<Record<string, unknown>>,
): string | null {
  const parts: string[] = []
  const kcal = activeKcal === null ? 0 : Math.round(activeKcal)
  if (kcal > 0) parts.push(kcal === 1 ? '1 caloría' : `${kcal} calorías`)
  const km = workoutDistanceKm(details)
  if (km !== null) parts.push(`${KM.format(km)} km`)
  return parts.length === 0 ? null : parts.join(' · ')
}
