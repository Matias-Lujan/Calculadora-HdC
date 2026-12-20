// The date and time of a meal (spec §6.6), between the value of an
// <input type="datetime-local"> ("2026-11-14T13:05", a wall-clock time in
// Buenos Aires) and the instant saved in `eaten_at` (an ISO string), and how
// the history shows it. Only UTC methods of Date and Intl.DateTimeFormat
// with the time zone are used: never the device's local time, which may not
// be Buenos Aires.

const TIME_ZONE = 'America/Argentina/Buenos_Aires'

const wallClock = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  calendar: 'gregory',
  numberingSystem: 'latn',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

type WallClock = {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

/** The date and time a Buenos Aires clock shows at an instant. */
function wallClockAt(time: number): WallClock {
  const parts: Record<string, number> = {}
  for (const part of wallClock.formatToParts(time)) {
    if (part.type !== 'literal') parts[part.type] = Number(part.value)
  }
  return {
    year: parts.year ?? NaN,
    month: parts.month ?? NaN,
    day: parts.day ?? NaN,
    hour: parts.hour ?? NaN,
    minute: parts.minute ?? NaN,
    second: parts.second ?? NaN,
  }
}

function pad(value: number, length: number): string {
  return String(value).padStart(length, '0')
}

/**
 * The value of a datetime-local field for an instant: "YYYY-MM-DDTHH:mm",
 * in Buenos Aires time, 24 h (midnight is "00"). The seconds are dropped,
 * not rounded.
 */
export function dateTimeInputValue(date: Date): string {
  const c = wallClockAt(date.getTime())
  return `${pad(c.year, 4)}-${pad(c.month, 2)}-${pad(c.day, 2)}T${pad(c.hour, 2)}:${pad(c.minute, 2)}`
}

/**
 * The date and time of a saved meal, for the history: "dd/mm/aaaa HH:mm",
 * in Buenos Aires time, 24 h. `iso` is the `eaten_at` read from the base
 * (with an offset, already validated). The seconds are dropped, not rounded.
 */
export function formatEatenAt(iso: string): string {
  const c = wallClockAt(Date.parse(iso))
  return `${pad(c.day, 2)}/${pad(c.month, 2)}/${pad(c.year, 4)} ${pad(c.hour, 2)}:${pad(c.minute, 2)}`
}

const INPUT_VALUE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/

/**
 * The instant (ISO string) of a datetime-local value read as Buenos Aires
 * time, or null if it is not a complete, existing date and time (empty,
 * February 30, 24:00, minute 60, a year below 100, another format).
 */
export function eatenAtFromInput(text: string): string | null {
  const match = INPUT_VALUE.exec(text)
  if (match === null) return null
  const [year, month, day, hour, minute, second] = match
    .slice(1)
    .map((part) => (part === undefined ? 0 : Number(part)))
  if (
    year === undefined ||
    month === undefined ||
    day === undefined ||
    hour === undefined ||
    minute === undefined ||
    second === undefined
  ) {
    return null
  }

  // The typed clock reading taken as if it were UTC, and the offset of
  // Buenos Aires at that moment: the clock there shows guess + offset.
  const guess = Date.UTC(year, month - 1, day, hour, minute, second)
  const c = wallClockAt(guess)
  const offset =
    Date.UTC(c.year, c.month - 1, c.day, c.hour, c.minute, c.second) - guess
  const instant = guess - offset

  // Date.UTC rolls over invalid values (February 30 becomes March 2) and
  // reads years 0–99 as 1900–1999: if the instant does not show the same
  // date and time, the text was not a real one.
  if (dateTimeInputValue(new Date(instant)) !== text.slice(0, 16)) return null
  return new Date(instant).toISOString()
}

// The days of the history (spec §6.7): a meal belongs to the calendar day of
// Buenos Aires it was eaten in. A day is identified by "YYYY-MM-DD".

/** The day of Buenos Aires of an instant, "YYYY-MM-DD". */
function dayAt(time: number): string {
  const c = wallClockAt(time)
  return `${pad(c.year, 4)}-${pad(c.month, 2)}-${pad(c.day, 2)}`
}

/** The day of Buenos Aires a saved meal was eaten in: "YYYY-MM-DD". */
export function eatenDay(iso: string): string {
  return dayAt(Date.parse(iso))
}

/** The time of a saved meal, for the history: "HH:mm", Buenos Aires, 24 h. */
export function formatEatenTime(iso: string): string {
  const c = wallClockAt(Date.parse(iso))
  return `${pad(c.hour, 2)}:${pad(c.minute, 2)}`
}

/**
 * The second of the day a Buenos Aires clock shows at an instant, from 0
 * (00:00:00) to 86399 (23:59:59).
 */
export function secondOfDayAt(time: number): number {
  const c = wallClockAt(time)
  return c.hour * 3600 + c.minute * 60 + c.second
}

/** The instant 00:00 of the day of Buenos Aires of `time`, in ms. */
export function startOfDayAt(time: number): number {
  const millisecond = ((time % 1000) + 1000) % 1000
  return time - secondOfDayAt(time) * 1000 - millisecond
}

/**
 * The days of Buenos Aires that are "Hoy" and "Ayer" at `now`, as
 * "YYYY-MM-DD" (eatenDay).
 */
export function todayAndYesterday(now: Date): [string, string] {
  const today = dayAt(now.getTime())
  const [year = NaN, month = NaN, day = NaN] = today.split('-').map(Number)
  // Calendar arithmetic in UTC (no time zone): the day before today.
  const yesterday = new Date(Date.UTC(year, month - 1, day - 1))
  return [today, yesterday.toISOString().slice(0, 10)]
}

// With a capital: the title of a day starts a line (UX-66). Inside a phrase
// (ofMealMoment, ofMealDateTime), it goes in lowercase.
const WEEKDAYS = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
]

