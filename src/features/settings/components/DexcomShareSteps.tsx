import { Step } from './SetupSteps.tsx'

/**
 * The two steps to share the glucose in the app of Dexcom (UX-224): before
 * connecting, and in the sensor screen while no reading arrives (UX-229).
 * Whoever uses them gives the card around. No link: it is done in the app
 * of Dexcom, which the user already has.
 */
export function DexcomShareSteps() {
  return (
    <ol>
      <Step
        number={1}
        title="Prendé Compartir"
        text="En la app de Dexcom, abrí Compartir (en la G7 está en Conexiones)."
      />
      <Step
        number={2}
        title="Invitá a un seguidor"
        text="Hace falta al menos uno. Puede ser alguien de tu familia, o vos con otro email."
      />
    </ol>
  )
}
