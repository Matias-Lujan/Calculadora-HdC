// The food tables the app brings (M26, spec §5.2, §6.2): their codes as
// reference_db and the texts the app shows of each one. Pure: shared by the
// meal screen and the catalog.

/**
 * Every table, in the order that decides which one stays when two have the
 * same food: first the one of simple foods.
 */
export const REFERENCE_TABLES = [
  'usda_fdc',
  'usda_fndds',
  'ciqual',
  'cofid',
] as const

export type ReferenceTable = (typeof REFERENCE_TABLES)[number]

export function isReferenceTable(value: unknown): value is ReferenceTable {
  return (REFERENCE_TABLES as readonly unknown[]).includes(value)
}

type TableTexts = {
  /** Under the name of a copy, in its detail. */
  detail: string
  /** The ⓘ of a food of the table. */
  info: string
}

export const REFERENCE_TABLE_TEXTS: Record<ReferenceTable, TableTexts> = {
  usda_fdc: {
    detail: 'De la tabla de Estados Unidos (USDA)',
    info: 'Es un valor promedio de una tabla de alimentos de Estados Unidos.',
  },
  usda_fndds: {
    detail: 'De la tabla de platos de Estados Unidos (USDA)',
    info: 'Es un valor promedio de una tabla de platos de Estados Unidos. Fuente: FNDDS 2021-2023, USDA.',
  },
  ciqual: {
    detail: 'De la tabla de Francia (Ciqual)',
    info: 'Es un valor promedio de la tabla de alimentos de Francia. Fuente: Ciqual 2025, ANSES.',
  },
  cofid: {
    detail: 'De la tabla del Reino Unido (CoFID)',
    info: 'Es un valor promedio de la tabla de alimentos del Reino Unido. Fuente: CoFID 2021, Public Health England.',
  },
}
