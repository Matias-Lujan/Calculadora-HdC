import type { InfiniteData } from '@tanstack/react-query'
import { z } from 'zod'
import {
  formatCarbsWhole,
  formatDoseCompact,
  unitsWord,
  withUnitsWord,
} from '../../domain/dose/index.ts'
import {
  insulinDisplayName,
  savedInsulinName,
  type InsulinNames,
} from '../../lib/insulins.ts'
import {
  addDays,
  atMealMoment,
  dayRange,
  eatenDay,
  formatEatenTime,
  formatMealDateTime,
  historyDayRow,
  mondayOf,
  monthTitle,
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
 * Where a detail opened from Hoy or from a chart goes back to: Hoy (the
 * marks of its 24-hour chart, UX-57, or its list of the day, UX-238), or the detail of the meal whose chart it was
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
 * (M18), "Insulina rápida" or "Insulina lenta", without the brand (#243).
 */
export function recordName(
  kind: RecordKind,
  insulinType?: InsulinType,
): string {
  if (kind === 'insulin_only') {
    return insulinType === undefined
      ? INSULIN_ONLY_TITLE
      : insulinDisplayName(insulinType)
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
 * The brand chosen in Configuración for a type of insulin, or null without
 * one or while the settings load. The brand of today, also for the records
 * saved before choosing it (#193).
 */
function insulinBrandName(
  type: InsulinType,
  names: InsulinNames | undefined,
): string | null {
  return names === undefined ? null : savedInsulinName(type, names)
}

/**
 * An insulin as VoiceOver reads it (#243): its type, the brand if chosen
 * and the units, "Insulina lenta, Lantus, 18 unidades".
 */
function spokenInsulin(
  type: InsulinType,
  units: number,
  names: InsulinNames | undefined,
): string {
  const brand = insulinBrandName(type, names)
  return [
    insulinDisplayName(type),
    ...(brand === null ? [] : [brand]),
    appliedDoseText(units),
  ].join(', ')
}

/** A part of an entry, after "Se borran" (UX-188). */
function deletedPartName(record: SavedMeal): string {
  if (record.kind !== 'insulin_only') return 'la comida'
  return record.insulin_type === 'basal'
    ? 'la insulina lenta'
    : 'la insulina rápida'
}

/**
 * The question before deleting an entry (UX-188) and, under it, what is
 * lost (UX-241). One record alone: "¿Borrar la comida de ayer a las 21:00?"
 * and "Deja de aparecer en el historial y no se puede deshacer."; several
 * say what goes: "¿Borrar lo anotado ayer a las 21:00?" and "Se borran la
 * comida y la insulina rápida. No se puede deshacer." `records` is never
 * empty.
 */
export function entryDeleteQuestion(
  records: readonly SavedMeal[],
  now: Date,
): { question: string; detail: string } {
  const [first] = records
  if (first === undefined) return { question: '', detail: '' }
  if (records.length === 1) {
    const noun = first.kind === 'insulin_only' ? 'insulina' : 'comida'
    return {
      question: `¿Borrar la ${noun} ${ofMealMoment(first.eaten_at, now)}?`,
      detail: 'Deja de aparecer en el historial y no se puede deshacer.',
    }
  }
  const parts = new Intl.ListFormat('es', { type: 'conjunction' }).format(
    records.map(deletedPartName),
  )
  return {
    question: `¿Borrar lo anotado ${atMealMoment(first.eaten_at, now)}?`,
    detail: `Se borran ${parts}. No se puede deshacer.`,
  }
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
 * the type of the insulin ("Insulina lenta", #243), or the description of a
 * meal not counted ("Comida sin conteo" without one).
 */
export function mealRowTitle(meal: ListedMeal): string {
  if (meal.kind === 'counted') return mealFoodsText(meal)
  if (meal.kind === 'insulin_only') {
    return insulinDisplayName(meal.insulin_type)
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
 * mealRowSubtitle says, "16:40 · 99 g de HC"; for insulin alone, the time
 * and the brand if chosen, "22:00 · Lantus" (#243).
 */
export function mealRowTimeLine(
  meal: ListedMeal,
  names?: InsulinNames,
): string {
  const time = formatEatenTime(meal.eaten_at)
  const detail =
    meal.kind === 'insulin_only'
      ? insulinBrandName(meal.insulin_type, names)
      : mealRowSubtitle(meal)
  return detail === null ? time : `${time} · ${detail}`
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
 * What the rule of the rapid of a meal needs of a record: ListedMeal (the
 * list) and SavedMeal (the detail) have it.
 */
type EntryRecord =
  | { kind: 'counted' | 'unknown_carbs'; applied_dose_units: number | null }
  | {
      kind: 'insulin_only'
      insulin_type: InsulinType
      applied_dose_units: number
    }

/** The insulins of a kind of record (ListedInsulin, of ListedMeal). */
type EntryInsulin<T> = Extract<T, { kind: 'insulin_only' }>
/** The meals, counted or not, of a kind of record. */
type EntryMeal<T> = Exclude<T, { kind: 'insulin_only' }>

function isEntryMeal<T extends EntryRecord>(record: T): record is EntryMeal<T> {
  const known: EntryRecord = record
  return known.kind !== 'insulin_only'
}

function isEntryInsulin<T extends EntryRecord>(
  record: T,
): record is EntryInsulin<T> {
  const known: EntryRecord = record
  return known.kind === 'insulin_only'
}

function isEntryRapid<T extends EntryRecord>(
  record: T,
): record is EntryInsulin<T> {
  const known: EntryRecord = record
  return known.kind === 'insulin_only' && known.insulin_type === 'rapid'
}

/**
 * The meal of an entry and the rapid that goes with it (UX-195, UX-234),
 * from the records of the entry (the same eaten_at): the only meal (counted
 * or not) and the only rapid of that instant, when the meal has no applied
 * dose of its own (from before M18). The row of the meal in its day
 * (dayRows) and the display of its detail (detailParts) show that rapid,
 * so both always say the same. null otherwise: the basal never joins, and
 * neither does an old entry with two meals or two rapids.
 */
export function joinedRapid<T extends EntryRecord>(
  records: readonly T[],
): { meal: EntryMeal<T>; rapid: EntryInsulin<T> } | null {
  const meals = records.filter(isEntryMeal)
  const rapids = records.filter(isEntryRapid)
  const [meal] = meals
  const [rapid] = rapids
  if (meals.length !== 1 || rapids.length !== 1) return null
  if (meal === undefined || rapid === undefined) return null
  return meal.applied_dose_units === null ? { meal, rapid } : null
}

/**
 * The rapid in the display of a meal of the detail (UX-234): its units
 * (the rapid joined to it, joinedRapid, or the applied dose of a meal from
 * before M18); "none" if no rapid was noted at that instant ("No
 * anotada"); or "apart" if one was but it does not go with the meal (an old
 * entry with two rapids or two meals): then it is only in "Insulina".
 */
export type DisplayRapid = number | 'none' | 'apart'

/**
 * How the detail of an entry shows its records (UX-234), with the same rule
 * as the rows of a day (joinedRapid): each meal with the rapid of its
 * display, and the insulins that are not in a display, for "Insulina"
 * (without any, it does not show). Keeps the order of `records` and does
 * not modify it.
 */
export function detailParts<T extends EntryRecord>(
  records: readonly T[],
): {
  meals: { meal: EntryMeal<T>; rapid: DisplayRapid }[]
  insulins: EntryInsulin<T>[]
} {
  const joined = joinedRapid(records)
  const anyRapid = records.some(isEntryRapid)
  return {
    meals: records.filter(isEntryMeal).map((meal) => ({
      meal,
      rapid:
        meal.applied_dose_units ??
        (joined !== null && joined.meal === meal
          ? joined.rapid.applied_dose_units
          : anyRapid
            ? 'apart'
            : 'none'),
    })),
    insulins: records
      .filter(isEntryInsulin)
      .filter((insulin) => insulin !== joined?.rapid),
  }
}

/**
 * The rows of the screen of a day (UX-195), from its records in the order
 * of the list (inEntryOrder). Among the records with the same eaten_at (the
 * same instant: the same entry), the meal and the rapid of joinedRapid go
 * in one row, in the place of the meal. Every other record keeps its own
 * row. Does not modify `meals`.
 */
export function dayRows(meals: readonly ListedMeal[]): DayRow[] {
  const rows: DayRow[] = []
  let group: ListedMeal[] = []
  const flush = () => {
    const joined = joinedRapid(group)
    for (const record of group) {
      if (joined !== null && record === joined.rapid) continue
      rows.push({
        meal: record,
        rapid: joined !== null && record === joined.meal ? joined.rapid : null,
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
 * "17:26. Arroz, Banana. 128 g de HC." and, with its units (dayRowUnits:
 * the rapid joined to it, UX-195, or the applied dose of a meal from before
 * M18), "Insulina rápida, Humalog, 8 unidades." (without the brand if none
 * is chosen, #243): one way of saying it, as the detail shows both under
 * "Rápida" (UX-234). The other kinds, without the first person (#150):
 * "22:00. Insulina lenta, Lantus, 18 unidades." and "13:05. Comida sin
 * conteo. Sin conteo.". Never the calculated dose (UX-191).
 */
export function mealRowLabel(
  meal: ListedMeal,
  names?: InsulinNames,
  rapid: ListedInsulin | null = null,
): string {
  const time = formatEatenTime(meal.eaten_at)
  if (meal.kind === 'insulin_only') {
    return `${time}. ${spokenInsulin(meal.insulin_type, meal.applied_dose_units, names)}.`
  }
  const parts = [time, mealRowTitle(meal)]
  const subtitle = mealRowSubtitle(meal)
  if (subtitle !== null) parts.push(subtitle)
  const units = dayRowUnits({ meal, rapid })
  if (units !== null) parts.push(spokenInsulin('rapid', units, names))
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
  /** "Hoy", "Ayer" or "Sábado" (UX-243). */
  name: string
  /** "12/12". */
  date: string
  /** What VoiceOver reads: "Sábado 12 de diciembre". */
  label: string
}

/**
 * A group of the history list (UX-189): "Esta semana", "Semana pasada"
 * (weeks from Monday to Sunday) or a month, for the older days.
 */
export type HistoryGroup = {
  /** "this-week", "last-week" or the month, "YYYY-MM": kept across pages. */
  key: string
  /** "Esta semana", "Semana pasada", "Noviembre" or "Diciembre 2025". */
  title: string
  days: HistoryDayRow[]
}

/**
 * The days with something saved (groupMealsByDay, most recent first),
 * grouped for the list, in the same order: the days of this week (Monday
 * to Sunday, of today in Buenos Aires at `now`) in "Esta semana", those of
 * the week before in "Semana pasada", and the older ones by month
 * ("Noviembre", "Diciembre 2025" if not of the current year). Each day is
 * in one group only: the days of a month that fall in those two weeks are
 * not in its month. The grouping is done again over every day loaded, so
 * when a next page brings more days of the last month, they join its
 * group: one title per group. Does not modify `days`.
 */
export function groupDaysForHistory(
  days: readonly string[],
  now: Date,
): HistoryGroup[] {
  const [today] = todayAndYesterday(now)
  const thisMonday = mondayOf(today)
  const lastMonday = addDays(thisMonday, -7)
  const groups = new Map<string, HistoryGroup>()
  for (const day of days) {
    const [key, title] =
      day >= thisMonday
        ? ['this-week', 'Esta semana']
        : day >= lastMonday
          ? ['last-week', 'Semana pasada']
          : [day.slice(0, 7), monthTitle(day, now)]
    let group = groups.get(key)
    if (group === undefined) {
      group = { key, title, days: [] }
      groups.set(key, group)
    }
    group.days.push({ day, ...historyDayRow(day, now) })
  }
  return [...groups.values()]
}
