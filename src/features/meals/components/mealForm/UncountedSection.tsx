import { Check } from 'lucide-react'
import { useId } from 'react'
import { field, press } from '../../../../components/styles.ts'
import { UNCOUNTED_NOTES_MAX } from '../../mealDraft.ts'

type Props = {
  checked: boolean
  notesText: string
  onCheckedChange: (checked: boolean) => void
  onNotesChange: (notesText: string) => void
}

/** What the field says while it is empty, and its name for VoiceOver. */
const NOTES_LABEL = 'Qué comiste (opcional)'

/**
 * "No sé cuántos hidratos tiene" (M18, spec §6.6): something eaten without
 * counting it. A real checkbox, the whole row of 44 px checks it; checked,
 * the search goes away (in MealForm) and a single optional field shows up
 * under it, in the same place. Checking it focuses nothing and opens no
 * keyboard. Shown only while the meal has no foods.
 */
export function UncountedSection({
  checked,
  notesText,
  onCheckedChange,
  onNotesChange,
}: Props) {
  const notesId = useId()
  return (
    <>
      <label
        className={`flex min-h-11 items-center gap-3 text-[17px] text-ink ${press}`}
      >
        <span className="relative flex size-6 shrink-0">
          <input
            type="checkbox"
            checked={checked}
            aria-controls={checked ? notesId : undefined}
            aria-expanded={checked}
            onChange={(event) => onCheckedChange(event.target.checked)}
            className="peer size-6 appearance-none rounded-md border-2 border-line-strong bg-surface checked:border-accent checked:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          />
          <Check
            aria-hidden="true"
            strokeWidth={3}
            className="pointer-events-none absolute inset-0 m-auto hidden size-4 text-on-accent peer-checked:block"
          />
        </span>
        No sé cuántos hidratos tiene
      </label>
      {checked && (
        <input
          id={notesId}
          type="text"
          autoComplete="off"
          aria-label={NOTES_LABEL}
          placeholder={NOTES_LABEL}
          maxLength={UNCOUNTED_NOTES_MAX}
          value={notesText}
          onChange={(event) => onNotesChange(event.target.value)}
          className={field}
        />
      )}
    </>
  )
}
