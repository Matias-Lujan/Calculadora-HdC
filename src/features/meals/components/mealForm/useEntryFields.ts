import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useLocation, useNavigate } from 'react-router'
import { revealAndFocus } from '../../../../components/focusProblem.ts'
import {
  calculateMeal,
  type PositiveNumberError,
  type QuantityMode,
  type WeighedAs,
} from '../../../../domain/dose/index.ts'
import type { MealProblem } from '../../../../lib/errors.ts'
import type { MealFood } from '../../../../lib/foods.ts'
import type { Settings } from '../../../../lib/settings.ts'
import { FOOD_SEARCH_STATE, isFoodSearchState } from '../../foodSearchState.ts'
import {
  entryToSave,
  insulinUnitsError,
  newItemDraft,
  quantityError,
  removeItem,
  restoreItem,
  toDoseSettings,
  toMealItemInput,
  type EntryInput,
  type EntryTarget,
  type RemovedItem,
  type UncountedEntryDraft,
} from '../../mealDraft.ts'
import {
  entryChanged,
  newClientKey,
  nextItemKey,
  type KeyedEntry,
  type StoredEntryDraft,
} from '../../storedDraft.ts'
import type { EntryToSave, InsulinType, MealItemDraft } from '../../types.ts'
import { FOOD_SEARCH_INPUT_ID } from '../FoodSearchSheet.tsx'
import {
  ADD_FOOD_BUTTON_ID,
  SEARCH_FIELD_ID,
  problemElementId,
} from './formIds.ts'

// How long "Quitaste {nombre}." and its "Deshacer" stay (spec §6.6).
const UNDO_MS = 5000

/** The errors on screen of the rows of insulin, before any blur: none. */
const NO_ROW_ERRORS: Record<InsulinType, PositiveNumberError | null> = {
  rapid: null,
  basal: null,
}

type Options = {
  /** What the form starts with (a stored draft, or a saved entry to edit). */
  initial: StoredEntryDraft
  settings: Settings
  /** The insulin already saved that each row shows (none in "Anotar"). */
  loaded: EntryInput['loaded']
  /**
   * Whether a save is in progress right now (read in the handlers, so a
   * lock taken in this same tick counts).
   */
  isSaving: () => boolean
  /** Any change of what was entered: the caller closes its own notices. */
  onChange?: () => void
}

/**
 * What the user enters in "Anotar" or "Editar" (spec §6.6): the items, the
 * rows of insulin, "Sin contar hidratos", the errors on screen, the search
 * (with its entry in the browser history) and the key of the entry, renewed
 * with each change (spec §14 #85). It knows no storage nor mutation: the
 * caller keeps its draft and saves what submit hands it. The calculation is
 * derived in the render with calculateMeal (CLAUDE.md: no react-query for
 * the dose).
 */
