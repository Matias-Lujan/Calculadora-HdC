import type { ReactNode } from 'react'
import { Sheet } from '../../../components/Sheet.tsx'
import { pageTitle } from '../../../components/styles.ts'

/** The title of the sheet, which names the dialog. */
export const MEAL_SHEET_TITLE_ID = 'meal-sheet-title'

/** The part of the sheet that scrolls. */
export const MEAL_SHEET_SCROLL_ID = 'meal-sheet-scroll'

/** The title of the sheet, under the band of the ✕. */
export const mealSheetTitle = `${pageTitle}`

type Props = {
  /** The ✕ (or "Cancelar"), Escape or a tap on the veil. */
  onClose: () => void
  /** A text button instead of the ✕ ("Cancelar", in "Editar"). */
  closeText?: string
  children: ReactNode
}

/**
 * The sheet of the meal over Hoy (M17, spec §6.6), and the one of "Editar"
 * over the detail (M24): the sheet of the app
 * (components/Sheet.tsx), named by the title of the meal.
 */
export function MealSheet({ onClose, closeText, children }: Props) {
  return (
    <Sheet
      labelledBy={MEAL_SHEET_TITLE_ID}
      scrollId={MEAL_SHEET_SCROLL_ID}
      onClose={onClose}
      closeText={closeText}
    >
      {children}
    </Sheet>
  )
}
