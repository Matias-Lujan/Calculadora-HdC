import { z } from 'zod'
import { needsCookingFactor } from '../../domain/dose/index.ts'
import { foodSchema, type Food } from '../../lib/foods.ts'
import {
  copiedMeal,
  type CorrectedEntry,
  type CorrectedInsulin,
  type CorrectedMeal,
  type MealCopyRequest,
  type SkippedItem,
} from './mealCopy.ts'
import {
  UNCOUNTED_NOTES_MAX,
  canUseUnits,
  newItemDraft,
  type UncountedEntryDraft,
} from './mealDraft.ts'
import { INSULIN_TYPES, type MealFood, type MealItemDraft } from './types.ts'

// What is being entered in "Anotar", kept while the app is open (spec §6.6, §14 #61):
// what is stored, how it is read back, the food that comes back from
// "Con foto" (or "Agregar a mano") and a saved meal loaded with "Repetir"
// or "Corregir". Only what the user entered is stored; the calculation and
// the breakdown are derived again in the render.

/** The key of a new entry in progress. */
export function newClientKey(): string {
  return crypto.randomUUID()
}

const mealFoodSchema = foodSchema.extend({
  id: z.string().nullable(),
}) satisfies z.ZodType<MealFood>

/**
 * A food not copied yet can only be one of the reference table, which
 * saving copies by its code (spec §6.2).
 */
function isSavableFood(food: MealFood): boolean {
  return (
    food.id !== null ||
    (food.source === 'reference' &&
      food.reference_db === 'usda_fdc' &&
      food.reference_code !== null &&
      food.state === 'as_eaten')
  )
}

const storedItemSchema = z
  .object({
    key: z.number().int().nonnegative(),
    food: mealFoodSchema,
    quantityMode: z.enum(['grams', 'units']),
    quantityText: z.string(),
  })
  // Units only where the form offers them (spec §6.6).
  .refine((item) => item.quantityMode === 'grams' || canUseUnits(item.food))
  .refine(({ food }) => isSavableFood(food)) satisfies z.ZodType<MealItemDraft>

const correctedMealSchema = z.object({
  mealId: z.guid(),
  eatenAt: z.iso.datetime({ offset: true }),
  appliedDose: z
    .object({ text: z.string(), value: z.number().nonnegative() })
    .nullable(),
  skipped: z.array(
    z.object({
      foodName: z.string(),
      reason: z.enum([
        'NOT_IN_CATALOG',
        'MISSING_COOKING_FACTOR',
        'NO_UNIT_WEIGHT',
      ]),
    }),
  ),
}) satisfies z.ZodType<CorrectedMeal>

// The draft of "Anotar" (M18, UX-125): what was eaten and the insulin, in
// one sheet.

export type { CorrectedEntry, CorrectedInsulin }

/** What is stored of "Anotar": what the user entered, as typed. */
export type StoredEntryDraft = {
  items: MealItemDraft[]
  /** What is being corrected ("Corregir", spec §6.7), or null. */
  correcting: CorrectedEntry | null
  /**
   * The key of the entry (a uuid, spec §7.2): saving it again with the same
   * key does not save it twice. Each new entry gets a new one.
   */
  clientKey: string
  /** "No sé cuántos hidratos tiene" on, only without items; or null. */
  uncounted: UncountedEntryDraft | null
  /** The rows of insulin, as typed: empty is not noted. */
  rapidText: string
  basalText: string
}

/** What the key of the entry follows: what the user entered. */
export type KeyedEntry = Pick<
  StoredEntryDraft,
  'items' | 'uncounted' | 'rapidText' | 'basalText'
>

/**
 * Whether what was entered in "Anotar" changed (spec §14 #85): then it is
 * another entry, with a new key. The items and the description are compared
 * by reference: the form only replaces them when something in them changes.
 */
export function entryChanged(before: KeyedEntry, now: KeyedEntry): boolean {
  return (
    before.items !== now.items ||
    before.uncounted !== now.uncounted ||
    before.rapidText !== now.rapidText ||
    before.basalText !== now.basalText
  )
}

const correctedInsulinSchema = z.object({
  kind: z.literal('insulin'),
  mealId: z.guid(),
  eatenAt: z.iso.datetime({ offset: true }),
  insulinType: z.enum(INSULIN_TYPES),
  loaded: z.object({ text: z.string(), value: z.number().positive() }),
}) satisfies z.ZodType<CorrectedInsulin>

