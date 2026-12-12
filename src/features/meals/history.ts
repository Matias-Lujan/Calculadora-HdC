import type { InfiniteData } from '@tanstack/react-query'
import { z } from 'zod'
import {
  formatCarbsWhole,
  formatDoseCompact,
  unitsWord,
  withUnitsWord,
} from '../../domain/dose/index.ts'
import { insulinDisplayName, type InsulinNames } from '../../lib/insulins.ts'
import {
  addDays,
  atMealMoment,
  dayRange,
  eatenDay,
  formatEatenTime,
  formatMealDateTime,
  formatShortDate,
  historyDayRow,
  mondayOf,
  ofMealMoment,
  todayAndYesterday,
} from './eatenAt.ts'
import type {
  InsulinType,
  LastBasal,
  ListedCountedMeal,
  ListedMeal,
  MealsPage,
  SavedMeal,
} from './types.ts'

// Pure logic of the history (spec §6.7, §14 #47 and #62): the paging of the
// list, its days, its texts and how the detail knows it was opened from the
// list. It does no math of its own: the day totals are added up and the
// numbers formatted with src/domain/dose.

/**
 * Whether the detail was opened from a row of the list, which links with
 * the location state `{ fromHistory: true }`. Then "← Historial" goes back
 * in the browser history, so the list recovers its scroll. `state` is
 * whatever the browser history holds (react-router types it as `any`).
 */
export function isFromHistoryList(state: unknown): boolean {
  return (
    typeof state === 'object' &&
    state !== null &&
    'fromHistory' in state &&
    state.fromHistory === true
  )
}

/**
 * Where a detail opened from a mark of a glucose chart goes back to: the
 * 24-hour chart (`/glucose`, UX-57), or the detail of the meal whose chart it was
 * opened from (UX-56), with its time for the text of the link. It travels
 * as the location state of the detail.
 */
export type DetailBack =
  | { back: 'glucose' }
  | { back: 'meal'; mealId: string; eatenAt: string; kind?: RecordKind }
  | DayBack

/**
 * A detail opened from the screen of a day (UX-190): the day ("YYYY-MM-DD"),
 * for the link back ("‹ Sábado 12/12"), and whether that screen was opened
 * from the list (then, after deleting the last thing of the day, the detail
 * goes back to the list, UX-196).
 */
export type DayBack = { back: 'day'; fromDay: string; fromList: boolean }

/** The kind of a saved record (spec §6.6). */
export type RecordKind = ListedMeal['kind']

const detailBackSchema = z.union([
  z.object({ back: z.literal('glucose') }),
  z.object({
    back: z.literal('meal'),
    mealId: z.string(),
    eatenAt: z.iso.datetime({ offset: true }),
    // Optional: an entry of the browser history from before M17 has none.
    kind: z.enum(['counted', 'insulin_only', 'unknown_carbs']).optional(),
  }),
  z.object({
    back: z.literal('day'),
    fromDay: z.string().refine((day) => dayRange(day) !== null),
    fromList: z.boolean(),
  }),
])

/**
 * What a record is called before its date, in the title of its detail for
 * VoiceOver and in the link back to it (#150): "Comida", "Insulina" or
 * "Comida sin conteo"; with the type of insulin alone, when it is known
 * (M18), its name (insulinName: "Insulina rápida", "Insulina lenta" or the
 * brand chosen, #193).
 */
export function recordName(
  kind: RecordKind,
  insulinType?: InsulinType,
  names?: InsulinNames,
): string {
  if (kind === 'insulin_only') {
    return insulinType === undefined
      ? INSULIN_ONLY_TITLE
      : insulinName(insulinType, names)
  }
  if (kind === 'unknown_carbs') return UNCOUNTED_TITLE
  return 'Comida'
}

/**
 * The DetailBack of the location state of a detail, or null when it was
 * opened otherwise (the history list, a typed URL, "Ver").
 */
export function detailBackFromState(state: unknown): DetailBack | null {
  const parsed = detailBackSchema.safeParse(state)
  return parsed.success ? parsed.data : null
}

/** The parts of a click that say whether the browser should handle it. */
export type ClickModifiers = {
  button: number
  metaKey: boolean
  ctrlKey: boolean
  shiftKey: boolean
  altKey: boolean
}

