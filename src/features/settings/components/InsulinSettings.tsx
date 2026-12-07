import { Check, ChevronRight, Syringe } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import {
  basalCircle,
  group,
  groupTitle,
  markCircle,
  press,
} from '../../../components/styles.ts'
import { savedInsulinName, type InsulinKind } from '../../../lib/insulins.ts'
import type { Settings } from '../../../lib/settings.ts'
import { InsulinSheet } from './InsulinSheet.tsx'

/** How long "✓ Guardado" stays next to the title of the group (UX-145). */
const SAVED_VISIBLE_MS = 2000

const KINDS: readonly { kind: InsulinKind; label: string }[] = [
  { kind: 'rapid', label: 'Rápida' },
  { kind: 'basal', label: 'Lenta' },
]

/**
 * The group "Tus insulinas" of Configuración (spec §6.8, UX-140): a row
 * for each insulin, "Rápida — Fiasp ›", that opens the sheet with its list
 * of brands. Choosing one saves it, alone (UX-145); when the server
 * confirms, the sheet closes and "✓ Guardado" appears next to the title.
 */
export function InsulinSettings({ saved }: { saved: Settings }) {
  const [open, setOpen] = useState<InsulinKind | null>(null)
  // When the last save was confirmed: "✓ Guardado" while it is not null.
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const titleId = useId()
  const rowId = useId()
  const rowRefs = useRef<Partial<Record<InsulinKind, HTMLButtonElement>>>({})

  useEffect(() => {
    if (savedAt === null) return
    const timer = setTimeout(() => setSavedAt(null), SAVED_VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [savedAt])

  function close() {
    if (open !== null) rowRefs.current[open]?.focus()
    setOpen(null)
  }

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <h2 id={titleId} className={groupTitle}>
          Tus insulinas
        </h2>
        <p role="status" className="px-4 text-xs text-success">
          {savedAt !== null && (
            <span
              key={savedAt}
              className="inline-flex items-center gap-1 motion-safe:animate-fade"
            >
              <Check aria-hidden="true" className="size-3.5" />
              Guardado
            </span>
          )}
        </p>
      </div>
      <div className={group}>
        {KINDS.map(({ kind, label }) => {
          const name = savedInsulinName(kind, saved) ?? 'Sin nombre'
          return (
            <button
              key={kind}
              ref={(element) => {
                if (element !== null) rowRefs.current[kind] = element
              }}
              type="button"
              aria-labelledby={`${rowId}-${kind} ${rowId}-${kind}-name`}
              aria-haspopup="dialog"
              className={`flex min-h-13 w-full items-center gap-3 px-4 py-2.5 text-left ${press}`}
              onClick={() => setOpen(kind)}
            >
              <span className={kind === 'basal' ? basalCircle : markCircle}>
                <Syringe aria-hidden="true" className="size-4" />
              </span>
              <span id={`${rowId}-${kind}`} className="text-base text-ink">
                {label}
              </span>
              <span
                id={`${rowId}-${kind}-name`}
                className="min-w-0 flex-1 truncate text-right text-base text-ink-soft"
              >
                {name}
              </span>
              <ChevronRight
                aria-hidden="true"
                className="shrink-0 text-ink-soft"
              />
            </button>
          )
        })}
      </div>
      {open !== null && (
        <InsulinSheet
          kind={open}
          saved={saved}
          onClose={close}
          onSaved={() => {
            close()
            setSavedAt(Date.now())
          }}
        />
      )}
    </section>
  )
}
