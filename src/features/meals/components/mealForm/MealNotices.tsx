import { Link } from 'react-router'
import { Notice } from '../../../../components/Notice.tsx'
import { button } from '../../../../components/styles.ts'
import type { InitialEntryForm } from '../../storedDraft.ts'

type Props = {
  /** The alert of the maximum dose is not set up yet. */
  doseAlertMissing: boolean
  notUsableFood: InitialEntryForm['notUsableFood']
}

/**
 * The notices over the meal: the maximum dose alert not set up and a food
 * from the photo that could not be added.
 */
export function MealNotices({ doseAlertMissing, notUsableFood }: Props) {
  return (
    <>
      {doseAlertMissing && (
        <Notice tone="warning">
          <p>
            Todavía no configuraste la alerta de dosis máxima: si una dosis es
            alta, la app no te va a avisar.
          </p>
          <Link to="/settings" className={`${button.text} self-start`}>
            Ir a Configuración
          </Link>
        </Notice>
      )}

      {notUsableFood !== null && (
        <Notice tone="warning">
          <p role="status">
            {`Guardaste “${notUsableFood.name}”. Para usarlo en una comida, cargá cuánto rinde al cocinarlo.`}
          </p>
          <Link
            to={`/foods/${notUsableFood.id}/edit`}
            className={`${button.text} self-start`}
          >
            Cargar cuánto rinde
          </Link>
        </Notice>
      )}
    </>
  )
}
