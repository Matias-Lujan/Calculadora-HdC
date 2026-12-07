# Prueba del atajo de ejercicio (M22, tanda 1)

Prueba hecha a mano en el iPhone (iOS 26) con un Apple Watch, el 2026-12-05 y el 2026-12-07. El objetivo era saber si la app Atajos puede leer cada entrenamiento y mandarlo sola, antes de escribir código.

## Qué se probó y qué pasó

| Prueba | Resultado |
|---|---|
| Automatización "When Any workout Is Ended", con "Run Immediately" y sin "Notify When Run" | Corre sola al terminar el entrenamiento, con el iPhone bloqueado o no, sin pedir confirmación. |
| Qué recibe el atajo de ese disparador (*Shortcut Input*) | Nada: llega vacío. No trae tipo, horas ni calorías. |
| Leer entrenamientos con las acciones propias de Atajos | No se puede: *Find Health Samples* no ofrece el tipo "Workouts", tampoco en iOS 26. |
| Leer las calorías activas (*Find Health Samples*, Active Energy) de los últimos 30 minutos | No sirve: el filtro de fecha compara solo el día, no la hora. "Entre 23:41 y 00:11" trae todo el día anterior, y "entre 23:04 y 23:34" del mismo día no trae nada. |
| Acción **Find Workout** de la app **Actions** (Sindre Sorhus, gratis), con el iPhone desbloqueado | Trae el entrenamiento recién terminado, sin esperar a que el reloj sincronice. |
| La misma acción desde la automatización, con el iPhone bloqueado | Falla: "The action "Find Workout" could not run because an unknown error occurred". iOS no deja leer Salud con el teléfono bloqueado, y eso vale para cualquier app o atajo. |

## Qué devuelve Find Workout

Cada entrenamiento trae: Identifier (único), Workout Type, Start Date, End Date, Duration, Elapsed Time, Active Calories (kcal), Total Energy Burned, Average Heart Rate (bpm), Energy per Hour, Energy per Kilometer, Total Distance, Average Speed, Flights Climbed, Source Name, Source Bundle Identifier, Device Name, Device Model, Recording Method, Is Indoor, Was User Entered, Is From Watch e Is from Third-Party App.

Se puede ordenar por fecha de inicio (la más reciente primero) y limitar la cantidad.

La app Actions pide permiso de lectura de Salud por tipo de dato (Workouts, Active Energy, Heart Rate, Flights Climbed y Resting Energy). Antes de instalarla se revisó: desarrollador conocido, publicada desde 2021, gratis y sin compras, y según la etiqueta de la App Store solo junta informes de fallos sin vincularlos al usuario.

## Cómo queda el atajo

1. **Dos disparadores** que corren el mismo atajo, los dos con "Run Immediately":
   - al terminar cualquier entrenamiento (sirve si el iPhone está desbloqueado);
   - al abrir WhatsApp, una app que se abre seguido, para mandar lo que quedó pendiente con el iPhone bloqueado.
2. El atajo busca con **Find Workout** los entrenamientos del último día y los manda a la app.
3. La app descarta los repetidos por el **Identifier**, porque el mismo entrenamiento llega varias veces.

Cada corrida dura uno o dos segundos y no queda nada corriendo atrás.

Datos a guardar: el Identifier, el tipo, el inicio, el fin y las calorías activas. Lo demás (distancia, pulso, etc.) queda para decidir en la tanda 2.

## Descartado

- **Solo con Atajos**: guardar la hora de inicio con un disparador al empezar y sumar las calorías hasta el fin, muestra por muestra. Funciona en cualquier duración, pero no trae el entrenamiento: el tipo saldría de armar una automatización por cada tipo.
- **Convertir la app web en app de iPhone**: necesita una Mac, la cuenta de desarrollador de Apple (pago anual) y no resuelve el bloqueo.
- **Health Auto Export**: manda los datos de Salud a un servidor, pero con suscripción y con la misma limitación del bloqueo.

## Fuentes

- [Actions: Additional actions for the Shortcuts app](https://sindresorhus.com/actions)
- [Find Health Samples, de Matthew Cassinelli](https://matthewcassinelli.com/actions/find-health-samples/)
- [Event triggers in Shortcuts, Apple Support](https://support.apple.com/guide/shortcuts/event-triggers-apd932ff833f/9.0/ios/26)
- [Schedule an automation using Shortcuts, Health Auto Export](https://help.healthyapps.dev/en/health-auto-export/automations/schedule-automations-using-shortcuts/)
