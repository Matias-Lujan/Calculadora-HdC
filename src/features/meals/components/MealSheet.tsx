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
   * The time of the meal, under the title ("Hoy, 13:05"); without it (the
   * entry of "Editar" is loading), no line.
   */
  time?: string
  /**
   * To the right of the time: the glucose of the sensor, only in "Anotar"
   * (UX-237). It goes down to its own line when it does not fit.
   */
  glucose?: ReactNode
  /** The ✕ (or "Cancelar"), Escape or a tap on the veil. */
  onClose: () => void
  /** A text button instead of the ✕ ("Cancelar", in "Editar"). */
  closeText?: string
  children: ReactNode
}

/**
 * The sheet of the meal over Hoy (M17, spec §6.6), and the one of "Editar"
 * over the detail (M24): the tall sheet of the app (components/Sheet.tsx,
 * M14), with the title in the band of the ✕ and the time under it, still
 * while the rest scrolls.
 */
export function MealSheet({
  title,
  time,
  glucose,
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
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <p className="text-sm text-ink-soft tabular-nums">{time}</p>
            {glucose}
          </div>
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
