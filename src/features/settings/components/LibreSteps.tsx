import { OutsideLink, Step } from './SetupSteps.tsx'

/** LibreLinkUp, the app where the user accepts their own invitation. */
const LIBRELINKUP_APP_STORE_URL = 'https://apps.apple.com/app/id1234323923'

/**
 * The two steps to share the glucose with oneself in LibreLink (UX-198):
 * before connecting, and again when the account does not share it
 * (UX-200). Whoever uses them gives the card around.
 */
export function LibreSteps() {
  return (
    <ol>
      <Step
        number={1}
        title="En LibreLink"
        text="Menú › Aplicaciones conectadas › LibreLinkUp › Agregar contacto. Poné tu propio email."
      />
      <Step
        number={2}
        title="En LibreLinkUp"
        text="Instalá la app, entrá con la misma cuenta y aceptá la invitación."
      >
        <OutsideLink href={LIBRELINKUP_APP_STORE_URL}>
          Abrir el App Store
        </OutsideLink>
      </Step>
    </ol>
  )
}
