import type { ReferenceTable } from './referenceTables.ts'

// The search of foods (spec §6.5), in the client and pure: shared by the
// catalog and by the search of the meal (its own foods and the tables).

/** Lowercase and without diacritics: "Café" → "cafe", "Piña" → "pina". */
export function normalizeForSearch(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

type SearchableFood = {
  name: string
  brand: string | null
  reference_db?: string | null
}

/** The table of simple foods: a tie goes to its foods. */
const SIMPLE_FOODS_TABLE: ReferenceTable = 'usda_fdc'

/** Words that say nothing about the food. "sin" is not one of them. */
const EMPTY_WORDS = 'a al con de del e el en la las lo los o u un una y'.split(
  ' ',
)

/**
 * Other names of a food, only where the tables have it with another one:
 * the word written (singular, normalized) and what is searched instead. The
 * word written is searched too ("plátano" keeps "Plátano macho").
 */
const SYNONYMS: Record<string, readonly string[]> = {
  aguacate: ['palta'],
  bacon: ['panceta'],
  calabaza: ['zapallo'],
  coca: ['gaseosa', 'cola'],
  espagueti: ['spaghetti'],
  fresa: ['frutilla'],
  melocoton: ['durazno'],
  molde: ['lactal'],
  mozzarella: ['muzzarella'],
  palomita: ['pochoclo'],
  patata: ['papa'],
  pina: ['anana'],
  platano: ['banana'],
  ravioli: ['raviol'],
  tallarin: ['fideo'],
  tuco: ['salsa', 'tomate'],
  yogurt: ['yogur'],
  zero: ['cero'],
}

/**
 * From this many letters, the start of a word with a synonym counts as the
 * word: "calab" already finds "zapallo", but "agua" does not bring "palta".
 */
const MIN_SYNONYM_START = 5

function synonymOf(word: string): readonly string[] | undefined {
  const key = Object.keys(SYNONYMS).find(
    (name) =>
      sameWord(word, name) ||
      (word.length >= MIN_SYNONYM_START && name.startsWith(word)),
  )
  return key === undefined ? undefined : SYNONYMS[key]
}

/** The words of a text, normalized: letters, numbers and "%". */
function wordsOf(text: string): string[] {
  return normalizeForSearch(text).match(/[\p{L}\p{N}%]+/gu) ?? []
}

/** Without the empty words, unless there is nothing else. */
function contentWords(words: string[]): string[] {
  const content = words.filter((word) => !EMPTY_WORDS.includes(word))
  return content.length === 0 ? words : content
}

/**
 * The words `word` can be the plural of: "papas" → "papa"; "panes" → "pane",
 * "pan"; "nueces" → "nuece", "nuec", "nuez". Never an empty word ("des" is
 * not the plural of "de").
 */
function singularsOf(word: string): string[] {
  const singulars: string[] = []
  if (word.length > 2 && word.endsWith('s')) singulars.push(word.slice(0, -1))
  if (word.length > 4 && word.endsWith('es')) singulars.push(word.slice(0, -2))
  if (word.length > 4 && word.endsWith('ces')) {
    singulars.push(`${word.slice(0, -3)}z`)
  }
  return singulars.filter((singular) => !EMPTY_WORDS.includes(singular))
}

/** The same whole word, counting singular and plural. */
function sameWord(a: string, b: string): boolean {
  return a === b || singularsOf(a).includes(b) || singularsOf(b).includes(a)
}

/**
 * The words to search. While the last one is being written and can still be
 * an empty word ("papa a", "pan l"), it does not count either, so the
 * results do not come and go on the way to "papa al horno" or "pan lactal".
 */
function queryWords(query: string): string[] {
  const words = wordsOf(query)
  const last = words.at(-1)
  if (
    words.length > 1 &&
    last !== undefined &&
    !/\s$/.test(query) &&
    EMPTY_WORDS.some((word) => word.startsWith(last))
  ) {
    words.pop()
  }
  return contentWords(words)
}

/** The words as written, and with each synonym in place of its word. */
function withSynonyms(words: string[]): string[][] {
  return words
    .reduce<string[][]>(
      (variants, word) => {
        const other = synonymOf(word)
        return variants.flatMap((variant) => [
          [...variant, word],
          // "coca cola" is "gaseosa cola", not "gaseosa cola cola".
          ...(other === undefined ? [] : [[...variant, ...other]]),
        ])
      },
      [[]],
    )
    .map((variant) => [...new Set(variant)])
}

/** How much a food looks like what was searched; the lowest goes first. */
const EXACT_NAME = 0
const NAME_STARTS = 1
const WHOLE_WORDS = 2
const NAME_BEGUN = 3
const WORDS_BEGUN = 4
const NO_MATCH = 5

/** `word` is `other`, or its start: it is still being written. */
function begins(word: string, other: string): boolean {
  return other.startsWith(word) || sameWord(word, other)
}

function matchOf(words: string[], food: SearchableFood): number {
  const name = contentWords(wordsOf(food.name))
  if (words.every((word, i) => sameWord(word, name[i] ?? ''))) {
    return name.length === words.length ? EXACT_NAME : NAME_STARTS
  }
  const all =
    food.brand === null ? name : [...name, ...contentWords(wordsOf(food.brand))]
  if (words.every((word) => all.some((other) => sameWord(word, other)))) {
    return WHOLE_WORDS
  }
  // "pap": "Papa hervida" before "Mamón (papaya)".
  if (words.every((word, i) => begins(word, name[i] ?? ''))) return NAME_BEGUN
  return words.every((word) => all.some((other) => begins(word, other)))
    ? WORDS_BEGUN
    : NO_MATCH
}

/** The best match of a food with any of the ways of saying the query. */
function bestMatch(variants: string[][], food: SearchableFood): number {
  return Math.min(...variants.map((words) => matchOf(words, food)))
}

/**
 * Whether a food is called what was searched, with the same rules as
 * searchFoods: "bananas" and "plátano" are the exact name of "Banana".
 */
export function isExactName(food: SearchableFood, query: string): boolean {
  return bestMatch(withSynonyms(queryWords(query)), food) === EXACT_NAME
}

const collator = new Intl.Collator('es', { sensitivity: 'base' })

function compareFoods(a: SearchableFood, b: SearchableFood): number {
  const byName = collator.compare(a.name, b.name)
  if (byName !== 0) return byName
  if (a.brand === b.brand) return 0
  if (a.brand === null) return -1
  if (b.brand === null) return 1
  return collator.compare(a.brand, b.brand)
}

/**
 * Filters the foods by name and brand, ignoring case and diacritics, and
 * sorts them by how much they look like the query (spec §6.5). Each word of
 * the query has to be the start of a word of the food, in any order; a
 * plural finds its singular, and the other way round, only as a whole word
 * ("leches" does not bring "lechuga"). First the exact name, then the names
 * that start with the query, then the ones with all its words whole, then
 * the ones with only the start of a word (first, of the name); in a tie, the table of simple foods, the shortest name and the
 * alphabet. If nothing matches, the words are searched anywhere in the text.
 * An empty query returns every food, in alphabetical order (no brand
 * first). The input is not mutated.
 */
export function searchFoods<T extends SearchableFood>(
  foods: readonly T[],
  query: string,
): T[] {
  if (query.trim() === '') return foods.toSorted(compareFoods)

  const words = queryWords(query)
  const variants = withSynonyms(words)
  const found =
    words.length === 0
      ? []
      : foods
          .map((food) => ({
            food,
            match: bestMatch(variants, food),
            notSimple: food.reference_db === SIMPLE_FOODS_TABLE ? 0 : 1,
            length: wordsOf(food.name).length,
          }))
          .filter(({ match }) => match !== NO_MATCH)
  if (found.length > 0) {
    return found
      .toSorted(
        (a, b) =>
          a.match - b.match ||
          a.notSimple - b.notSimple ||
          a.length - b.length ||
          compareFoods(a.food, b.food),
      )
      .map(({ food }) => food)
  }

  // Only signs ("("): searched as they are.
  const parts =
    words.length === 0 ? normalizeForSearch(query).trim().split(/\s+/) : words
  return foods
    .filter((food) => {
      // The newline keeps a word from matching across name and brand.
      const text = normalizeForSearch(`${food.name}\n${food.brand ?? ''}`)
      return parts.every((part) => text.includes(part))
    })
    .toSorted(compareFoods)
}
