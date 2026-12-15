// A minimal reader of .xlsx files for the CoFID seed (spec §5.2), without
// dependencies: unzips one entry with node:zlib and reads the shared strings
// and a worksheet with regular expressions. It handles what Excel writes for
// the CoFID workbook; anything else (ZIP64, other compression methods,
// boolean or error cells) fails instead of guessing.

import { inflateRawSync } from 'node:zlib'

const EOCD_SIGNATURE = 0x06054b50
const CENTRAL_SIGNATURE = 0x02014b50
const LOCAL_SIGNATURE = 0x04034b50

/** The uncompressed content of the entry `name` of a ZIP file. */
export function readZipEntry(zip: Buffer, name: string): Buffer {
  // The End of Central Directory record is at least 22 bytes and may be
  // followed by a comment of up to 65535 bytes.
  let eocd = -1
  for (
    let i = zip.length - 22;
    i >= Math.max(0, zip.length - 22 - 65535);
    i--
  ) {
    if (zip.readUInt32LE(i) === EOCD_SIGNATURE) {
      eocd = i
      break
    }
  }
  if (eocd === -1) throw new Error('No es un archivo ZIP válido')
  const count = zip.readUInt16LE(eocd + 10)
  let offset = zip.readUInt32LE(eocd + 16)
  if (count === 0xffff || offset === 0xffffffff) {
    throw new Error('ZIP64 no está soportado')
  }
  for (let n = 0; n < count; n++) {
    if (zip.readUInt32LE(offset) !== CENTRAL_SIGNATURE) {
      throw new Error('El directorio del ZIP no es válido')
    }
    const method = zip.readUInt16LE(offset + 10)
    const compressedSize = zip.readUInt32LE(offset + 20)
    const nameLength = zip.readUInt16LE(offset + 28)
    const extraLength = zip.readUInt16LE(offset + 30)
    const commentLength = zip.readUInt16LE(offset + 32)
    const localOffset = zip.readUInt32LE(offset + 42)
    const entryName = zip.toString(
      'utf8',
      offset + 46,
      offset + 46 + nameLength,
    )
    offset += 46 + nameLength + extraLength + commentLength
    if (entryName !== name) continue
    if (compressedSize === 0xffffffff || localOffset === 0xffffffff) {
      throw new Error('ZIP64 no está soportado')
    }
    if (zip.readUInt32LE(localOffset) !== LOCAL_SIGNATURE) {
      throw new Error(`${name}: el encabezado local no es válido`)
    }
    const start =
      localOffset +
      30 +
      zip.readUInt16LE(localOffset + 26) +
      zip.readUInt16LE(localOffset + 28)
    const data = zip.subarray(start, start + compressedSize)
    if (method === 0) return Buffer.from(data)
    if (method === 8) return inflateRawSync(data)
    throw new Error(`${name}: método de compresión ${method} no soportado`)
  }
  throw new Error(`${name} no está en el ZIP`)
}

function attribute(attributes: string, name: string): string | undefined {
  const match = new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(attributes)
  return match?.[1]
}

/**
 * The path inside the ZIP of the first sheet whose name contains `part`
 * (for CoFID, "1.3 Proximates" → `xl/worksheets/sheetN.xml`).
 */
export function sheetPath(
  workbookXml: string,
  relsXml: string,
  part: string,
): string {
  let relId: string | undefined
  for (const match of workbookXml.matchAll(/<sheet\b([^>]*)\/?>/g)) {
    const attrs = match[1] ?? ''
    if (decodeEntities(attribute(attrs, 'name') ?? '').includes(part)) {
      relId = attribute(attrs, 'r:id')
      break
    }
  }
  if (relId === undefined) throw new Error(`No hay una hoja "${part}"`)
  for (const match of relsXml.matchAll(/<Relationship\b([^>]*)\/?>/g)) {
    const attrs = match[1] ?? ''
    if (attribute(attrs, 'Id') !== relId) continue
    const target = attribute(attrs, 'Target') ?? ''
    return target.startsWith('/') ? target.slice(1) : `xl/${target}`
  }
  throw new Error(`La hoja "${part}" no tiene archivo`)
}

const NAMED_ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
}

function decodeEntities(text: string): string {
  return text.replace(
    /&(?:#x([0-9a-fA-F]+)|#(\d+)|(\w+));/g,
    (
      whole,
      hex: string | undefined,
      dec: string | undefined,
      name?: string,
    ) => {
      if (hex !== undefined) return String.fromCodePoint(parseInt(hex, 16))
      if (dec !== undefined) return String.fromCodePoint(Number(dec))
      return NAMED_ENTITIES[name ?? ''] ?? whole
    },
  )
}

/** The text of every `<t>` inside `xml`, joined, without phonetic runs. */
function joinedText(xml: string): string {
  const withoutPhonetic = xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '')
  let text = ''
  for (const match of withoutPhonetic.matchAll(
    /<t\b[^>]*?(?:\/>|>([\s\S]*?)<\/t>)/g,
  )) {
    text += decodeEntities(match[1] ?? '')
  }
  return text
}

/** The shared strings table (`xl/sharedStrings.xml`), in order. */
export function parseSharedStrings(xml: string): string[] {
  return [...xml.matchAll(/<si\b[^>]*?(?:\/>|>([\s\S]*?)<\/si>)/g)].map(
    (match) => joinedText(match[1] ?? ''),
  )
}

/** "AB12" → 27 (0-based column index). */
function columnIndex(ref: string): number {
  const letters = /^([A-Z]+)\d+$/.exec(ref)?.[1]
  if (letters === undefined)
    throw new Error(`Referencia de celda inválida: "${ref}"`)
  let index = 0
  for (const letter of letters) index = index * 26 + letter.charCodeAt(0) - 64
  return index - 1
}

/**
 * The rows of a worksheet, each cell in the position of its column (Excel
 * leaves out empty cells, which come back as ""). Boolean and error cells
 * fail.
 */
export function parseSheet(xml: string, shared: readonly string[]): string[][] {
  const rows: string[][] = []
  for (const rowMatch of xml.matchAll(
    /<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g,
  )) {
    const row: string[] = []
    for (const cell of (rowMatch[1] ?? '').matchAll(
      /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g,
    )) {
      const attrs = cell[1] ?? ''
      const body = cell[2] ?? ''
      const ref = attribute(attrs, 'r')
      if (ref === undefined) throw new Error('Una celda no tiene referencia')
      const type = attribute(attrs, 't')
      const v = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1]
      let value: string
      if (type === 's') {
        const text = v === undefined ? undefined : shared[Number(v)]
        if (text === undefined)
          throw new Error(`${ref}: texto compartido inválido`)
        value = text
      } else if (type === 'inlineStr') {
        value = joinedText(/<is>([\s\S]*?)<\/is>/.exec(body)?.[1] ?? '')
      } else if (type === undefined || type === 'str' || type === 'n') {
        value = decodeEntities(v ?? '')
      } else {
        throw new Error(`${ref}: tipo de celda "${type}" no soportado`)
      }
      const index = columnIndex(ref)
      while (row.length < index) row.push('')
      row[index] = value
    }
    rows.push(row)
  }
  return rows
}