/** The day of the week of `day` ("YYYY-MM-DD"), with a capital: "Sábado". */
function weekdayOf(day: string): string {
  const [year = NaN, month = NaN, dayOfMonth = NaN] = day.split('-').map(Number)
  return (
    WEEKDAYS[new Date(Date.UTC(year, month - 1, dayOfMonth)).getUTCDay()] ?? ''
  )
}

/**
 * "Hoy" or "Ayer" if `day` ("YYYY-MM-DD") is today or yesterday in Buenos
 * Aires at `now`; null for any other day.
 */
function relativeDayName(day: string, now: Date): 'Hoy' | 'Ayer' | null {
  const [today, yesterday] = todayAndYesterday(now)
  if (day === today) return 'Hoy'
  if (day === yesterday) return 'Ayer'
  return null
}

/**
 * The day of the week and the date of a day ("Lunes 09/11"), with the year
 * if it is not the one of `today` ("Viernes 31/12/2027"). Both "YYYY-MM-DD".
 */
function weekdayAndDate(day: string, today: string): string {
  const [year = NaN, month = NaN, dayOfMonth = NaN] = day.split('-').map(Number)
  const todayYear = Number(today.slice(0, 4))
  const weekday = weekdayOf(day)
  const date = `${pad(dayOfMonth, 2)}/${pad(month, 2)}`
  return year === todayYear
    ? `${weekday} ${date}`
    : `${weekday} ${date}/${pad(year, 4)}`
}

/**
 * The title of a day of the history: "Hoy", "Ayer", or the day of the week
 * and the date ("Lunes 09/11"), with the year if it is not the current one
 * ("Viernes 31/12/2027"). `day` is "YYYY-MM-DD" (eatenDay); today is the day
 * of Buenos Aires at `now`. A future day is shown with its date.
 */
export function formatDayTitle(day: string, now: Date): string {
  const [today] = todayAndYesterday(now)
  return relativeDayName(day, now) ?? weekdayAndDate(day, today)
}

