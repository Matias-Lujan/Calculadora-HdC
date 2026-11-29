import { Link } from 'react-router'
import { Notice } from '../../../components/Notice.tsx'
import { button } from '../../../components/styles.ts'
import { CORRECTION_DELETE_ERROR_MESSAGE } from '../../../lib/errors.ts'
import { savedMealDetail, savedMealTitle } from '../breakdown.ts'
import {
  deleteOfReplacedFailed,
  savedElsewhereText,
  type SavedNotice,
} from '../savedNotice.ts'

type SavedMealNoticeProps = { notice: SavedNotice; now: Date }

/**
 * The notice of a meal just saved (UX-59), under the date: in
 * amber if it was a correction whose corrected meal could not be deleted;
 * otherwise "Listo, guardada." and what was saved, and if it is not of
 * today, where it is in the history.
 */
export function SavedMealNotice({ notice, now }: SavedMealNoticeProps) {
  if (deleteOfReplacedFailed(notice) && notice.replaced !== null) {
    return (
      <Notice tone="warning">
        <p role="status">{CORRECTION_DELETE_ERROR_MESSAGE}</p>
        <Link
          to={`/history/${notice.replaced}`}
          className={`${button.text} self-start`}
        >
          Ir a la comida anterior
        </Link>
      </Notice>
    )
  }
  const detail = savedMealDetail(notice.totalCarbsG, notice.appliedDoseUnits)
  const elsewhere = savedElsewhereText(notice, now)
  return (
    <Notice tone="success">
      <div role="status" className="flex flex-col gap-0.5">
        <p className="font-semibold">
          {savedMealTitle(notice.replaced !== null)}
        </p>
        {/* One line each (UX-59): the dose first, it is what was applied. */}
        <p className="text-sm">
          Te aplicaste{' '}
          <strong className="font-display font-bold whitespace-nowrap tabular-nums">
            {detail.applied}
          </strong>
        </p>
        <p className="font-display text-sm whitespace-nowrap tabular-nums">
          {detail.carbs}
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
  )
}
