// An invented Supabase, in memory, for the screenshots (scripts/ux-screens).
// Not part of the app. Since dev is gone (decisiones #229) and prod gets no
// test data, capture.ts runs the app against this: it answers every request
// the app makes to Supabase (Auth, PostgREST, the Edge Function
// glucose-latest, transcribe-label and Storage) with the data of an object in
// memory.
//
// The core (handle) is plain: a request in, a response out, so it can be
// tried with supabase-js in Node. install() hooks it into a Playwright
// browser context. PostgREST is a generic subset: only what the queries of
// the app use (src/features/*/api.ts, src/lib/*.ts). Anything else (a route,
// table, column, filter, function or action it does not know) gets a 501
// and is noted as a problem, so a change in the app shows up as a failed
// state instead of a wrong screenshot.

import { createHash, randomUUID } from 'node:crypto'
import type { BrowserContext } from 'playwright'
import type { Tables } from '../../src/lib/database.types.ts'
import type { GlucoseReading } from '../../supabase/functions/glucose-latest/contract.ts'
import type { Transcription } from '../../supabase/functions/transcribe-label/schema.ts'

// --- Types ---------------------------------------------------------------------

/** How transcribe-label answers each expected error (its index.ts). */
const VISION_ANSWERS = {
  VISION_QUOTA_EXCEEDED: { status: 429, retryable: true },
  DAILY_CAP_REACHED: { status: 429, retryable: false },
  VISION_UNAVAILABLE: { status: 503, retryable: true },
  VISION_BAD_RESPONSE: { status: 502, retryable: true },
  INVALID_REQUEST: { status: 400, retryable: false },
}
type VisionErrorCode = keyof typeof VISION_ANSWERS

/** The rows of each table the app reads, all of them of the demo user. */
export type FakeDb = {
  foods: Tables<'foods'>[]
  reference_foods: Tables<'reference_foods'>[]
  user_settings: Tables<'user_settings'>[]
  meals: Tables<'meals'>[]
  meal_items: Tables<'meal_items'>[]
  glucose_readings: Tables<'glucose_readings'>[]
  workouts: Tables<'workouts'>[]
  workout_keys: Tables<'workout_keys'>[]
}

/**
 * The sensor, as glucose-latest answers it: null is no sensor connected
 * (GLUCOSE_NOT_CONFIGURED); otherwise, its last reading (null if it has
 * none right now).
 */
export type FakeSensor = { reading: GlucoseReading | null } | null

/**
 * The photo of a label (spec §6.1): what Storage gives back for any photo,
 * whether the upload fails, and what transcribe-label answers ('waiting'
 * never does, for the screen of the wait). null: no state asked for one.
 */
export type FakeLabel = {
  /** An SVG. */
  photo: string
  uploadFails?: boolean
  reading: Transcription | VisionErrorCode | 'waiting'
} | null

export type FakeState = {
  db: FakeDb
  sensor: FakeSensor
  label: FakeLabel
  /** The reference tables cannot be read (UX-257). */
  tablesFail?: boolean
}

export type FakeUser = { id: string; email: string }

/** A request, as Playwright gives it (header names in lower case). */
export type FakeRequest = {
  method: string
  url: string
  headers: Record<string, string>
  body: string | null
}

export type FakeResponse = {
  status: number
  headers: Record<string, string>
  body: string | null
  /** The answer never comes: the request stays open. */
  waiting?: boolean
}

export type InstallOptions = {
  /** The origin of the app (Vite): its requests are not intercepted. */
  appOrigin: string
  /** Whether a URL is of prod: those are aborted and counted apart. */
  isProd: (url: URL) => boolean
}

export type FakeSupabase = {
  /** The data now. Mutable: the states change it by hand. */
  readonly state: FakeState
  /** How many requests to prod were aborted since it was created. */
  readonly prodRequests: number
  /** Starts the data again from the seed (before each state). */
  reset(): void
  handle(request: FakeRequest): FakeResponse
  install(context: BrowserContext, options: InstallOptions): Promise<void>
  /** The problems noted since the last call, and empties the list. */
  takeProblems(): string[]
}

type TableName = keyof FakeDb
type Row = Record<string, unknown>

// --- The tables ------------------------------------------------------------------

/** How a column compares and is stored. */
type ColumnKind = 'uuid' | 'text' | 'number' | 'time' | 'bool' | 'json' | 'list'
/** What the base puts in a column an insert leaves out. */
type ColumnDefault = 'new_uuid' | 'now' | 'user' | { value: unknown }
type ColumnSpec = {
  kind: ColumnKind
  nullable: boolean
  default: ColumnDefault | null
}

function column(
  kind: ColumnKind,
  nullable = false,
  defaultValue: ColumnDefault | null = null,
): ColumnSpec {
  return { kind, nullable, default: defaultValue }
}

const ID = column('uuid', false, 'new_uuid')
const OWNER = column('uuid', false, 'user')
const CREATED = column('time', false, 'now')
const UUID = column('uuid')
const TEXT = column('text')
const NUMBER = column('number')
const TIME = column('time')
const NULL_UUID = column('uuid', true)
const NULL_TEXT = column('text', true)
const NULL_NUMBER = column('number', true)
const NULL_TIME = column('time', true)
const NULL_JSON = column('json', true)

/** Every column of the table, as in database.types.ts (no more, no less). */
type TableSpec<T extends TableName> = {
  readonly [C in keyof Tables<T>]-?: ColumnSpec
}