/** The day `count` days after `day` (before, if negative): "YYYY-MM-DD". */
export function addDays(day: string, count: number): string {
  const [year = NaN, month = NaN, dayOfMonth = NaN] = day.split('-').map(Number)
  // Calendar arithmetic in UTC (no time zone).
  return new Date(Date.UTC(year, month - 1, dayOfMonth + count))
    .toISOString()
    .slice(0, 10)
}

/** The Monday of the week of `day`, weeks from Monday to Sunday. */
export function mondayOf(day: string): string {
  const [year = NaN, month = NaN, dayOfMonth = NaN] = day.split('-').map(Number)
  const weekday = new Date(Date.UTC(year, month - 1, dayOfMonth)).getUTCDay()
  return addDays(day, -((weekday + 6) % 7))
}

/**
 * The date of a day with its zeros, "23/11", or "29/12/2025" with
 * `withYear`. `day` is "YYYY-MM-DD".
 */
export function formatShortDate(day: string, withYear: boolean): string {
  const [year = NaN, month = NaN, dayOfMonth = NaN] = day.split('-').map(Number)
  const date = `${pad(dayOfMonth, 2)}/${pad(month, 2)}`
  return withYear ? `${date}/${pad(year, 4)}` : date
}

/**
 * The title of the screen of a day (UX-190, UX-243), in two parts shown on
 * the same line: the name, as in its row of the list ("Hoy", "Ayer" or the
 * day of the week, "Viernes"), and the date ("18/12"), with the year if it
 * is not the current one, the one of `now` in Buenos Aires (on 01/01/2027,
 * "Ayer" and "31/12/2026"). A future day is named by its day of the week.
 * `day` is "YYYY-MM-DD".
 */
export function dayTitleParts(
  day: string,
  now: Date,
): { name: string; date: string } {
  const [today] = todayAndYesterday(now)
  return {
    name: relativeDayName(day, now) ?? weekdayOf(day),
    date: formatShortDate(day, day.slice(0, 4) !== today.slice(0, 4)),
  }
}

const DAY_VALUE = /^\d{4}-\d{2}-\d{2}$/

/**
 * The instants (ISO strings) where the day of Buenos Aires `day` starts and
 * where the next one starts: a record is of that day if `from <= eaten_at <
 * to`. null if `day` is not "YYYY-MM-DD" of an existing date (a typed URL:
 * "2026-02-30", "hoy", "2026-1-5", a year below 100).
 */
export function dayRange(day: string): { from: string; to: string } | null {
  if (!DAY_VALUE.test(day)) return null
  const from = eatenAtFromInput(`${day}T00:00`)
  const to = eatenAtFromInput(`${addDays(day, 1)}T00:00`)
  return from === null || to === null ? null : { from, to }
}

/**
 * A day as a row of the history list (UX-189, UX-243): its name ("Hoy",
 * "Ayer" or the day of the week, "Sábado"), the date ("12/12", never with
 * the year) and what VoiceOver reads ("Sábado 12 de diciembre", "Ayer,
 * sábado 12 de diciembre", with "de 2025" if it is not the current year,
 * the one of `now` in Buenos Aires). `day` is "YYYY-MM-DD".
 */
export function historyDayRow(
  day: string,
  now: Date,
): { name: string; date: string; label: string } {
  const [today] = todayAndYesterday(now)
  const [year = NaN, month = NaN, dayOfMonth = NaN] = day.split('-').map(Number)
  const weekday = weekdayOf(day)
  const relative = relativeDayName(day, now)
  const inYear = year === Number(today.slice(0, 4)) ? '' : ` de ${year}`
  const date = `${dayOfMonth} de ${MONTHS[month - 1] ?? ''}${inYear}`
  return {
    name: relative ?? weekday,
    date: formatShortDate(day, false),
    label:
      relative === null
        ? `${weekday} ${date}`
        : `${relative}, ${weekday.toLowerCase()} ${date}`,
  }
}

