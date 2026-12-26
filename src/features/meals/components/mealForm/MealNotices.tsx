import { Link } from 'react-router'
import { Notice } from '../../../../components/Notice.tsx'
import { button } from '../../../../components/styles.ts'

type Props = {
  /** The alert of the maximum dose is not set up yet. */
  doseAlertMissing: boolean
}

/** The notice over the meal: the maximum dose alert is not set up. */
export function MealNotices({ doseAlertMissing }: Props) {
  if (!doseAlertMissing) return null
  return (
    <Notice tone="warning">
      <p>
        Todavía no configuraste la alerta de dosis máxima: si una dosis es alta,
        la app no te va a avisar.
      </p>
      <Link to="/settings" className={`${button.text} self-start`}>
        Ir a Configuración
      </Link>
    </Notice>
  )
}