// The defaults are the ones of the migrations (supabase/migrations).
const TABLES: { readonly [T in TableName]: TableSpec<T> } = {
  foods: {
    id: ID,
    user_id: OWNER,
    name: TEXT,
    brand: NULL_TEXT,
    source: TEXT,
    state: TEXT,
    carbs_per_100g: NUMBER,
    cooking_factor: NULL_NUMBER,
    unit_weight_g: NULL_NUMBER,
    unit_label: NULL_TEXT,
    reference_db: NULL_TEXT,
    reference_code: NULL_TEXT,
    reference_description: NULL_TEXT,
    notes: NULL_TEXT,
    photo_path: NULL_TEXT,
    label_transcription: NULL_JSON,
    archived_at: NULL_TIME,
    created_at: CREATED,
    updated_at: CREATED,
  },
  reference_foods: {
    id: ID,
    reference_db: TEXT,
    reference_code: TEXT,
    description_original: TEXT,
    name_es: TEXT,
    state: TEXT,
    carbs_per_100g: NUMBER,
    total_carbs_per_100g: NUMBER,
    fiber_per_100g: NUMBER,
  },
  user_settings: {
    user_id: OWNER,
    carb_ratio_g_per_unit: column('number', false, { value: 15 }),
    max_dose_warning_units: NULL_NUMBER,
    max_item_grams_warning: column('number', false, { value: 500 }),
    usage_notice_accepted_at: NULL_TIME,
    chart_default_period: column('text', false, { value: '24' }),
    chart_show_extremes: column('bool', false, { value: true }),
    range_low_mgdl: column('number', false, { value: 70 }),
    range_high_mgdl: column('number', false, { value: 180 }),
    low_line_mgdl: column('number', false, { value: 70 }),
    rapid_insulin_name: NULL_TEXT,
    basal_insulin_name: NULL_TEXT,
    reference_tables: column('list', false, {
      value: ['usda_fdc', 'ciqual'],
    }),
    updated_at: CREATED,
  },
  meals: {
    id: ID,
    user_id: OWNER,
    kind: column('text', false, { value: 'counted' }),
    insulin_type: column('text', false, { value: 'rapid' }),
    eaten_at: TIME,
    carb_ratio_g_per_unit: NULL_NUMBER,
    total_carbs_g: NULL_NUMBER,
    calculated_dose_units: NULL_NUMBER,
    applied_dose_units: NULL_NUMBER,
    calc_version: NULL_TEXT,
    notes: NULL_TEXT,
    client_key: NULL_UUID,
    created_at: CREATED,
    deleted_at: NULL_TIME,
  },
  meal_items: {
    id: ID,
    user_id: OWNER,
    meal_id: UUID,
    food_id: UUID,
    position: NUMBER,
    food_name: TEXT,
    food_brand: NULL_TEXT,
    food_source: TEXT,
    food_state: TEXT,
    quantity_mode: TEXT,
    units: NULL_NUMBER,
    unit_weight_g: NULL_NUMBER,
    grams: NUMBER,
    carbs_per_100g: NUMBER,
    weighed_as: column('text', false, { value: 'cooked' }),
    cooking_factor: NULL_NUMBER,
    effective_carbs_per_100g: NUMBER,
    carbs_g: NUMBER,
  },
  glucose_readings: { user_id: OWNER, measured_at: TIME, mgdl: NUMBER },
  workouts: {
    user_id: OWNER,
    external_id: TEXT,
    activity_type: TEXT,
    started_at: TIME,
    ended_at: TIME,
    active_kcal: NULL_NUMBER,
    details: column('json', false, { value: {} }),
    created_at: CREATED,
  },
  workout_keys: { user_id: OWNER, key: ID, created_at: CREATED },
}

/** The tables the app writes with PostgREST; the rest, only with functions. */
const WRITABLE: readonly TableName[] = ['foods', 'user_settings', 'meals']

/** An embed: the child rows whose foreignKey is the id of the parent. */
type Relation = { table: TableName; foreignKey: string }

const RELATIONS: Partial<
  Record<TableName, Readonly<Record<string, Relation>>>
> = { meals: { meal_items: { table: 'meal_items', foreignKey: 'meal_id' } } }

// The columns create_meal copies from its payload (migration
// 20261226231433_meal_items_weighed_as.sql): any other key is ignored, as
// jsonb_populate_record does.
const MEAL_PAYLOAD_COLUMNS = [
  'kind',
  'insulin_type',
  'eaten_at',
  'carb_ratio_g_per_unit',
  'total_carbs_g',
  'calculated_dose_units',
  'applied_dose_units',
  'calc_version',
  'notes',
  'client_key',
]
const ITEM_PAYLOAD_COLUMNS = [
  'food_id',
  'position',
  'food_name',
  'food_brand',
  'food_source',
  'food_state',
  'quantity_mode',
  'units',
  'unit_weight_g',
  'grams',
  'carbs_per_100g',
  'weighed_as',
  'cooking_factor',
  'effective_carbs_per_100g',
  'carbs_g',
]

function isTable(name: string): name is TableName {
  return Object.hasOwn(TABLES, name)
}

function columnsOf(table: TableName): Readonly<Record<string, ColumnSpec>> {
  return TABLES[table]
}

function columnSpec(table: TableName, name: string): ColumnSpec | undefined {
  const columns = columnsOf(table)
  return Object.hasOwn(columns, name) ? columns[name] : undefined
}

function relationOf(table: TableName, name: string): Relation | undefined {
  const relations = RELATIONS[table]
  return relations !== undefined && Object.hasOwn(relations, name)
    ? relations[name]
    : undefined
}

function rowsOf(db: FakeDb, table: TableName): Row[] {
  return db[table]
}

// --- Errors ----------------------------------------------------------------------

/** A request without an invented answer: a 501, noted as a problem. */
class Unsupported extends Error {}

/** A request the base would reject: a 400 with its code, also a problem. */
class Rejected extends Error {
  readonly code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = code
  }
}

