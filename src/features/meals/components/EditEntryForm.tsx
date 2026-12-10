import { useEffect, useRef, useState } from 'react'
import { useBlocker, useLocation, useNavigate } from 'react-router'
import type { Food } from '../../../lib/foods.ts'
import {
  clearEditDraft,
  readEditDraft,
  writeEditDraft,
} from '../../../lib/mealDraftStorage.ts'
import { foodToAddToMeal } from '../../../lib/mealHandoff.ts'
import type { Settings } from '../../../lib/settings.ts'
import { formatMealDateTime } from '../eatenAt.ts'
import { setEditReturn } from '../editReturn.ts'
import { editForm, type EditableEntry } from '../mealCopy.ts'
import { useSaveEdit } from '../queries.ts'
import {
  editUnchanged,
  parseStoredEditDraft,
  type StoredEditDraft,
  withAddedFood,
} from '../storedDraft.ts'
import type { EntryToSave, RecentMeal, ReferenceFood } from '../types.ts'
import { DiscardChangesSheet } from './DiscardChangesSheet.tsx'
import { MEAL_SHEET_TITLE_ID, MealSheet, mealSheetTitle } from './MealSheet.tsx'
import { EntryFields } from './mealForm/EntryFields.tsx'
import { useEntryFields } from './mealForm/useEntryFields.ts'

/** The title of the sheet (UX-182). */
export const EDIT_TITLE = 'Editar'

/** The text that closes the sheet without saving (UX-182). */
export const EDIT_CANCEL_TEXT = 'Cancelar'

type Props = {
  /** The record the detail was opened with ("/history/:mealId/edit"). */
  mealId: string
  /** The saved entry being edited. */
  editable: EditableEntry
  /** Opened from the detail now: starts from the saved entry, not the draft. */
  editStart: boolean
  foods: Food[]
  referenceFoods: ReferenceFood[]
  settings: Settings
  recentMeals: RecentMeal[] | undefined
  /** Leaves the sheet, back to the detail it was opened from. */
  onLeave: () => void
}

/**
 * The sheet "Editar" (M24, UX-182, UX-183, spec §6.6): the meal and its
 * insulin noted at the same time, in the same fields as "Anotar", with a
 * draft of its own (what is being entered in "Anotar" is not touched).
 * "Guardar" saves the edit as a new entry at the same instant, replacing
 * the records it edits; with nothing changed, it only closes. Leaving with
 * changes ("Cancelar", the veil, Escape, the gesture back or a link) asks
 * first; while it saves, it does not leave.
 */
