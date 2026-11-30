import { X } from 'lucide-react'
import { Link } from 'react-router'
import { Notice } from '../../../components/Notice.tsx'
import { button } from '../../../components/styles.ts'
import { CORRECTION_DELETE_ERROR_MESSAGE } from '../../../lib/errors.ts'
import { savedMealDetail, savedMealTitle } from '../breakdown.ts'
import {
  deleteOfReplacedFailed,
  otherSavedText,
  savedElsewhereText,
  type SavedNotice,
} from '../savedNotice.ts'

type SavedMealNoticeProps = {
  notice: SavedNotice
  now: Date
  /** The ✕ (UX-78): the notice goes only when the person closes it. */
  onClose: () => void
}

/**
 * The notice of a meal just saved (UX-59), floating over the chart of Hoy
 * with its shadow (UX-82; where it floats is up to the page): in
 * amber if it was a correction whose corrected meal could not be deleted;
 * otherwise "Listo, guardada." and what was saved, and if it is not of
 * today, where it is in the history. Both with a ✕ in the corner, on the
 * row of their first line, so it adds no height (UX-78).
 */
export function SavedMealNotice({
  notice,
  now,
  onClose,
}: SavedMealNoticeProps) {
  const close = (
    <button
      type="button"
      aria-label="Cerrar aviso"
      className="absolute top-1.5 right-1.5 flex size-11 items-center justify-center rounded-full active:brightness-90"
      onClick={onClose}
    >
      <X aria-hidden="true" className="size-5" />
    </button>
  )
  if (
    notice.kind === 'counted' &&
    deleteOfReplacedFailed(notice) &&
    notice.replaced !== null
  ) {
    return (
      <div className="relative rounded-card text-warning shadow-level-2 ring-1 ring-warning-line/25">
        <Notice tone="warning">
          <p role="status" className="pr-8">
            {CORRECTION_DELETE_ERROR_MESSAGE}
          </p>
          <Link
            to={`/history/${notice.replaced}`}
            className={`${button.text} self-start`}
          >
            Ir a la comida anterior
          </Link>
        </Notice>
        {close}
      </div>
    )
  }
  const elsewhere = savedElsewhereText(notice, now)
  const seeLink = elsewhere !== null && (
    <Link
      to={`/history/${notice.id}`}
      aria-label="Ver en el historial"
      className={`${button.text} self-start`}
    >
      Ver
    </Link>
  )
  // Insulin alone or a meal not counted (M17): one short line.
  if (notice.kind !== 'counted') {
    return (
      <div className="relative rounded-card text-success shadow-level-2 ring-1 ring-success/25">
        <Notice tone="success">
          <div role="status" className="flex flex-col gap-0.5">
            <p className="pr-8 font-semibold tabular-nums">
              {otherSavedText(notice)}
            </p>
            {elsewhere !== null && <p>{elsewhere}</p>}
          </div>
          {seeLink}
        </Notice>
        {close}
      </div>
    )
  }
  const detail = savedMealDetail(notice.totalCarbsG, notice.appliedDoseUnits)
  return (
    <div className="relative rounded-card text-success shadow-level-2 ring-1 ring-success/25">
      <Notice tone="success">
        <div role="status" className="flex flex-col gap-0.5">
          <p className="pr-8 font-semibold">
            {savedMealTitle(notice.replaced !== null)}
          </p>
          {/* One line (verification of UX-82, so it covers less of the
              chart): the dose first, it is what was applied, then the
              carbs; with a big letter, the carbs go to a line of their own. */}
          <p className="flex flex-wrap gap-x-1.5 text-sm">
            <span>
              Te aplicaste{' '}
              <strong className="font-display font-bold whitespace-nowrap tabular-nums">
                {detail.applied}
              </strong>
            </span>
            <span className="font-display whitespace-nowrap tabular-nums">
              <span aria-hidden="true">· </span>
              {detail.carbs}
            </span>
          </p>
          {elsewhere !== null && <p>{elsewhere}</p>}
        </div>
        {elsewhere !== null && (
          <Link
            to={`/history/${notice.id}`}
            aria-label="Ver la comida en el historial"
            className={`${button.text} self-start`}
          >
            Ver
          </Link>
        )}
      </Notice>
      {close}
    </div>
  )
}
