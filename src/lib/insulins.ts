// The brands of each insulin (M19, UX-140, #174): Configuración lists them
// to choose from, and the screens of meals show the one chosen in place of
// "Insulina rápida" or "Insulina lenta".

/** Rapid (the one of the meals) or basal ("Lenta"), as in the records. */
export type InsulinKind = 'rapid' | 'basal'

/** A brand of the list: its name and the drug, in small under it. */
export type InsulinBrand = { name: string; generic: string }

/** The longest name of "Otra" (the CHECK of `user_settings`). */
export const INSULIN_NAME_MAX_LENGTH = 24

/** The lists of Configuración, in alphabetical order; "Otra" goes apart. */
export const INSULIN_BRANDS: Record<InsulinKind, readonly InsulinBrand[]> = {
  rapid: [
    { name: 'Apidra', generic: 'glulisina' },
    { name: 'Fiasp', generic: 'aspártica' },
    { name: 'Humalog', generic: 'lispro' },
    { name: 'Lyumjev', generic: 'lispro' },
    { name: 'NovoRapid', generic: 'aspártica' },
    { name: 'Regular', generic: 'humana, corriente' },
  ],
  basal: [
    { name: 'Basaglar', generic: 'glargina' },
    { name: 'Lantus', generic: 'glargina' },
    { name: 'Levemir', generic: 'detemir' },
    { name: 'NPH', generic: 'humana, intermedia' },
    { name: 'Toujeo', generic: 'glargina' },
    { name: 'Tresiba', generic: 'degludec' },
  ],
}

/** The two names saved in `user_settings` (`null`, without a name). */
export type InsulinNames = {
  rapid_insulin_name: string | null
  basal_insulin_name: string | null
}

/** The name saved for an insulin, or `null` if it has none. */
export function savedInsulinName(
  kind: InsulinKind,
  names: InsulinNames,
): string | null {
  return kind === 'basal' ? names.basal_insulin_name : names.rapid_insulin_name
}

/** The brand of the list with that name (in any case), if there is one. */
export function insulinBrand(
  kind: InsulinKind,
  name: string,
): InsulinBrand | undefined {
  const key = name.toLocaleLowerCase('es')
  return INSULIN_BRANDS[kind].find(
    (brand) => brand.name.toLocaleLowerCase('es') === key,
  )
}

/**
 * What "Otra" saves: the text without spaces around it; empty, `null`
 * ("Sin nombre"); and with the form of the list if it is one of its brands
 * ("fiasp" saves "Fiasp").
 */
export function normalizeInsulinName(
  kind: InsulinKind,
  text: string,
): string | null {
  const name = text.trim()
  if (name === '') return null
  return insulinBrand(kind, name)?.name ?? name
}

/**
 * The name shown for an insulin (#174): the brand saved, which replaces
 * "Insulina rápida" or "Insulina lenta"; without one (or while the
 * settings load), those.
 */
export function insulinDisplayName(
  kind: InsulinKind,
  names: InsulinNames | undefined,
): string {
  const saved = names === undefined ? null : savedInsulinName(kind, names)
  if (saved !== null) return saved
  return kind === 'basal' ? 'Insulina lenta' : 'Insulina rápida'
}
