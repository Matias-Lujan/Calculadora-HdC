import type { ReactNode } from 'react'
import type { FoodKeyFigure } from '../lib/foodText.ts'
import { figure } from './styles.ts'

type Props = {
  name: string
  brand: string | null
  /** Under the name and the brand: a warning, or how much was eaten last. */
  detail?: ReactNode
  /** The carbs on the right; null, nothing. */
  carbs: FoodKeyFigure | null
}

/**
 * What a food looks like in every list, Alimentos and the search of
 * "Anotar" (UX-256): the name and the brand on the left and, on the right,
 * its carbs ("20,2 g de HC", with "cada 100 g" under it). Each list wraps it
 * in its own link or button. VoiceOver reads it as one phrase, with a pause
 * between the parts: "Banana, 20,2 g de HC cada 100 g".
 */
export function FoodRow({ name, brand, detail = null, carbs }: Props) {
  return (
    <span className="flex min-h-14 w-full items-center gap-3 py-2 text-left">
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-base break-words text-ink">{name}</span>
        {brand !== null && (
          <span className="text-sm break-words text-ink-soft">
            <Pause />
            {brand}
          </span>
        )}
        {detail !== null && (
          <span className="text-xs text-ink-soft">
            <Pause />
            {detail}
          </span>
        )}
      </span>
      {carbs !== null && (
        <span className="flex shrink-0 flex-col items-end">
          <span className="whitespace-nowrap">
            <Pause />
            <span className={figure.row.number}>{carbs.amount}</span>
            <span className={figure.row.word}> de HC</span>
          </span>
          <span className="text-xs text-ink-soft"> {carbs.rest}</span>
        </span>
      )}
    </span>
  )
}

/** Only heard: a comma between two parts of the row. */
function Pause() {
  return <span className="sr-only">, </span>
}
