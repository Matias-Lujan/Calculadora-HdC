import type { ReactNode } from 'react'
import { Sheet } from '../../../components/Sheet.tsx'

/** The title of the sheet, which names the dialog. */
export const MEAL_SHEET_TITLE_ID = 'meal-sheet-title'

/** The part of the sheet that scrolls. */
export const MEAL_SHEET_SCROLL_ID = 'meal-sheet-scroll'

type Props = {
  /** "Anotar" or "Editar", in the band of the ✕. */
  title: string
  /**
   * The time of the entry of "Editar", under the title ("Hoy, 13:05");
   * without it ("Anotar", or the entry is loading), no line.
   */
  time?: string
  /** The ✕ (or "Cancelar"), Escape or a tap on the veil. */
  onClose: () => void
  /** A text button instead of the ✕ ("Cancelar", in "Editar"). */
  closeText?: string
  children: ReactNode
}

/**
 * The sheet of the meal over Hoy (M17, spec §6.6), and the one of "Editar"
 * over the detail (M24): the tall sheet of the app (components/Sheet.tsx,
 * M14), with the title in the band of the ✕ (and, in "Editar", the time
 * under it), still while the rest scrolls.
 */
export function MealSheet({
  title,
  time,
  onClose,
  closeText,
  children,
}: Props) {
  return (
    <Sheet
      tall
      labelledBy={MEAL_SHEET_TITLE_ID}
      title={title}
      header={
        time === undefined ? undefined : (
          <p className="text-sm text-ink-soft tabular-nums">{time}</p>
        )
      }
      scrollId={MEAL_SHEET_SCROLL_ID}
      onClose={onClose}
      closeText={closeText}
    >
      {children}
    </Sheet>
  )
}
