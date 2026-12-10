import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import type { Food } from '../../../lib/foods.ts'
import {
  clearMealDraft,
  readMealDraft,
  writeMealDraft,
} from '../../../lib/mealDraftStorage.ts'
import { MEAL_PATH, foodToAddToMeal } from '../../../lib/mealHandoff.ts'
import type { Settings } from '../../../lib/settings.ts'
import { formatMealDateTime } from '../eatenAt.ts'
import type { EntryInput, EntryTarget } from '../mealDraft.ts'
import { useOtherMealSave, useSaveEntry } from '../queries.ts'
import {
  entrySavedNoticeOf,
  entrySavedNoticeState,
  type EntrySavedNotice,
} from '../savedNotice.ts'
import {
  initialEntryForm,
  parseStoredEntryDraft,
  type StoredEntryDraft,
} from '../storedDraft.ts'
import type { EntryToSave, RecentMeal, ReferenceFood } from '../types.ts'
import { useNow } from '../useNow.ts'
import { MEAL_SHEET_TITLE_ID, mealSheetTitle } from './MealSheet.tsx'
import { EntryFields } from './mealForm/EntryFields.tsx'
import { useEntryFields } from './mealForm/useEntryFields.ts'

type Props = {
  foods: Food[]
  /** The reference table (spec §5.2), picked directly (spec §6.2). */
  referenceFoods: ReferenceFood[]
  settings: Settings
  /**
   * The last meals, for the recent foods of the search; undefined while
   * they load (or if they could not be read): then they are not shown.
   */
  recentMeals: RecentMeal[] | undefined
}

/** The title of the sheet (M18, UX-125). */
export const MEAL_TITLE = 'Anotar'

/**
 * Where a new entry is saved: at the moment of the tap, replacing nothing.
 * Read only in the handlers of "Guardar".
 */
function newEntryTarget(): EntryTarget {
  return { eatenAt: new Date().toISOString(), replaces: [] }
}

/** "Anotar" loads no saved value in the rows of insulin. */
const NOTHING_LOADED: EntryInput['loaded'] = { rapid: null, basal: null }

/**
 * The sheet "Anotar" (M18, UX-125, spec §6.6): the fields of the entry
 * (EntryFields), kept while the app is open, with the food the photo sent
 * back. "Guardar" saves each part as its own record, at the moment it is
 * tapped, all or nothing, and goes to Hoy.
 */