const storedEntryDraftSchema = z
  .object({
    items: z.array(storedItemSchema),
    // Without `kind`, a meal (also one kept before M18).
    correcting: z
      .union([correctedInsulinSchema, correctedMealSchema])
      .nullish()
      .transform((value) => value ?? null),
    clientKey: z
      .guid()
      .optional()
      .transform((value) => value ?? newClientKey()),
    // The dose typed of a draft kept before M18 (also the one of a meal not
    // counted) is dropped: the rest is read as it was.
    uncounted: z
      .object({ notesText: z.string().max(UNCOUNTED_NOTES_MAX) })
      .nullish()
      .transform((value) => value ?? null),
    // Missing in a draft of before M18.
    rapidText: z.string().optional(),
    basalText: z.string().default(''),
  })
  // A draft of before M18 correcting a meal with a dose: the dose goes to
  // "Rápida", as it was loaded, so that saving keeps it exact.
  .transform(({ rapidText, ...draft }) => ({
    ...draft,
    rapidText:
      rapidText ??
      (draft.correcting !== null &&
      !('kind' in draft.correcting) &&
      draft.correcting.appliedDose !== null &&
      draft.correcting.appliedDose.value > 0
        ? draft.correcting.appliedDose.text
        : ''),
  }))
  // Something to keep: an item, the box on, or a row of insulin typed.
  .refine(
    ({ items, uncounted, rapidText, basalText }) =>
      items.length > 0 ||
      uncounted !== null ||
      rapidText.trim() !== '' ||
      basalText.trim() !== '',
  )
  // The box only without items.
  .refine(({ items, uncounted }) => uncounted === null || items.length === 0)
  // Correcting an insulin, only its row.
  .refine(
    ({ items, uncounted, correcting }) =>
      correcting === null ||
      !('kind' in correcting) ||
      (items.length === 0 && uncounted === null),
  )
  .refine(
    ({ items }) => new Set(items.map((item) => item.key)).size === items.length,
  ) satisfies z.ZodType<StoredEntryDraft>

/**
 * The stored draft of "Anotar" (it enters as `unknown`), or null if there
 * is none or it is not valid: then the sheet starts empty, without an
 * error. A draft of before M18 is read without its typed dose.
 */
export function parseStoredEntryDraft(value: unknown): StoredEntryDraft | null {
  const parsed = storedEntryDraftSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}

/** An empty "Anotar", with a new key. */
export function emptyEntryDraft(): StoredEntryDraft {
  return {
    items: [],
    correcting: null,
    clientKey: newClientKey(),
    uncounted: null,
    rapidText: '',
    basalText: '',
  }
}

/** The key of the next item: one more than the biggest one. */
export function nextItemKey(items: readonly MealItemDraft[]): number {
  return items.reduce((next, item) => Math.max(next, item.key + 1), 0)
}

/**
 * The notices of a saved meal loaded in Inicio: when it was eaten, if it was
 * repeated ("Copiaste la comida de…"; null when correcting or if nothing
 * was loaded), and the items that could not be brought.
 */
export type CopyNotice = {
  repeatedFrom: string | null
  skipped: SkippedItem[]
}

/** How the sheet "Anotar" starts. */
export type InitialEntryForm = StoredEntryDraft & {
  /** The key the next picked item gets. */
  nextKey: number
  /** The item added from the photo, whose quantity gets the focus. */
  focusKey: number | null
  /**
   * A food saved from the photo that cannot be used yet (cooked, without how
   * much it yields): it is not added and the sheet says why.
   */
  notUsableFood: Pick<Food, 'id' | 'name'> | null
  copyNotice: CopyNotice | null
}

/**
 * The sheet when it opens: the stored draft (or an empty one) and, if the
 * photo screen sent a food back, that food as a new item at the end, as if
 * it had been picked in the search. A food that still needs how much it
 * yields is not added (spec §6.4).
 */
export function initialEntryForm(
  stored: StoredEntryDraft | null,
  addedFood: Food | null,
): InitialEntryForm {
  const draft = stored ?? emptyEntryDraft()
  const nextKey = nextItemKey(draft.items)
  const base = {
    ...draft,
    nextKey,
    focusKey: null,
    notUsableFood: null,
    copyNotice: null,
  }
  if (addedFood === null) return base
  if (needsCookingFactor(addedFood.state, addedFood.cooking_factor)) {
    return {
      ...base,
      notUsableFood: { id: addedFood.id, name: addedFood.name },
    }
  }
  // Correcting an insulin, only its row: the food is not added.
  if (draft.correcting !== null && 'kind' in draft.correcting) return base
  return {
    ...base,
    items: [...draft.items, newItemDraft(nextKey, addedFood)],
    // A food added is a meal with foods: the box goes off.
    uncounted: null,
    // A food added is a change: another entry, with a new key.
    clientKey: newClientKey(),
    nextKey: nextKey + 1,
    focusKey: nextKey,
  }
}

/**
 * The sheet with a saved record loaded ("Repetir" or "Corregir", spec
 * §6.6, §6.7, M18), with today's foods (`foods`, the active ones): what
 * copiedMeal brings. It replaces what was in progress (the detail asked
 * first). If no item of a counted meal could be brought, nothing is loaded:
 * what was in progress (`stored`) stays as it was, and only the notices of
 * the items show.
 */
export function copiedMealForm(
  stored: StoredEntryDraft | null,
  request: MealCopyRequest,
  foods: readonly Food[],
): InitialEntryForm {
  const copy = copiedMeal(request, foods)
  if (request.kind === 'counted' && copy.items.length === 0) {
    return {
      ...initialEntryForm(stored, null),
      copyNotice: { repeatedFrom: null, skipped: copy.skipped },
    }
  }
  return {
    items: copy.items,
    correcting: copy.correcting,
    // A loaded record replaces what was in progress: a new entry, with a
    // key of its own (the old one may belong to an entry already saved).
    clientKey: newClientKey(),
    uncounted: copy.uncounted,
    rapidText: copy.rapidText,
    basalText: copy.basalText,
    nextKey: nextItemKey(copy.items),
    focusKey: null,
    notUsableFood: null,
    // Correcting, the items not brought stay in the notice of the
    // correction (correcting.skipped) until saving or cancelling.
    copyNotice:
      request.mode === 'repeat'
        ? { repeatedFrom: request.eatenAt, skipped: copy.skipped }
        : null,
  }
}
