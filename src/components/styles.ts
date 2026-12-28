// The classes of the base components (docs/ux/revision-1.md §2.10), shared
// so every screen looks the same. Colors, sizes, corners and shadows are the
// tokens of src/index.css. Width and alignment (w-full, self-start, flex-1)
// go where each one is used.

/**
 * The answer to a tap (UX-22): it darkens at once and, unless the iPhone
 * has "Reducir movimiento" on, shrinks to 98 % in 120 ms. The darkening is
 * not movement, so it always happens.
 */
export const press =
  'not-disabled:active:brightness-90 motion-safe:transition motion-safe:duration-120 motion-safe:not-disabled:active:scale-[0.98]'

/**
 * What appears or unfolds (a new card, a bubble, a day of the
 * history): a fade with a short slide, in 200 ms (UX-22).
 */
export const enter = 'motion-safe:animate-enter'

/** Buttons, and links that look like buttons. */
export const button = {
  /** The main action: one per screen. */
  primary: `flex min-h-13 items-center justify-center gap-2 rounded-control bg-accent px-4 text-base font-semibold text-on-accent disabled:opacity-60 ${press}`,
  secondary: `flex min-h-12 items-center justify-center gap-2 rounded-control border border-line-strong px-4 text-base font-medium text-ink disabled:opacity-60 ${press}`,
  /** To add something. */
  soft: `flex min-h-12 items-center justify-center gap-2 rounded-control bg-accent-soft px-4 text-base font-medium text-accent disabled:opacity-60 ${press}`,
  /**
   * Only text, in accent, with a 44 px tap area. Without underline: that is
   * for a link inside a paragraph (UX-242).
   */
  text: `inline-flex min-h-11 items-center gap-2 font-medium text-accent disabled:opacity-60 ${press}`,
} as const

/**
 * The title of a section, in every screen but the sheets of a meal
 * (UX-158, UX-242): 13 px, in capitals, gray, 16 px in from the edge of the
 * box under it, where its text starts.
 */
export const groupTitle =
  'px-4 text-xs font-semibold tracking-wide text-ink-soft uppercase'

/**
 * The same title in the sheets "Anotar" and "Editar": on the edge of the
 * boxes, in line with the title of the sheet and the fields.
 */
export const sheetGroupTitle =
  'text-xs font-semibold tracking-wide text-ink-soft uppercase'

/** The white list of a group, with its rows (`groupRow`). */
export const group =
  'flex flex-col divide-y divide-line overflow-hidden rounded-card border border-line bg-surface'

/**
 * The white list of foods, in Alimentos and in the search of "Anotar"
 * (UX-256): its lines go from text to text, not from edge to edge.
 */
export const foodList =
  'flex flex-col divide-y divide-line rounded-card border border-line bg-surface px-4'

/** A row of a group that is a button: 52 px, text in accent. */
const groupRowBase = `flex min-h-13 w-full items-center px-4 text-left text-base disabled:opacity-60 ${press}`
export const groupRow = `${groupRowBase} text-accent`

/**
 * A row of a group that deletes, archives or disconnects: like `groupRow`,
 * in red. What it does is confirmed first (ConfirmSheet).
 */
export const groupRowDanger = `${groupRowBase} text-danger`

/**
 * A row with a value, as in the settings of the iPhone (UX-173): the label
 * on the left in ink, the value on the right in gray and a "›" in the
 * color of the lines if it opens a sheet. No icons. A value that does not
 * fit (large text) goes on to a second line, never cut with "…": it can
 * hide the number of the ratio. The value keeps at least its longest word;
 * the label gives way first.
 */
export const valueRow = {
  row: `flex min-h-13 w-full items-center gap-3 px-4 py-2.5 text-left disabled:opacity-60 ${press}`,
  /** A row that only shows a value and does not open anything (UX-205). */
  info: 'flex min-h-12 items-center gap-3 px-4 py-2.5',
  label: 'min-w-0 text-base text-ink',
  value: 'flex-1 text-right text-base break-words text-ink-soft',
  /** A value that is missing ("Completar"). */
  missing: 'flex-1 text-right text-base font-semibold break-words text-warning',
  chevron: 'shrink-0 text-line-strong',
} as const

/** The note under a group (UX-173): one sentence, only to avoid a mistake. */
export const groupNote = 'px-4 text-xs text-pretty text-ink-soft'

/** The link back to the previous screen, with a ChevronLeft before its text. */
export const backLink =
  'flex min-h-11 items-center gap-1 self-start font-medium text-accent'

/**
 * A button that folds and unfolds something ("Más
 * opciones", a day of the history), with a DisclosureIcon before its text.
 */