// --- Values ----------------------------------------------------------------------

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function isObject(value: unknown): value is Row {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function sameUuid(a: unknown, b: unknown): boolean {
  return (
    typeof a === 'string' &&
    typeof b === 'string' &&
    a.toLowerCase() === b.toLowerCase()
  )
}

function shown(value: unknown): string {
  return typeof value === 'string' ? value : JSON.stringify(value)
}

type Comparable = number | string

/** A stored value as it compares (null stays null). */
function comparable(spec: ColumnSpec, value: unknown): Comparable | null {
  if (value === null || value === undefined) return null
  switch (spec.kind) {
    case 'number':
      return typeof value === 'number' ? value : Number(value)
    case 'time':
      return Date.parse(shown(value))
    case 'uuid':
      return shown(value).toLowerCase()
    case 'bool':
      return value === true ? 1 : 0
    case 'text':
      return shown(value)
    default:
      throw new Unsupported(`comparar una columna ${spec.kind}`)
  }
}

/** A value of a filter, read as its column reads it. */
function literal(spec: ColumnSpec, text: string, where: string): Comparable {
  switch (spec.kind) {
    case 'number': {
      const value = Number(text)
      if (text.trim() === '' || !Number.isFinite(value)) {
        throw new Rejected('22P02', `${where}: "${text}" no es un número`)
      }
      return value
    }
    case 'time': {
      const value = Date.parse(text)
      if (Number.isNaN(value)) {
        throw new Rejected('22007', `${where}: "${text}" no es una fecha`)
      }
      return value
    }
    case 'uuid':
      if (!UUID_PATTERN.test(text)) {
        throw new Rejected('22P02', `${where}: "${text}" no es un UUID`)
      }
      return text.toLowerCase()
    case 'bool':
      if (text !== 'true' && text !== 'false') {
        throw new Rejected('22P02', `${where}: "${text}" no es true ni false`)
      }
      return text === 'true' ? 1 : 0
    case 'text':
      return text
    default:
      throw new Unsupported(`filtrar por una columna ${spec.kind} (${where})`)
  }
}

function compare(a: Comparable, b: Comparable): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  const left = String(a)
  const right = String(b)
  return left < right ? -1 : left > right ? 1 : 0
}

/** A value as the base stores it: instants in UTC, UUIDs in lower case. */
function normalized(spec: ColumnSpec, value: unknown, where: string): unknown {
  if (value === null) {
    if (!spec.nullable) {
      throw new Rejected('23502', `${where} no puede quedar vacío`)
    }
    return null
  }
  if (spec.kind === 'time') {
    if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
      throw new Rejected('22007', `${where}: ${shown(value)} no es una fecha`)
    }
    return new Date(value).toISOString()
  }
  if (spec.kind === 'uuid') {
    if (typeof value !== 'string' || !UUID_PATTERN.test(value)) {
      throw new Rejected('22P02', `${where}: ${shown(value)} no es un UUID`)
    }
    return value.toLowerCase()
  }
  return value
}

function stripNulls(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripNulls)
  if (!isObject(value)) return value
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, inner]) => inner !== null)
      .map(([key, inner]) => [key, stripNulls(inner)]),
  )
}

// --- Parsing a PostgREST request --------------------------------------------------

type OrderTerm = { column: string; descending: boolean; nullsFirst: boolean }
type Embed = {
  name: string
  relation: Relation
  inner: boolean
  selection: Selection
  order: OrderTerm[]
}
type Field = { column: string } | { embed: Embed }
type Selection = { table: TableName; fields: Field[] }
type Predicate = (row: Row, db: FakeDb) => boolean
type Query = {
  selection: Selection
  filters: Predicate[]
  order: OrderTerm[]
  limit: number | null
  offset: number
}
type Prefer = { representation: boolean; count: boolean }
type Accept = { single: boolean; stripNulls: boolean }

/** Splits on the commas outside parentheses and double quotes. */
function splitTopLevel(text: string): string[] {
  const parts: string[] = []
  let depth = 0
  let quoted = false
  let current = ''
  for (const char of text) {
    if (char === '"') quoted = !quoted
    else if (!quoted && char === '(') depth += 1
    else if (!quoted && char === ')') depth -= 1
    if (!quoted && depth === 0 && char === ',') {
      parts.push(current)
      current = ''
    } else {
      current += char
    }
  }
  parts.push(current)
  return parts
}

function unquote(text: string): string {
  return text.length >= 2 && text.startsWith('"') && text.endsWith('"')
    ? text.slice(1, -1).replaceAll('\\"', '"').replaceAll('\\\\', '\\')
    : text
}

/** `select`: columns and embeds; without it, every column (as PostgREST). */
function parseSelection(table: TableName, text: string | null): Selection {
  if (text === null) {
    return {
      table,
      fields: Object.keys(columnsOf(table)).map((name) => ({ column: name })),
    }
  }
  const fields = splitTopLevel(text).map((part): Field => {
    const open = part.indexOf('(')
    if (open === -1) {
      if (columnSpec(table, part) === undefined) {
        throw new Unsupported(`columna desconocida en ${table}: ${part}`)
      }
      return { column: part }
    }
    if (!part.endsWith(')')) throw new Unsupported(`select mal armado: ${part}`)
    const [name = '', hint, ...rest] = part.slice(0, open).split('!')
    if ((hint !== undefined && hint !== 'inner') || rest.length > 0) {
      throw new Unsupported(`embed desconocido: ${part.slice(0, open)}`)
    }
    const relation = relationOf(table, name)
    if (relation === undefined) {
      throw new Unsupported(`${table} no tiene relación con ${name}`)
    }
    return {
      embed: {
        name,
        relation,
        inner: hint === 'inner',
        selection: parseSelection(relation.table, part.slice(open + 1, -1)),
        order: [],
      },
    }
  })
  return { table, fields }
}

function embedsOf(selection: Selection): Embed[] {
  return selection.fields.flatMap((field) =>
    'embed' in field ? [field.embed] : [],
  )
}

function embedNamed(selection: Selection, name: string): Embed | undefined {
  return embedsOf(selection).find((embed) => embed.name === name)
}

const COMPARISONS = new Map<string, (order: number) => boolean>([
  ['eq', (order) => order === 0],
  ['neq', (order) => order !== 0],
  ['gt', (order) => order > 0],
  ['gte', (order) => order >= 0],
  ['lt', (order) => order < 0],
  ['lte', (order) => order <= 0],
])

/**
 * One filter, `column=[not.]operator.value`, as a predicate. On an embed
 * of the select, only `is.null` (without items) and `not.is.null` (with at
 * least one). As in SQL, a comparison with a null value never matches, not
 * even negated.
 */
