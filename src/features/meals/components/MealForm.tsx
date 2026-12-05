import { Syringe, Utensils } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useLocation, useNavigate } from 'react-router'
import { revealAndFocus } from '../../../components/focusProblem.ts'
import {
  calculateMeal,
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
import { formatMealDateTime } from '../eatenAt.ts'
import { FOOD_SEARCH_STATE, isFoodSearchState } from '../foodSearchState.ts'
import { mealCopyRequest } from '../mealCopy.ts'
import {
  appliedDoseWarning,
  entryToSave,
  entryWarnings,
  insulinUnits,
  insulinUnitsError,
  loadedInsulin,
  newItemDraft,
  quantityError,
  removeItem,
  restoreItem,
  toDoseSettings,
  toMealItemInput,
  type EntryInput,
  type RemovedItem,
  type UncountedEntryDraft,
} from '../mealDraft.ts'
import { useOtherMealSave, useSaveEntry } from '../queries.ts'
import { recentFoods } from '../recentMeals.ts'
import {
  entrySavedNoticeOf,
  entrySavedNoticeState,
  type EntrySavedNotice,
} from '../savedNotice.ts'
import {
  copiedMealForm,
  entryChanged,
  initialEntryForm,
  newClientKey,
  parseStoredEntryDraft,
  type KeyedEntry,
  type StoredEntryDraft,
} from '../storedDraft.ts'
import { tableFoodAsMealFood } from '../tableFoods.ts'
import type {
  InsulinType,
  MealFood,
  MealItemDraft,
  RecentMeal,
  ReferenceFood,
} from '../types.ts'
import { useNow } from '../useNow.ts'
import { FOOD_SEARCH_INPUT_ID, FoodSearchSheet } from './FoodSearchSheet.tsx'
import { MEAL_SHEET_TITLE_ID, mealSheetTitle } from './MealSheet.tsx'
import { AddFoodSection } from './mealForm/AddFoodSection.tsx'
import { CorrectionNotice } from './mealForm/CorrectionNotice.tsx'
import { InsulinRows } from './mealForm/InsulinRows.tsx'
import { MealItemList } from './mealForm/MealItemList.tsx'
import { MealNotices } from './mealForm/MealNotices.tsx'
import { SaveSection } from './mealForm/SaveSection.tsx'
import { UncountedSection } from './mealForm/UncountedSection.tsx'
import {
  ADD_FOOD_BUTTON_ID,
  COPY_NOTICE_ID,
  CORRECTION_NOTICE_ID,
  SEARCH_FIELD_ID,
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
}

/** The title of the sheet (M18, UX-125); "Corregir" correcting. */
export const MEAL_TITLE = 'Anotar'

// How long "Quitaste {nombre}." and its "Deshacer" stay (spec §6.6).
const UNDO_MS = 5000

// The title of each group of the sheet: 17 semibold, with its mark.
const groupTitle =
  'flex items-center gap-2.5 text-[17px] font-semibold text-ink'
const groupMark = 'flex size-7 shrink-0 items-center justify-center text-accent'

/** The moment of a tap: read only in the handlers of "Guardar". */
function tapMoment(): Date {
  return new Date()
}

/** The errors on screen of the rows of insulin, before any blur: none. */
const NO_ROW_ERRORS: Record<InsulinType, PositiveNumberError | null> = {
  rapid: null,
  basal: null,
}

/**
 * The sheet "Anotar" (M18, UX-125, spec §6.6): always the same two groups,
 * in sight and in the same order. "Qué comiste": the items with the carbs of
 * each (§8.3), or something eaten without counting it. "Insulina que te
 * pusiste": "Rápida" and "Lenta", each noted only if something is written.
 * "Guardar" saves each part as its own record, at the moment it is tapped,
 * all or nothing. The calculation is derived in the render from the form
 * state, with calculateMeal (CLAUDE.md: no react-query for the dose).
 */
export function MealForm({
  foods,
  referenceFoods,
  settings,
  recentMeals,
}: Props) {
  const tableFoods = useMemo(
    () => referenceFoods.map(tableFoodAsMealFood),
    [referenceFoods],
  )
  const location = useLocation()
  const navigate = useNavigate()
  // What is kept while the app is open, and the food the photo (or the
  // manual form) sent back, if any (spec §6.6, §14 #61); or a saved meal
  // the detail sent to repeat or correct, which replaces it. Read once,
  // when the sheet opens.
  const [initial] = useState(() => {
    const stored = parseStoredEntryDraft(readMealDraft())
    const copy = mealCopyRequest(location.state)
    return copy !== null
      ? copiedMealForm(stored, copy, foods)
      : initialEntryForm(stored, foodToAddToMeal(location.state))
  })
  // "Hoy" and "Ayer" of the notices are worked out when the sheet opens
  // (like the history); the time under the title follows the clock.
  const [now] = useState(() => new Date())
  const clock = useNow()
  const [items, setItems] = useState<MealItemDraft[]>(initial.items)
  // The quantity error each item shows: the one found on its last blur or
  // on the last "Guardar". It does not change while the user types
  // (CLAUDE.md).
  const [shownErrors, setShownErrors] = useState<
    Record<number, PositiveNumberError | null>
  >({})
  const nextKey = useRef(initial.nextKey)
  // The rows of insulin, as typed: empty is not noted.
  const [rapidText, setRapidText] = useState(initial.rapidText)
  const [basalText, setBasalText] = useState(initial.basalText)
  const [rowErrors, setRowErrors] = useState(NO_ROW_ERRORS)
  // The warnings confirmation is open (spec §8.5). It takes the place of
  // "Guardar": the focus goes to "Revisar" when it opens (Confirmation) and
  // back to "Guardar" when "Revisar" closes it.
  const [confirming, setConfirming] = useState(false)
  const reviewButtonRef = useRef<HTMLButtonElement>(null)
  const saveButtonRef = useRef<HTMLButtonElement>(null)
  // The first problem the last "Guardar" found, named next to it.
  const [blockedProblem, setBlockedProblem] = useState<MealProblem | null>(null)
  // The item just removed, while "Deshacer" is offered (not kept in
  // sessionStorage).
  const [removed, setRemoved] = useState<RemovedItem | null>(null)
  const undoButtonRef = useRef<HTMLButtonElement>(null)
  // What was just saved: the sheet goes to Hoy with its notice (UX-59).
  const [saved, setSaved] = useState<EntrySavedNotice | null>(null)
  // What this entry corrects ("Corregir", spec §6.7), kept with it.
  const [correcting, setCorrecting] = useState(initial.correcting)
  // Something eaten without counting it, with what was typed; null for a
  // meal with foods, or none.
  const [uncounted, setUncounted] = useState<UncountedEntryDraft | null>(
    initial.uncounted,
  )
  // What was typed in "Qué comiste" before unchecking "No sé cuántos
  // hidratos tiene": not saved nor kept in the draft, only here in case it
  // is checked again (M18).
  const [parkedNotes, setParkedNotes] = useState('')
  // The key of the entry in progress (spec §7.2), kept with it: saving it
  // again unchanged (a retry) does not save it twice. Any change to what
  // was entered (also emptying it or saving it) makes it another entry,
  // with a new key, adjusted in the render: a retry after editing must not
  // get what was saved before the edit (spec §14 #85).
  const [clientKey, setClientKey] = useState(initial.clientKey)
  const enteredNow: KeyedEntry = { items, uncounted, rapidText, basalText }
  const [keyedEntry, setKeyedEntry] = useState<KeyedEntry>(enteredNow)
  if (entryChanged(keyedEntry, enteredNow)) {
    setKeyedEntry(enteredNow)
    setClientKey(newClientKey())
  }
  // The notices of a saved meal just loaded ("Repetir" or "Corregir"),
  // until the next change.
  const [copyNotice, setCopyNotice] = useState(initial.copyNotice)
  // The search in the place of the sheet (UX-08, M17). Opened from the
  // sheet, it has its own entry in the browser history, so "atrás" closes
  // it. After a reload on an entry of the search, the sheet opens with the
  // search open, in that entry: it is not counted as the search's, and its
  // mark is removed when the form opens.
  const [openedOnKey] = useState(location.key)
  const searchInHistory =
    isFoodSearchState(location.state) && location.key !== openedOnKey
  const [searchOpen, setSearchOpen] = useState(() =>
    isFoodSearchState(location.state),
  )
  // What opened the search, to give it the focus back when it closes.
  const searchOpenerRef = useRef(SEARCH_FIELD_ID)
  // What has the focus when the search closes: going back in the browser
  // history restores the scroll of the entry, so it is shown again then.
  const revealAfterBackRef = useRef<string | null>(null)
  const searchWasInHistoryRef = useRef(false)
  // A "navigate(-1)" that leaves the entry of the search is pending: the
  // search is not opened again until it lands.
  const leavingSearchRef = useRef(false)
  const saveEntry = useSaveEntry()
  // A save of this entry that an earlier sheet started (the user left while
  // it was saving and came back, spec §6.6, §14 #85): while it is in
  // progress the form is saving; when it ends well, the form empties as
  // after its own save (in the render, so what was saved is not shown).
  const [mountedAt] = useState(() => Date.now())
  const otherSave = useOtherMealSave(clientKey, mountedAt)
  const otherSaving = otherSave?.status === 'pending'
  const saving = saveEntry.isPending || otherSaving
  // A save is in progress. isPending disables the fieldset only after the
  // next render, so a second tap in the same tick ("Guardar" or "Guardar
  // igual") would save twice without this (spec §14 #46).
  const savingRef = useRef(false)
  // A food saved from the photo that could not be added (it still needs how
  // much it yields), until the next change.
  const [notUsableFood, setNotUsableFood] = useState(initial.notUsableFood)

  // The food sent back from the photo (or a saved meal sent by the detail,
  // or the mark of the open search) is used once: the navigation state that
  // carried it is removed, without a new entry (it would survive a reload),
  // and the quantity of the food gets the focus, as when a food is picked in
  // the search, or else the notices of the loaded meal. Otherwise, opening
  // the sheet focuses nothing (UX-125).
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

  // After a save (of this form, or of an earlier sheet, below), the app
  // goes to Hoy with the notice, replacing this entry of the browser
  // history: "atrás" does not come back to the empty sheet (UX-59).
  useEffect(() => {
    if (saved === null) return
    void navigate('/', { replace: true, state: entrySavedNoticeState(saved) })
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
      correcting,
      clientKey,
      uncounted,
      rapidText,
      basalText,
    }
    writeMealDraft(draft)
  }, [items, correcting, clientKey, uncounted, rapidText, basalText])

  // The save an earlier sheet started ended well: the same as after a save
  // of this form. reset gives a new key, so this runs once.
  if (otherSave?.status === 'success') {
    reset(entrySavedNoticeOf(otherSave.saved, otherSave.result))
  }

  const inputs = useMemo(() => items.map(toMealItemInput), [items])
  const result = useMemo(
    () => calculateMeal(inputs, toDoseSettings(settings)),
    [inputs, settings],
  )
  const entryInput: EntryInput = {
    items,
    result,
    uncounted,
    rapidText,
    basalText,
    correcting,
  }

  // Any change closes the confirmation and the notices of the last
  // "Guardar". The error of a failed save stays until the next one.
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

  // ✕ or Escape: closes without picking, back to the sheet (UX-125: the
  // sheet has the insulin too); the focus goes back to what opened it.
  function closeSearch() {
    const opener = items.length > 0 ? searchOpenerRef.current : SEARCH_FIELD_ID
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

  // "Cancelar la corrección": the sheet empties, and what was corrected is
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

  function setRowText(insulinType: InsulinType, text: string) {
    touch()
    if (insulinType === 'rapid') setRapidText(text)
    else setBasalText(text)
  }

  function setRowError(
    insulinType: InsulinType,
    error: PositiveNumberError | null,
  ) {
    setRowErrors((current) => ({ ...current, [insulinType]: error }))
  }

  // After a save: an empty sheet, and the notice for Hoy with the ids that
  // saveEntry returned.
  function reset(notice: EntrySavedNotice) {
    setItems([])
    setRemoved(null)
    setShownErrors({})
    setRapidText('')
    setBasalText('')
    setRowErrors(NO_ROW_ERRORS)
    setCorrecting(null)
    setUncounted(null)
    setParkedNotes('')
    // Right away (the change of the entry gives another one too, a render
    // later): the save of an earlier sheet must stop matching.
    setClientKey(newClientKey())
    setSaved(notice)
  }

  function save() {
    if (savingRef.current || otherSaving) return
    // Built before taking the lock: if one of its invariants throws, the
    // lock must not stay on (mutate would not run and onSettled would never
    // clear it). With the moment of this tap, or for a correction the exact
    // one of what it corrects, which it replaces (spec §6.7).
    const built = entryToSave(entryInput, settings, clientKey, tapMoment())
    if ('problem' in built) return
    const { entry } = built
    setConfirming(false)
    savingRef.current = true
    saveEntry.mutate(entry, {
      onSuccess: (savedEntry) => reset(entrySavedNoticeOf(entry, savedEntry)),
      onSettled: () => {
        savingRef.current = false
      },
    })
  }

  function handleSave() {
    // A tap on "Guardar" right after "Guardar igual" must not reopen the
    // confirmation while it is being saved.
    if (savingRef.current || otherSaving) return
    const built = entryToSave(entryInput, settings, clientKey, tapMoment())
    const problem = 'problem' in built ? built : null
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
      setRowErrors({
        rapid: insulinUnitsError(rapidText, loadedInsulin(correcting, 'rapid')),
        basal: insulinUnitsError(basalText, loadedInsulin(correcting, 'basal')),
      })
      setBlockedProblem(problem?.problem ?? null)
    })

    if (problem !== null) {
      // Nothing written: only the message next to "Guardar"; the focus
      // stays where it is.
      const id = problemElementId(problem.problem, problem.itemKey)
      if (id !== null) revealAndFocus(document.getElementById(id))
      return
    }
    if (entryWarnings(entryInput, settings).length > 0) {
      setConfirming(true)
      return
    }
    save()
  }

  // "No sé cuántos hidratos tiene" (M18): checked, the search gives its
  // place to "Qué comiste", with what was typed before unchecking it;
  // unchecked, that text stays aside and is not saved. Nothing gets the
  // focus.
  function changeNotes(notesText: string) {
    touch()
    setUncounted({ notesText })
  }

  function changeUncounted(checked: boolean) {
    if (savingRef.current || otherSaving) return
    touch()
    if (checked) {
      setRemoved(null)
      setUncounted({ notesText: parkedNotes })
    } else {
      setParkedNotes(uncounted?.notesText ?? '')
      setUncounted(null)
    }
  }

  function review() {
    flushSync(() => setConfirming(false))
    saveButtonRef.current?.focus()
  }

  const warnings = confirming ? entryWarnings(entryInput, settings) : []
  // The warning of the rapid dose typed, in sight as soon as it appears
  // (spec §8.5); the calculated dose no longer warns (M18).
  const rapidUnits = insulinUnits(rapidText, loadedInsulin(correcting, 'rapid'))
  const rapidWarning = appliedDoseWarning(
    'value' in rapidUnits ? rapidUnits.value : null,
    settings,
  )
  // The foods of always of the search (M17), from the last meals and today's
  // catalog.
  const recents = useMemo(
    () => recentFoods(recentMeals ?? [], foods),
    [recentMeals, foods],
  )
  // A correction shows only what it corrects (M18, UX-123): a meal, without
  // the insulin (but an old one with its dose inside, with "Rápida"); an
  // insulin, only its row.
  const correctingInsulin =
    correcting !== null && 'kind' in correcting ? correcting : null
  const shownRows: readonly InsulinType[] =
    correcting === null
      ? ['rapid', 'basal']
      : 'kind' in correcting
        ? [correcting.insulinType]
        : correcting.appliedDose !== null
          ? ['rapid']
          : []

  return (
    <>
      <div className="flex flex-col">
        <h1 id={MEAL_SHEET_TITLE_ID} className={mealSheetTitle}>
          {correcting !== null ? 'Corregir' : MEAL_TITLE}
        </h1>
        <p className="text-[15px] text-ink-soft tabular-nums">
          {formatMealDateTime(
            correcting?.eatenAt ?? new Date(clock).toISOString(),
            new Date(clock),
          )}
        </p>
      </div>
      {/* While the search is open over the sheet, the rest of the
          page is inert (the bar too, in an effect). */}
      <fieldset
        className="flex min-w-0 flex-col gap-6"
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

        {correctingInsulin === null && (
          <section
            aria-labelledby="entry-meal-title"
            className="flex flex-col gap-3"
          >
            <h2 id="entry-meal-title" className={groupTitle}>
              <span aria-hidden="true" className={groupMark}>
                <Utensils className="size-5.5" strokeWidth={2} />
              </span>
              Qué comiste
            </h2>
            {uncounted === null && (
              <>
                {(items.length > 0 || removed !== null) && (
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
                <AddFoodSection
                  hasItems={items.length > 0}
                  onOpenSearch={openSearch}
                />
              </>
            )}
            {/* Only for a meal without foods: with one, it has its count. */}
            {items.length === 0 && (
              <UncountedSection
                checked={uncounted !== null}
                notesText={uncounted?.notesText ?? parkedNotes}
                onCheckedChange={changeUncounted}
                onNotesChange={changeNotes}
              />
            )}
          </section>
        )}

        {shownRows.length > 0 && (
          <section
            aria-labelledby="entry-insulin-title"
            className="flex flex-col gap-3"
          >
            <h2 id="entry-insulin-title" className={groupTitle}>
              <span aria-hidden="true" className={groupMark}>
                <Syringe className="size-5.5" strokeWidth={2} />
              </span>
              Insulina que te pusiste
            </h2>
            <InsulinRows
              rapid={{
                text: rapidText,
                shownError: rowErrors.rapid,
                loaded: loadedInsulin(correcting, 'rapid'),
              }}
              basal={{
                text: basalText,
                shownError: rowErrors.basal,
                loaded: loadedInsulin(correcting, 'basal'),
              }}
              mealResult={items.length > 0 ? result : null}
              rapidWarning={
                rapidWarning === null
                  ? null
                  : mealLiveWarningMessage(rapidWarning)
              }
              shown={shownRows}
              showLastBasal={correcting === null}
              onTextChange={setRowText}
              onShownErrorChange={setRowError}
            />
          </section>
        )}

        <div className="flex flex-col gap-4">
          <SaveSection
            warnings={warnings}
            reviewButtonRef={reviewButtonRef}
            saveButtonRef={saveButtonRef}
            onReview={review}
            onSaveAnyway={save}
            blockedProblem={blockedProblem}
            saveFailed={saveEntry.isError}
            saving={saving}
            onSave={handleSave}
          />
        </div>
      </fieldset>

      {/* Outside the fieldset, which is inert while it is open. */}
      {searchOpen && (
        <FoodSearchSheet
          foods={foods}
          tableFoods={tableFoods}
          recents={recents}
          onPick={handlePick}
          onClose={closeSearch}
        />
      )}
    </>
  )
}
