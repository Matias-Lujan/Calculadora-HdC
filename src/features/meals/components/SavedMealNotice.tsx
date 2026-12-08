import { X } from 'lucide-react'
import { Link } from 'react-router'
import { Notice } from '../../../components/Notice.tsx'
import { button } from '../../../components/styles.ts'
import { CORRECTION_DELETE_ERROR_MESSAGE } from '../../../lib/errors.ts'
import { useSettings } from '../../../lib/settings.ts'
import {
  entryDeleteOfReplacedFailed,
  entryNoticePartText,
  entrySavedTitle,
  savedElsewhereText,
  type EntrySavedNotice,
} from '../savedNotice.ts'

type SavedMealNoticeProps = {
  notice: EntrySavedNotice
  now: Date
  /** The ✕ (UX-78): the notice goes only when the person closes it. */
  onClose: () => void
}

/**
 * The notice of what was just saved (UX-59, M18), floating over the chart
 * of Hoy with its shadow (UX-82; where it floats is up to the page): in
 * amber if it was a correction whose corrected record could not be
 * deleted; otherwise "Guardado" (or "Corregido") and each part saved, in
 * order, and if it is not of today, where it is in the history. Both with a
 * ✕ in the corner, on the row of their first line, so it adds no height
 * (UX-78).
 */
export function SavedMealNotice({
  notice,
  now,
  onClose,
}: SavedMealNoticeProps) {
  const settings = useSettings()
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
  if (entryDeleteOfReplacedFailed(notice) && notice.replaced !== null) {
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
            {notice.parts[0]?.kind === 'insulin'
              ? 'Ir a la insulina anterior'
              : 'Ir a la comida anterior'}
          </Link>
        </Notice>
        {close}
      </div>
    )
  }
  const elsewhere = savedElsewhereText(notice, now)
  // The brand of each insulin, if chosen (#193).
  const names = settings.data
  const [firstId] = notice.ids
  return (
    <div className="relative rounded-card text-success shadow-level-2 ring-1 ring-success/25">
      <Notice tone="success">
        <div role="status" className="flex flex-col gap-0.5">
          <p className="pr-8 font-semibold">{entrySavedTitle(notice)}</p>
          {/* Each part on one line of its own if they do not fit together
              (verification of UX-82, so it covers less of the chart). */}
          <p className="flex flex-wrap gap-x-1.5 text-sm">
            {notice.parts.map((part, index) => {
              const { before, strong, after } = entryNoticePartText(part, names)
              return (
                <span
                  key={index}
                  className="font-display whitespace-nowrap tabular-nums"
                >
                  {index > 0 && <span aria-hidden="true">· </span>}
                  {before}
                  {strong !== '' && (
                    <strong className="font-bold">{strong}</strong>
                  )}
                  {after}
                </span>
              )
            })}
          </p>
          {elsewhere !== null && <p>{elsewhere}</p>}
        </div>
        {elsewhere !== null && firstId !== undefined && (
          <Link
            to={`/history/${firstId}`}
            aria-label="Ver en el historial"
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
