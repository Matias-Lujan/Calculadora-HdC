import { useId, useRef, useState } from 'react'
import { Notice } from '../../../components/Notice.tsx'
import { Sheet } from '../../../components/Sheet.tsx'
import { ValueRow } from '../../../components/ValueRow.tsx'
import { group, groupNote } from '../../../components/styles.ts'
import type { Settings } from '../../../lib/settings.ts'
import { DOSE_FIELDS, doseRowValues } from '../fields.ts'
import { ratioSavedText } from '../ratio.ts'
import type { SettingsValues } from '../types.ts'
import { useSavedAt } from '../useSavedAt.ts'
import { GroupHeader } from './GroupHeader.tsx'
import { SettingsForm } from './SettingsForm.tsx'

type FieldName = keyof SettingsValues

/**
 * The group "Dosis" of Configuración (spec §6.8, UX-153): the ratio and the
 * two alerts, each a row with its value in words. Any of them opens the
 * sheet with the three fields and "Guardar" (until UX-155 gives each its
 * own sheet). When the server confirms, the sheet closes, the rows show
 * the new values and "✓ Guardado" appears next to the title; a new ratio
 * also says so under the list, until the sheet opens again.
 */
export function DoseSettings({ saved }: { saved: Settings }) {
  const [open, setOpen] = useState<FieldName | null>(null)
  const { savedAt, markSaved } = useSavedAt()
  const [ratioSaved, setRatioSaved] = useState(false)
  const titleId = useId()
  const sheetTitleId = useId()
  const rowRefs = useRef<Partial<Record<FieldName, HTMLButtonElement>>>({})
  const rows = doseRowValues(saved)

  function close() {
    if (open !== null) rowRefs.current[open]?.focus()
    setOpen(null)
  }

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-2">
      {/* Above the group (UX-153). It goes as soon as the server confirms
          the save. */}
      {saved.max_dose_warning_units === null && (
        <Notice tone="warning">
          <p>
            Para empezar, completá hasta cuántas unidades de rápida avisar. Si
            escribís más que eso, la app te lo marca en el momento, sin
            frenarte.
          </p>
        </Notice>
      )}
      <GroupHeader id={titleId} title="Dosis" savedAt={savedAt} />
      <div className={group}>
        {DOSE_FIELDS.map(({ name, label }) => (
          <ValueRow
            key={name}
            ref={(element) => {
              if (element !== null) rowRefs.current[name] = element
            }}
            label={label}
            value={rows[name].text}
            missing={rows[name].missing}
            onClick={() => {
              setRatioSaved(false)
              setOpen(name)
            }}
          />
        ))}
      </div>
      <p className={groupNote}>
        Las alertas te marcan lo que pase de estos valores. No te frenan.
      </p>
      {ratioSaved && (
        <Notice tone="success" role="status">
          <p>{ratioSavedText(saved.carb_ratio_g_per_unit)}</p>
        </Notice>
      )}
      {open !== null && (
        <Sheet labelledBy={sheetTitleId} onClose={close}>
          <h2 id={sheetTitleId} className="font-display text-xl font-semibold">
            Dosis
          </h2>
          <SettingsForm
            saved={saved}
            focusField={open}
            onSaved={(changedRatio) => {
              close()
              markSaved()
              setRatioSaved(changedRatio)
            }}
          />
        </Sheet>
      )}
    </section>
  )
}
