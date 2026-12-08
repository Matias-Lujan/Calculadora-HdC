import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type Ref,
} from 'react'
import { Notice } from '../../../components/Notice.tsx'
import { Sheet } from '../../../components/Sheet.tsx'
import {
  backLink,
  button,
  field,
  fieldLabel,
  group,
  groupNote,
  press,
  valueRow,
} from '../../../components/styles.ts'
import { SAVE_ERROR_MESSAGE } from '../../../lib/errors.ts'
import {
  INSULIN_BRANDS,
  INSULIN_NAME_MAX_LENGTH,
  insulinBrand,
  insulinDisplayName,
  normalizeInsulinName,
  savedInsulinName,
  type InsulinKind,
} from '../../../lib/insulins.ts'
import type { Settings } from '../../../lib/settings.ts'
import { useUpdateSettings } from '../queries.ts'

type Props = {
  kind: InsulinKind
  /** The settings in effect: the cache of useSettings. */
  saved: Settings
  /** Once the server confirms the save. */
  onSaved: () => void
  /** The ✕, Escape or a tap on the veil: closes without saving. */
  onClose: () => void
}

/**
 * The brand of an insulin (spec §6.8, UX-160, UX-177), as in the settings
 * of the iPhone: the title fixed on top and a list with "Ninguna", the
 * brands of its type in alphabetical order with the drug under each, and
 * "Otra… ›"; the chosen one with a tick on the right. Tapping one saves
 * it, alone (UX-165), and the sheet closes when the server confirms; if it
 * fails, the sheet stays with the error and the choice saved before.
 * "Otra…" opens, in the same sheet, a field "Nombre" saved with "Guardar"
 * (empty, "Ninguna").
 */
export function InsulinSheet({ kind, saved, onSaved, onClose }: Props) {
  const updateSettings = useUpdateSettings()
  const savedName = savedInsulinName(kind, saved)
  const savedIsOther =
    savedName !== null && insulinBrand(kind, savedName) === undefined
  // What is being saved, shown as chosen until the server answers.
  const [sending, setSending] = useState<string | null | undefined>(undefined)
  const [otherOpen, setOtherOpen] = useState(false)
  const [otherText, setOtherText] = useState(savedIsOther ? savedName : '')
  const titleId = useId()
  const otherFieldId = useId()
  const otherHintId = useId()
  const otherFieldRef = useRef<HTMLInputElement>(null)
  const otherRowRef = useRef<HTMLButtonElement>(null)
  // Only after going back, not when the sheet opens.
  const wentBack = useRef(false)
  const busy = updateSettings.isPending
  const kindName = insulinDisplayName(kind, undefined)

  // "Otra…" opens its field with the focus in it; "‹" goes back to "Otra…".
  useEffect(() => {
    if (otherOpen) otherFieldRef.current?.focus()
    else if (wentBack.current) otherRowRef.current?.focus()
  }, [otherOpen])

  const chosen = sending !== undefined ? sending : savedName
  const chosenBrand = chosen === null ? undefined : insulinBrand(kind, chosen)
  const otherChosen = chosen !== null && chosenBrand === undefined

  function save(name: string | null) {
    setSending(name)
    updateSettings.mutate(
      {
        userId: saved.user_id,
        values:
          kind === 'basal'
            ? { basal_insulin_name: name }
            : { rapid_insulin_name: name },
      },
      { onSuccess: onSaved, onSettled: () => setSending(undefined) },
    )
  }

  function handleOther(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    save(normalizeInsulinName(kind, otherText))
  }

  function goBack() {
    wentBack.current = true
    updateSettings.reset()
    setOtherOpen(false)
  }

  const error = updateSettings.isError && (
    <Notice tone="error" role="alert">
      <p>{SAVE_ERROR_MESSAGE}</p>
    </Notice>
  )

  if (otherOpen) {
    return (
      <Sheet
        labelledBy={titleId}
        onClose={onClose}
        header={
          <div className="flex flex-col gap-1">
            <button type="button" className={backLink} onClick={goBack}>
              <ChevronLeft aria-hidden="true" className="size-5" />
              {kindName}
            </button>
            <h2 id={titleId} className="font-display text-xl font-semibold">
              Otra insulina
            </h2>
          </div>
        }
      >
        <form className="flex flex-col gap-4" onSubmit={handleOther} noValidate>
          <div className="flex flex-col gap-2">
            {/* Labelled, without a text of example (UX-174). */}
            <label htmlFor={otherFieldId} className={fieldLabel}>
              Nombre
            </label>
            <input
              ref={otherFieldRef}
              id={otherFieldId}
              type="text"
              maxLength={INSULIN_NAME_MAX_LENGTH}
              autoComplete="off"
              enterKeyHint="done"
              aria-describedby={otherHintId}
              value={otherText}
              onChange={(event) => setOtherText(event.target.value)}
              className={field}
            />
            <p id={otherHintId} className="text-xs text-ink-soft">
              Hasta {INSULIN_NAME_MAX_LENGTH} letras.
            </p>
          </div>
          {error}
          <button
            type="submit"
            className={`${button.primary} w-full`}
            disabled={busy}
          >
            Guardar
          </button>
        </form>
      </Sheet>
    )
  }

  return (
    <Sheet
      labelledBy={titleId}
      onClose={onClose}
      header={
        <h2 id={titleId} className="font-display text-xl font-semibold">
          {kindName}
        </h2>
      }
    >
      <div className="flex flex-col gap-2">
        <div role="radiogroup" aria-labelledby={titleId} className={group}>
          <Option
            checked={chosen === null}
            disabled={busy}
            name="Ninguna"
            onClick={() => save(null)}
          />
          {INSULIN_BRANDS[kind].map((brand) => (
            <Option
              key={brand.name}
              checked={chosenBrand === brand}
              disabled={busy}
              name={brand.name}
              note={brand.generic}
              onClick={() => save(brand.name)}
            />
          ))}
          <Option
            ref={otherRowRef}
            checked={otherChosen}
            disabled={busy}
            name="Otra…"
            note={otherChosen ? (chosen ?? undefined) : undefined}
            opens
            onClick={() => {
              updateSettings.reset()
              setOtherOpen(true)
            }}
          />
        </div>
        {error}
        <p className={groupNote}>
          Se ve en el historial y en el gráfico en lugar de “{kindName}”.
        </p>
      </div>
    </Sheet>
  )
}

type OptionProps = {
  checked: boolean
  disabled: boolean
  name: string
  /** In gray under the name: the drug, or the name saved in "Otra…". */
  note?: string
  /** It opens the field of "Otra…": a "›" on the right. */
  opens?: boolean
  onClick: () => void
  ref?: Ref<HTMLButtonElement>
}

/** A row of the list: the name, its note under it and the tick on the right. */
function Option({
  checked,
  disabled,
  name,
  note,
  opens = false,
  onClick,
  ref,
}: OptionProps) {
  return (
    <button
      ref={ref}
      type="button"
      role="radio"
      aria-checked={checked}
      aria-label={note === undefined ? name : `${name}, ${note}`}
      disabled={disabled}
      className={`flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left disabled:opacity-60 ${press}`}
      onClick={onClick}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-base text-ink">{name}</span>
        {note !== undefined && (
          <span className="truncate text-xs text-ink-soft">{note}</span>
        )}
      </span>
      {checked && (
        <Check
          aria-hidden="true"
          className="size-5 shrink-0 text-accent"
          strokeWidth={2.5}
        />
      )}
      {opens && (
        <ChevronRight aria-hidden="true" className={valueRow.chevron} />
      )}
    </button>
  )
}
