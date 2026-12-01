import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useLocation, useNavigate } from 'react-router'
import { revealAndFocus } from '../../../components/focusProblem.ts'
import {
  calculateMeal,
  parseNonNegativeUserNumber,
  type NonNegativeNumberError,
  type PositiveNumberError,
  type QuantityMode,
} from '../../../domain/dose/index.ts'
import {
  mealLiveWarningMessage,
  type MealProblem,
} from '../../../lib/errors.ts'
import type { Food } from '../../../lib/foods.ts'
import {
  clearMealDraft,
  readMealDraft,
  writeMealDraft,
} from '../../../lib/mealDraftStorage.ts'
import { foodToAddToMeal } from '../../../lib/mealHandoff.ts'
import type { Settings } from '../../../lib/settings.ts'
import { FOOD_SEARCH_STATE, isFoodSearchState } from '../foodSearchState.ts'
import { mealCopyRequest } from '../mealCopy.ts'
import { recentFoods } from '../recentMeals.ts'
import {
  appliedDose,
  doseWarning,
  eatenAtToSave,
  firstMealProblem,
  newItemDraft,
  quantityError,
  appliedDoseWarning,
  removeItem,
  restoreItem,
  saveWarnings,
  toDoseSettings,
  toMealItemInput,
  toNewMealRecord,
  toUncountedRecord,
  uncountedDose,
  type RemovedItem,
  type UncountedDraft,
} from '../mealDraft.ts'
import { useCreateMeal, useOtherMealSave } from '../queries.ts'
import {
  savedNoticeOf,
  savedNoticeState,
  type SavedNotice,
} from '../savedNotice.ts'
import {
  copiedMealForm,
  initialMealForm,
  mealChanged,
  newClientKey,
  parseStoredMealDraft,
  type KeyedMeal,
  type StoredMealDraft,
} from '../storedDraft.ts'
import { tableFoodAsMealFood } from '../tableFoods.ts'
import type {
  MealFood,
  MealItemDraft,
  RecentMeal,
  ReferenceFood,
} from '../types.ts'
import { FOOD_SEARCH_INPUT_ID, FoodSearchSheet } from './FoodSearchSheet.tsx'
import { MEAL_SHEET_TITLE_ID, mealSheetTitle } from './MealSheet.tsx'
import { AddFoodSection } from './mealForm/AddFoodSection.tsx'
import { AppliedDoseField } from './mealForm/AppliedDoseField.tsx'
import { CorrectionNotice } from './mealForm/CorrectionNotice.tsx'
import { MealItemList } from './mealForm/MealItemList.tsx'
import { MealNotices } from './mealForm/MealNotices.tsx'
import { SaveSection } from './mealForm/SaveSection.tsx'
import {
  UNCOUNTED_SWITCH_ID,
  UncountedSection,
} from './mealForm/UncountedSection.tsx'
import { UncountedSwitch } from './mealForm/UncountedSwitch.tsx'
import {
  ADD_FOOD_BUTTON_ID,
  APPLIED_DOSE_ID,
  COPY_NOTICE_ID,
  CORRECTION_NOTICE_ID,
  SEARCH_FIELD_ID,
  errorOf,
  problemElementId,
} from './mealForm/formIds.ts'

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
  /**
   * Closes the sheet of the meal (M17): "Cancelar" of the search, with the
   * meal still without foods.
   */
  onClose: () => void
}

/** The title of the sheet of the meal (M17); "Corregir comida" correcting. */
export const MEAL_TITLE = 'Comida'

// How long "Quitaste {nombre}." and its "Deshacer" stay (spec §6.6).
const UNDO_MS = 5000

/**
 * The meal being entered (spec §6.6): the items with the carbs of each
 * (§8.3), "Insulina" (the calculated dose, which can be changed) and
 * saving, with the time of the moment it is saved (M17). The
 * calculation is derived in the render from the form state, with
 * calculateMeal (CLAUDE.md: no react-query for the dose).
 */
