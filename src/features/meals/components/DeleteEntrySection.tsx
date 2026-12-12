import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { FieldMessage } from '../../../components/FieldMessage.tsx'
import { button } from '../../../components/styles.ts'
import { DELETE_ERROR_MESSAGE } from '../../../lib/errors.ts'
import {
  afterDeleteTarget,
  detailBackFromState,
  entryDeleteQuestion,
} from '../history.ts'
import { useCachedDayMeals, useDeleteEntry } from '../queries.ts'
import type { SavedMeal } from '../types.ts'

type Props = {
  /** Every record noted at that time (UX-188); never empty. */
  records: readonly SavedMeal[]
}

// "Borrar" in the detail (spec §6.7, §14 #47, UX-188): a soft delete of
// everything noted at that time, in a single request, asked for in an
// inline box (like ArchiveFoodSection). There is no way to recover it. No
// lock against a double tap: deleting again only overwrites the date.
export function DeleteEntrySection({ records }: Props) {
  const del = useDeleteEntry()
  const navigate = useNavigate()
  const back = detailBackFromState(useLocation().state)
  const cachedDayMeals = useCachedDayMeals()
  const [confirming, setConfirming] = useState(false)
  // "Hoy" and "Ayer" are relative to when the detail was opened.
  const [now] = useState(() => new Date())

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className={`${button.dangerText} self-start`}
      >
        <Trash2 aria-hidden="true" />
        Borrar
      </button>
    )
  }

  // mutateAsync instead of mutate's onSuccess, like ArchiveFoodSection: the
  // navigation does not depend on the section still being mounted (mutate's
  // per-call callbacks don't run once the component is unmounted, for
  // example if the detail is read again meanwhile and the record is gone).
  // The navigate from the data router keeps working after unmount.
  // Where to go is decided once it is deleted (UX-196): back to the day it
  // was opened from, which no longer shows it (useDeleteEntry), or to the
  // list if it was the only thing of the day; back to Hoy from its chart.
  function handleConfirm() {
    const ids = records.map((record) => record.id)
    void del.mutateAsync(ids).then(
      () => {
        const dayMeals =
          back?.back === 'day' ? cachedDayMeals(back.fromDay) : undefined
        const target = afterDeleteTarget(back, dayMeals, ids)
        return 'delta' in target
          ? navigate(target.delta)
          : navigate(target.replace, { replace: true })
      },
      () => {}, // the error is shown from del.isError
    )
  }

  function handleCancel() {
    setConfirming(false)
    del.reset()
  }

  return (
    <div className="flex flex-col gap-3 rounded-card border border-danger bg-danger-soft p-4">
      <p>{entryDeleteQuestion(records, now)}</p>
      {del.isError && (
        <div role="alert">
          <FieldMessage>{DELETE_ERROR_MESSAGE}</FieldMessage>
        </div>
      )}
      {/* One under the other, full width (UX-70). */}
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={handleConfirm}
          disabled={del.isPending}
          className={`${button.danger} w-full`}
        >
          <Trash2 aria-hidden="true" />
          {del.isPending ? 'Borrando…' : 'Borrar'}
        </button>
        {/* Disabled while deleting: the request is already sent and can't be
            undone, so "No borrar" would only hide it before the navigation. */}
        <button
          type="button"
          onClick={handleCancel}
          disabled={del.isPending}
          className={`${button.secondary} w-full`}
        >
          No borrar
        </button>
      </div>
    </div>
  )
}
