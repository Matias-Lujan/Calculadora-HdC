import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { useFoods } from '../../../lib/foods.ts'
import { sheetCloseDelta } from '../../../lib/mealSheetHistory.ts'
import { useSettings } from '../../../lib/settings.ts'
import {
  EDIT_CANCEL_TEXT,
  EDIT_TITLE,
  EditEntryForm,
} from '../components/EditEntryForm.tsx'
import {
  MEAL_SHEET_TITLE_ID,
  MealSheet,
  mealSheetTitle,
} from '../components/MealSheet.tsx'
import { LoadingOrFailed } from '../components/mealForm/LoadingOrFailed.tsx'
import { detailBackFromState } from '../history.ts'
import { editableEntry } from '../mealCopy.ts'
import { useEntry, useRecentMeals, useReferenceFoods } from '../queries.ts'
import { MealDetailPage } from './MealDetailPage.tsx'

/** Whether the detail opened the sheet now (its "Editar"), not a reload. */
function isEditStart(state: unknown): boolean {
  return (
    typeof state === 'object' &&
    state !== null &&
    'editStart' in state &&
    state.editStart === true
  )
}

/**
 * `/history/:mealId/edit`: the detail with the sheet "Editar" over it (M24,
 * UX-182, spec §6.6). The detail is behind the veil, inert.
 */
export function EditEntryPage() {
  const { mealId = '' } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  // Opened from the detail now, the sheet starts from the saved entry and
  // closes going back to it. The mark is used once: the navigation state
  // keeps only the way back of the detail, so a reload takes the draft.
  const [opened] = useState(() => ({
    editStart: isEditStart(location.state),
    back: detailBackFromState(location.state),
    path: location.pathname,
  }))
  useEffect(() => {
    if (!opened.editStart) return
    void navigate(opened.path, {
      replace: true,
      state: opened.back,
      preventScrollReset: true,
    })
  }, [opened, navigate])
  // A second tap while going back would go back two entries.
  const wentBack = useRef(false)

  // Back to the entry of the detail that opened the sheet, as "atrás"
  // would, across the entries added since (the search, the screens of a
  // food); without it (a reload), the detail replaces the sheet. After a
  // save, that detail gives its place to the one of the new entry
  // (editReturn).
  function leave() {
    if (wentBack.current) return
    wentBack.current = true
    const delta = sheetCloseDelta()
    if (delta !== null) void navigate(delta)
    else
      void navigate(`/history/${mealId}`, {
        replace: true,
        state: opened.back,
      })
  }

  return (
    <>
      <div inert>
        <MealDetailPage behindSheet />
      </div>
      <EditContent
        mealId={mealId}
        editStart={opened.editStart}
        onLeave={leave}
      />
    </>
  )
}

type ContentProps = {
  mealId: string
  editStart: boolean
  onLeave: () => void
}

/** The sheet, with the loading and the error of what it needs. */
function EditContent({ mealId, editStart, onLeave }: ContentProps) {
  const entry = useEntry(mealId)
  const foods = useFoods()
  const referenceFoods = useReferenceFoods()
  const settings = useSettings()
  // Only for the recent foods of the search, as in "Anotar".
  const recentMeals = useRecentMeals()

  if (
    entry.data !== undefined &&
    foods.data !== undefined &&
    referenceFoods.data !== undefined &&
    settings.data !== undefined
  ) {
    const editable =
      entry.data === null ? null : editableEntry(entry.data.records)
    if (editable === null) {
      return (
        <MealSheet onClose={onLeave} closeText={EDIT_CANCEL_TEXT}>
          <h1 id={MEAL_SHEET_TITLE_ID} className={mealSheetTitle}>
            {EDIT_TITLE}
          </h1>
          <p>No encontramos esta comida.</p>
        </MealSheet>
      )
    }
    return (
      <EditEntryForm
        mealId={mealId}
        editable={editable}
        editStart={editStart}
        foods={foods.data}
        referenceFoods={referenceFoods.data}
        settings={settings.data}
        recentMeals={recentMeals.data}
        onLeave={onLeave}
      />
    )
  }

  return (
    <MealSheet onClose={onLeave} closeText={EDIT_CANCEL_TEXT}>
      <LoadingOrFailed
        title={EDIT_TITLE}
        queries={[entry, foods, referenceFoods, settings]}
        // The time under the title and the search field.
        shapes={['h-5 w-1/2', 'h-12']}
      />
    </MealSheet>
  )
}
