import { X } from 'lucide-react'
import { Link } from 'react-router'
import { Notice } from '../../../components/Notice.tsx'
import { button } from '../../../components/styles.ts'
import { useSettings } from '../../../lib/settings.ts'
import {
  entryNoticePartText,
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
 * of Hoy with its shadow (UX-82; where it floats is up to the page):
 * "Guardado" and each part saved, in order, and if it is not of today,
 * where it is in the history. With a ✕ in the corner, on the row of its
 * first line, so it adds no height (UX-78).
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
  const elsewhere = savedElsewhereText(notice, now)
  // The brand of each insulin, if chosen (#193).
  const names = settings.data
  const [firstId] = notice.ids
  return (
    <div className="relative rounded-card text-success shadow-level-2 ring-1 ring-success/25">
      <Notice tone="success">
        <div role="status" className="flex flex-col gap-0.5">
          <p className="pr-8 font-semibold">Guardado</p>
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