export function MealForm({
  foods,
  referenceFoods,
  settings,
  recentMeals,
  onClose,
}: Props) {
  const tableFoods = useMemo(
    () => referenceFoods.map(tableFoodAsMealFood),
    [referenceFoods],
  )
  const location = useLocation()
  const navigate = useNavigate()
  // The meal kept while the app is open, and the food the photo (or the
  // manual form) sent back, if any (spec §6.6, §14 #61); or a saved meal
  // the detail sent to repeat or correct, which replaces it. Read once, when
  // Comida opens.
  const [initial] = useState(() => {
    const stored = parseStoredMealDraft(readMealDraft())
    const copy = mealCopyRequest(location.state)
    return copy !== null
      ? copiedMealForm(stored, copy, foods)
      : initialMealForm(stored, foodToAddToMeal(location.state))
  })
  // "Hoy" and "Ayer" of the notices are worked out when Comida opens (like
  // the history).
  const [now] = useState(() => new Date())
  const [items, setItems] = useState<MealItemDraft[]>(initial.items)
  // The quantity error each item shows: the one found on its last blur or
  // on the last "Guardar". It does not change while the user types
  // (CLAUDE.md).
  const [shownErrors, setShownErrors] = useState<
    Record<number, PositiveNumberError | null>
  >({})
  const nextKey = useRef(initial.nextKey)

  // null: the field follows the calculated dose (spec §14 #46).
  const [appliedDoseText, setAppliedDoseText] = useState<string | null>(
    initial.appliedDoseText,
  )
  const [appliedDoseShownError, setAppliedDoseShownError] =
    useState<NonNegativeNumberError | null>(null)
  // null: the moment "Guardar" is tapped. The time is not on screen (M17):
  // only a correction keeps the one of the corrected meal (spec §6.7).
  const [eatenAtText, setEatenAtText] = useState<string | null>(
    initial.eatenAtText,
  )
  // The warnings confirmation is open (spec §8.5). It takes the place of
  // "Guardar": the focus goes to "Revisar" when it opens (Confirmation) and
  // back to "Guardar" when "Revisar" closes it.
  const [confirming, setConfirming] = useState(false)
  const reviewButtonRef = useRef<HTMLButtonElement>(null)
  const saveButtonRef = useRef<HTMLButtonElement>(null)
  // The first problem the last "Guardar comida" found, named next to it.
  const [blockedProblem, setBlockedProblem] = useState<MealProblem | null>(null)
  // The item just removed, while "Deshacer" is offered (not kept in
  // sessionStorage).
  const [removed, setRemoved] = useState<RemovedItem | null>(null)
  const undoButtonRef = useRef<HTMLButtonElement>(null)
  // The meal just saved: the form goes to Hoy with its notice (UX-59).
  const [saved, setSaved] = useState<SavedNotice | null>(null)
  // The saved meal this one corrects ("Corregir", spec §6.7), kept with the
  // meal in progress.
  const [correcting, setCorrecting] = useState(initial.correcting)
  // The key of the meal in progress (spec §7.2), kept with it: saving it
  // again unchanged (a retry) does not create a second meal. Any change to
  // what was entered (items, quantities, dose, date; also emptying it or
  // saving it) makes it another meal, with a new key, adjusted in the
  // render: a retry after editing must not get the meal saved before the
  // edit (spec §14 #85).
  // "Hidratos desconocidos" on (M17): a meal without foods, not counted,
  // with what was typed; null for a meal with foods.
  const [uncounted, setUncounted] = useState<UncountedDraft | null>(
    initial.uncounted,
  )
  const [uncountedShownError, setUncountedShownError] =
    useState<NonNegativeNumberError | null>(null)
  const [clientKey, setClientKey] = useState(initial.clientKey)
  const [keyedMeal, setKeyedMeal] = useState<KeyedMeal>({
    items,
    appliedDoseText,
    eatenAtText,
    uncounted,
  })
  const enteredNow: KeyedMeal = {
    items,
    appliedDoseText,
    eatenAtText,
    uncounted,
  }
  if (mealChanged(keyedMeal, enteredNow)) {
    setKeyedMeal(enteredNow)
    setClientKey(newClientKey())
  }
  // The notices of a saved meal just loaded ("Repetir" or "Corregir"),
  // until the next change.
  const [copyNotice, setCopyNotice] = useState(initial.copyNotice)
  // The search in the place of the sheet (UX-08, M17). Opened from the sheet, it has
  // its own entry in the browser history, so "atrás" closes it. "Buscar
  // alimento" on Hoy opens the sheet with the search already open, in the
  // entry of the sheet (M17): that one is not the search's, and its mark is
  // removed when the form opens (also after a reload on an entry of the
  // search).
  const [openedOnKey] = useState(location.key)
  const searchInHistory =
    isFoodSearchState(location.state) && location.key !== openedOnKey
  const [searchOpen, setSearchOpen] = useState(() =>
    isFoodSearchState(location.state),
  )
  // What opened the search, to give it the focus back when it closes.
  const searchOpenerRef = useRef(ADD_FOOD_BUTTON_ID)
  // What has the focus when the search closes: going back in the browser
  // history restores the scroll of the entry, so it is shown again then.
  const revealAfterBackRef = useRef<string | null>(null)
  const searchWasInHistoryRef = useRef(false)
  // A "navigate(-1)" that leaves the entry of the search is pending: the
  // search is not opened again until it lands.
  const leavingSearchRef = useRef(false)
  const createMeal = useCreateMeal()
  // A save of this meal that an earlier Comida started (the user left while
  // it was saving and came back, spec §6.6, §14 #85): while it is in
  // progress the form is saving; when it ends well, the form empties as
  // after its own save (in the render, so the old meal is not shown).
  const [mountedAt] = useState(() => Date.now())
  const otherSave = useOtherMealSave(clientKey, mountedAt)
  const otherSaving = otherSave?.status === 'pending'
  const saving = createMeal.isPending || otherSaving
  // A save is in progress. isPending disables the fieldset only after the
  // next render, so a second tap in the same tick ("Guardar" or "Guardar
  // igual") would create a second meal without this (spec §14 #46).
  const savingRef = useRef(false)
  // A food saved from the photo that could not be added (it still needs how
  // much it yields), until the next change.
  const [notUsableFood, setNotUsableFood] = useState(initial.notUsableFood)

  // The food sent back from the photo (or a saved meal sent by the detail,
  // or the mark of the open search) is used once: the navigation state that
  // carried it is removed, without a new entry (it would survive a reload),
  // and the quantity of the food gets the focus, as when a food is picked in
  // the search, or else the notices of the loaded meal.
  const [fromDetail] = useState(() => mealCopyRequest(location.state) !== null)
  const [addedFromPhoto] = useState(
    () =>
      foodToAddToMeal(location.state) !== null ||
      mealCopyRequest(location.state) !== null ||
      isFoodSearchState(location.state),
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
    } else if (fromDetail) {
      // The notices of a saved meal loaded from the detail, or the notice
      // of the correction.
      ;(
        document.getElementById(COPY_NOTICE_ID) ??
        document.getElementById(CORRECTION_NOTICE_ID)
      )?.focus()
    }
  }, [addedFromPhoto, fromDetail, initial.focusKey, navigate])

  // After a save (of this form, or of an earlier Comida, below), the app
  // goes to Hoy with the notice, replacing this entry of the browser
  // history: "atrás" does not come back to the empty meal (UX-59).
  useEffect(() => {
    if (saved === null) return
    void navigate('/', { replace: true, state: savedNoticeState(saved) })
  }, [saved, navigate])

  // "Atrás" on the open search leaves its entry: the search closes, and what
  // got the focus (the quantity of a picked food, or what opened it) is
  // shown again, because going back restored the scroll of the entry.
  useEffect(() => {
    const was = searchWasInHistoryRef.current
    searchWasInHistoryRef.current = searchInHistory
    if (!was || searchInHistory) return
    leavingSearchRef.current = false
    setSearchOpen(false)
    const reveal = revealAfterBackRef.current
    revealAfterBackRef.current = null
    if (reveal !== null) {
      document.getElementById(reveal)?.scrollIntoView({ block: 'nearest' })
    }
  }, [searchInHistory])

  // The items of the last render, for the timer of "Deshacer".
  const itemsRef = useRef(items)
  useEffect(() => {
    itemsRef.current = items
  })

  // "Deshacer" goes away after a while; removing another item starts again.
  // If it had the focus, the focus goes to the card now in its place, or to
  // "+ Agregar alimento" (the search, without items) if none is left.
  useEffect(() => {
    if (removed === null) return
    const timer = window.setTimeout(() => {
      const hadFocus =
        undoButtonRef.current !== null &&
        undoButtonRef.current === document.activeElement
      flushSync(() => setRemoved(null))
      if (!hadFocus) return
      const current = itemsRef.current
      const next = current[removed.index]
      const target =
        next !== undefined
          ? `meal-item-${next.key}`
          : current.length > 0
            ? ADD_FOOD_BUTTON_ID
            : SEARCH_FIELD_ID
      document.getElementById(target)?.focus()
    }, UNDO_MS)
    return () => window.clearTimeout(timer)
  }, [removed])

  // Every change is kept while the app is open; a meal without items and
  // without "Hidratos desconocidos" (also after saving it) is not kept.
  // Only what the user entered: the calculation is derived again in the
  // render.
  useEffect(() => {
    if (items.length === 0 && uncounted === null) {
      clearMealDraft()
      return
    }
    const draft: StoredMealDraft = {
      items,
      appliedDoseText,
      eatenAtText,
      correcting,
      clientKey,
      uncounted,
    }
    writeMealDraft(draft)
  }, [items, appliedDoseText, eatenAtText, correcting, clientKey, uncounted])

  // The save an earlier Comida started ended well (a counted meal or one
  // not counted, the ones this form keeps): the same as after a save of
  // this form. reset gives a new key, so this runs once.
  if (otherSave?.status === 'success') {
    reset(savedNoticeOf(otherSave.saved, otherSave.result))
  }

  const inputs = useMemo(() => items.map(toMealItemInput), [items])
  const result = useMemo(
    () => calculateMeal(inputs, toDoseSettings(settings)),
    [inputs, settings],
  )

  // Any change to the meal closes the confirmation and the notices of the
  // last "Guardar". The error of a failed save stays until the next one.
  function touch() {
    setConfirming(false)
    setBlockedProblem(null)
    setSaved(null)
    setNotUsableFood(null)
    setCopyNotice(null)
  }

  // Picked in the search or in "Recientes". The new field has to be in the
  // DOM before focusing it, and the focus has to happen inside the tap: iOS
  // only opens the keyboard that way. The search closes in the same render,
  // and its entry leaves the browser history.
  function handlePick(food: MealFood) {
    touch()
    const key = nextKey.current
    nextKey.current += 1
    const quantityId = `meal-item-${key}-quantity`
    flushSync(() => {
      setItems((current) => [...current, newItemDraft(key, food)])
      setSearchOpen(false)
    })
    document.getElementById(quantityId)?.focus()
    leaveSearchEntry(quantityId)
  }

  // Opens the search in the place of the sheet, with the focus in its field
  // inside the tap (iOS opens the keyboard only that way, #44), and adds its
  // entry to the browser history (without moving the page).
  function openSearch(openerId: string) {
    if (savingRef.current || otherSaving || leavingSearchRef.current) return
    searchOpenerRef.current = openerId
    flushSync(() => setSearchOpen(true))
    document.getElementById(FOOD_SEARCH_INPUT_ID)?.focus()
    if (!searchInHistory) {
      void navigate('/meal', {
        state: FOOD_SEARCH_STATE,
        preventScrollReset: true,
      })
    }
  }

  // ✕ or Escape: closes without picking; the focus goes back to what opened
  // it. With a meal still without foods, the whole sheet closes (M17).
  function closeSearch() {
    if (items.length === 0) {
      onClose()
      return
    }
    const opener = searchOpenerRef.current
    flushSync(() => setSearchOpen(false))
    document.getElementById(opener)?.focus()
    leaveSearchEntry(opener)
  }

  // Goes back from the entry of the open search, as "atrás" would, so the
  // browser history is left as it was before opening it.
  function leaveSearchEntry(revealId: string) {
    if (!searchInHistory) return
    revealAfterBackRef.current = revealId
    leavingSearchRef.current = true
    void navigate(-1)
  }

  // "Cancelar la corrección": Comida empties, and the corrected meal is
  // shown again, untouched.
  function cancelCorrection() {
    if (correcting === null) return
    clearMealDraft()
    void navigate(`/history/${correcting.mealId}`)
  }

  function updateItem(key: number, change: Partial<MealItemDraft>) {
    touch()
    setItems((current) =>
      current.map((item) => (item.key === key ? { ...item, ...change } : item)),
    )
  }

  function setShownError(key: number, error: PositiveNumberError | null) {
    setShownErrors((current) => ({ ...current, [key]: error }))
  }

  function handleModeChange(key: number, mode: QuantityMode) {
    updateItem(key, { quantityMode: mode, quantityText: '' })
    setShownError(key, null)
  }

  // No confirmation: "Quitaste {nombre}." with "Deshacer" for a while.
  // The notice takes the place of the card, and the focus goes to its
  // "Deshacer" (the ✕ that had it is gone).
  function handleRemove(key: number) {
    const next = removeItem(items, key)
    flushSync(() => {
      touch()
      setItems(next.items)
      // A meal left without items is no longer a correction (spec §6.7).
      if (next.items.length === 0) setCorrecting(null)
      if (next.removed !== null) setRemoved(next.removed)
      setShownErrors((current) => {
        const rest = { ...current }
        delete rest[key]
        return rest
      })
    })
    undoButtonRef.current?.focus()
  }

  // The removed item goes back to its place, with what it had typed, and
  // the focus goes to its card.
  function undoRemove() {
    if (removed === null) return
    flushSync(() => {
      touch()
      setItems((current) => restoreItem(current, removed))
      setRemoved(null)
    })
    document.getElementById(`meal-item-${removed.item.key}`)?.focus()
  }

  // After a save: an empty form, and the notice for Hoy with the id that
  // saveMeal returned.
  function reset(notice: SavedNotice) {
    setItems([])
    setRemoved(null)
    setShownErrors({})
    setAppliedDoseText(null)
    setAppliedDoseShownError(null)
    setEatenAtText(null)
    setCorrecting(null)
    setUncounted(null)
    setUncountedShownError(null)
    // Right away (the change of the meal gives another one too, a render
    // later): the save of an earlier Comida must stop matching.
    setClientKey(newClientKey())
    setSaved(notice)
  }

  function save() {
    if (savingRef.current || otherSaving) return
    if (!result.ok) return
    // Correcting, the date and the dose as they were loaded save the exact
    // values of the corrected meal (spec §6.7).
    const applied = appliedDose(
      appliedDoseText,
      result.doseUnits,
      correcting?.appliedDose ?? null,
    )
    if ('error' in applied) return
    const eatenAt = eatenAtToSave(
      eatenAtText,
      new Date(),
      correcting === null
        ? null
        : { text: correcting.eatenAtText, value: correcting.eatenAt },
    )
    if (eatenAt === null) return
    setConfirming(false)
    // Built before taking the lock: if one of its invariants throws, the lock
    // must not stay on (mutate would not run and onSettled would never clear it).
    const record = toNewMealRecord(
      items,
      result,
      settings,
      applied.value,
      eatenAt,
    )
    // A correction creates the new meal and then deletes the corrected one
    // (saveMeal, spec §6.7), with the same key as any other meal.
    const replaces = correcting?.mealId ?? null
    savingRef.current = true
    createMeal.mutate(
      { record, replaces, clientKey },
      {
        onSuccess: (savedMeal) =>
          reset(savedNoticeOf({ record, replaces, clientKey }, savedMeal)),
        onSettled: () => {
          savingRef.current = false
        },
      },
    )
  }

  function handleSave() {
    // A tap on "Guardar" right after "Guardar igual" must not reopen the
    // confirmation while the meal is being saved.
    if (savingRef.current || otherSaving) return
    const first = firstMealProblem(items, result, appliedDoseText, eatenAtText)
    // Rendered right away: the errors have to be on screen before going to
    // the first one, inside the tap (iOS only opens the keyboard that way).
    flushSync(() => {
      touch()
      // Every pending error is shown, even in fields the user did not visit.
      setShownErrors(
        Object.fromEntries(
          items.map((item, index) => [
            item.key,
            quantityError(item.quantityText, result.items[index]),
          ]),
        ),
      )
      setAppliedDoseShownError(
        appliedDoseText === null
          ? null
          : errorOf(parseNonNegativeUserNumber(appliedDoseText)),
      )
      setBlockedProblem(first?.problem ?? null)
    })

    if (first !== null) {
      const id = problemElementId(first.problem, first.itemKey)
      if (id !== null) revealAndFocus(document.getElementById(id))
      return
    }
    // A meal without a valid total is a problem above (MEAL).
    if (!result.ok) return
    if (saveWarnings(items, result, settings).length > 0) {
      setConfirming(true)
      return
    }
    save()
  }

  // "Hidratos desconocidos" turned on in the search (M17): the search
  // closes, inside the tap, and the focus goes to the switch, now on the
  // sheet.
  function turnOnUncounted() {
    if (savingRef.current || otherSaving) return
    flushSync(() => {
      touch()
      setRemoved(null)
      setUncounted({ notesText: '', appliedDoseText: '' })
      setUncountedShownError(null)
      setSearchOpen(false)
    })
    document.getElementById(UNCOUNTED_SWITCH_ID)?.focus()
    leaveSearchEntry(UNCOUNTED_SWITCH_ID)
  }

  // Turned off: back to the empty meal, with the search open. What was
  // typed is dropped (the stored draft goes with it).
  function turnOffUncounted() {
    if (savingRef.current || otherSaving) return
    flushSync(() => {
      touch()
      setUncounted(null)
      setUncountedShownError(null)
    })
    openSearch(SEARCH_FIELD_ID)
  }

  // The dose of a meal not counted, if it has one, and its warning.
  const uncountedUnits =
    uncounted === null ? null : uncountedDose(uncounted.appliedDoseText)
  const uncountedWarning = appliedDoseWarning(
    uncountedUnits !== null && 'value' in uncountedUnits
      ? uncountedUnits.value
      : null,
    settings,
  )

  function saveUncounted() {
    if (savingRef.current || otherSaving || uncounted === null) return
    const built = toUncountedRecord(uncounted, new Date())
    if ('error' in built) return
    const { record } = built
    setConfirming(false)
    savingRef.current = true
    createMeal.mutate(
      { record, replaces: null, clientKey },
      {
        onSuccess: (savedMeal) =>
          reset(
            savedNoticeOf({ record, replaces: null, clientKey }, savedMeal),
          ),
        onSettled: () => {
          savingRef.current = false
        },
      },
    )
  }

  function handleUncountedSave() {
    if (savingRef.current || otherSaving || uncounted === null) return
    const dose = uncountedDose(uncounted.appliedDoseText)
    const error = 'error' in dose ? dose.error : null
    flushSync(() => {
      touch()
      setUncountedShownError(error)
      setBlockedProblem(error === null ? null : { code: 'APPLIED_DOSE', error })
    })
    if (error !== null) {
      revealAndFocus(document.getElementById(APPLIED_DOSE_ID))
      return
    }
    if (uncountedWarning !== null) {
      setConfirming(true)
      return
    }
    saveUncounted()
  }

  function review() {
    flushSync(() => setConfirming(false))
    saveButtonRef.current?.focus()
  }

  const warnings = !confirming
    ? []
    : uncounted !== null
      ? uncountedWarning === null
        ? []
        : [uncountedWarning]
      : result.ok
        ? saveWarnings(items, result, settings)
        : []
  const liveDoseWarning = doseWarning(result, settings)
  // The foods of always of the search (M17), from the last meals and today's
  // catalog.
  const recents = useMemo(
    () => recentFoods(recentMeals ?? [], foods),
    [recentMeals, foods],
  )

  return (
    <>
      <h1 id={MEAL_SHEET_TITLE_ID} className={mealSheetTitle}>
        {correcting !== null ? 'Corregir comida' : MEAL_TITLE}
      </h1>
      {/* While the search is open over the sheet, the rest of the
          page is inert (the bar too, in an effect). */}
      <fieldset
        className="flex min-w-0 flex-col gap-4"
        disabled={saving}
        inert={searchOpen}
      >
        {correcting !== null && (
          <CorrectionNotice
            correcting={correcting}
            now={now}
            onCancel={cancelCorrection}
          />
        )}

        <MealNotices
          doseAlertMissing={settings.max_dose_warning_units === null}
          copyNotice={copyNotice}
          notUsableFood={notUsableFood}
          now={now}
        />

        {uncounted !== null && (
          <div className="flex flex-col gap-4">
            <UncountedSection
              draft={uncounted}
              shownError={uncountedShownError}
              warning={
                uncountedWarning === null
                  ? null
                  : mealLiveWarningMessage(uncountedWarning)
              }
              onDraftChange={(draft) => {
                touch()
                setUncounted(draft)
              }}
              onShownErrorChange={setUncountedShownError}
              onTurnOff={turnOffUncounted}
            />
            <SaveSection
              warnings={warnings}
              reviewButtonRef={reviewButtonRef}
              saveButtonRef={saveButtonRef}
              onReview={review}
              onSaveAnyway={saveUncounted}
              blockedProblem={blockedProblem}
              saveFailed={createMeal.isError}
              saving={saving}
              onSave={handleUncountedSave}
            />
          </div>
        )}

        {uncounted === null && (items.length > 0 || removed !== null) && (
          <MealItemList
            items={items}
            inputs={inputs}
            result={result}
            settings={settings}
            shownErrors={shownErrors}
            removed={removed}
            undoButtonRef={undoButtonRef}
            onUndo={undoRemove}
            onQuantityChange={(key, text) =>
              updateItem(key, { quantityText: text })
            }
            onShownError={setShownError}
            onModeChange={handleModeChange}
            onRemove={handleRemove}
          />
        )}

        {uncounted === null && (
          <AddFoodSection
            hasItems={items.length > 0}
            onOpenSearch={openSearch}
          />
        )}

        {/* The dose appears once (M17): in "Insulina", under the foods. */}
        {items.length > 0 && (
          <div className="flex flex-col gap-4">
            <AppliedDoseField
              text={appliedDoseText}
              shownError={appliedDoseShownError}
              result={result}
              carbRatioGPerUnit={settings.carb_ratio_g_per_unit}
              warning={
                liveDoseWarning === null
                  ? null
                  : mealLiveWarningMessage(liveDoseWarning)
              }
              onTextChange={(text) => {
                touch()
                setAppliedDoseText(text)
              }}
              onShownErrorChange={setAppliedDoseShownError}
            />
            <SaveSection
              warnings={warnings}
              reviewButtonRef={reviewButtonRef}
              saveButtonRef={saveButtonRef}
              onReview={review}
              onSaveAnyway={save}
              blockedProblem={blockedProblem}
              saveFailed={createMeal.isError}
              saving={saving}
              onSave={handleSave}
            />
          </div>
        )}
      </fieldset>

      {/* Outside the fieldset, which is inert while it is open. */}
      {searchOpen && (
        <FoodSearchSheet
          foods={foods}
          tableFoods={tableFoods}
          recents={recents}
          onPick={handlePick}
          onClose={closeSearch}
        >
          {/* Only for a meal still without foods (M17). */}
          {items.length === 0 && (
            <UncountedSwitch
              checked={false}
              withHint
              onChange={turnOnUncounted}
            />
          )}
        </FoodSearchSheet>
      )}
    </>
  )
}
