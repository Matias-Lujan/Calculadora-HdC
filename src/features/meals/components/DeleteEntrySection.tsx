import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ConfirmSheet } from '../../../components/ConfirmSheet.tsx'
import { group, groupRowDanger } from '../../../components/styles.ts'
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
// everything noted at that time, in a single request, confirmed in
// ConfirmSheet (UX-241). There is no way to recover it. No lock against a
// double tap on the action: deleting again only overwrites the date.
export function DeleteEntrySection({ records }: Props) {
  const del = useDeleteEntry()
  const navigate = useNavigate()
  const back = detailBackFromState(useLocation().state)
  const cachedDayMeals = useCachedDayMeals()
  const [confirming, setConfirming] = useState(false)
  // "Hoy" and "Ayer" are relative to when the detail was opened.
  const [now] = useState(() => new Date())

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

  const { question, detail } = entryDeleteQuestion(records, now)
  return (
    <>
      <div className={group}>
        <button
          type="button"
          className={groupRowDanger}
          onClick={(event) => {
            // A tap does not focus a button on the iPhone: with it,
            // "Cancelar" gives the focus back here.
            event.currentTarget.focus()
            setConfirming(true)
          }}
        >
          Borrar
        </button>
      </div>
      {confirming && (
        <ConfirmSheet
          title={question}
          message={detail}
          actionText="Borrar"
          pendingText="Borrando…"
          error={del.isError ? DELETE_ERROR_MESSAGE : undefined}
          pending={del.isPending}
          onConfirm={handleConfirm}
          onKeep={handleCancel}
        />
      )}
    </>
  )
}