/**
 * Whether a click on a link is a plain left click, the only one "← Historial"
 * turns into going back. With Ctrl, Cmd, Shift or Alt, or another button,
 * the link acts as usual (a new tab or window with /history), as
 * shouldProcessLinkClick of react-router does.
 */
export function isPlainLeftClick(click: ClickModifiers): boolean {
  return (
    click.button === 0 &&
    !click.metaKey &&
    !click.ctrlKey &&
    !click.shiftKey &&
    !click.altKey
  )
}

/**
 * The offset of the next page of the list (getNextPageParam): the number of
 * meals already loaded, or undefined if the last page was the last one.
 */
export function nextMealsOffset(
  lastPage: MealsPage,
  allPages: MealsPage[],
): number | undefined {
  if (!lastPage.hasMore) return undefined
  return allPages.reduce((count, page) => count + page.meals.length, 0)
}

/** The place of a record in its entry: the meal, the rapid, the basal. */
function entryRank(meal: ListedMeal): number {
  if (meal.kind !== 'insulin_only') return 0
  return meal.insulin_type === 'rapid' ? 1 : 2
}

/**
 * The records of the list (every page, joined) with each entry of "Anotar"
 * in its order (M18): among the records with the same eaten_at (the same
 * instant, whatever its text), the meal (counted or not) first, then the
 * rapid insulin, then the basal. Records with another eaten_at keep their
 * place, and so do the ones of the same rank. The server sends the list by
 * eaten_at, so the records of an entry are next to each other. Does not
 * modify `meals`.
 */
export function inEntryOrder(meals: readonly ListedMeal[]): ListedMeal[] {
  const ordered: ListedMeal[] = []
  let group: ListedMeal[] = []
  const flush = () => {
    ordered.push(...group.sort((a, b) => entryRank(a) - entryRank(b)))
    group = []
  }
  for (const meal of meals) {
    const first = group[0]
    if (
      first !== undefined &&
      Date.parse(first.eaten_at) !== Date.parse(meal.eaten_at)
    ) {
      flush()
    }
    group.push(meal)
  }
  flush()
  return ordered
}

/**
 * The list without a meal, from every page, keeping the page params and
 * `hasMore`. Does not modify `data`. With the meal removed, the next offset
 * is one less, as on the server once it was deleted.
 */
export function withoutMeal(
  data: InfiniteData<MealsPage, number>,
  id: string,
): InfiniteData<MealsPage, number> {
  return {
    pages: data.pages.map((page) => ({
      meals: page.meals.filter((meal) => meal.id !== id),
      hasMore: page.hasMore,
    })),
    pageParams: [...data.pageParams],
  }
}

/**
 * The applied dose, without trailing zeros ("8,5 unidades", "7 unidades",
 * "1 unidad"), or "—" if there is none: it is the number marked on the pen.
 */
export function appliedDoseText(units: number | null): string {
  return units === null ? '—' : withUnitsWord(formatDoseCompact(units))
}

/**
 * The applied dose of a row of the list, big at its right (UX-11): the
 * number without trailing zeros ("5,5") and, under it, its word ("unidades",
 * "unidad"). null if there is none: the row shows "—".
 */
export function appliedDoseParts(
  units: number | null,
): { number: string; word: string } | null {
  if (units === null) return null
  const number = formatDoseCompact(units)
  return { number, word: unitsWord(number) }
}

/** The title of a record without food counted (M17, #150). */
export const INSULIN_ONLY_TITLE = 'Insulina'

/**
 * The name of a record of insulin alone, by its type (M18, #152): the
 * brand chosen in Configuración, which replaces "Insulina rápida" or
 * "Insulina lenta" (#193); without one, or while the settings load, those.
 * The brand of today, also for the records saved before choosing it.
 */
export function insulinName(type: InsulinType, names?: InsulinNames): string {
  return insulinDisplayName(type, names)
}

/** A part of an entry, after "Se borran" (UX-188). */
function deletedPartName(record: SavedMeal): string {
  if (record.kind !== 'insulin_only') return 'la comida'
  return record.insulin_type === 'basal'
    ? 'la insulina lenta'
    : 'la insulina rápida'
}

/**
 * The question before deleting an entry (UX-188). One record alone keeps
 * the sentence of always ("¿Borrar la comida de ayer a las 21:00? Deja de
 * aparecer en el historial y no se puede deshacer."); several say what goes:
 * "¿Borrar lo anotado ayer a las 21:00? Se borran la comida y la insulina
 * rápida. No se puede deshacer." `records` is never empty.
 */