function parseCondition(
  selection: Selection,
  name: string,
  expression: string,
): Predicate {
  const where = `${name}=${expression}`
  let rest = expression
  let negate = false
  if (rest.startsWith('not.')) {
    negate = true
    rest = rest.slice('not.'.length)
  }
  const dot = rest.indexOf('.')
  if (dot === -1) throw new Unsupported(`filtro mal armado: ${where}`)
  const operator = rest.slice(0, dot)
  const value = rest.slice(dot + 1)

  const embed = embedNamed(selection, name)
  if (embed !== undefined) {
    if (operator !== 'is' || value !== 'null') {
      throw new Unsupported(`filtro sobre ${name}: ${where}`)
    }
    return (row, db) => (childrenOf(db, embed, row).length === 0) !== negate
  }
  const spec = columnSpec(selection.table, name)
  if (spec === undefined) {
    throw new Unsupported(`columna desconocida en ${selection.table}: ${name}`)
  }
  if (operator === 'is') {
    if (value !== 'null') throw new Unsupported(`filtro: ${where}`)
    return (row) => (row[name] === null) !== negate
  }
  if (operator === 'in') {
    if (!value.startsWith('(') || !value.endsWith(')')) {
      throw new Unsupported(`filtro mal armado: ${where}`)
    }
    const options = splitTopLevel(value.slice(1, -1)).map((option) =>
      literal(spec, unquote(option), where),
    )
    return (row) => {
      const stored = comparable(spec, row[name])
      if (stored === null) return false
      return options.some((option) => compare(stored, option) === 0) !== negate
    }
  }
  const test = COMPARISONS.get(operator)
  if (test === undefined)
    throw new Unsupported(`operador ${operator} (${where})`)
  const target = literal(spec, value, where)
  return (row) => {
    const stored = comparable(spec, row[name])
    if (stored === null) return false
    return test(compare(stored, target)) !== negate
  }
}

/** `or=(a.op.x,b.op.y)`: any of simple conditions (no nested and/or). */
function parseOr(selection: Selection, text: string): Predicate {
  if (!text.startsWith('(') || !text.endsWith(')')) {
    throw new Unsupported(`or mal armado: ${text}`)
  }
  const options = splitTopLevel(text.slice(1, -1)).map((part) => {
    const dot = part.indexOf('.')
    const name = dot === -1 ? '' : part.slice(0, dot)
    // and(...), or(...) and not.and(...) are nested conditions.
    if (name === '' || name === 'not' || name.includes('(')) {
      throw new Unsupported(`or con condiciones anidadas: ${text}`)
    }
    return parseCondition(selection, name, part.slice(dot + 1))
  })
  return (row, db) => options.some((option) => option(row, db))
}

/** `order=col.asc|desc[.nullsfirst|.nullslast],...`, nulls as Postgres. */
function parseOrder(table: TableName, text: string): OrderTerm[] {
  return text.split(',').map((term) => {
    const [name = '', direction = 'asc', nulls, ...rest] = term.split('.')
    const spec = columnSpec(table, name)
    if (spec === undefined) {
      throw new Unsupported(
        `orden por una columna desconocida de ${table}: ${name}`,
      )
    }
    if (spec.kind === 'json' || spec.kind === 'list') {
      throw new Unsupported(`orden por una columna ${spec.kind}: ${name}`)
    }
    if (
      (direction !== 'asc' && direction !== 'desc') ||
      (nulls !== undefined &&
        nulls !== 'nullsfirst' &&
        nulls !== 'nullslast') ||
      rest.length > 0
    ) {
      throw new Unsupported(`orden desconocido: ${term}`)
    }
    const descending = direction === 'desc'
    return {
      column: name,
      descending,
      // Postgres puts nulls last going up and first going down.
      nullsFirst: nulls === undefined ? descending : nulls === 'nullsfirst',
    }
  })
}

function parseCount(name: string, text: string): number {
  if (!/^\d+$/.test(text)) throw new Unsupported(`${name}=${text}`)
  return Number(text)
}

function parseQuery(
  table: TableName,
  params: URLSearchParams,
  method: string,
): Query {
  const query: Query = {
    selection: parseSelection(table, params.get('select')),
    filters: [],
    order: [],
    limit: null,
    offset: 0,
  }
  for (const [key, value] of params) {
    if (key === 'select') continue
    // The columns of an insert of several rows: the body already has them.
    if (key === 'columns' && method === 'POST') continue
    if (key === 'order') query.order = parseOrder(table, value)
    else if (key === 'limit') query.limit = parseCount(key, value)
    else if (key === 'offset') query.offset = parseCount(key, value)
    else if (key === 'or') query.filters.push(parseOr(query.selection, value))
    else if (key.endsWith('.order')) {
      const embed = embedNamed(query.selection, key.slice(0, -'.order'.length))
      if (embed === undefined) throw new Unsupported(`${key}=${value}`)
      embed.order = parseOrder(embed.relation.table, value)
    } else if (key.includes('.')) {
      throw new Unsupported(`parámetro desconocido: ${key}=${value}`)
    } else {
      query.filters.push(parseCondition(query.selection, key, value))
    }
  }
  return query
}

function parsePrefer(header: string | undefined): Prefer {
  const prefer: Prefer = { representation: false, count: false }
  for (const token of (header ?? '').split(',').map((part) => part.trim())) {
    if (token === '' || token === 'return=minimal') continue
    // What an insert does here anyway: the columns left out get defaults.
    if (token === 'missing=default') continue
    if (token === 'return=representation') prefer.representation = true
    else if (token === 'count=exact') prefer.count = true
    else throw new Unsupported(`Prefer: ${token}`)
  }
  return prefer
}

function parseAccept(header: string | undefined): Accept {
  const value = (header ?? '').toLowerCase()
  if (/text\/csv|geo\+json|vnd\.pgrst\.plan|openapi/.test(value)) {
    throw new Unsupported(`Accept: ${value}`)
  }
  return {
    single: value.includes('application/vnd.pgrst.object+json'),
    stripNulls: value.includes('nulls=stripped'),
  }
}

// --- Reading -----------------------------------------------------------------------

