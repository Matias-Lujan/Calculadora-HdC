// Invented nutrition labels for the screenshots of the photo of a label
// (spec §6.1): the picture (an SVG drawn as a photo of a package, which the
// app resizes and turns into a JPEG like any other) and what the reading
// answers (spec §9.6). No real product or brand.

import type { Transcription } from '../../supabase/functions/transcribe-label/schema.ts'

type Field = Transcription['product_name']
type Column = Transcription['columns'][number]

export type DemoLabel = {
  /** The picture, as an SVG. */
  photo: string
  transcription: Transcription
}

function legible(text: string): Field {
  return { status: 'legible', text }
}
const ILLEGIBLE: Field = { status: 'illegible', text: null }
const NOT_PRESENT: Field = { status: 'not_present', text: null }

function column(values: Partial<Column>): Column {
  return {
    basis: 'per_portion',
    header_text: null,
    state: 'unspecified',
    state_text: null,
    portion_size_g: NOT_PRESENT,
    portion_description: NOT_PRESENT,
    carbohydrates_g: NOT_PRESENT,
    energy: NOT_PRESENT,
    ...values,
  }
}

function read(values: Partial<Transcription>): Transcription {
  return {
    is_nutrition_label: true,
    product_name: NOT_PRESENT,
    brand: NOT_PRESENT,
    carbohydrate_row_label: legible('Carbohidratos'),
    columns: [],
    observations: null,
    ...values,
  }
}

type PhotoSpec = {
  /** Above the table; null if the photo does not show it. */
  name: string | null
  brand?: string
  /** Under "Información nutricional". */
  portion?: string
  headers: string[]
  rows: string[][]
  /** The color of the package. */
  color: string
  /** A reflection over the line of the portion. */
  glare?: boolean
}