export function entryDeleteQuestion(
  records: readonly SavedMeal[],
  now: Date,
): string {
  const [first] = records
  if (first === undefined) return ''
  if (records.length === 1) {
    const noun = first.kind === 'insulin_only' ? 'insulina' : 'comida'
    return `¿Borrar la ${noun} ${ofMealMoment(first.eaten_at, now)}? Deja de aparecer en el historial y no se puede deshacer.`
  }
  const parts = new Intl.ListFormat('es', { type: 'conjunction' }).format(
    records.map(deletedPartName),
  )
  return `¿Borrar lo anotado ${atMealMoment(first.eaten_at, now)}? Se borran ${parts}. No se puede deshacer.`
}

/** The sheet of only insulin, with "Lenta" chosen and none saved (UX-109). */
export const NO_LAST_BASAL_TEXT = 'No hay ninguna lenta anotada.'

/**
 * When the last basal insulin was saved and how many units, after "Última
 * lenta:" in the sheet of only insulin (UX-109): the day as the history
 * names it, in lowercase, the time and the units ("ayer, 22:00 · 18
 * unidades", "lunes 30/11, 08:10 · 1 unidad").
 */
export function lastBasalText(last: LastBasal, now: Date): string {
  const moment = formatMealDateTime(last.eaten_at, now).toLowerCase()
  return `${moment} · ${appliedDoseText(last.applied_dose_units)}`
}
export const UNCOUNTED_TITLE = 'Comida sin conteo'
/** Where a record eaten without counting has its carbs. */
export const UNCOUNTED_CARBS_TEXT = 'Sin conteo'

/**
 * The main line of a row (#150): the names of the foods of a counted meal,
 * the name of the insulin (insulinName), or the description of a meal not
 * counted ("Comida sin conteo" without one).
 */
export function mealRowTitle(meal: ListedMeal, names?: InsulinNames): string {
  if (meal.kind === 'counted') return mealFoodsText(meal)
  if (meal.kind === 'insulin_only') {
    return insulinName(meal.insulin_type, names)
  }
  return meal.notes ?? UNCOUNTED_TITLE
}

/**
 * What a row says under its title, after the time (UX-191): the carbs of a
 * counted meal ("81 g de HC"), "Sin conteo", or nothing for insulin alone.
 * Never the calculated dose: the row has one number of insulin, at its
 * right.
 */
export function mealRowSubtitle(meal: ListedMeal): string | null {
  if (meal.kind === 'counted') {
    return `${formatCarbsWhole(meal.total_carbs_g)} g de HC`
  }
  if (meal.kind === 'insulin_only') return null
  return UNCOUNTED_CARBS_TEXT
}

/**
 * The gray line under the title of a row (UX-191): the time and what
 * mealRowSubtitle says, "16:40 · 99 g de HC"; for insulin alone, only the
 * time.
 */
export function mealRowTimeLine(meal: ListedMeal): string {
  const time = formatEatenTime(meal.eaten_at)
  const subtitle = mealRowSubtitle(meal)
  return subtitle === null ? time : `${time} · ${subtitle}`
}

/** A record of insulin alone, of the history list. */
export type ListedInsulin = Extract<ListedMeal, { kind: 'insulin_only' }>

/**
 * A row of the screen of a day (UX-195): a record and, for a meal (counted
 * or not), the rapid insulin saved with it in the same entry, if it is
 * joined to it.
 */
export type DayRow = { meal: ListedMeal; rapid: ListedInsulin | null }

/**
 * The rows of the screen of a day (UX-195), from its records in the order
 * of the list (inEntryOrder). Among the records with the same eaten_at (the
 * same instant: the same entry), a meal (counted or not) and the rapid
 * insulin go in one row, in the place of the meal, when they are the only
 * meal and the only rapid of that instant and the meal has no applied dose
 * of its own (from before M18). The basal never joins, and neither does an
 * old entry with two meals or two rapids at the same instant: each record
 * keeps its own row. Does not modify `meals`.
 */
