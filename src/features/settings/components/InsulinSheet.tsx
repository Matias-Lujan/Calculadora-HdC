import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Notice } from '../../../components/Notice.tsx'
import { Sheet } from '../../../components/Sheet.tsx'
import { button, field, group, press } from '../../../components/styles.ts'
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
 * The brand of an insulin (spec §6.8, UX-140, form A): a sheet with
 * "Ninguna" first, the brands of its type in alphabetical order with the
 * drug in small under each, and "Otra" last. Tapping one saves it, alone
 * (UX-145), and the sheet closes when the server confirms; if it fails,
 * the sheet stays with the error and the choice saved before. "Otra" opens
 * a field right there, saved with "Listo" (empty, "Ninguna").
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
  const otherFieldRef = useRef<HTMLInputElement>(null)
  const busy = updateSettings.isPending

  // A tap on "Otra" opens its field with the focus in it.
  useEffect(() => {
    if (otherOpen) otherFieldRef.current?.focus()
  }, [otherOpen])

  const chosen = sending !== undefined ? sending : savedName
  const chosenBrand = chosen === null ? undefined : insulinBrand(kind, chosen)
  const otherChosen =
    otherOpen || (chosen !== null && chosenBrand === undefined)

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

  function choose(name: string | null) {
    setOtherOpen(false)
    save(name)
  }

  function handleOther(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    save(normalizeInsulinName(kind, otherText))
  }

  const row = `flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left disabled:opacity-60 ${press}`

  return (
    <Sheet labelledBy={titleId} onClose={onClose}>
      <h2 id={titleId} className="font-display text-xl font-semibold">
        {kind === 'basal' ? 'Insulina lenta' : 'Insulina rápida'}
      </h2>
      <div className="flex flex-col gap-2">
        <div className={group}>
          <div
            role="radiogroup"
            aria-labelledby={titleId}
            className="flex flex-col divide-y divide-line"
          >
            <Option
              className={row}
              checked={!otherChosen && chosen === null}
              disabled={busy}
              name="Ninguna"
              note={`Se ve “${insulinDisplayName(kind, undefined)}”`}
              onClick={() => choose(null)}
            />
            {INSULIN_BRANDS[kind].map((brand) => (
              <Option
                key={brand.name}
                className={row}
                checked={!otherChosen && chosenBrand === brand}
                disabled={busy}
                name={brand.name}
                note={brand.generic}
                onClick={() => choose(brand.name)}
              />
            ))}
            <Option
              className={row}
              checked={otherChosen}
              disabled={busy}
              name="Otra"
              note={
                !otherOpen && otherChosen && chosen !== null
                  ? chosen
                  : undefined
              }
              onClick={() => setOtherOpen(true)}
            />
          </div>
          {otherOpen && (
            <form
              className="flex items-center gap-2 px-4 py-3"
              onSubmit={handleOther}
              noValidate
            >
              {/* Labelled, without a text of example (UX-154). */}
              <label
                htmlFor={otherFieldId}
                className="shrink-0 text-base text-ink"
              >
                Nombre
              </label>
              <input
                ref={otherFieldRef}
                id={otherFieldId}
                type="text"
                maxLength={INSULIN_NAME_MAX_LENGTH}
                autoComplete="off"
                enterKeyHint="done"
                value={otherText}
                onChange={(event) => setOtherText(event.target.value)}
                className={`${field} min-w-0 flex-1`}
              />
              <button
                type="submit"
                className={`${button.primary} shrink-0`}
                disabled={busy}
              >
                Listo
              </button>
            </form>
          )}
        </div>
        {updateSettings.isError && (
          <Notice tone="error" role="alert">
            <p>{SAVE_ERROR_MESSAGE}</p>
          </Notice>
        )}
        <p className="px-4 text-xs text-ink-soft">
          Es solo el nombre que vas a ver en la app.
        </p>
      </div>
    </Sheet>
  )
}

type OptionProps = {
  className: string
  checked: boolean
  disabled: boolean
  name: string
  /** In small under the name: the drug, or the name of "Otra". */
  note?: string
  onClick: () => void
}

/** A row of the list: a round mark, the name and its note under it. */
function Option({
  className,
  checked,
  disabled,
  name,
  note,
  onClick,
}: OptionProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      aria-label={note === undefined ? name : `${name}, ${note}`}
      disabled={disabled}
      className={className}
      onClick={onClick}
    >
      <span
        aria-hidden="true"
        className={`flex size-5.5 shrink-0 items-center justify-center rounded-full border-2 ${
          checked ? 'border-accent' : 'border-line-strong'
        }`}
      >
        {checked && <span className="size-2.5 rounded-full bg-accent" />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span
          className={`text-base text-ink ${checked ? 'font-semibold' : ''}`}
        >
          {name}
        </span>
        {note !== undefined && (
          <span className="truncate text-xs text-ink-soft">{note}</span>
        )}
      </span>
    </button>
  )
}