function sortRows(table: TableName, rows: Row[], order: OrderTerm[]): Row[] {
  if (order.length === 0) return rows
  const specs = order.map((term) => ({
    term,
    spec: columnSpec(table, term.column) ?? column('text', true),
  }))
  return [...rows].sort((a, b) => {
    for (const { term, spec } of specs) {
      const left = comparable(spec, a[term.column])
      const right = comparable(spec, b[term.column])
      if (left === null && right === null) continue
      if (left === null) return term.nullsFirst ? -1 : 1
      if (right === null) return term.nullsFirst ? 1 : -1
      const result = compare(left, right)
      if (result !== 0) return term.descending ? -result : result
    }
    return 0
  })
}

function childrenOf(db: FakeDb, embed: Embed, parent: Row): Row[] {
  const { table, foreignKey } = embed.relation
  return sortRows(
    table,
    rowsOf(db, table).filter((child) => sameUuid(child[foreignKey], parent.id)),
    embed.order,
  )
}

/** The rows that match, in order, before limit and offset. */
function readRows(db: FakeDb, query: Query): Row[] {
  const inner = embedsOf(query.selection).filter((embed) => embed.inner)
  const rows = rowsOf(db, query.selection.table).filter(
    (row) =>
      query.filters.every((filter) => filter(row, db)) &&
      inner.every((embed) => childrenOf(db, embed, row).length > 0),
  )
  return sortRows(query.selection.table, rows, query.order)
}

function project(db: FakeDb, selection: Selection, row: Row): Row {
  const out: Row = {}
  for (const field of selection.fields) {
    if ('column' in field) {
      out[field.column] = row[field.column] ?? null
    } else {
      out[field.embed.name] = childrenOf(db, field.embed, row).map((child) =>
        project(db, field.embed.selection, child),
      )
    }
  }
  return out
}

// --- Responses ---------------------------------------------------------------------

// The fake Supabase is another origin than the app: every answer allows it.
const ALLOWED_HEADERS =
  'authorization, apikey, content-type, accept, accept-profile, content-profile, prefer, range, x-client-info, x-supabase-api-version, x-region, x-retry-count'
const CORS: Readonly<Record<string, string>> = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods':
    'GET, POST, PATCH, PUT, DELETE, HEAD, OPTIONS',
  'access-control-allow-headers': ALLOWED_HEADERS,
  'access-control-expose-headers': 'content-range',
}

function json(
  status: number,
  value: unknown,
  extra: Record<string, string> = {},
): FakeResponse {
  return {
    status,
    headers: {
      ...CORS,
      'content-type': 'application/json; charset=utf-8',
      ...extra,
    },
    body: JSON.stringify(value),
  }
}

function empty(status: number): FakeResponse {
  return { status, headers: { ...CORS }, body: null }
}

/** Rows as PostgREST answers them: an array, or an object if asked for. */
function represent(
  status: number,
  rows: Row[],
  accept: Accept,
  extra: Record<string, string> = {},
): FakeResponse {
  const body = accept.stripNulls ? rows.map(stripNulls) : rows
  if (!accept.single) return json(status, body, extra)
  if (body.length !== 1) {
    return json(406, {
      code: 'PGRST116',
      message: 'JSON object requested, multiple (or no) rows returned',
      details: `The result contains ${body.length} rows`,
      hint: null,
    })
  }
  return json(status, body[0], extra)
}

function parseBody(body: string | null): unknown {
  if (body === null || body === '') throw new Unsupported('pedido sin cuerpo')
  try {
    const parsed: unknown = JSON.parse(body)
    return parsed
  } catch {
    throw new Rejected('PGRST102', 'el cuerpo no es JSON')
  }
}

function lowerCaseKeys(
  headers: Record<string, string>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(headers).map(([name, value]) => [name.toLowerCase(), value]),
  )
}

/** The key create_entry gives each record: md5(entry key || ':' || part). */
function recordKey(entryKey: string, part: string): string {
  const hash = createHash('md5')
    .update(`${entryKey.toLowerCase()}:${part}`)
    .digest('hex')
  return [
    hash.slice(0, 8),
    hash.slice(8, 12),
    hash.slice(12, 16),
    hash.slice(16, 20),
    hash.slice(20),
  ].join('-')
}

function picked(source: Row, names: readonly string[]): Row {
  return Object.fromEntries(
    names
      .filter((name) => Object.hasOwn(source, name))
      .map((name) => [name, source[name]]),
  )
}

function idOf(row: Row): string {
  if (typeof row.id !== 'string') throw new Error('A row without an id')
  return row.id
}

/** A session lasts a day: the screenshots take far less. */
const SESSION_SECONDS = 86_400
/** When the demo user was created (invented, fixed). */
const USER_CREATED_AT = '2026-01-01T12:00:00.000Z'

function base64url(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url')
}

// --- The fake --------------------------------------------------------------------

