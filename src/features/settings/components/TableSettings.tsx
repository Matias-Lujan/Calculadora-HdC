import { useId, useState } from 'react'
import { Notice } from '../../../components/Notice.tsx'
import { Switch } from '../../../components/Switch.tsx'
import { group, groupNote, valueRow } from '../../../components/styles.ts'
import { SAVE_ERROR_MESSAGE } from '../../../lib/errors.ts'
import {
  REFERENCE_TABLES,
  REFERENCE_TABLE_TEXTS,
  type ReferenceTable,
} from '../../../lib/referenceTables.ts'
import type { Settings } from '../../../lib/settings.ts'
import { toggledTables } from '../fields.ts'
import { useUpdateSettings } from '../queries.ts'
import { useSavedAt } from '../useSavedAt.ts'
import { GroupHeader } from './GroupHeader.tsx'

/**
 * The group "Tablas de alimentos" of Configuración (M26, spec §6.8): a
 * switch for each table the meal search takes foods from. As in "Gráfico"
 * (UX-165), each touch saves the list at once: while it saves, the switches
 * show what was touched and cannot be touched again; "✓ Guardado" appears
 * only when the server confirms, and if it fails, they go back to what was
 * saved. All can be off: the search shows only the user's own foods.
 */
export function TableSettings({ saved }: { saved: Settings }) {
  const updateSettings = useUpdateSettings()
  // What is being saved, shown on the switches until the server answers.
  const [sending, setSending] = useState<ReferenceTable[] | null>(null)
  const { savedAt, markSaved } = useSavedAt()
  const titleId = useId()
  const rowId = useId()

  const shown = sending ?? saved.reference_tables
  const busy = updateSettings.isPending

  function toggle(id: ReferenceTable) {
    const reference_tables = toggledTables(shown, id)
    setSending(reference_tables)
    updateSettings.mutate(
      { userId: saved.user_id, values: { reference_tables } },
      {
        onSuccess: markSaved,
        onSettled: () => setSending(null),
      },
    )
  }

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-2">
      <GroupHeader id={titleId} title="Tablas de alimentos" savedAt={savedAt} />
      <div className={group}>
        {REFERENCE_TABLES.map((id) => {
          const texts = REFERENCE_TABLE_TEXTS[id]
          const on = shown.includes(id)
          return (
            // The whole row is the switch (UX-163), as in the iPhone.
            <button
              key={id}
              type="button"
              role="switch"
              aria-checked={on}
              aria-labelledby={`${rowId}-${id}`}
              aria-describedby={`${rowId}-${id}-contents`}
              disabled={busy}
              className={valueRow.row}
              onClick={() => toggle(id)}
            >
              <span className="flex min-w-0 flex-1 flex-col text-left">
                <span id={`${rowId}-${id}`} className="text-base text-ink">
                  {texts.name}
                </span>
                <span
                  id={`${rowId}-${id}-contents`}
                  className="text-sm text-ink-soft"
                >
                  {texts.contents}
                </span>
              </span>
              <Switch on={on} />
            </button>
          )
        })}
      </div>
      {updateSettings.isError && (
        <Notice tone="error" role="alert">
          <p>{SAVE_ERROR_MESSAGE}</p>
        </Notice>
      )}
      <p className={groupNote}>
        Elegí de qué tablas salen los alimentos del buscador de la comida.
      </p>
    </section>
  )
}