/**
 * A day inside a phrase, always with its weekday and date, in lowercase:
 * "el lunes 09/11" (also for yesterday; "el viernes 31/12/2027" in another
 * year). For "Está en el historial, el…" (UX-59).
 */
export function theDayText(day: string, now: Date): string {
  const [today] = todayAndYesterday(now)
  return `el ${weekdayAndDate(day, today).toLowerCase()}`
}

/**
 * The month of `day` ("YYYY-MM-DD") as a title of the history list
 * (UX-189): "Noviembre", or "Diciembre 2025" if it is not the current
 * year, the one of `now` in Buenos Aires.
 */
export function monthTitle(day: string, now: Date): string {
  const [today] = todayAndYesterday(now)
  const name = MONTHS[Number(day.slice(5, 7)) - 1] ?? ''
  const title = name.charAt(0).toUpperCase() + name.slice(1)
  const year = day.slice(0, 4)
  return year === today.slice(0, 4) ? title : `${title} ${year}`
}

const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]

/**
 * Today under the title of Hoy (UX-54): "Sábado 28 de noviembre", the day
 * of Buenos Aires at `now`, without the year; with a capital, because it
 * starts a line (UX-66).
 */
export function formatLongDate(now: Date): string {
  const c = wallClockAt(now.getTime())
  const weekday =
    WEEKDAYS[new Date(Date.UTC(c.year, c.month - 1, c.day)).getUTCDay()] ?? ''
  return `${weekday} ${c.day} de ${MONTHS[c.month - 1] ?? ''}`
}

/**
 * When a saved meal was eaten, for a row of Inicio: "Ayer 08:30", "Hoy
 * 13:05", "Lunes 09/11 08:30" (the day as formatDayTitle names it and the
 * time, Buenos Aires).
 */
export function formatMealMoment(iso: string, now: Date): string {
  return `${formatDayTitle(eatenDay(iso), now)} ${formatEatenTime(iso)}`
}

/**
 * When a saved meal was eaten, the title of its detail (UX-66): "Ayer,
 * 21:00", "Hoy, 13:05", "Sábado 14/11, 13:05" (the day as formatDayTitle
 * names it, a comma and the time, Buenos Aires).
 */
export function formatMealDateTime(iso: string, now: Date): string {
  return `${formatDayTitle(eatenDay(iso), now)}, ${formatEatenTime(iso)}`
}

/**
 * The day of a meal inside a phrase, in lowercase: "de hoy", "de ayer",
 * "del lunes 09/11".
 */
function ofDay(iso: string, now: Date): string {
  const title = formatDayTitle(eatenDay(iso), now)
  const lower = title.toLowerCase()
  return title === 'Hoy' || title === 'Ayer' ? `de ${lower}` : `del ${lower}`
}

/**
 * The moment after "la comida", as atMealMoment: "de ayer a las 08:30",
 * "de hoy a la 01:05", "del lunes 09/11 a las 08:30".
 */
export function ofMealMoment(iso: string, now: Date): string {
  const time = formatEatenTime(iso)
  return `${ofDay(iso, now)} ${time.startsWith('01:') ? 'a la' : 'a las'} ${time}`
}

/**
 * When something was noted, after "lo anotado" (UX-188): "hoy a las 13:05",
 * "ayer a la 01:30", "el lunes 09/11 a las 21:00".
 */
export function atMealMoment(iso: string, now: Date): string {
  const title = formatDayTitle(eatenDay(iso), now)
  const lower = title.toLowerCase()
  const day = title === 'Hoy' || title === 'Ayer' ? lower : `el ${lower}`
  const time = formatEatenTime(iso)
  return `${day} ${time.startsWith('01:') ? 'a la' : 'a las'} ${time}`
}

/**
 * formatMealDateTime after "Comida", the name of the title of the detail
 * for VoiceOver (UX-66): "de hoy, 13:05", "del sábado 14/11, 13:05".
 */
export function ofMealDateTime(iso: string, now: Date): string {
  return `${ofDay(iso, now)}, ${formatEatenTime(iso)}`
}
