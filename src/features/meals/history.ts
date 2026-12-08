import type { InfiniteData } from '@tanstack/react-query'
import { z } from 'zod'
import {
  formatCarbs,
  formatDose,
  formatDoseCompact,
  sumCarbs,
  unitsWord,
  withUnitsWord,
} from '../../domain/dose/index.ts'
import { insulinDisplayName, type InsulinNames } from '../../lib/insulins.ts'
import { eatenDay, formatEatenTime, formatMealDateTime } from './eatenAt.ts'
import type {
  InsulinType,
  LastBasal,
  ListedCountedMeal,
  ListedMeal,
  MealSummary,
  MealsPage,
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

/**
 * Whether the calculated dose would add nothing next to the applied one:
 * both show the same with 2 decimals ("8,50" and "8,50"). Without an applied
 * dose, it does add something.
 */
function appliedShowsCalculated(meal: MealSummary): boolean {
  return (
    meal.applied_dose_units !== null &&
    formatDose(meal.applied_dose_units) ===
      formatDose(meal.calculated_dose_units)
  )
}

/**
 * The line under the foods of a row: "80,8 g de HC · calculada 5,39", or
 * only "80,8 g de HC" if the applied dose is the same as the calculated one.
 * "calculada" is joined to its number with a space that does not break
 * (U+00A0), so the line only breaks at " · ".
 */
export function mealRowDetailText(meal: MealSummary): string {
  const carbs = `${formatCarbs(meal.total_carbs_g)} g de HC`
  // Without an applied dose (since M18 the insulin is its own record,
  // UX-123): "80,8 g de HC · la cuenta daba 5,39", with the same space that
  // does not break.
  if (meal.applied_dose_units === null) {
    return `${carbs} · la cuenta daba ${formatDose(meal.calculated_dose_units)}`
  }
  return appliedShowsCalculated(meal)
    ? carbs
    : `${carbs} · calculada ${formatDose(meal.calculated_dose_units)}`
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
 * The line under the title of a row: the carbs and the calculated dose of a
 * counted meal (mealRowDetailText), "Sin conteo", or nothing for insulin
 * alone.
 */
export function mealRowSubtitle(meal: ListedMeal): string | null {
  if (meal.kind === 'counted') return mealRowDetailText(meal)
  if (meal.kind === 'insulin_only') return null
  return UNCOUNTED_CARBS_TEXT
}

/**
 * Everything a row says, read at once by VoiceOver: "21:00. Arroz, Pan.
 * 80,8 g de HC. Te aplicaste 5,5 unidades. Calculada: 5,39 unidades." (the
 * calculated dose only if the row shows it). Without an applied dose (the
 * insulin is its own record since M18, UX-123): "13:05. Arroz, Pan. 80,8 g
 * de HC. La cuenta daba 5,39 unidades.". The other kinds, without the first
 * person (#150): "13:05. Insulina rápida. 4 unidades." ("13:05. Fiasp. 4
 * unidades." with a brand) and "13:05. Comida sin conteo. Sin conteo." (an
 * old one with its applied dose, "… 4 unidades.").
 */
export function mealRowLabel(meal: ListedMeal, names?: InsulinNames): string {
  const time = formatEatenTime(meal.eaten_at)
  if (meal.kind === 'insulin_only') {
    return `${time}. ${insulinName(meal.insulin_type, names)}. ${appliedDoseText(meal.applied_dose_units)}.`
  }
  if (meal.kind === 'unknown_carbs') {
    const row = `${time}. ${mealRowTitle(meal, names)}. ${UNCOUNTED_CARBS_TEXT}.`
    return meal.applied_dose_units === null
      ? row
      : `${row} ${appliedDoseText(meal.applied_dose_units)}.`
  }
  const parts = [
    formatEatenTime(meal.eaten_at),
    mealFoodsText(meal),
    `${formatCarbs(meal.total_carbs_g)} g de HC`,
  ]
  if (meal.applied_dose_units === null) {
    parts.push(
      `La cuenta daba ${withUnitsWord(formatDose(meal.calculated_dose_units))}`,
    )
  } else {
    parts.push(`Te aplicaste ${appliedDoseText(meal.applied_dose_units)}`)
  }
  if (meal.applied_dose_units !== null && !appliedShowsCalculated(meal)) {
    parts.push(
      `Calculada: ${withUnitsWord(formatDose(meal.calculated_dose_units))}`,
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
 * The counts and total of a day, by kind (#150): "2 comidas · 120,0 g de HC
 * · 1 sin conteo · 3 dosis" ("1 comida", "1 dosis"), leaving out each kind
 * with none. "dosis" counts the records of insulin, rapid and basal
 * together (#152, M18). "comidas" and the total are only of the counted
 * meals; the
 * total is added up in the domain (sumCarbs), and if it can't be shown,
 * only the count. Null if the day is not complete.
 */
export function daySummaryText(day: MealDay): string | null {
  if (!day.complete) return null
  const counted = day.meals.filter((meal) => meal.kind === 'counted')
  const uncounted = day.meals.filter((meal) => meal.kind === 'unknown_carbs')
  const insulinOnly = day.meals.filter((meal) => meal.kind === 'insulin_only')
  const parts: string[] = []
  if (counted.length > 0) {
    parts.push(counted.length === 1 ? '1 comida' : `${counted.length} comidas`)
    const total = sumCarbs(counted.map((meal) => meal.total_carbs_g))
    if (total !== null) parts.push(`${formatCarbs(total)} g de HC`)
  }
  if (uncounted.length > 0) parts.push(`${uncounted.length} sin conteo`)
  if (insulinOnly.length > 0) {
    parts.push(`${insulinOnly.length} dosis`)
  }
  return parts.join(DAY_SUMMARY_SEPARATOR)
}

/** Between the parts of the summary of a day. */
export const DAY_SUMMARY_SEPARATOR = ' · '

const openDaysStateSchema = z.object({ openDays: z.array(z.string()) })

/**
 * The days open in the list, kept in the state of its entry of the browser
 * history (`{ openDays: [...] }`), so going back from a meal finds them open
 * (or folded) as they were and the scroll lands where it was. Anything else
 * (the bar, a typed URL, after deleting) gives every day folded (#172).
 */
export function openDaysFromState(state: unknown): string[] {
  const parsed = openDaysStateSchema.safeParse(state)
  return parsed.success ? parsed.data.openDays : []
}

/** The open days with `day` opened, or folded if it was open. */
export function toggledDays(open: readonly string[], day: string): string[] {
  return open.includes(day) ? open.filter((d) => d !== day) : [...open, day]
}
