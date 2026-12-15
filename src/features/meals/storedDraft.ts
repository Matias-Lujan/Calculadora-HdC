import { z } from 'zod'
import { needsCookingFactor } from '../../domain/dose/index.ts'
import { foodSchema, type Food } from '../../lib/foods.ts'
import { isReferenceTable } from '../../lib/referenceTables.ts'
import {
  UNCOUNTED_NOTES_MAX,
  canUseUnits,
  newItemDraft,
  type UncountedEntryDraft,
} from './mealDraft.ts'
import type { MealFood, MealItemDraft } from './types.ts'

// What is being entered in "Anotar" (and in "Editar"), kept while the app
// is open (spec §6.6, §14 #61): what is stored, how it is read back and the
// food that comes back from "Con foto" (or "Agregar a mano"). Only what the
// user entered is stored; the calculation and the breakdown are derived
// again in the render.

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
      isReferenceTable(food.reference_db) &&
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

// The draft of "Anotar" (M18, UX-125): what was eaten and the insulin, in
// one sheet.

/** What is stored of "Anotar": what the user entered, as typed. */
export type StoredEntryDraft = {
  items: MealItemDraft[]
  /**
   * The key of the entry (a uuid, spec §7.2): saving it again with the same
   * key does not save it twice. Each new entry gets a new one.
   */
  clientKey: string
  /** "Sin contar hidratos" on, only without items; or null. */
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

const storedEntryDraftSchema = z
  .object({
    items: z.array(storedItemSchema),
    // A draft of an older version correcting a saved record (before M24):
    // it is dropped, the sheet starts empty.
    correcting: z.null().optional(),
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
    rapidText: z.string().default(''),
    basalText: z.string().default(''),
  })
  .transform(({ items, clientKey, uncounted, rapidText, basalText }) => ({
    items,
    clientKey,
    uncounted,
    rapidText,
    basalText,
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
  .refine(
    ({ items }) => new Set(items.map((item) => item.key)).size === items.length,
  ) satisfies z.ZodType<StoredEntryDraft>

/**
 * The stored draft of "Anotar" (it enters as `unknown`), or null if there
 * is none or it is not valid: then the sheet starts empty, without an
 * error. A draft of before M18 is read without its typed dose; one of
 * before M24 correcting a saved record is not read.
 */
export function parseStoredEntryDraft(value: unknown): StoredEntryDraft | null {
  const parsed = storedEntryDraftSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}

/** An empty "Anotar", with a new key. */
export function emptyEntryDraft(): StoredEntryDraft {
  return {
    items: [],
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

/** How the sheets "Anotar" and "Editar" start. */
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
}

/**
 * The sheet "Anotar" when it opens: the stored draft (or an empty one),
 * with the food the photo screen sent back (withAddedFood).
 */
export function initialEntryForm(
  stored: StoredEntryDraft | null,
  addedFood: Food | null,
): InitialEntryForm {
  return withAddedFood(stored ?? emptyEntryDraft(), addedFood)
}

/**
 * A sheet when it opens ("Anotar" or "Editar"), from what it starts with:
 * if the photo screen (or the manual one) sent a food back, that food as a
 * new item at the end, as if it had been picked in the search. A food that
 * still needs how much it yields is not added (spec §6.4).
 */
export function withAddedFood(
  draft: StoredEntryDraft,
  addedFood: Food | null,
): InitialEntryForm {
  const nextKey = nextItemKey(draft.items)
  const base = {
    ...draft,
    nextKey,
    focusKey: null,
    notUsableFood: null,
  }
  if (addedFood === null) return base
  if (needsCookingFactor(addedFood.state, addedFood.cooking_factor)) {
    return {
      ...base,
      notUsableFood: { id: addedFood.id, name: addedFood.name },
    }
  }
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

// The draft of "Editar" (M24, UX-182): kept apart from the one of "Anotar",
// with the saved entry it edits.

/** What is stored of "Editar": the entry it edits and what the user entered. */
export type StoredEditDraft = KeyedEntry & {
  /** The record the detail was opened with ("/history/:mealId/edit"). */
  mealId: string
  clientKey: string
}

const storedEditDraftSchema = z
  .object({
    mealId: z.guid(),
    clientKey: z.guid(),
    items: z.array(storedItemSchema),
    uncounted: z
      .object({ notesText: z.string().max(UNCOUNTED_NOTES_MAX) })
      .nullable(),
    rapidText: z.string(),
    basalText: z.string(),
  })
  // The same rules as "Anotar": the box only without items, and one key
  // per item. An empty edit is kept: saving it says what is missing.
  .refine(({ items, uncounted }) => uncounted === null || items.length === 0)
  .refine(
    ({ items }) => new Set(items.map((item) => item.key)).size === items.length,
  ) satisfies z.ZodType<StoredEditDraft>

/**
 * The stored draft of "Editar" (it enters as `unknown`), or null if there
 * is none or it is not valid: then the sheet starts from the saved entry.
 */
export function parseStoredEditDraft(value: unknown): StoredEditDraft | null {
  const parsed = storedEditDraftSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}

/**
 * Whether "Editar" still has what it loaded (`loaded`), compared by value
 * and without calculating: the same foods in the same order, each with its
 * mode and its quantity as typed, the box with the same description (or
 * off in both), and the same texts of "Rápida" and "Lenta".
 */
export function editUnchanged(loaded: KeyedEntry, now: KeyedEntry): boolean {
  return (
    loaded.items.length === now.items.length &&
    loaded.items.every((item, index) => {
      const other = now.items[index]
      return (
        other !== undefined &&
        item.food.id === other.food.id &&
        item.quantityMode === other.quantityMode &&
        item.quantityText === other.quantityText
      )
    }) &&
    (loaded.uncounted === null
      ? now.uncounted === null
      : now.uncounted !== null &&
        loaded.uncounted.notesText === now.uncounted.notesText) &&
    loaded.rapidText === now.rapidText &&
    loaded.basalText === now.basalText
  )
}