export function dayRows(meals: readonly ListedMeal[]): DayRow[] {
  const rows: DayRow[] = []
  let group: ListedMeal[] = []
  const flush = () => {
    const food = group.filter((record) => record.kind !== 'insulin_only')
    const rapids = group.filter(
      (record): record is ListedInsulin =>
        record.kind === 'insulin_only' && record.insulin_type === 'rapid',
    )
    const [onlyFood] = food
    const [onlyRapid] = rapids
    const join =
      food.length === 1 &&
      rapids.length === 1 &&
      onlyFood?.applied_dose_units === null
    for (const record of group) {
      if (join && record === onlyRapid) continue
      rows.push({
        meal: record,
        rapid: join && record === onlyFood ? (onlyRapid ?? null) : null,
      })
    }
    group = []
  }
  for (const meal of meals) {
    const first = group[0]
    if (
      first !== undefined &&
      Date.parse(first.eaten_at) !== Date.parse(meal.eaten_at)
    ) {
      flush()
    }
    group.push(meal)
  }
  flush()
  return rows
}

/**
 * The units at the right of a row (UX-191, UX-195): the rapid joined to the
 * meal, or the applied dose of the record itself (insulin alone, or a meal
 * from before M18); null if there is none, and then the right stays empty.
 */
export function dayRowUnits(row: DayRow): number | null {
  return row.rapid?.applied_dose_units ?? row.meal.applied_dose_units
}

/**
 * Everything a row says, read at once by VoiceOver, starting with the time:
 * "17:26. Arroz, Banana. 128 g de HC." and, with the rapid joined to it
 * (UX-195), "Insulina rápida, 8 unidades." (the brand if chosen, #193). A
 * meal from before M18 with its applied dose: "Te aplicaste 5,5 unidades.".
 * The other kinds, without the first person (#150): "13:05. Insulina rápida.
 * 4 unidades." ("13:05. Fiasp. 4 unidades." with a brand) and "13:05.
 * Comida sin conteo. Sin conteo." (an old one with its applied dose, "… 4
 * unidades."). Never the calculated dose (UX-191).
 */
export function mealRowLabel(
  meal: ListedMeal,
  names?: InsulinNames,
  rapid: ListedInsulin | null = null,
): string {
  const time = formatEatenTime(meal.eaten_at)
  if (meal.kind === 'insulin_only') {
    return `${time}. ${insulinName(meal.insulin_type, names)}. ${appliedDoseText(meal.applied_dose_units)}.`
  }
  const parts = [time, mealRowTitle(meal, names)]
  const subtitle = mealRowSubtitle(meal)
  if (subtitle !== null) parts.push(subtitle)
  if (meal.applied_dose_units !== null) {
    parts.push(
      meal.kind === 'counted'
        ? `Te aplicaste ${appliedDoseText(meal.applied_dose_units)}`
        : appliedDoseText(meal.applied_dose_units),
    )
  }
  if (rapid !== null) {
    parts.push(
      `${insulinName('rapid', names)}, ${appliedDoseText(rapid.applied_dose_units)}`,
    )
  }
  return `${parts.join('. ')}.`
}

/**
 * The names of the foods of a meal, in the order they were entered
 * (`position`), as they were saved: "Arroz, Pollo, Manzana".
 */
export function mealFoodsText(meal: {
  meal_items: readonly Pick<
    ListedCountedMeal['meal_items'][number],
    'position' | 'food_name'
  >[]
}): string {
  return meal.meal_items
    .toSorted((a, b) => a.position - b.position)
    .map((item) => item.food_name)
    .join(', ')
}

/** A day of the history list, with its meals in the order of the list. */
export type MealDay = {
  /** The day of Buenos Aires, "YYYY-MM-DD" (eatenDay). */
  day: string
  meals: ListedMeal[]
  /**
   * False if the next page can still have meals of this day: then its count
   * and total are not shown, because they could be incomplete.
   */
  complete: boolean
}

/**
 * The meals loaded, grouped by the day of Buenos Aires they were eaten in,
 * in the order of the list (most recent first). With `hasMore` (there is a
 * next page), the day of the last meal loaded may go on in it, so it is not
 * complete; every other day is. Does not modify `meals`.
 */
export function groupMealsByDay(
  meals: readonly ListedMeal[],
  hasMore: boolean,
): MealDay[] {
  const days = new Map<string, ListedMeal[]>()
  for (const meal of meals) {
    const day = eatenDay(meal.eaten_at)
    const group = days.get(day)
    if (group === undefined) days.set(day, [meal])
    else group.push(meal)
  }
  const last = meals.at(-1)
  const openDay = hasMore && last !== undefined ? eatenDay(last.eaten_at) : null
  return [...days].map(([day, dayMeals]) => ({
    day,
    meals: dayMeals,
    complete: day !== openDay,
  }))
}

