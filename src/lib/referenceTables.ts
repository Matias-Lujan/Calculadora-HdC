// The food tables the app brings (M26, spec §5.2, §6.2): their codes as
// reference_db and the texts the app shows of each one. Pure: shared by the
// meal screen, the catalog and Configuración.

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
  /** Its name, in Configuración. */
  name: string
  /** What it has, under its name in Configuración. */
  contents: string
  /** Under the name of a copy, in its detail. */
  detail: string
  /** The ⓘ of a food of the table. */
  info: string
  /** Where a result of the meal search comes from. */
  pick: string
}

export const REFERENCE_TABLE_TEXTS: Record<ReferenceTable, TableTexts> = {
  usda_fdc: {
    name: 'Estados Unidos (USDA)',
    contents: 'Frutas, verduras, panes, carnes y lácteos sueltos.',
    detail: 'De la tabla de Estados Unidos (USDA)',
    info: 'Es un valor promedio de una tabla de alimentos de Estados Unidos.',
    pick: 'Tabla de EE. UU.',
  },
  usda_fndds: {
    name: 'Estados Unidos, platos (USDA)',
    contents: 'Platos, sándwiches, pastas, guisos y postres.',
    detail: 'De la tabla de platos de Estados Unidos (USDA)',
    info: 'Es un valor promedio de una tabla de platos de Estados Unidos. Fuente: FNDDS 2021-2023, USDA.',
    pick: 'Platos de EE. UU.',
  },
  ciqual: {
    name: 'Francia (Ciqual)',
    contents: 'Platos, pastas, pizzas, tartas, panes y postres.',
    detail: 'De la tabla de Francia (Ciqual)',
    info: 'Es un valor promedio de la tabla de alimentos de Francia. Fuente: Ciqual 2025, ANSES.',
    pick: 'Tabla de Francia',
  },
  cofid: {
    name: 'Reino Unido (CoFID)',
    contents: 'Platos, pastas, panes, tortas y postres.',
    detail: 'De la tabla del Reino Unido (CoFID)',
    info: "Es un valor promedio de la tabla de alimentos del Reino Unido. Fuente: Public Health England (2021). McCance and Widdowson's The Composition of Foods Integrated Dataset 2021, con la Open Government Licence v3.0.",
    pick: 'Tabla del Reino Unido',
  },
}