export function createFakeSupabase({
  origin,
  user,
  seed,
}: {
  origin: string
  user: FakeUser
  seed: () => FakeState
}): FakeSupabase {
  const fakeOrigin = new URL(origin).origin
  let state = seed()
  let problems: string[] = []
  let prodRequests = 0
  // now() of the base: the same instant for everything one request writes.
  let requestNow = new Date().toISOString()

  function handle(request: FakeRequest): FakeResponse {
    const method = request.method.toUpperCase()
    const headers = lowerCaseKeys(request.headers)
    if (method === 'OPTIONS') {
      return {
        status: 204,
        headers: {
          ...CORS,
          'access-control-allow-headers':
            headers['access-control-request-headers'] ?? ALLOWED_HEADERS,
        },
        body: null,
      }
    }
    let where = `${method} ${request.url}`
    try {
      const url = new URL(request.url)
      where = `${method} ${url.pathname}`
      if (url.origin !== fakeOrigin) throw new Unsupported('otro servidor')
      requestNow = new Date().toISOString()
      return route(method, url, headers, request.body)
    } catch (error) {
      if (error instanceof Unsupported) {
        const message = `Pedido sin respuesta falsa: ${where}${error.message === '' ? '' : ` (${error.message})`}`
        problems.push(message)
        return json(501, {
          code: 'FAKE_UNSUPPORTED',
          message,
          details: null,
          hint: null,
        })
      }
      if (error instanceof Rejected) {
        const message = `La base rechazaría ${where}: ${error.message}`
        problems.push(message)
        return json(400, {
          code: error.code,
          message,
          details: null,
          hint: null,
        })
      }
      const message = `Error del Supabase falso en ${where}: ${error instanceof Error ? error.message : shown(error)}`
      problems.push(message)
      return json(500, {
        code: 'FAKE_ERROR',
        message,
        details: null,
        hint: null,
      })
    }
  }

  function route(
    method: string,
    url: URL,
    headers: Record<string, string>,
    body: string | null,
  ): FakeResponse {
    const path = url.pathname
    if (path.startsWith('/auth/v1/')) {
      return auth(method, path.slice('/auth/v1'.length), url)
    }
    if (path.startsWith('/rest/v1/rpc/')) {
      return rpc(
        method,
        decodeURIComponent(path.slice('/rest/v1/rpc/'.length)),
        body,
      )
    }
    if (state.tablesFail === true && path === '/rest/v1/reference_foods') {
      return json(500, { code: 'XX000', message: 'Falla inventada.' })
    }
    if (path.startsWith('/rest/v1/')) {
      return rest(
        method,
        decodeURIComponent(path.slice('/rest/v1/'.length)),
        url,
        headers,
        body,
      )
    }
    if (path.startsWith('/functions/v1/')) {
      return invoke(method, path.slice('/functions/v1/'.length), body)
    }
    if (path.startsWith('/storage/v1/object/')) {
      return storage(method, path.slice('/storage/v1/object/'.length))
    }
    throw new Unsupported('')
  }

  // --- Auth ---

  function authUser(): Row {
    return {
      id: user.id,
      aud: 'authenticated',
      role: 'authenticated',
      email: user.email,
      email_confirmed_at: USER_CREATED_AT,
      app_metadata: { provider: 'email', providers: ['email'] },
      user_metadata: {},
      identities: [],
      created_at: USER_CREATED_AT,
      updated_at: USER_CREATED_AT,
    }
  }

  function session(): Row {
    const issuedAt = Math.floor(Date.now() / 1000)
    const expiresAt = issuedAt + SESSION_SECONDS
    const accessToken = [
      base64url({ alg: 'HS256', typ: 'JWT' }),
      base64url({
        sub: user.id,
        aud: 'authenticated',
        role: 'authenticated',
        email: user.email,
        iat: issuedAt,
        exp: expiresAt,
        session_id: randomUUID(),
      }),
      Buffer.from('invented-signature').toString('base64url'),
    ].join('.')
    return {
      access_token: accessToken,
      token_type: 'bearer',
      expires_in: SESSION_SECONDS,
      expires_at: expiresAt,
      refresh_token: randomUUID(),
      user: authUser(),
    }
  }

  function auth(method: string, path: string, url: URL): FakeResponse {
    const grant = url.searchParams.get('grant_type')
    // Any email and password signs in as the demo user.
    if (
      method === 'POST' &&
      path === '/token' &&
      (grant === 'password' || grant === 'refresh_token')
    ) {
      return json(200, session())
    }
    if (method === 'GET' && path === '/user') return json(200, authUser())
    if (method === 'POST' && path === '/logout') return empty(204)
    throw new Unsupported('')
  }

  // --- PostgREST ---

  function defaultFor(spec: ColumnSpec): unknown {
    if (spec.default === null) return null
    if (spec.default === 'new_uuid') return randomUUID()
    if (spec.default === 'now') return requestNow
    if (spec.default === 'user') return user.id
    return structuredClone(spec.default.value)
  }

  /** The given columns, checked and as the base stores them. */
  function changesFor(table: TableName, values: Row): Row {
    const row: Row = {}
    for (const [name, value] of Object.entries(values)) {
      const spec = columnSpec(table, name)
      if (spec === undefined) {
        throw new Unsupported(`columna desconocida en ${table}: ${name}`)
      }
      row[name] = normalized(spec, value, `${table}.${name}`)
    }
    return row
  }

  /** A new row: the given columns, and the defaults of the base. */
  function buildRow(table: TableName, values: Row): Row {
    const row = changesFor(table, values)
    for (const [name, spec] of Object.entries(columnsOf(table))) {
      if (Object.hasOwn(row, name)) continue
      const value = defaultFor(spec)
      if (value === null && !spec.nullable) {
        throw new Rejected('23502', `${table}.${name} no puede quedar vacío`)
      }
      row[name] = value
    }
    return row
  }

  function rest(
    method: string,
    name: string,
    url: URL,
    headers: Record<string, string>,
    body: string | null,
  ): FakeResponse {
    if (!isTable(name)) throw new Unsupported(`tabla desconocida: ${name}`)
    const query = parseQuery(name, url.searchParams, method)
    const prefer = parsePrefer(headers['prefer'])
    const accept = parseAccept(headers['accept'])
    if (method === 'GET' || method === 'HEAD') {
      return select(method, query, prefer, accept)
    }
    if (!WRITABLE.includes(name)) {
      throw new Unsupported(`la app no escribe en ${name}`)
    }
    if (prefer.count) throw new Unsupported('count en una escritura')
    if (query.order.length > 0 || query.limit !== null || query.offset !== 0) {
      throw new Unsupported('orden o límite en una escritura')
    }
    if (method === 'POST') return insert(query, prefer, accept, body)
    if (method === 'PATCH') return update(query, prefer, accept, body)
    throw new Unsupported(`${method} en una tabla`)
  }

  function select(
    method: string,
    query: Query,
    prefer: Prefer,
    accept: Accept,
  ): FakeResponse {
    const matched = readRows(state.db, query)
    const page = matched.slice(
      query.offset,
      query.limit === null ? undefined : query.offset + query.limit,
    )
    const extra: Record<string, string> = {}
    if (prefer.count) {
      extra['content-range'] =
        page.length === 0
          ? `*/${matched.length}`
          : `${query.offset}-${query.offset + page.length - 1}/${matched.length}`
    }
    if (method === 'HEAD') {
      return { status: 200, headers: { ...CORS, ...extra }, body: null }
    }
    const rows = page.map((row) => project(state.db, query.selection, row))
    return represent(200, rows, accept, extra)
  }

  function insert(
    query: Query,
    prefer: Prefer,
    accept: Accept,
    body: string | null,
  ): FakeResponse {
    const { table } = query.selection
    if (query.filters.length > 0) throw new Unsupported('filtros en un insert')
    const input = parseBody(body)
    const list: unknown[] = Array.isArray(input) ? input : [input]
    const rows = list.map((values) => {
      if (!isObject(values))
        throw new Unsupported('insert de algo que no es un objeto')
      return buildRow(table, values)
    })
    // All or nothing: the rows go in once every one was built.
    rowsOf(state.db, table).push(...rows)
    if (!prefer.representation) return empty(201)
    return represent(
      201,
      rows.map((row) => project(state.db, query.selection, row)),
      accept,
    )
  }

  function update(
    query: Query,
    prefer: Prefer,
    accept: Accept,
    body: string | null,
  ): FakeResponse {
    const { table } = query.selection
    const input = parseBody(body)
    if (!isObject(input))
      throw new Unsupported('update de algo que no es un objeto')
    const changes = changesFor(table, input)
    const rows = rowsOf(state.db, table).filter((row) =>
      query.filters.every((filter) => filter(row, state.db)),
    )
    // The trigger of updated_at (foods, user_settings).
    const touches =
      columnSpec(table, 'updated_at') !== undefined &&
      !Object.hasOwn(changes, 'updated_at')
    for (const row of rows) {
      Object.assign(row, changes)
      if (touches) row.updated_at = requestNow
    }
    if (!prefer.representation) return empty(204)
    return represent(
      200,
      rows.map((row) => project(state.db, query.selection, row)),
      accept,
    )
  }

  // --- Functions of the base ---

  function rpc(
    method: string,
    name: string,
    body: string | null,
  ): FakeResponse {
    if (method !== 'POST')
      throw new Unsupported(`función de la base por ${method}`)
    if (name === 'create_entry') {
      const args = parseBody(body)
      return json(200, createEntry(isObject(args) ? args.payload : null))
    }
    if (name === 'regenerate_workout_key') {
      return json(200, regenerateWorkoutKey())
    }
    throw new Unsupported(`función de la base desconocida: ${name}`)
  }

  /**
   * create_entry (migration 20261204225216): each record with create_meal,
   * all of them with the eaten_at of the entry and a key derived from the
   * one of the entry and its part. All or nothing.
   */
  function createEntry(payload: unknown): string[] {
    if (!isObject(payload))
      throw new Rejected('P0001', 'create_entry sin payload')
    const eatenAt = payload.eaten_at
    const entryKey = payload.client_key
    const records = payload.records
    if (typeof eatenAt !== 'string') {
      throw new Rejected('P0001', 'create_entry: the payload has no eaten_at')
    }
    if (typeof entryKey !== 'string' || !UUID_PATTERN.test(entryKey)) {
      throw new Rejected('P0001', 'create_entry: the payload has no client_key')
    }
    if (!Array.isArray(records) || records.length < 1 || records.length > 3) {
      throw new Rejected('P0001', 'create_entry: an entry has 1 to 3 records')
    }
    const list: unknown[] = records
    const meals = rowsOf(state.db, 'meals')
    const items = rowsOf(state.db, 'meal_items')
    const before = { meals: meals.length, items: items.length }
    try {
      const parts: string[] = []
      return list.map((record) => {
        const meal = isObject(record) ? record.meal : null
        if (!isObject(record) || !isObject(meal)) {
          throw new Rejected('P0001', 'create_entry: a record has no meal')
        }
        const part =
          meal.kind === 'insulin_only'
            ? typeof meal.insulin_type === 'string'
              ? meal.insulin_type
              : 'rapid'
            : 'meal'
        if (parts.includes(part)) {
          throw new Rejected(
            'P0001',
            'create_entry: only one record of each part',
          )
        }
        if (
          part === 'meal' &&
          meal.applied_dose_units !== null &&
          meal.applied_dose_units !== undefined
        ) {
          throw new Rejected(
            'P0001',
            'create_entry: the meal of an entry has no applied dose',
          )
        }
        parts.push(part)
        return createMeal({
          ...record,
          meal: {
            ...meal,
            eaten_at: eatenAt,
            client_key: recordKey(entryKey, part),
          },
        })
      })
    } catch (error) {
      // The transaction rolls back: the records already created go away.
      meals.length = before.meals
      items.length = before.items
      throw error
    }
  }

  /**
   * create_meal (migration 20261201151415): the record and, for a counted
   * meal, its items. It checks only what keeps the data coherent (the
   * kinds, the items of each kind, the totals), not every CHECK of the base.
   */
  function createMeal(payload: Row): string {
    const meal = payload.meal
    if (!isObject(meal))
      throw new Rejected('P0001', 'create_meal: the payload has no meal')
    const kind = meal.kind ?? 'counted'
    const insulinType = meal.insulin_type ?? 'rapid'
    const items = payload.items
    if (
      kind !== 'counted' &&
      kind !== 'insulin_only' &&
      kind !== 'unknown_carbs'
    ) {
      throw new Rejected(
        '23514',
        `create_meal: kind desconocido ${shown(kind)}`,
      )
    }
    if (insulinType !== 'rapid' && insulinType !== 'basal') {
      throw new Rejected(
        '23514',
        `create_meal: insulin_type desconocido ${shown(insulinType)}`,
      )
    }
    if (insulinType === 'basal' && kind !== 'insulin_only') {
      throw new Rejected('23514', 'create_meal: basal only for insulin alone')
    }
    const itemRows: Row[] = []
    if (kind === 'counted') {
      if (!Array.isArray(items) || items.length === 0) {
        throw new Rejected(
          'P0001',
          'create_meal: a meal needs at least one item',
        )
      }
      const list: unknown[] = items
      for (const item of list) {
        if (!isObject(item))
          throw new Rejected('P0001', 'create_meal: an item is not an object')
        itemRows.push(item)
      }
      const sum = itemRows.reduce(
        (total, item) =>
          total +
          (typeof item.carbs_g === 'number' ? item.carbs_g : Number.NaN),
        0,
      )
      const total = meal.total_carbs_g
      const ratio = meal.carb_ratio_g_per_unit
      const dose = meal.calculated_dose_units
      if (typeof total !== 'number' || !(Math.abs(total - sum) <= 0.001)) {
        throw new Rejected(
          'P0001',
          'create_meal: total_carbs_g is not the sum of the items',
        )
      }
      if (
        typeof dose !== 'number' ||
        typeof ratio !== 'number' ||
        !(Math.abs(dose - total / ratio) <= 0.001)
      ) {
        throw new Rejected(
          'P0001',
          'create_meal: calculated_dose_units is not total_carbs_g / ratio',
        )
      }
    } else if (!(
      items === undefined ||
      items === null ||
      (Array.isArray(items) && items.length === 0)
    )) {
      throw new Rejected('P0001', 'create_meal: only a counted meal has items')
    }

    // A key that already exists returns its record and creates nothing.
    const clientKey = meal.client_key ?? null
    if (clientKey !== null) {
      const existing = rowsOf(state.db, 'meals').find((row) =>
        sameUuid(row.client_key, clientKey),
      )
      if (existing !== undefined) return idOf(existing)
    }
    const mealRow = buildRow('meals', {
      ...picked(meal, MEAL_PAYLOAD_COLUMNS),
      kind,
      insulin_type: insulinType,
    })
    const mealId = idOf(mealRow)
    const newItems = itemRows.map((item) =>
      buildRow('meal_items', {
        ...picked(item, ITEM_PAYLOAD_COLUMNS),
        meal_id: mealId,
      }),
    )
    rowsOf(state.db, 'meals').push(mealRow)
    rowsOf(state.db, 'meal_items').push(...newItems)
    return mealId
  }

  /** regenerate_workout_key (migration 20261207053643): a new key. */
  function regenerateWorkoutKey(): string {
    const keys = rowsOf(state.db, 'workout_keys')
    const index = keys.findIndex((row) => sameUuid(row.user_id, user.id))
    if (index !== -1) keys.splice(index, 1)
    const key = randomUUID()
    keys.push(buildRow('workout_keys', { user_id: user.id, key }))
    return key
  }

  // --- Storage (the bucket food-photos) ---

  /** The label photos: nothing is stored, every photo is the one of the state. */
  function storage(method: string, path: string): FakeResponse {
    // No label photos: the cleanup of loose photos finds nothing.
    if (method === 'POST' && path === 'list/food-photos') return json(200, [])
    if (method === 'DELETE' && path === 'food-photos') return json(200, [])
    const label = state.label
    if (label === null) throw new Unsupported('sin una foto inventada')
    if (path.startsWith('sign/food-photos/')) {
      if (method === 'POST') {
        return json(200, { signedURL: `/object/${path}?token=invented` })
      }
      if (method === 'GET') {
        return {
          status: 200,
          headers: { ...CORS, 'content-type': 'image/svg+xml' },
          body: label.photo,
        }
      }
    }
    if (method === 'POST' && path.startsWith('food-photos/')) {
      return label.uploadFails === true
        ? json(500, { statusCode: '500', error: 'Internal', message: 'Fake' })
        : json(200, { Id: randomUUID(), Key: path })
    }
    throw new Unsupported('')
  }

  // --- Edge Functions ---

  /** transcribe-label (spec §9.3): the reading of the state. */
  function transcribeLabel(): FakeResponse {
    if (state.label === null) throw new Unsupported('sin una foto inventada')
    const { reading } = state.label
    if (reading === 'waiting') return { ...empty(204), waiting: true }
    if (typeof reading === 'string') {
      const { status, retryable } = VISION_ANSWERS[reading]
      return json(status, { ok: false, error: { code: reading, retryable } })
    }
    return json(200, { ok: true, transcription: reading })
  }

  /** glucose-latest, only the read of the last reading (no action). */
  function invoke(
    method: string,
    name: string,
    body: string | null,
  ): FakeResponse {
    if (method === 'POST' && name === 'transcribe-label') {
      return transcribeLabel()
    }
    if (method !== 'POST' || name !== 'glucose-latest') {
      throw new Unsupported('')
    }
    const input = body === null || body.trim() === '' ? {} : parseBody(body)
    if (isObject(input) && input.action !== undefined) {
      throw new Unsupported(`glucose-latest con action ${shown(input.action)}`)
    }
    if (state.sensor === null) {
      return json(503, {
        ok: false,
        error: { code: 'GLUCOSE_NOT_CONFIGURED', retryable: false },
      })
    }
    return json(200, { ok: true, reading: state.sensor.reading })
  }

  // --- Playwright ---

  async function install(
    context: BrowserContext,
    { appOrigin, isProd }: InstallOptions,
  ): Promise<void> {
    const app = new URL(appOrigin).origin
    // The app (Vite, hundreds of modules) is not intercepted.
    await context.route(
      (url) =>
        (url.protocol === 'http:' || url.protocol === 'https:') &&
        url.origin !== app,
      async (route) => {
        const request = route.request()
        const url = new URL(request.url())
        // The page may be gone by then: nothing to answer.
        const ignore = () => undefined
        if (isProd(url)) {
          prodRequests += 1
          await route.abort('blockedbyclient').catch(ignore)
          return
        }
        if (url.origin !== fakeOrigin) {
          problems.push(`Pedido a otro servidor bloqueado: ${url.href}`)
          await route.abort('blockedbyclient').catch(ignore)
          return
        }
        const response = handle({
          method: request.method(),
          url: request.url(),
          headers: await request.allHeaders(),
          body: request.postData(),
        })
        if (response.waiting === true) return
        await route
          .fulfill({
            status: response.status,
            headers: response.headers,
            body: response.body ?? '',
          })
          .catch(ignore)
      },
    )
  }

  return {
    get state() {
      return state
    },
    get prodRequests() {
      return prodRequests
    },
    reset() {
      state = seed()
    },
    handle,
    install,
    takeProblems() {
      const taken = problems
      problems = []
      return taken
    },
  }
}