export function EditEntryForm({
  mealId,
  editable,
  editStart,
  foods,
  referenceFoods,
  settings,
  recentMeals,
  onLeave,
}: Props) {
  const navigate = useNavigate()
  const location = useLocation()
  // The saved entry as the sheet loads it: what "sin cambios" compares
  // with, and the foods that could not be brought.
  const [start] = useState(() => editForm(editable, foods))
  // After a reload, or back from the photo or the manual form, the draft
  // of this same edit; opened from the detail, always the saved entry
  // (spec §6.6). The food the photo (or the manual form) sent back, if
  // any, is added at the end, as in "Anotar".
  const [initial] = useState(() => {
    const draft = editStart ? null : parseStoredEditDraft(readEditDraft())
    const from = draft !== null && draft.mealId === mealId ? draft : start
    return withAddedFood(
      {
        items: from.items,
        clientKey: from.clientKey,
        uncounted: from.uncounted,
        rapidText: from.rapidText,
        basalText: from.basalText,
      },
      foodToAddToMeal(location.state),
    )
  })
  // A food sent back that could not be added (it still needs how much it
  // yields), until the next change.
  const [notUsableFood, setNotUsableFood] = useState(initial.notUsableFood)
  // The food sent back is used once: the navigation state that carried it
  // is removed, without a new entry, and its quantity gets the focus (as
  // in "Anotar").
  const [addedFood] = useState(() => foodToAddToMeal(location.state) !== null)
  const [path] = useState(location.pathname)
  useEffect(() => {
    if (!addedFood) return
    void navigate(path, {
      replace: true,
      state: null,
      preventScrollReset: true,
    })
    if (initial.focusKey !== null) {
      document.getElementById(`meal-item-${initial.focusKey}-quantity`)?.focus()
    }
  }, [addedFood, path, initial.focusKey, navigate])
  const [now] = useState(() => new Date())
  const saveEdit = useSaveEdit()
  // A save is in progress (as in "Anotar": isPending arrives a render late).
  const savingRef = useRef(false)
  // Leaving on purpose (saved, discarded, or nothing changed): the blocker
  // lets it go.
  const leavingRef = useRef(false)
  // The action sheet opened with "Cancelar", the veil or Escape, and what
  // had the focus then.
  const [discardOpen, setDiscardOpen] = useState(false)
  const focusBackRef = useRef<Element | null>(null)

  const fields = useEntryFields({
    initial,
    settings,
    loaded: start.loaded,
    isSaving: () => savingRef.current,
    onChange: () => setNotUsableFood(null),
  })
  const { items, clientKey, uncounted, rapidText, basalText } = fields
  const unchanged = editUnchanged(start, {
    items,
    uncounted,
    rapidText,
    basalText,
  })
  const saving = saveEdit.isPending

  // Every change is kept while the app is open, with the record it edits,
  // so a reload comes back to it. Without changes there is nothing to keep
  // (back from the photo or the manual form, the saved entry is loaded
  // again), so leaving by the gesture back or a link leaves no draft.
  // Leaving clears it.
  useEffect(() => {
    if (unchanged) {
      clearEditDraft()
      return
    }
    const draft: StoredEditDraft = {
      mealId,
      clientKey,
      items,
      uncounted,
      rapidText,
      basalText,
    }
    writeEditDraft(draft)
  }, [unchanged, mealId, clientKey, items, uncounted, rapidText, basalText])

  // The gesture back and the links: with changes, the action sheet first;
  // while it saves, nothing. The search (same path) and the screens of a
  // food (the photo, the manual one) keep the sheet and its draft.
  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (leavingRef.current) return false
    if (nextLocation.pathname === currentLocation.pathname) return false
    if (savingRef.current) return true
    if (nextLocation.pathname.startsWith('/foods/')) return false
    return !unchanged
  })
  const blocked = blocker.state === 'blocked'
  useEffect(() => {
    if (blocker.state === 'blocked' && saving) blocker.reset()
  }, [blocker, saving])
  const discardShown = discardOpen || (blocked && !saving)

  function leave() {
    leavingRef.current = true
    clearEditDraft()
    onLeave()
  }

  // "Cancelar", the veil or Escape.
  function requestClose() {
    if (savingRef.current) return
    if (unchanged) {
      leave()
      return
    }
    focusBackRef.current = document.activeElement
    setDiscardOpen(true)
  }

  function discard() {
    leavingRef.current = true
    clearEditDraft()
    setDiscardOpen(false)
    if (blocker.state === 'blocked') blocker.proceed()
    else onLeave()
  }

  function keepEditing() {
    if (blocker.state === 'blocked') blocker.reset()
    setDiscardOpen(false)
    const back = focusBackRef.current
    focusBackRef.current = null
    if (back instanceof HTMLElement && back.isConnected) back.focus()
  }

  function save(entry: EntryToSave) {
    if (savingRef.current) return
    savingRef.current = true
    saveEdit.mutate(entry, {
      // Back to the detail, which gives its place to the one of the new
      // entry (and warns if the replaced records are still there).
      onSuccess: (result) => {
        leavingRef.current = true
        const id = result.ids[0]
        if (id === undefined) {
          void navigate('/history', { replace: true })
          return
        }
        setEditReturn({
          from: mealId,
          to: id,
          deleteFailed: result.replacedDeleted === false,
        })
        onLeave()
      },
      onSettled: () => {
        savingRef.current = false
      },
    })
  }

  function handleSave() {
    if (savingRef.current) return
    // Nothing changed and everything was brought: nothing to save.
    if (unchanged && start.skipped.length === 0) {
      leave()
      return
    }
    fields.submit({ eatenAt: editable.eatenAt, replaces: editable.ids }, save)
  }

  return (
    <>
      <div inert={discardShown}>
        <MealSheet onClose={requestClose} closeText={EDIT_CANCEL_TEXT}>
          <div className="flex flex-col">
            <h1 id={MEAL_SHEET_TITLE_ID} className={mealSheetTitle}>
              {EDIT_TITLE}
            </h1>
            <p className="text-[15px] text-ink-soft tabular-nums">
              {formatMealDateTime(editable.eatenAt, now)}
            </p>
          </div>
          <EntryFields
            fields={fields}
            foods={foods}
            referenceFoods={referenceFoods}
            recentMeals={recentMeals}
            saving={saving}
            saveFailed={saveEdit.isError}
            notUsableFood={notUsableFood}
            skipped={start.skipped}
            showLastBasal={false}
            returnTo={path}
            onSave={handleSave}
          />
        </MealSheet>
      </div>
      {discardShown && (
        <DiscardChangesSheet onDiscard={discard} onKeep={keepEditing} />
      )}
    </>
  )
}