function escaped(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

/** The frame of every picture: a package, a bit turned, over a table. */
function photoOf(color: string, content: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1600" viewBox="0 0 1200 1600" font-family="Arial, Helvetica, sans-serif">
<defs>
<linearGradient id="desk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8d7458"/><stop offset="1" stop-color="#5f4b37"/></linearGradient>
<linearGradient id="shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".2" stop-color="#fff" stop-opacity=".1"/><stop offset=".75" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
<radialGradient id="glare"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1200" height="1600" fill="url(#desk)"/>
<g transform="rotate(-2.5 600 800)">
<rect x="70" y="60" width="1060" height="1500" rx="26" fill="${color}"/>
${content}
<rect x="70" y="60" width="1060" height="1500" rx="26" fill="url(#shade)"/>
</g>
</svg>`
}

function labelPhoto(spec: PhotoSpec): string {
  const parts: string[] = []
  if (spec.name !== null) {
    parts.push(
      `<text x="600" y="190" text-anchor="middle" font-size="68" font-weight="700" fill="#fff">${escaped(spec.name)}</text>`,
    )
  }
  if (spec.brand !== undefined) {
    parts.push(
      `<text x="600" y="258" text-anchor="middle" font-size="40" fill="#fff">${escaped(spec.brand)}</text>`,
    )
  }
  const top = 320
  const rowHeight = 82
  const tableTop = top + 200
  const height = 200 + (spec.rows.length + 1) * rowHeight + 30
  parts.push(
    `<rect x="140" y="${top}" width="920" height="${height}" fill="#fbfaf5" stroke="#111" stroke-width="5"/>`,
    `<text x="600" y="${top + 75}" text-anchor="middle" font-size="50" font-weight="700" fill="#111">INFORMACIÓN NUTRICIONAL</text>`,
  )
  if (spec.portion !== undefined) {
    parts.push(
      `<text x="170" y="${top + 150}" font-size="40" fill="#111">${escaped(spec.portion)}</text>`,
    )
  }
  const columnEnd = (index: number) =>
    1030 - (spec.headers.length - 1 - index) * 210
  const line = (cells: string[], y: number, bold: boolean) => {
    const weight = bold ? ' font-weight="700"' : ''
    parts.push(
      `<line x1="140" x2="1060" y1="${y}" y2="${y}" stroke="#111" stroke-width="${bold ? 5 : 2}"/>`,
    )
    cells.forEach((cell, index) => {
      const place =
        index === 0
          ? 'x="170"'
          : `x="${columnEnd(index - 1)}" text-anchor="end"`
      parts.push(
        `<text ${place} y="${y + 55}" font-size="37"${weight} fill="#111">${escaped(cell)}</text>`,
      )
    })
  }
  line(['', ...spec.headers], tableTop, true)
  spec.rows.forEach((row, index) =>
    line(row, tableTop + (index + 1) * rowHeight, false),
  )
  parts.push(
    `<text x="600" y="${top + height + 70}" text-anchor="middle" font-size="30" fill="#fff">Conservar en lugar fresco y seco.</text>`,
  )
  if (spec.glare === true) {
    parts.push(
      `<ellipse cx="470" cy="${top + 140}" rx="430" ry="95" fill="url(#glare)"/>`,
    )
  }
  return photoOf(spec.color, parts.join('\n'))
}

/** Everything read, per portion, and the portion is one unit. */
const PORTION: DemoLabel = {
  photo: labelPhoto({
    name: 'Alfajor de maicena',
    brand: 'Dulcería Ejemplo',
    portion: 'Porción: 50 g (1 alfajor)',
    headers: ['Porción', '% VD'],
    rows: [
      ['Valor energético', '210 kcal', '11 %'],
      ['Carbohidratos', '29 g', '10 %'],
      ['Proteínas', '2,5 g', '3 %'],
      ['Grasas totales', '9,3 g', '17 %'],
      ['Grasas saturadas', '4,1 g', '19 %'],
      ['Fibra alimentaria', '0,8 g', '3 %'],
      ['Sodio', '95 mg', '4 %'],
    ],
    color: '#8a3b2a',
  }),
  transcription: read({
    product_name: legible('Alfajor de maicena'),
    brand: legible('Dulcería Ejemplo'),
    columns: [
      column({
        header_text: 'Porción',
        portion_size_g: legible('50 g'),
        portion_description: legible('1 alfajor'),
        carbohydrates_g: legible('29 g'),
        energy: legible('210 kcal'),
      }),
    ],
  }),
}

/** Two columns: the user picks one. */
const TWO_COLUMNS: DemoLabel = {
  photo: labelPhoto({
    name: 'Galletitas de avena',
    brand: 'Panificadora Ejemplo',
    portion: 'Porción: 30 g (6 galletitas)',
    headers: ['100 g', 'Porción', '% VD'],
    rows: [
      ['Valor energético', '440 kcal', '132 kcal', '7 %'],
      ['Carbohidratos', '68 g', '20 g', '7 %'],
      ['Proteínas', '8,2 g', '2,5 g', '3 %'],
      ['Grasas totales', '15 g', '4,5 g', '8 %'],
      ['Fibra alimentaria', '5,4 g', '1,6 g', '6 %'],
      ['Sodio', '380 mg', '114 mg', '5 %'],
    ],
    color: '#2f5d4a',
  }),
  transcription: read({
    product_name: legible('Galletitas de avena'),
    brand: legible('Panificadora Ejemplo'),
    columns: [
      column({
        basis: 'per_100g',
        header_text: '100 g',
        carbohydrates_g: legible('68 g'),
        energy: legible('440 kcal'),
      }),
      column({
        header_text: 'Porción',
        portion_size_g: legible('30 g'),
        portion_description: legible('6 galletitas'),
        carbohydrates_g: legible('20 g'),
        energy: legible('132 kcal'),
      }),
    ],
  }),
}

/** The portion under a reflection, and the name out of the photo. */
const HARD_TO_READ: DemoLabel = {
  photo: labelPhoto({
    name: null,
    portion: 'Porción: 40 g (1/2 taza)',
    headers: ['Porción', '% VD'],
    rows: [
      ['Valor energético', '152 kcal', '8 %'],
      ['Carbohidratos', '31 g', '10 %'],
      ['Proteínas', '3,4 g', '5 %'],
      ['Grasas totales', '1,2 g', '2 %'],
      ['Fibra alimentaria', '2,1 g', '8 %'],
      ['Sodio', '160 mg', '7 %'],
    ],
    color: '#3d4f7c',
    glare: true,
  }),
  transcription: read({
    columns: [
      column({
        header_text: 'Porción',
        portion_size_g: ILLEGIBLE,
        portion_description: ILLEGIBLE,
        carbohydrates_g: legible('31 g'),
        energy: legible('152 kcal'),
      }),
    ],
    observations: 'Un reflejo tapa el renglón de la porción.',
  }),
}

/** An imported label: its carbs may include the fiber (spec §5.3). */
const WITH_FIBER: DemoLabel = {
  photo: labelPhoto({
    name: 'Granola bar',
    brand: 'Example Foods',
    portion: 'Serving size: 40 g (1 bar)',
    headers: ['Serving', '% DV'],
    rows: [
      ['Calories', '170 kcal', ''],
      ['Total Fat', '6 g', '8 %'],
      ['Sodium', '90 mg', '4 %'],
      ['Total Carbohydrate', '27 g', '10 %'],
      ['Dietary Fiber', '4 g', '14 %'],
      ['Total Sugars', '9 g', ''],
      ['Protein', '4 g', ''],
    ],
    color: '#6b4a86',
  }),
  transcription: read({
    product_name: legible('Granola bar'),
    brand: legible('Example Foods'),
    carbohydrate_row_label: legible('Total Carbohydrate'),
    columns: [
      column({
        header_text: 'Serving',
        portion_size_g: legible('40 g'),
        portion_description: legible('1 bar'),
        carbohydrates_g: legible('27 g'),
        energy: legible('170 kcal'),
      }),
    ],
  }),
}

/** A comma that was not seen: the photo says 12,5 g and it was read 125 g. */
const MISREAD: DemoLabel = {
  photo: labelPhoto({
    name: 'Yogur de vainilla',
    brand: 'Lácteos Ejemplo',
    portion: 'Porción: 190 g (1 pote)',
    headers: ['Porción', '% VD'],
    rows: [
      ['Valor energético', '118 kcal', '6 %'],
      ['Carbohidratos', '12,5 g', '4 %'],
      ['Proteínas', '6,8 g', '9 %'],
      ['Grasas totales', '4,4 g', '8 %'],
      ['Fibra alimentaria', '0 g', '0 %'],
      ['Sodio', '98 mg', '4 %'],
    ],
    color: '#1f6f8b',
  }),
  transcription: read({
    product_name: legible('Yogur de vainilla'),
    brand: legible('Lácteos Ejemplo'),
    columns: [
      column({
        header_text: 'Porción',
        portion_size_g: legible('190 g'),
        portion_description: legible('1 pote'),
        carbohydrates_g: legible('125 g'),
        energy: legible('118 kcal'),
      }),
    ],
  }),
}

/** Nothing says whether the carbs are of a portion or of 100 g. */
const NO_BASIS: DemoLabel = {
  photo: labelPhoto({
    name: 'Bizcochitos de grasa',
    brand: 'Panificadora Ejemplo',
    headers: ['Cantidad'],
    rows: [
      ['Valor energético', '470 kcal'],
      ['Carbohidratos', '58 g'],
      ['Proteínas', '8 g'],
      ['Grasas totales', '23 g'],
      ['Fibra alimentaria', '2 g'],
      ['Sodio', '820 mg'],
    ],
    color: '#a5641f',
  }),
  transcription: read({
    product_name: legible('Bizcochitos de grasa'),
    brand: legible('Panificadora Ejemplo'),
    columns: [
      column({
        basis: 'unknown',
        header_text: 'Cantidad',
        carbohydrates_g: legible('58 g'),
        energy: legible('470 kcal'),
      }),
    ],
  }),
}

/** Per 100 g, of a food that is cooked. */
const PER_100G: DemoLabel = {
  photo: labelPhoto({
    name: 'Fideos tirabuzón',
    brand: 'Molinos Ejemplo',
    headers: ['100 g'],
    rows: [
      ['Valor energético', '354 kcal'],
      ['Carbohidratos', '72 g'],
      ['Proteínas', '12 g'],
      ['Grasas totales', '1,5 g'],
      ['Fibra alimentaria', '3 g'],
      ['Sodio', '6 mg'],
    ],
    color: '#1d3f8f',
  }),
  transcription: read({
    product_name: legible('Fideos tirabuzón'),
    brand: legible('Molinos Ejemplo'),
    columns: [
      column({
        basis: 'per_100g',
        header_text: '100 g',
        carbohydrates_g: legible('72 g'),
        energy: legible('354 kcal'),
      }),
    ],
  }),
}

/** The front of a package, without the table. */
const NOT_A_LABEL: DemoLabel = {
  photo: photoOf(
    '#8a3b2a',
    `<text x="600" y="620" text-anchor="middle" font-size="120" font-weight="700" fill="#fff">Alfajor</text>
<text x="600" y="750" text-anchor="middle" font-size="92" fill="#fff">de maicena</text>
<circle cx="600" cy="1080" r="200" fill="#e9d3a6"/><circle cx="600" cy="1080" r="150" fill="#f7ecd2"/>`,
  ),
  transcription: read({
    is_nutrition_label: false,
    product_name: legible('Alfajor de maicena'),
    carbohydrate_row_label: NOT_PRESENT,
    observations: 'Se ve el frente del paquete, sin la tabla nutricional.',
  }),
}

export const DEMO_LABELS = {
  portion: PORTION,
  twoColumns: TWO_COLUMNS,
  hardToRead: HARD_TO_READ,
  withFiber: WITH_FIBER,
  misread: MISREAD,
  noBasis: NO_BASIS,
  per100g: PER_100G,
  notALabel: NOT_A_LABEL,
} satisfies Record<string, DemoLabel>