export function MealForm({
  foods,
  referenceFoods,
  settings,
  recentMeals,
}: Props) {
  const location = useLocation()
  const navigate = useNavigate()
  // What is kept while the app is open, and the food the photo (or the
  // manual form) sent back, if any (spec §6.6, §14 #61). Read once, when
  // the sheet opens.
  const [initial] = useState(() =>
    initialEntryForm(
      parseStoredEntryDraft(readMealDraft()),
      foodToAddToMeal(location.state),
    ),
  )
  // The time under the title follows the clock.
  const clock = useNow()
  // What was just saved: the sheet goes to Hoy with its notice (UX-59).
  const [saved, setSaved] = useState<EntrySavedNotice | null>(null)
  // A food saved from the photo that could not be added (it still needs how
  // much it yields), until the next change.
  const [notUsableFood, setNotUsableFood] = useState(initial.notUsableFood)
  const saveEntry = useSaveEntry()
  // A save is in progress. isPending disables the fieldset only after the
  // next render, so a second tap in the same tick ("Guardar" or "Guardar
  // igual") would save twice without this (spec §14 #46).
  const savingRef = useRef(false)

  const fields = useEntryFields({
    initial,
    settings,
    loaded: NOTHING_LOADED,
    // otherSaving is set below, once the key of the entry is known; this
    // runs only in handlers, after the render.
    isSaving: () => savingRef.current || otherSaving,
    onChange: () => {
      setSaved(null)
      setNotUsableFood(null)
    },
  })
  const { items, clientKey, uncounted, rapidText, basalText } = fields

  // A save of this entry that an earlier sheet started (the user left while
  // it was saving and came back, spec §6.6, §14 #85): while it is in
  // progress the form is saving; when it ends well, the form empties as
  // after its own save (in the render, so what was saved is not shown).
  const [mountedAt] = useState(() => Date.now())
  const otherSave = useOtherMealSave(clientKey, mountedAt)
  const otherSaving = otherSave?.status === 'pending'
  const saving = saveEntry.isPending || otherSaving

  // The food sent back from the photo is used once: the navigation state
  // that carried it is removed, without a new entry (it would survive a
  // reload), and the quantity of the food gets the focus, as when a food is
  // picked in the search. Otherwise, opening the sheet focuses nothing
  // (UX-125). The mark of the open search is removed by useEntryFields.
  const [addedFromPhoto] = useState(
    () => foodToAddToMeal(location.state) !== null,
  )
  useEffect(() => {
    if (!addedFromPhoto) return
    // preventScrollReset: the new history entry would scroll to the top and
    // hide the item that just got the focus.
    void navigate('/meal', {
      replace: true,
      state: null,
      preventScrollReset: true,
    })
    if (initial.focusKey !== null) {
      document.getElementById(`meal-item-${initial.focusKey}-quantity`)?.focus()
    }
  }, [addedFromPhoto, initial.focusKey, navigate])

  // After a save (of this form, or of an earlier sheet, below), the app
  // goes to Hoy with the notice, replacing this entry of the browser
  // history: "atrás" does not come back to the empty sheet (UX-59).
  useEffect(() => {
    if (saved === null) return
    void navigate('/', { replace: true, state: entrySavedNoticeState(saved) })
  }, [saved, navigate])

  // Every change is kept while the app is open; an empty sheet (also after
  // saving) is not kept. Only what the user entered: the calculation is
  // derived again in the render.
  useEffect(() => {
    if (
      items.length === 0 &&
      uncounted === null &&
      rapidText.trim() === '' &&
      basalText.trim() === ''
    ) {
      clearMealDraft()
      return
    }
    const draft: StoredEntryDraft = {
      items,
      clientKey,
      uncounted,
      rapidText,
      basalText,
    }
    writeMealDraft(draft)
  }, [items, clientKey, uncounted, rapidText, basalText])

  // After a save: an empty sheet, and the notice for Hoy with the ids that
  // saveEntry returned.
  function reset(notice: EntrySavedNotice) {
    fields.clear()
    setSaved(notice)
  }

  // The save an earlier sheet started ended well: the same as after a save
  // of this form. reset gives a new key, so this runs once.
  if (otherSave?.status === 'success') {
    reset(entrySavedNoticeOf(otherSave.saved, otherSave.result))
  }

  function save(entry: EntryToSave) {
    if (savingRef.current || otherSaving) return
    savingRef.current = true
    saveEntry.mutate(entry, {
      onSuccess: (savedEntry) => reset(entrySavedNoticeOf(entry, savedEntry)),
      onSettled: () => {
        savingRef.current = false
      },
    })
  }

  function handleSave() {
    // A second tap on "Guardar" while it is being saved does nothing.
    if (savingRef.current || otherSaving) return
    fields.submit(newEntryTarget(), save)
  }

  return (
    <>
      <div className="flex flex-col">
        <h1 id={MEAL_SHEET_TITLE_ID} className={mealSheetTitle}>
          {MEAL_TITLE}
        </h1>
        <p className="text-[15px] text-ink-soft tabular-nums">
          {formatMealDateTime(new Date(clock).toISOString(), new Date(clock))}
        </p>
      </div>
      <EntryFields
        fields={fields}
        foods={foods}
        referenceFoods={referenceFoods}
        recentMeals={recentMeals}
        saving={saving}
        saveFailed={saveEntry.isError}
        notUsableFood={notUsableFood}
        showLastBasal
        returnTo={MEAL_PATH}
        onSave={handleSave}
      />
    </>
  )
}
