import { Check } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { button } from '../../../components/styles.ts'
import { savedNoticeText, type EntrySavedNotice } from '../savedNotice.ts'

/** How long the notice stays: a meal of today, and one that carries "Ver". */
const TODAY_MS = 2500
const OTHER_DAY_MS = 5000
/** The fade out; with "Reducir movimiento" it goes at once, then waits it. */
const FADE_MS = 200

type SavedMealNoticeProps = {
  notice: EntrySavedNotice
  now: Date
  /** A tap on the notice: it goes at once. */
  onClose: () => void
  /** Its time ran out and it faded: it goes without moving the focus. */
  onExpire: () => void
}

/**
 * The notice of what was just saved (UX-59, M18, #214): a small pill in one
 * line, "✓ Guardado", or "✓ Guardado el lunes 09/11" with "Ver" when the
 * meal is not of today. It goes by itself (2.5 s, or 5 s with "Ver") with
 * a short fade; a tap anywhere but "Ver" closes it at once. Where it
 * floats is up to the page.
 */
export function SavedMealNotice({
  notice,
  now,
  onClose,
  onExpire,
}: SavedMealNoticeProps) {
  // Read once: the text and its time do not change while it is there.
  const [{ text, otherDay }] = useState(() => savedNoticeText(notice, now))
  const [leaving, setLeaving] = useState(false)
  useEffect(() => {
    const timer = setTimeout(
      () => setLeaving(true),
      otherDay ? OTHER_DAY_MS : TODAY_MS,
    )
    return () => clearTimeout(timer)
  }, [otherDay])
  useEffect(() => {
    if (!leaving) return
    const timer = setTimeout(onExpire, FADE_MS)
    return () => clearTimeout(timer)
  }, [leaving, onExpire])

  const [firstId] = notice.ids
  return (
    <div
      role="status"
      className={`flex min-h-11 items-center rounded-full bg-success-soft text-success shadow-level-2 ring-1 ring-success/25 motion-safe:transition-opacity motion-safe:duration-200 ${leaving ? 'pointer-events-none opacity-0' : 'pointer-events-auto'}`}
    >
      <button
        type="button"
        className="flex min-h-11 items-center gap-2 rounded-full pr-4 pl-3 font-semibold active:brightness-90"
        onClick={onClose}
      >
        <Check aria-hidden="true" className="size-5 shrink-0" />
        {text}
      </button>
      {otherDay && firstId !== undefined && (
        <Link
          to={`/history/${firstId}`}
          aria-label="Ver en el historial"
          className={`${button.text} -ml-1 pr-4`}
        >
          Ver
        </Link>
      )}
    </div>
  )
}