export function useEntryFields({
  initial,
  settings,
  loaded,
  isSaving,
  onChange,
}: Options) {
  const location = useLocation()
  const navigate = useNavigate()
  const [items, setItems] = useState<MealItemDraft[]>(initial.items)
  // The quantity error each item shows: the one found on its last blur or
  // on the last "Guardar". It does not change while the user types
  // (CLAUDE.md).
  const [shownErrors, setShownErrors] = useState<
    Record<number, PositiveNumberError | null>
  >({})
  const nextKey = useRef(nextItemKey(initial.items))
  // The rows of insulin, as typed: empty is not noted.
  const [rapidText, setRapidText] = useState(initial.rapidText)
  const [basalText, setBasalText] = useState(initial.basalText)
  const [rowErrors, setRowErrors] = useState(NO_ROW_ERRORS)
  // The first problem the last "Guardar" found, named next to it.
  const [blockedProblem, setBlockedProblem] = useState<MealProblem | null>(null)
  // The item just removed, while "Deshacer" is offered (not kept in
  // sessionStorage).
  const [removed, setRemoved] = useState<RemovedItem | null>(null)
  const undoButtonRef = useRef<HTMLButtonElement>(null)

  // Something eaten without counting it, with what was typed; null for a
  // meal with foods, or none.
  const [uncounted, setUncounted] = useState<UncountedEntryDraft | null>(
    initial.uncounted,
  )
  // What was typed in "Qué comiste" before unchecking "Sin contar
  // hidratos": not saved nor kept in the draft, only here in case it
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

  // The mark of the open search is used once: the navigation state that
  // carried it is removed, without a new entry (it would survive a reload).
  const [openedOnSearch] = useState(() => isFoodSearchState(location.state))
  const [path] = useState(location.pathname)
  useEffect(() => {
    if (!openedOnSearch) return
    // preventScrollReset: the new history entry would scroll to the top.
    void navigate(path, {
      replace: true,
      state: null,
      preventScrollReset: true,
    })
  }, [openedOnSearch, path, navigate])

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

  const inputs = useMemo(() => items.map(toMealItemInput), [items])
  const result = useMemo(
    () => calculateMeal(inputs, toDoseSettings(settings)),
    [inputs, settings],
  )

  // Any change closes the notices of the last "Guardar". The error of a
  // failed save stays until the next one.
  function touch() {
    setBlockedProblem(null)
    onChange?.()
  }

  // Picked in the search or in "Recientes". The new field has to be in the
  // DOM before focusing it, and the focus has to happen inside the tap: iOS
  // only opens the keyboard that way. The search closes in the same render,
  // and its entry leaves the browser history.
  function pick(food: MealFood) {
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
    if (isSaving() || leavingSearchRef.current) return
    searchOpenerRef.current = openerId
    flushSync(() => setSearchOpen(true))
    document.getElementById(FOOD_SEARCH_INPUT_ID)?.focus()
    if (!searchInHistory) {
      void navigate(location.pathname, {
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

  function updateItem(key: number, change: Partial<MealItemDraft>) {
    touch()
    setItems((current) =>
      current.map((item) => (item.key === key ? { ...item, ...change } : item)),
    )
  }

  function changeQuantity(key: number, text: string) {
    updateItem(key, { quantityText: text })
  }

  function setShownError(key: number, error: PositiveNumberError | null) {
    setShownErrors((current) => ({ ...current, [key]: error }))
  }

  function changeMode(key: number, mode: QuantityMode) {
    updateItem(key, { quantityMode: mode, quantityText: '' })
    setShownError(key, null)
  }

  // The number stays: it is what the scale said, and only the word was
  // wrong (UX-255). The carbs are calculated again.
  function changeWeighedAs(key: number, weighedAs: WeighedAs) {
    updateItem(key, { weighedAs })
  }

  // No confirmation: "Quitaste {nombre}." with "Deshacer" for a while.
  // The notice takes the place of the card, and the focus goes to its
  // "Deshacer" (the ✕ that had it is gone).
  function remove(key: number) {
    const next = removeItem(items, key)
    flushSync(() => {
      touch()
      setItems(next.items)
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

  // "Sin contar hidratos" (M18): checked, the search gives its
  // place to "Qué comiste", with what was typed before unchecking it;
  // unchecked, that text stays aside and is not saved. Nothing gets the
  // focus.
  function changeNotes(notesText: string) {
    touch()
    setUncounted({ notesText })
  }

  function changeUncounted(checked: boolean) {
    if (isSaving()) return
    touch()
    if (checked) {
      setRemoved(null)
      setUncounted({ notesText: parkedNotes })
    } else {
      setParkedNotes(uncounted?.notesText ?? '')
      setUncounted(null)
    }
  }

  /**
   * After a save: an empty form, with a new key. Right away (the change of
   * the entry gives another one too, a render later): the save of an
   * earlier sheet must stop matching.
   */
  function clear() {
    setItems([])
    setRemoved(null)
    setShownErrors({})
    setRapidText('')
    setBasalText('')
    setRowErrors(NO_ROW_ERRORS)
    setUncounted(null)
    setParkedNotes('')
    setClientKey(newClientKey())
  }

  /**
   * "Guardar": shows every pending error, even in fields the user did not
   * visit, and hands the entry to save to onEntry, or goes to the first
   * problem. The caller checks first that nothing is being saved.
   */
  function submit(
    target: EntryTarget,
    onEntry: (entry: EntryToSave) => void,
  ): void {
    // Built before the caller takes its lock: if one of its invariants
    // throws, the lock must not stay on.
    const built = entryToSave(
      { items, result, uncounted, rapidText, basalText, loaded },
      settings,
      clientKey,
      target,
    )
    const problem = 'problem' in built ? built : null
    // Rendered right away: the errors have to be on screen before going to
    // the first one, inside the tap (iOS only opens the keyboard that way).
    flushSync(() => {
      touch()
      setShownErrors(
        Object.fromEntries(
          items.map((item, index) => [
            item.key,
            quantityError(item.quantityText, result.items[index]),
          ]),
        ),
      )
      setRowErrors({
        rapid: insulinUnitsError(rapidText, loaded.rapid),
        basal: insulinUnitsError(basalText, loaded.basal),
      })
      setBlockedProblem(problem?.problem ?? null)
    })

    if ('problem' in built) {
      // Nothing written: only the message next to "Guardar"; the focus
      // stays where it is.
      const id = problemElementId(built.problem, built.itemKey)
      if (id === null) return
      const element = document.getElementById(id)
      // A problem of the meal itself is in the dose display, always in
      // sight on top (UX-233): scrolling to it would only move the page.
      if (built.problem.code === 'MEAL') {
        element?.focus({ preventScroll: true })
      } else {
        revealAndFocus(element)
      }
      return
    }
    // The warnings (spec §8.5) are already in sight: they do not ask for a
    // confirmation (decisiones #169).
    onEntry(built.entry)
  }

  return {
    settings,
    loaded,
    items,
    inputs,
    result,
    uncounted,
    parkedNotes,
    rapidText,
    basalText,
    clientKey,
    shownErrors,
    rowErrors,
    blockedProblem,
    removed,
    undoButtonRef,
    searchOpen,
    pick,
    openSearch,
    closeSearch,
    changeQuantity,
    setShownError,
    changeMode,
    changeWeighedAs,
    remove,
    undoRemove,
    setRowText,
    setRowError,
    changeNotes,
    changeUncounted,
    clear,
    submit,
  }
}

/** What useEntryFields gives, for EntryFields to draw. */
export type EntryFieldsState = ReturnType<typeof useEntryFields>
