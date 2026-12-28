import { useEffect, useRef, type MouseEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { isPlainLeftClick } from '../../lib/linkClick.ts'
import { closeDelta, currentIndex } from '../../lib/mealSheetHistory.ts'

// "‹ Alimentos" of the detail of a food goes back to the search it was
// opened from (spec §6.5, UX-257): the entry of Alimentos in the browser
// history, which has the text in its URL and its scroll (ScrollRestoration),
// as the gesture back does. Its position is remembered here, so nothing has
// to be passed along the screens in between ("Editar", the redirect of a
// food of the tables to its copy). Without it (after a reload), the link
// opens /foods.

let foodsIndex: number | null = null

/** Alimentos is shown: its entry is the one to go back to. */
export function rememberFoodsEntry(): void {
  foodsIndex = currentIndex()
}

/**
 * The detail of a food is shown. Reached going back from Alimentos (opened
 * later, with its tab), that entry is ahead: it is not the one to go back
 * to, and another screen may take its place.
 */
export function forgetFoodsEntryAhead(): void {
  if (foodsEntryDelta() === null) foodsIndex = null
}

/** How many entries to go back to reach Alimentos, or null if not known. */
export function foodsEntryDelta(): number | null {
  return closeDelta(foodsIndex, currentIndex())
}

/** The onClick of the link "‹ Alimentos" of the detail of a food. */
export function useBackToFoods(): (event: MouseEvent) => void {
  const { key } = useLocation()
  const navigate = useNavigate()
  useEffect(forgetFoodsEntryAhead, [key])
  // Going back takes a moment to be drawn: a second tap would go back twice.
  const wentBack = useRef(false)

  return (event) => {
    if (!isPlainLeftClick(event)) return
    if (wentBack.current) {
      event.preventDefault()
      return
    }
    const delta = foodsEntryDelta()
    if (delta === null) return
    event.preventDefault()
    wentBack.current = true
    void navigate(delta)
  }
}