/**
 * The records of `day` in the history list already loaded, in its order
 * (inEntryOrder), to show the screen of the day at once while it is read
 * (UX-190); undefined if the list is not loaded, does not have the day, or
 * the day may go on in a page not loaded yet.
 */
export function dayMealsFromList(
  list: InfiniteData<MealsPage, number> | undefined,
  day: string,
): ListedMeal[] | undefined {
  if (list === undefined) return undefined
  const hasMore = list.pages.at(-1)?.hasMore ?? false
  const found = groupMealsByDay(
    inEntryOrder(list.pages.flatMap((page) => page.meals)),
    hasMore,
  ).find((group) => group.day === day)
  return found?.complete === true ? found.meals : undefined
}

/**
 * Where a detail goes once its entry was deleted (UX-196): a number of
 * entries to go back in the browser history, or a path that replaces the
 * detail.
 */
export type AfterDelete = { delta: number } | { replace: string }

/**
 * Where to go after deleting the records `deleted` from a detail opened
 * with `back` (detailBackFromState). From a day: back to it, unless it was
 * the only thing of the day; then back to the list it was opened from (two
 * entries back, so the list keeps its scroll), or to the list if the day
 * was not opened from it. `dayMeals` is what the day showed (undefined if
 * it is not known: then back to the day, which reads itself again). From
 * the 24-hour chart, back to it (Hoy). Otherwise, to the list.
 */
export function afterDeleteTarget(
  back: DetailBack | null,
  dayMeals: readonly Pick<ListedMeal, 'id'>[] | undefined,
  deleted: readonly string[],
): AfterDelete {
  if (back?.back === 'glucose') return { delta: -1 }
  if (back?.back === 'day') {
    const left =
      dayMeals === undefined
        ? undefined
        : dayMeals.filter((meal) => !deleted.includes(meal.id))
    if (left === undefined || left.length > 0) return { delta: -1 }
    return back.fromList ? { delta: -2 } : { replace: '/history' }
  }
  return { replace: '/history' }
}

/** A day of the history list, as its row shows it (UX-189). */
export type HistoryDayRow = {
  /** "YYYY-MM-DD", the day of Buenos Aires (eatenDay). */
  day: string
  /** "Sábado". */
  weekday: string
  /** "12/12". */
  date: string
  /** What VoiceOver reads: "Sábado 12 de diciembre". */
  label: string
}

/** A week of the history list, from Monday to Sunday (UX-189). */
export type HistoryWeek = {
  /** Its Monday, "YYYY-MM-DD": the same week keeps it across pages. */
  monday: string
  /** "Esta semana", "Semana pasada" or "Del 23/11 al 29/11". */
  title: string
  days: HistoryDayRow[]
}

/**
 * The title of the week that starts on `monday`: "Esta semana" and "Semana
 * pasada" (the week of today in Buenos Aires at `now`, and the one before),
 * and any other one by its dates, "Del 23/11 al 29/11", with the year in
 * both dates if either is not of the current year ("Del 29/12/2025 al
 * 04/01/2026").
 */
export function weekTitle(monday: string, now: Date): string {
  const [today] = todayAndYesterday(now)
  const thisMonday = mondayOf(today)
  if (monday === thisMonday) return 'Esta semana'
  if (monday === addDays(thisMonday, -7)) return 'Semana pasada'
  const sunday = addDays(monday, 6)
  const year = today.slice(0, 4)
  const withYear = !monday.startsWith(year) || !sunday.startsWith(year)
  return `Del ${formatShortDate(monday, withYear)} al ${formatShortDate(sunday, withYear)}`
}

/**
 * The days with something saved (groupMealsByDay, most recent first),
 * grouped by week from Monday to Sunday, in the same order. The grouping
 * is done again over every day loaded, so when a next page brings more
 * days of the last week, they join its group: one title per week. Does not
 * modify `days`.
 */
export function groupDaysByWeek(
  days: readonly string[],
  now: Date,
): HistoryWeek[] {
  const weeks = new Map<string, HistoryWeek>()
  for (const day of days) {
    const monday = mondayOf(day)
    let week = weeks.get(monday)
    if (week === undefined) {
      week = { monday, title: weekTitle(monday, now), days: [] }
      weeks.set(monday, week)
    }
    week.days.push({ day, ...historyDayRow(day, now) })
  }
  return [...weeks.values()]
}
