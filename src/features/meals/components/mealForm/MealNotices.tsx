import { Link } from 'react-router'
import { Notice } from '../../../../components/Notice.tsx'
import { button } from '../../../../components/styles.ts'
import { mealCopySkipMessage } from '../../../../lib/errors.ts'
import { ofMealMoment } from '../../eatenAt.ts'
import type { InitialEntryForm } from '../../storedDraft.ts'
import { COPY_NOTICE_ID } from './formIds.ts'

type Props = {
  /** The alert of the maximum dose is not set up yet. */
  doseAlertMissing: boolean
  copyNotice: InitialEntryForm['copyNotice']
  notUsableFood: InitialEntryForm['notUsableFood']
  now: Date
}

/**
 * The notices over the meal: the maximum dose alert not set up, the notices
 * of a saved meal just loaded and a food from the photo that could not be
 * added.
 */
export function MealNotices({
  doseAlertMissing,
  copyNotice,
  notUsableFood,
  now,
}: Props) {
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

      {copyNotice !== null &&
        (copyNotice.repeatedFrom !== null || copyNotice.skipped.length > 0) && (
          <div
            id={COPY_NOTICE_ID}
            tabIndex={-1}
            role="status"
            className="flex flex-col gap-3"
          >
            {copyNotice.repeatedFrom !== null && (
              <Notice tone="info">
                <p>
                  {`Copiaste la comida ${ofMealMoment(copyNotice.repeatedFrom, now)}. Revisá las cantidades antes de guardar.`}
                </p>
              </Notice>
            )}
            {copyNotice.skipped.length > 0 && (
              <Notice tone="warning">
                {copyNotice.skipped.map((item, index) => (
                  <p key={index}>
                    {mealCopySkipMessage(item.foodName, item.reason)}
                  </p>
                ))}
              </Notice>
            )}
          </div>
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
