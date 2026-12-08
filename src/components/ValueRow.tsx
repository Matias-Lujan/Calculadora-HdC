import { ChevronRight } from 'lucide-react'
import { useId, type Ref } from 'react'
import { valueRow } from './styles.ts'

type Props = {
  label: string
  value: string
  /** The value is missing: it goes in the color of a warning ("Completar"). */
  missing?: boolean
  onClick: () => void
  ref?: Ref<HTMLButtonElement>
}

/**
 * A row of a group that opens a sheet (UX-153): "Alerta de dosis · más de
 * 15 unidades ›". VoiceOver reads the label and the value ("Alerta de
 * dosis, más de 15 unidades, botón").
 */
export function ValueRow({
  label,
  value,
  missing = false,
  onClick,
  ref,
}: Props) {
  const id = useId()
  return (
    <button
      ref={ref}
      type="button"
      aria-labelledby={`${id}-label ${id}-value`}
      aria-haspopup="dialog"
      className={valueRow.row}
      onClick={onClick}
    >
      <span id={`${id}-label`} className={valueRow.label}>
        {label}
      </span>
      <span
        id={`${id}-value`}
        className={missing ? valueRow.missing : valueRow.value}
      >
        {value}
      </span>
      <ChevronRight aria-hidden="true" className={valueRow.chevron} />
    </button>
  )
}