export const disclosure =
  'flex min-h-11 items-center gap-2 font-medium text-accent'

/**
 * Text and number fields: while typing, the border turns accent and a 2 px
 * accent outline goes 2 px outside it (UX-13); with an error, a danger
 * border.
 */
export const field =
  'min-h-12 w-full rounded-control border border-line-strong bg-surface px-3 text-base text-ink placeholder:text-ink-soft focus:border-accent focus:outline-2 focus:outline-offset-2 focus:outline-accent aria-invalid:border-2 aria-invalid:border-danger'

/**
 * A shortcut to tap (docs/ux/revision-1.md §2.10): 44 px, white with the
 * border of a field (sunken alone is 1.1:1 on paper; the border is 3:1 or
 * more in both modes), corners of 10 (UX-127); the chosen one
 * (aria-pressed), filled with accent.
 */
export const chip = `inline-flex min-h-11 min-w-11 items-center justify-center rounded-control border border-line-strong bg-surface px-4 font-display text-base font-medium text-ink tabular-nums aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-on-accent disabled:opacity-60 ${press}`

/**
 * The 28 px square of a mark of the glucose chart (revision 3, §2.10), also
 * next to "Rápida" in the sheet of only insulin (UX-107).
 */
export const markCircle =
  'flex size-7 shrink-0 items-center justify-center rounded-md border border-accent bg-surface text-accent'

/**
 * The mark of basal insulin alone (M18, #152): the same square, filled, so
 * it does not look like a rapid one; also next to "Lenta" (UX-107).
 */
export const basalCircle =
  'flex size-7 shrink-0 items-center justify-center rounded-md border border-accent bg-accent text-on-accent'

/**
 * A number with its unit in words on the same line (revision 19, UX-240):
 * the number in semibold, the word in normal letter after a space, on the
 * same baseline and never split. `hero` is the protagonist, one per
 * screen, on a background of its own (the dose of the display).
 */
export const figure = {
  hero: {
    number:
      'font-display text-4xl font-semibold whitespace-nowrap tabular-nums',
    word: 'text-base font-normal',
  },
  /**
   * At the right of a row of a list (UX-248), "8 unidades": the number of
   * the size of the text, the word smaller and in gray. The whole goes in
   * one `whitespace-nowrap` line.
   */
  row: {
    number: 'text-base font-semibold tabular-nums',
    word: 'text-sm font-normal text-ink-soft tabular-nums',
  },
} as const

/** The label above a field. */
export const fieldLabel = 'text-sm font-medium text-ink-soft'

export const card = 'rounded-card border border-line bg-surface p-4'

/** The title of a sheet, in the band of its ✕, or of a dialog (UX-242). */
export const sheetTitle = 'font-display text-xl font-semibold'

/** The title inside a card: the size of the text, in semibold (UX-242). */
export const cardTitle = 'text-base font-semibold'

/** The title of a screen. */
export const pageTitle = 'font-display text-title font-bold tracking-tight'

/**
 * Two options side by side (Gramos/Unidades, Sí/No): a sunken pill with the
 * chosen one in white. The chosen one also has a thin gray border (3.8:1 on
 * surface, UX-127): white on the pill alone does not reach the 3:1 contrast a state needs, and Gramos or
 * Unidades has to be seen at a glance.
 */
export const segmented = {
  group: 'flex gap-1 rounded-control bg-sunken p-1',
  option: `flex min-h-11 flex-1 items-center justify-center rounded-lg border border-transparent px-3 text-center text-base text-ink ${press}`,
  /**
   * The selector inside the header of Hoy (UX-79): no tray, four options
   * of 44 px; the color of the ones not chosen goes with each use.
   */
  bare: 'grid grid-cols-4 gap-1',
  bareOption: `flex min-h-11 items-center justify-center rounded-lg border-2 border-transparent px-1 text-center text-base font-medium ${press}`,
  /**
   * The chosen option of the header of Hoy, filled with the ink blue
   * (UX-131); over the red of a low, the colors go with the use.
   */
  filled:
    'aria-pressed:bg-accent aria-pressed:font-semibold aria-pressed:text-on-accent',
  /** The chosen option, in a group of buttons with aria-pressed. */
  pressed:
    'aria-pressed:border-line-strong aria-pressed:bg-surface aria-pressed:font-semibold aria-pressed:text-ink',
  /** The chosen option, in a group of labels that hold a radio. */
  checked:
    'cursor-pointer has-checked:border-line-strong has-checked:bg-surface has-checked:font-semibold has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent',
} as const
