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

## Cómo se arma el atajo que se comparte (tanda 4)

El atajo se arma una sola vez y se comparte con un link de iCloud. Quien lo instala pega su clave cuando Atajos se la pide, y después crea las dos automatizaciones (esas no se pueden compartir). Los nombres de las acciones van como los muestra el iPhone en inglés.

**Antes**: tener instalada la app **Actions** y haberla abierto una vez, con el permiso de Salud para entrenamientos y energía activa.

**El atajo** (app Atajos → "+"), nombre "Ejercicio a Calculadora HdC":

1. **Text**: la clave de Configuración → Ejercicio. Es lo único que cambia de una persona a otra.
2. **Find Workout** (de Actions): ordenado por fecha de inicio, el más reciente primero (*Sort by Start Date, Latest First*), con límite de 5. Si ofrece un filtro de fecha, "en el último día".
3. **Repeat with Each** sobre los entrenamientos que encontró. Adentro del bucle:
   1. **Format Date** con la fecha de inicio del entrenamiento (*Repeat Item → Start Date*, con el ícono 🔁; si se elige la de *Find Workout*, toma la de toda la lista y la app rechaza el pedido), formato **ISO 8601** y con la hora incluida (*Include ISO 8601 Time*). Tiene que dar algo como `2026-12-07T22:30:00-03:00`.
   2. Otro **Format Date** igual, con la fecha de fin (*End Date*).
   3. **Get Contents of URL**:
      - URL: `https://zoxlvutjqolwfjcsbtog.supabase.co/functions/v1/record-workout` (la de `prod`).
      - Method: **POST**.
      - Headers: `x-workout-key` = el **Text** del paso 1.
      - Request Body: **JSON**, con estos campos:

        | Campo | Tipo | Valor |
        |---|---|---|
        | `id` | Text | *Repeat Item → Identifier* |
        | `type` | Text | *Repeat Item → Workout Type* |
        | `start` | Text | la fecha del primer Format Date |
        | `end` | Text | la fecha del segundo Format Date |
        | `active_kcal` | **Number** | *Repeat Item → Active Calories* |
        | `total_distance` | Text | *Repeat Item → Total Distance* (por ejemplo "5,2 km"; si no está en km, la app no la muestra) |

        `active_kcal` tiene que ir como Number (sin el 0 que el campo trae escrito): si va como Text, la app rechaza el entrenamiento. Probado el 2026-12-08: con estos campos, la app responde `{"ok": true}`.
4. Correrlo una vez a mano (▶) y aceptar los permisos que pida: leer Salud y conectarse a `supabase.co` (*Always Allow*). Si no se aceptan acá, la automatización falla en silencio.

**Para compartirlo**, sin la clave propia adentro:

1. Duplicar el atajo y, en la copia, borrar la clave del paso 1.
2. En la copia, en los detalles del atajo (ⓘ), agregar una pregunta al importar (*Import Questions*, *Add Question*) para ese **Text**, con la pregunta "Pegá la clave de Configuración → Ejercicio".
3. Compartir la copia → **Copy iCloud Link**. Ese link va en Configuración.

**Las dos automatizaciones** (app Atajos → Automation → "+"), las dos con **Run Immediately** y sin *Notify When Run*:

1. **Workout** → *When Any Workout Is Ended* → el atajo.
2. **App** → *WhatsApp* → *Is Opened* → el atajo. Manda lo que quedó pendiente si el iPhone estaba bloqueado al terminar el entrenamiento.

Prueba rápida de que llega: hacer un entrenamiento corto en el reloj (o correr el atajo a mano) y mirar el gráfico de Hoy.

## Descartado

- **Solo con Atajos**: guardar la hora de inicio con un disparador al empezar y sumar las calorías hasta el fin, muestra por muestra. Funciona en cualquier duración, pero no trae el entrenamiento: el tipo saldría de armar una automatización por cada tipo.
- **Convertir la app web en app de iPhone**: necesita una Mac, la cuenta de desarrollador de Apple (pago anual) y no resuelve el bloqueo.
- **Health Auto Export**: manda los datos de Salud a un servidor, pero con suscripción y con la misma limitación del bloqueo.

## Fuentes

- [Actions: Additional actions for the Shortcuts app](https://sindresorhus.com/actions)
- [Find Health Samples, de Matthew Cassinelli](https://matthewcassinelli.com/actions/find-health-samples/)
- [Event triggers in Shortcuts, Apple Support](https://support.apple.com/guide/shortcuts/event-triggers-apd932ff833f/9.0/ios/26)
- [Schedule an automation using Shortcuts, Health Auto Export](https://help.healthyapps.dev/en/health-auto-export/automations/schedule-automations-using-shortcuts/)
