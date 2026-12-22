export type LabelProgressStep = 'preparing' | 'uploading' | 'reading'

const TEXTS: Record<LabelProgressStep, string> = {
  preparing: 'Preparando la foto…',
  uploading: 'Subiendo la foto…',
  reading: 'Leyendo la etiqueta…',
}

/**
 * The wait of the photo (spec §6.1, UX-254): what is going on, in one text,
 * which VoiceOver announces when it changes.
 */
export function LabelProgress({ current }: { current: LabelProgressStep }) {
  return (
    <div aria-live="polite" className="py-2">
      <p className="font-semibold">{TEXTS[current]}</p>
      {current === 'reading' && (
        <p className="text-sm text-ink-soft">Puede tardar unos segundos.</p>
      )}
    </div>
  )
}
