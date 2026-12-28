import { useState } from 'react'
import { useNavigate } from 'react-router'
import { ConfirmSheet } from '../../../components/ConfirmSheet.tsx'
import { group, groupRowDanger } from '../../../components/styles.ts'
import { ARCHIVE_ERROR_MESSAGE } from '../../../lib/errors.ts'
import type { Food } from '../../../lib/foods.ts'
import { isFromTable } from '../../../lib/foodText.ts'
import { useArchiveFood } from '../queries.ts'

type Props = {
  food: Food
}

// "Archivar alimento" in the food detail (spec §6.5, §14 #40),
// confirmed in ConfirmSheet (UX-241); there is no way to unarchive,
// but a food of the tables can be found again with the search (UX-257).
export function ArchiveFoodSection({ food }: Props) {
  const archive = useArchiveFood()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)

  // mutateAsync instead of mutate's onSuccess: the hook's onSuccess loads the
  // archived row into the detail cache, which unmounts this section, and
  // mutate's per-call callbacks don't run once the component is unmounted.
  // The navigate from the data router keeps working after unmount.
  function handleConfirm() {
    void archive.mutateAsync(food.id).then(
      () => navigate('/foods', { replace: true }),
      () => {}, // the error is shown from archive.isError
    )
  }

  function handleCancel() {
    setConfirming(false)
    archive.reset()
  }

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
          Archivar alimento
        </button>
      </div>
      {confirming && (
        <ConfirmSheet
          title={`¿Archivar ${food.name}?`}
          message={
            isFromTable(food)
              ? 'Deja de aparecer en la lista de Alimentos. Lo podés volver a encontrar con el buscador. Las comidas ya registradas no cambian.'
              : 'Deja de aparecer en “Alimentos” y no vas a poder volver a usarlo. Las comidas ya registradas no cambian.'
          }
          actionText="Archivar alimento"
          pendingText="Archivando…"
          error={archive.isError ? ARCHIVE_ERROR_MESSAGE : undefined}
          pending={archive.isPending}
          onConfirm={handleConfirm}
          onKeep={handleCancel}
        />
      )}
    </>
  )
}
