import { useId, useRef, useState } from 'react'
import { ValueRow } from '../../../components/ValueRow.tsx'
import { group } from '../../../components/styles.ts'
import { savedInsulinName, type InsulinKind } from '../../../lib/insulins.ts'
import type { Settings } from '../../../lib/settings.ts'
import { useSavedAt } from '../useSavedAt.ts'
import { GroupHeader } from './GroupHeader.tsx'
import { InsulinSheet } from './InsulinSheet.tsx'

const KINDS: readonly { kind: InsulinKind; label: string }[] = [
  { kind: 'rapid', label: 'Rápida' },
  { kind: 'basal', label: 'Lenta' },
]

/**
 * The group "Insulinas" of Configuración (spec §6.8, UX-160, UX-173): a
 * row for each insulin, "Rápida · Fiasp ›" ("Ninguna" without a brand),
 * that opens the sheet with its list of brands. Choosing one saves it,
 * alone (UX-165); when the server confirms, the sheet closes and
 * "✓ Guardado" appears next to the title.
 */
export function InsulinSettings({ saved }: { saved: Settings }) {
  const [open, setOpen] = useState<InsulinKind | null>(null)
  const { savedAt, markSaved } = useSavedAt()
  const titleId = useId()
  const rowRefs = useRef<Partial<Record<InsulinKind, HTMLButtonElement>>>({})

  function close() {
    if (open !== null) rowRefs.current[open]?.focus()
    setOpen(null)
  }

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-2">
      <GroupHeader id={titleId} title="Insulinas" savedAt={savedAt} />
      <div className={group}>
        {KINDS.map(({ kind, label }) => (
          <ValueRow
            key={kind}
            ref={(element) => {
              if (element !== null) rowRefs.current[kind] = element
            }}
            label={label}
            value={savedInsulinName(kind, saved) ?? 'Ninguna'}
            onClick={() => setOpen(kind)}
          />
        ))}
      </div>
      {open !== null && (
        <InsulinSheet
          kind={open}
          saved={saved}
          onClose={close}
          onSaved={() => {
            close()
            markSaved()
          }}
        />
      )}
    </section>
  )
}
