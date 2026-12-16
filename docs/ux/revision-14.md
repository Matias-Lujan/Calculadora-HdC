# Revisión 14 de UX: cada usuario conecta su sensor (M9)

Pedido del usuario (2026-12-15), tal cual: "Hace M9. Te doy permiso a crear nuevas sesiones. Termínalo de inicio a fin sin preguntarme nada". La elección la delegó: este informe propone **un solo camino, ya elegido**, para implementar. Las alternativas que se descartaron quedan escritas con su motivo (§4).

Qué se diseña: en Configuración, cómo la persona conecta su cuenta de LibreLink, ve que está conectada y la cambia o la desconecta; en Hoy, cómo se llega a conectarla desde "Todavía no conectaste tu sensor."; y si los errores de la cuenta en Hoy llevan a Configuración.

Capturas de referencia (de la revisión 13, `dev`; Configuración todavía sin el grupo de tablas de M26): `scripts/ux-screens/out/rev13/32-configuracion-full.png`, `52-glucosa-sin-lecturas.png` (Hoy sin sensor) y `33-ejercicio.png`. En esta copia del proyecto no se pudieron sacar capturas nuevas (no tiene `.env.local` ni las dependencias instaladas); para este pedido alcanzan las de la revisión 13 y el código.

Boceto (HTML, ancho de iPhone, siete pantallas lado a lado): `docs/ux/bocetos/m9-sensor.html`. Falta pasarlo a PNG para mirarlo desde el teléfono.

Las propuestas siguen desde la última usada (UX-196, revisión 13).

## 1. Resumen

**Elegidas (el usuario delegó la elección, 2026-12-15): UX-197 a UX-203.**

1. **UX-197, Un grupo "Conexiones" en Configuración**: el renglón nuevo "Sensor de glucosa" va junto al de "Ejercicio", porque los dos traen datos al gráfico de Hoy. Debajo del nombre dice en una línea cómo está: sin conectar, conectado o con algo para revisar.
2. **UX-198, Una pantalla propia, "Sensor de glucosa"**, como la de Ejercicio: qué hace, los dos pasos que hay que hacer antes en LibreLink (contados en palabras de todos los días) y el email y la contraseña de LibreLink.
3. **UX-199, Mientras comprueba y si no entra**: el botón dice "Conectando…" y abajo "Puede tardar hasta 20 segundos", para que nadie piense que se colgó; cada resultado tiene su mensaje y nunca se pierde lo escrito.
4. **UX-200, Conectado**: la pantalla confirma "Conectado" con la hora de la última lectura (la prueba de que anda), y deja cambiar de cuenta o volver a conectar si la contraseña dejó de andar.
5. **UX-201, Desconectar, con una pregunta antes**, que dice qué se borra; después, un aviso confirma que el email y la contraseña se borraron.
6. **UX-202, Hoy sin sensor: un botón "Conectar sensor"** debajo de "Todavía no conectaste tu sensor.", que lleva directo a la pantalla nueva.
7. **UX-203, Los errores de la cuenta en Hoy llevan a arreglarlos**: "Revisá el email y la contraseña guardados" se cambia (la persona no puede ver la contraseña guardada) por un texto que dice qué hacer, con un link a la pantalla del sensor.

Por prioridad: **Seguridad** 0 (nada de esto toca la dosis; las pantallas repiten "No cambia la dosis"), **Uso diario** 6 (UX-197 a UX-202), **Pulido** 1 (UX-203). Esfuerzo total: mediano.

## 2. Identidad y sistema visual

No cambia el sistema de las revisiones anteriores: se usan los mismos grupos de renglones de Configuración, los mismos pasos numerados de la pantalla Ejercicio, los mismos botones y avisos. Lo único nuevo es un **campo de contraseña con "Mostrar"**, que todavía no existía en la app: un campo como los demás, con un botón de texto "Mostrar" adentro, a la derecha (un "botón de texto" es un botón que se ve solo como palabra, sin recuadro).

La idea que guía todo: **conectar una cuenta es algo que se hace una vez y tiene que salir bien a la primera**. Por eso la pantalla explica antes lo único raro (que hay que "invitarse a uno mismo" en LibreLink), deja ver la contraseña antes de mandarla, avisa cuánto puede tardar y, cuando terminó, muestra una prueba concreta de que anda (la hora de la última lectura) en lugar de un "Conectado" a secas.

### Para implementar

Tokens que se usan (todos existen en `src/index.css`); contrastes calculados sobre `surface` (#ffffff) y, en modo oscuro, sobre `surface` (#1a1e24):

| Uso | Token | Claro | Oscuro |
|---|---|---|---|
| "Revisar" en el renglón (texto chico, 13 px seminegrita) | `warning` | #6b4200, 8,7:1 | #ffd27a, 11,7:1 |
| Tilde de "Conectado" | `success` | #1e6b3c, 6,5:1 | #9eddb0, alto |
| Texto secundario | `ink-soft` | #535862, más de 7:1 | #aab1bb |

Clases compartidas de `src/components/styles.ts`: `group`, `groupTitle`, `groupNote`, `valueRow`, `fieldLabel`, `field`, `button.primary`, `button.secondary`, `button.text`, `button.dangerText`, `button.danger`, `backLink`, `pageTitle`. Componentes: `Notice` (tonos error, advertencia y éxito), `Confirmation`, `FieldMessage`.

## 3. Propuestas

### UX-197, Un grupo "Conexiones" en Configuración

- **Pantallas**: Configuración (`scripts/ux-screens/out/rev13/32-configuracion-full.png`).
- **Qué se observa**: "Ejercicio" es hoy un renglón suelto, en un grupo sin título, entre "Tablas de alimentos" y "Cuenta". El sensor es lo mismo (algo de afuera que trae datos al gráfico), y con M27 van a venir más sensores.
- **Por qué importa**: lo que hace lo mismo va junto y con un nombre (ley de la región común, https://lawsofux.com/law-of-common-region/). Salud del iPhone y la mayoría de las apps de entrenamiento juntan "lo que se conecta" en un mismo lugar. Un nombre genérico ("Sensor de glucosa", no "LibreLink") deja lugar para Dexcom u otros sin cambiar la lista.
- **Propuesta**:
  - Un grupo nuevo, con título **"Conexiones"**, entre "Insulinas" y "Gráfico" (primero de dónde vienen los datos, después cómo se ven). Dos renglones: **"Sensor de glucosa"** y **"Ejercicio"** (el renglón de hoy, que se muda acá y deja de estar solo).
  - Debajo del grupo, la nota: **"Traen datos al gráfico de Hoy. No cambian la dosis."**
  - Los dos renglones tienen la misma forma: el nombre arriba, una segunda línea chica en gris que dice cómo está y "›". La segunda línea de "Sensor de glucosa":
    - sin cuenta conectada: **"Tu glucosa, en el gráfico de Hoy"** (como la de Ejercicio, que dice para qué sirve);
    - conectada y andando (hay lectura, el sensor no tiene lecturas, o un error pasajero como LibreLink que no responde): **"LibreLink · Conectado"**;
    - conectada pero con un problema de la cuenta que tiene que resolver la persona (contraseña que ya no entra, condiciones sin aceptar, cuenta que no comparte la glucosa): **"LibreLink · Revisar"**, con "Revisar" en ámbar y seminegrita, como el "Completar" de la alerta de dosis;
    - mientras no se sabe (cargando o sin respuesta todavía): sin segunda línea, solo el nombre.
  - Tocar el renglón abre la pantalla "Sensor de glucosa" (UX-198).
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: UX-198.
- **Cambia**: spec §6.8 (la lista de grupos pasa a "Dosis", "Insulinas", "Conexiones", "Gráfico", "Tablas de alimentos" y "Cuenta"; el renglón "Ejercicio" deja su grupo propio, UX-153).

#### Para implementar

- `SettingsPage.tsx`: un `section` con `h2` "Conexiones" (`groupTitle`), un `group` con el renglón del sensor y el de Ejercicio, y `groupNote` debajo. El grupo no depende de `useSettings`, así que se dibuja aunque la configuración esté cargando: las formas grises se parten en dos (`['h-48', 'h-32']` antes del grupo y `['h-60', 'h-40']` después), para que el grupo no salte de lugar.
- `WorkoutKeyCard.tsx` deja de envolver su renglón en un `section className={group}`: devuelve solo el `Link`, y el `group` lo pone la página. El renglón del sensor (componente nuevo, por ejemplo `SensorRow.tsx`) copia su forma: `valueRow.row` con `min-h-14`, nombre `text-base text-ink`, segunda línea `text-xs text-ink-soft`, `ChevronRight` con `valueRow.chevron`. "Revisar": `font-semibold text-warning`.
- El estado sale de la misma consulta de la glucosa (`useLatestGlucose({ live: false })`, que comparte la caché con Hoy): error `GLUCOSE_NOT_CONFIGURED` → sin conectar; error `GLUCOSE_LOGIN_FAILED`, `GLUCOSE_ACTION_NEEDED` o `GLUCOSE_NOT_SHARED` → revisar; datos, o error `GLUCOSE_UNAVAILABLE` u otro → conectado; sin datos ni error → sin segunda línea.
- VoiceOver (`aria-label` del link): "Sensor de glucosa, tu glucosa, en el gráfico de Hoy", "Sensor de glucosa, LibreLink, conectado" o "Sensor de glucosa, LibreLink, hay que revisarlo".

### UX-198, La pantalla "Sensor de glucosa"

- **Pantallas**: nueva, `/settings/sensor` (boceto, segunda pantalla). Se parece a Ejercicio (`rev13/33-ejercicio.png`).
- **Qué se observa**: conectar pide tres cosas que la persona no sabe de antemano: que la app solo funciona con FreeStyle Libre, que antes hay que "invitarse a uno mismo" en LibreLink y aceptar en la app LibreLinkUp, y que se le va a pedir la contraseña de otra cuenta (lo que genera desconfianza si no se explica).
- **Por qué importa**: explicar antes evita el error más probable (conectar sin haber compartido la glucosa y que Hoy diga "Tu cuenta no está compartiendo la glucosa"), y es la heurística de prevención de errores de Nielsen (https://www.nngroup.com/articles/ten-usability-heuristics/). Los nombres de los menús de LibreLink salen de la ayuda oficial de Abbott para Argentina (Aplicaciones conectadas → LibreLinkUp → Agregar contacto; https://www.freestyle.abbott/es-ar/support/conecto-librelinkup-usuario-aplicacion-librelink.html). Dejar ver la contraseña antes de mandarla y permitir pegarla es lo que recomienda GOV.UK (https://design-system.service.gov.uk/components/password-input/, https://design-system.service.gov.uk/patterns/passwords/).
- **Propuesta**: una pantalla aparte (no una hoja), como Ejercicio, porque tiene pasos para leer y un formulario con teclado: en una hoja, con el teclado abierto, casi no queda lugar.
  - Arriba, el link de volver: **"‹ Configuración"**; si se llegó desde Hoy (UX-202 o UX-203), **"‹ Hoy"**, que vuelve a Hoy.
  - Título: **"Sensor de glucosa"**.
  - Presentación: **"Tu glucosa aparece en Hoy, para tenerla a mano. No cambia la dosis. Por ahora, con el sensor FreeStyle Libre y su app, LibreLink."**
  - Sin cuenta conectada, dos bloques:
    1. Título de grupo **"Antes de conectar"**, y una tarjeta con una frase y dos pasos numerados (con la forma de los pasos de Ejercicio):
       - Frase: **"LibreLink comparte tu glucosa solo con quien invitás. Para que esta app la vea, invitate a vos mismo, una sola vez:"**
       - Paso 1, **"Invitate desde LibreLink"**: **"En la app LibreLink, abrí el menú y andá a Aplicaciones conectadas › LibreLinkUp › Agregar contacto. Poné tu propio email."**
       - Paso 2, **"Aceptá en LibreLinkUp"**: **"Bajá la app LibreLinkUp, entrá con tu misma cuenta y aceptá la invitación."**, con el botón **"Abrir el App Store ↗"** (secundario, como en Ejercicio).
    2. Título de grupo **"Tu cuenta de LibreLink"**, y una tarjeta con dos campos, uno debajo del otro, con el rótulo arriba:
       - **"Email"**: teclado de email, sin mayúscula automática ni corrector.
       - **"Contraseña"**: oculta, con **"Mostrar"** adentro, a la derecha, que la muestra y pasa a decir **"Ocultar"**. Se puede pegar.
       - Debajo de la tarjeta, la nota: **"Se guarda cifrada y solo se usa para leer tu glucosa. La app no te la vuelve a mostrar."**
    3. El botón principal **"Conectar"**, de ancho completo.
  - Errores de los campos, al salir del campo y al tocar "Conectar" (con el foco en el primero), debajo de cada uno: vacío, **"Completá este campo."**; un email sin "@" o sin nada después, **"Escribí el email completo, como nombre@ejemplo.com."**. No se valida nada más de la contraseña.
  - No hay pasos automáticos: la pantalla no se abre sola, el teclado no se abre solo y, después de conectar, la persona se queda en la pantalla (vuelve con "‹").
- **Prioridad**: Uso diario. **Esfuerzo**: M. **Depende de**: la acción "conectar" de la función.
- **Cambia**: spec §6.8 (pantalla nueva) y §6.9 ("Solo lo ve un usuario hasta M9" se va).

#### Para implementar

- Ruta `/settings/sensor`, en `src/features/settings/pages/` (por ejemplo `SensorPage.tsx`), con Hoy marcada en la barra (`src/lib/appTabs.ts`, como `/settings/exercise`). Las llamadas a la función van en `src/features/settings/api.ts` y sus hooks en `queries.ts` (`useMutation`), sin tocar otro feature por dentro.
- Volver: el link y el botón de Hoy navegan con estado de navegación (por ejemplo `{ from: 'today' }`); con ese estado, el link dice "Hoy" y va a `/`; sin él (o al recargar), "Configuración" y va a `/settings`. `backLink` con `ChevronLeft`.
- Presentación: `text-base text-ink`, 16 px debajo del título (el `gap-4` del encabezado, como Ejercicio). Entre bloques, `gap-6`.
- Pasos: el mismo componente o las mismas clases de los pasos de Ejercicio (número en cuadrado `accent-soft`, título 17 px seminegrita, frase en `ink-soft`). La frase de arriba va dentro de la tarjeta, con `px-4 pt-4`. El App Store: `https://apps.apple.com/app/id1234323923` (LibreLinkUp), `target="_blank"`, con el ícono de salida como en Ejercicio.
- Campos: rótulo con `fieldLabel` (`<label for>`), campo con `field`. Email: `type="email"`, `inputMode="email"`, `autoCapitalize="off"`, `autoCorrect="off"`, `spellCheck={false}`. Contraseña: `type="password"`/`"text"` según "Mostrar", `autoCapitalize="off"`, `autoCorrect="off"`, `spellCheck={false}`; "Mostrar"/"Ocultar" es un `button type="button"` de 44 × 44 como mínimo, `text-accent font-medium`, con `aria-pressed` y `aria-label` "Mostrar la contraseña" (el texto visible cambia; el nombre accesible no). `autoComplete="off"` en los dos, para que el iPhone no ofrezca la contraseña de esta app ni proponga guardar la de LibreLink en su lugar (a confirmar en el iPhone, §6).
- Errores de campo: `FieldMessage` con `aria-describedby`; foco al primero con error (`focusFirstInvalid`).
- La nota debajo de la tarjeta: `groupNote`.

### UX-199, Mientras comprueba y si no entra

- **Pantallas**: "Sensor de glucosa" (boceto, tercera pantalla).
- **Qué se observa**: conectar hace un login en LibreLink que puede tardar hasta unos 20 segundos y tiene cinco resultados posibles.
- **Por qué importa**: una espera larga sin explicación parece una app colgada; decir qué pasa y cuánto puede tardar es la primera heurística de Nielsen (visibilidad del estado del sistema). Ante un error, el formulario conserva lo que la persona cargó (regla de `CLAUDE.md`).
- **Propuesta**:
  - Al tocar "Conectar" con los dos campos bien: el botón pasa a **"Conectando…"** (deshabilitado), los campos quedan de solo lectura y "Mostrar" deshabilitado, y debajo del botón aparece, centrado y en gris, **"Comprobando tu cuenta con LibreLink. Puede tardar hasta 20 segundos."**. El link de volver sigue andando: si la persona se va, la comprobación termina igual y, si entró, la cuenta queda guardada.
  - Resultados:
    - **Entró**: la pantalla pasa a "conectado" (UX-200) con el aviso de éxito **"Listo, LibreLink quedó conectado. Tu glucosa aparece en Hoy en unos minutos."**.
    - **Email o contraseña incorrectos** (no se guarda nada): aviso de error arriba del botón, **"No se pudo entrar con ese email y esa contraseña. Revisá que sean los de tu cuenta de LibreLink."**. No dice cuál de los dos está mal (no lo sabe). Los dos campos conservan lo escrito.
    - **LibreLink pide aceptar sus condiciones** (se guarda igual): la pantalla pasa a "conectado" (UX-200) con un aviso de advertencia en lugar del de éxito: **"Se conectó, pero falta un paso: abrí la app LibreLinkUp, entrá con tu cuenta y aceptá sus condiciones. Después tu glucosa aparece sola en Hoy."**.
    - **LibreLink no responde o pidió esperar** (no se guarda): aviso de error, **"LibreLink no responde. Probá de nuevo en unos minutos."**; si vino la hora, **"LibreLink pidió esperar. Probá de nuevo a las 15:21."** (la hora de Argentina, redondeada para arriba al minuto, así no se prueba un segundo antes). El botón "Conectar" queda habilitado: probar antes no rompe nada.
    - **Sin conexión o error inesperado** (no se guarda): **"No se pudo comprobar la cuenta. Revisá tu conexión a internet y reintentá."**.
  - Cualquier cambio en un campo saca el aviso de error.
- **Prioridad**: Uso diario. **Esfuerzo**: M. **Depende de**: UX-198.
- **Cambia**: spec §6.8 (mensajes nuevos).

#### Para implementar

- Los textos, en `src/lib/errors.ts` (un mensaje por código que devuelva la acción "conectar"; los nombres de código los define el implementer con la función). La hora, con el mismo `Intl.DateTimeFormat` de Argentina que `glucoseRetryText` pero sin segundos, después de redondear para arriba al minuto (`Math.ceil(t / 60000) * 60000`).
- "Conectando…": `button.primary` con `disabled`; los campos con `readOnly` (no `disabled`, para que VoiceOver los siga leyendo). La línea de espera, `p role="status"` con `text-sm text-ink-soft text-center`, 8 px debajo del botón.
- Avisos: `Notice tone="error" role="alert"` arriba del botón; el de condiciones, `Notice tone="warning"`; el de éxito, `Notice tone="success" role="status"`. El de éxito queda hasta salir de la pantalla (no se va solo: la persona puede estar mirando para otro lado durante la espera).
- Al terminar bien (también con condiciones pendientes), se invalida la consulta de la glucosa (`glucoseKeys`), así Hoy y el renglón de Configuración se enteran enseguida (con `GLUCOSE_NOT_CONFIGURED` la consulta deja de repetirse, así que sin invalidar no se actualiza).
- El email que se manda va sin espacios alrededor (`trim`); la contraseña, tal cual.

### UX-200, Conectado

- **Pantallas**: "Sensor de glucosa" con cuenta (boceto, cuarta pantalla).
- **Qué se observa**: la app no muestra el email conectado (cuesta más y no hace falta) ni la contraseña; tiene que dar igual confianza de que está andando.
- **Por qué importa**: "Conectado" solo dice que se guardó; la hora de la última lectura dice que **funciona**, que es lo que a la persona le importa. Es la misma idea del "Último entrenamiento recibido" de Ejercicio (UX-155).
- **Propuesta**: con cuenta conectada, debajo de la presentación (sin la parte "Por ahora…" ni los pasos):
  - Título de grupo **"LibreLink"** y una tarjeta con **"✓ Conectado"** (la tilde en verde de guardado, el texto en seminegrita) y debajo, en gris, una línea según la glucosa:
    - con lectura: **"Última lectura: hace 3 min"** (el mismo "ahora" / "hace 5 min" / "hace más de una hora" de §6.9);
    - el sensor sin lecturas: **"El sensor no tiene lecturas por ahora."**;
    - LibreLink no responde: **"No se pudo leer la glucosa. Se vuelve a probar sola."**;
    - cargando: sin línea.
  - Si hay un problema de la cuenta, un aviso de advertencia debajo de la tarjeta, con el texto de Hoy (UX-203):
    - contraseña que ya no entra: **"No se pudo entrar a tu cuenta de LibreLink. Si cambiaste la contraseña, volvé a conectarla."**;
    - condiciones: **"LibreLink pide que aceptes sus condiciones. Abrí la app LibreLinkUp, entrá y aceptalas."**;
    - no comparte: **"Tu cuenta no está compartiendo la glucosa. Hacé estos dos pasos y se arregla sola:"**, y debajo, la misma tarjeta de pasos de UX-198.
  - Dos acciones, una debajo de la otra:
    - **"Cambiar de cuenta"** (botón secundario, de ancho completo); con la contraseña que no entra, dice **"Volver a conectar"**. Abre, en el lugar de las acciones, la tarjeta "Tu cuenta de LibreLink" de UX-198 (vacía), con la nota **"Si no entra, queda conectada la que estaba."**, el botón **"Conectar"** y debajo **"Cancelar"** (botón de texto, que la cierra sin cambiar nada). Conectar funciona igual que en UX-199; si entra, reemplaza la cuenta guardada.
    - **"Desconectar"** (botón de texto en rojo, como "Archivar"), UX-201.
- **Prioridad**: Uso diario. **Esfuerzo**: M. **Depende de**: UX-198, UX-199.
- **Cambia**: spec §6.8.

#### Para implementar

- Tarjeta: `group` con un bloque `px-4 py-3.5`; "✓" con `Check` de lucide en `text-success` (`aria-hidden`) y "Conectado" `font-semibold text-ink`; la línea en `text-sm text-ink-soft`. El "hace 3 min", con el helper que ya usa la glucosa (sin cuentas nuevas en el componente).
- Avisos: `Notice tone="warning"`. Los pasos repetidos: el mismo componente de UX-198.
- "Cambiar de cuenta" / "Volver a conectar": `button.secondary w-full`; al abrir el formulario, el foco va al campo "Email" (porque la persona lo pidió con un toque; no es un paso automático). "Cancelar": `button.text`, que devuelve el foco a "Cambiar de cuenta".
- El estado conectado o no sale de la consulta de la glucosa, como en UX-197; mientras no se sabe, una forma gris del alto de la tarjeta (`LoadingShapes`).

### UX-201, Desconectar, con una pregunta antes

- **Pantallas**: "Sensor de glucosa" con cuenta (boceto, quinta pantalla).
- **Por qué importa**: borrar la cuenta no se deshace (habría que volver a escribir la contraseña); una pregunta antes que diga qué se pierde es lo que la app ya hace con "Generar otra clave" y con borrar una comida (heurística de prevención de errores, NN/g).
- **Propuesta**:
  - "Desconectar" abre, en el lugar de las acciones, el recuadro de confirmación: **"¿Desconectar LibreLink?"** y **"La app deja de traer tu glucosa y se borran el email y la contraseña guardados. Podés volver a conectarla cuando quieras."**, con **"Desconectar"** (botón rojo lleno) y **"Cancelar"** (secundario). El foco va a "Cancelar".
  - Mientras: **"Desconectando…"**, deshabilitado.
  - Al terminar: la pantalla vuelve a "sin conectar" (UX-198), con el aviso de éxito arriba de "Antes de conectar": **"LibreLink quedó desconectado. Se borraron tu email y tu contraseña."**. Así la persona sabe que no quedó nada guardado.
  - Si falla: el recuadro queda abierto con **"No se pudo desconectar. Revisá la conexión y reintentá."**.
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: UX-200.
- **Cambia**: spec §6.8.

#### Para implementar

- `Confirmation` con `focusRef` en "Cancelar" (como `ExercisePage.tsx`); "Desconectar" con `button.danger w-full`, "Cancelar" con `button.secondary w-full`. "Desconectar" de afuera, `button.dangerText`.
- Al terminar bien, se invalida la consulta de la glucosa. "Deja de traer" y no "deja de verse": las lecturas ya guardadas de las últimas horas pueden seguir en el gráfico hasta que se van solas.

### UX-202, Hoy sin sensor: "Conectar sensor"

- **Pantallas**: Hoy sin sensor (`rev13/52-glucosa-sin-lecturas.png`; boceto, sexta pantalla).
- **Qué se observa**: el panel dice "Todavía no conectaste tu sensor." y nada más; es un callejón sin salida (hasta M9 no había dónde conectarlo).
- **Por qué importa**: una pantalla vacía tiene que decir qué se gana y cómo salir de ahí (NN/g, "Designing Empty States in Complex Applications", https://www.nngroup.com/articles/empty-state-interface-design/).
- **Propuesta**: en el mismo panel, centrado:
  - **"Todavía no conectaste tu sensor."** (igual que hoy);
  - debajo, en gris: **"Conectalo para ver tu glucosa y tus comidas en un mismo gráfico."**;
  - debajo, el botón **"Conectar sensor"** (secundario, del ancho de su texto), que abre "Sensor de glucosa" con "‹ Hoy" para volver.
  - No es el botón principal: el principal de Hoy sigue siendo "Anotar". No aparece solo ni se abre nada sin tocarlo.
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: UX-198.
- **Cambia**: spec §6.11, último punto (cambia UX-84, "sin botón hasta M9").

#### Para implementar

- `GlucoseChartPage.tsx`, `EmptyChart`: una prop opcional para la acción. El botón, `button.secondary` (`self-center`, `mt-2`, así queda a 16 px de la frase: `gap-2` + `mt-2`). Un `Link` a `/settings/sensor` con `state={{ from: 'today' }}`. El texto de la frase va junto a `GLUCOSE_NOT_CONNECTED_TEXT` en `glucose.ts`.

### UX-203, Los errores de la cuenta en Hoy llevan a arreglarlos

- **Pantallas**: el encabezado de Hoy y de `/glucose` cuando hay error y no hay lectura (boceto, séptima pantalla); `LatestGlucose.tsx`.
- **Qué se observa**: "Revisá el email y la contraseña guardados." pide algo imposible: la app nunca vuelve a mostrar la contraseña. Y "Revisalo en LibreLink, en Aplicaciones conectadas." no dice qué revisar.
- **Por qué importa**: un mensaje de error tiene que decir cómo salir del problema (heurística 9 de Nielsen: ayudar a reconocer, diagnosticar y recuperarse de los errores).
- **Propuesta**:
  - Texto nuevo para la contraseña que no entra, en todos lados: **"No se pudo entrar a tu cuenta de LibreLink. Si cambiaste la contraseña, volvé a conectarla."**. El de las condiciones y el de "no comparte" no cambian.
  - En el encabezado de Hoy (y de `/glucose`), debajo del mensaje, un link:
    - contraseña que no entra: **"Volver a conectar ›"**;
    - no comparte la glucosa: **"Cómo se arregla ›"**;
    - condiciones sin aceptar y los demás errores: sin link (lo que hay que hacer está en el mensaje, o se arregla solo).
    Los dos abren "Sensor de glucosa" con "‹ Hoy", donde está el formulario o los pasos (UX-200). Nada se abre solo.
  - Con un problema de la cuenta y sin lecturas en las 24 horas, el panel del gráfico dice solo **"Todavía no hay lecturas guardadas."**, sin "Se guardan solas, aunque la app esté cerrada. Volvé en un rato.", que en ese caso no es cierto (no se van a guardar hasta que se arregle).
  - En el renglón de la glucosa de Comida no va el link (es una referencia chica, cerca de la dosis, y no se le suman acciones).
- **Prioridad**: Pulido. **Esfuerzo**: S. **Depende de**: UX-198, UX-200.
- **Cambia**: spec §6.9 (texto de la contraseña rechazada y el link) y §6.10 (el panel sin la frase de abajo con un error de la cuenta).

#### Para implementar

- `src/lib/errors.ts`: `GLUCOSE_LOGIN_FAILED` con el texto nuevo.
- `LatestGlucose.tsx`, rama `value === null`: después del mensaje (y de la hora de reintento, si está), un `Link` con `button.text` y `ChevronRight` chico, con `state={{ from: 'today' }}`, solo para `GLUCOSE_LOGIN_FAILED` y `GLUCOSE_NOT_SHARED`. El fondo del encabezado es neutro en este caso (sin lectura no hay color de nivel), así que el link va en `accent`. Con una lectura ya cargada ("No se pudo actualizar.") no hay link.
- `GlucoseChartPage.tsx`: sin el `hint` de `EmptyChart` cuando `latest.error` es uno de los tres errores de la cuenta.

## 4. Lo que se descartó, y por qué

- **El sensor dentro del grupo "Gráfico"**: la nota de ese grupo dice "Solo cambian cómo se ve el gráfico"; conectar una cuenta no es cómo se ve, y la nota quedaría falsa.
- **Un grupo "Sensor" solo, con "Ejercicio" donde está**: dejaba dos cosas que hacen lo mismo (traer datos al gráfico) en dos lugares distintos de la lista, y "Ejercicio" seguiría siendo el único renglón sin título.
- **Conectar en una hoja, como el ratio**: las hojas arrancan a unos 150 px de arriba; con el teclado del iPhone abierto quedan los dos campos y casi nada más, y los pasos de "Antes de conectar" no entran. Ejercicio, que también tiene pasos, ya es una pantalla.
- **Llevar a la persona a Hoy sola después de conectar**: la app no hace pasos por la persona (UI no invasiva); el aviso dice dónde va a aparecer y el "‹" la lleva.
- **Mostrar el email conectado**: daría un poco más de confianza, pero cuesta guardarlo aparte y la hora de la última lectura prueba más ("anda") que el email ("se guardó"). Si en M27 alguien conecta más de una cuenta, se revisa.
- **Borrar la contraseña escrita cuando no entra** (lo que recomienda GOV.UK para su propio login, para no ayudar a quien adivina contraseñas): acá la regla de la app es no perder nada de lo cargado ante un error, y el error más común va a ser un detalle en el email; borrarla obligaría a escribirla de nuevo por las dudas.
- **"Conectar sensor" como botón principal en Hoy**: competiría con "Anotar", que es lo que se hace todos los días; y hay personas que usan la app sin sensor.
- **Un link en el error de las condiciones**: lo que hay que hacer es en otra app (LibreLinkUp) y la app no puede abrirla directo en ese lugar; el mensaje ya lo dice.

## 5. Flujos

- **Conectar por primera vez, desde Hoy**: hoy, la persona ve "Todavía no conectaste tu sensor." y no tiene adónde ir. Con las propuestas: toca "Conectar sensor", lee los dos pasos, los hace en LibreLink y LibreLinkUp, vuelve, escribe el email y la contraseña (puede tocar "Mostrar" para revisarla), toca "Conectar", ve "Comprobando… hasta 20 segundos" y después "Listo, LibreLink quedó conectado"; vuelve con "‹ Hoy" y en unos minutos ve su glucosa.
- **Conectó sin hacer los pasos**: Hoy dice "Tu cuenta no está compartiendo la glucosa." con "Cómo se arregla ›", que lleva a los pasos; cuando los hace, Hoy se arregla solo (se vuelve a consultar cada minuto).
- **Cambió la contraseña de LibreLink**: Hoy dice "No se pudo entrar a tu cuenta de LibreLink. Si cambiaste la contraseña, volvé a conectarla." con "Volver a conectar ›"; en Configuración, el renglón dice "LibreLink · Revisar". Toca, escribe la nueva y listo; si se equivoca, la cuenta guardada no se toca.
- **Dejar de usar el sensor**: Configuración → Sensor de glucosa → Desconectar → confirma; el aviso dice que se borraron el email y la contraseña.

(Las tareas de todos los días de la comida, el historial y el ratio no cambian con esta mejora.)

## 6. A probar en el iPhone

- **Contraseñas del iPhone**: que al tocar "Email" o "Contraseña" no ofrezca la cuenta de la Calculadora ni, al conectar, proponga guardar la de LibreLink **en lugar** de la de la Calculadora. Si lo hace, probar con `autocomplete="off"` también en el `form` o con otro nombre de campo; lo importante es que no pise la contraseña guardada de la app.
- **El teclado**: con el teclado abierto en "Contraseña", que "Conectar" se pueda alcanzar desplazando, sin que quede tapado.
- **Los nombres de los menús de LibreLink** en la versión argentina de la app ("Aplicaciones conectadas", "LibreLinkUp", "Agregar contacto"): según la ayuda de Abbott, en algunos países el botón intermedio dice "Conectar" o "Administrar". Si en el iPhone no coinciden, se ajusta el texto del paso 1.
- **"Abrir el App Store"**: que abra la ficha de LibreLinkUp en la tienda argentina.
- **La espera real**: cuánto tarda conectar con la cuenta de prueba; si casi siempre es menos de 5 segundos, la frase puede quedar "Puede tardar unos segundos.".
- **VoiceOver**: que lea "Comprobando tu cuenta con LibreLink…" al tocar "Conectar" y el aviso del resultado al terminar.

## 7. Fuentes consultadas

- Abbott, ayuda de FreeStyle Libre Argentina, "¿Cómo conecto LibreLinkUp con la app FreeStyle LibreLink?": https://www.freestyle.abbott/es-ar/support/conecto-librelinkup-usuario-aplicacion-librelink.html
- GOV.UK Design System, "Password input": https://design-system.service.gov.uk/components/password-input/ (ocultar por defecto con un botón "Mostrar"; sin corrector ni mayúscula automática).
- GOV.UK Design System, "Passwords": https://design-system.service.gov.uk/patterns/passwords/ (dejar pegar la contraseña; no decir si falló el usuario o la contraseña).
- Nielsen Norman Group, "10 Usability Heuristics for User Interface Design": https://www.nngroup.com/articles/ten-usability-heuristics/
- Nielsen Norman Group, "Designing Empty States in Complex Applications": https://www.nngroup.com/articles/empty-state-interface-design/
- Laws of UX, "Law of Common Region": https://lawsofux.com/law-of-common-region/

## Verificación (2026-12-15)

Capturas nuevas en `scripts/ux-screens/out/rev14-verif/` (estados `configuracion`, `ejercicio` y `glucosa-sin-lecturas`). El script todavía no tiene estados de la pantalla "Sensor de glucosa", y no se conectó ninguna cuenta: la pantalla, el estado conectado, los errores y desconectar se revisaron en el código.

| Propuesta | Resultado | Dónde se ve |
|---|---|---|
| UX-197, grupo "Conexiones" | Cumplida | `32-configuracion-full.png`: el grupo va entre "Insulinas" y "Gráfico", con la nota "Traen datos al gráfico de Hoy. No cambian la dosis.". El renglón del sensor queda tapado por la barra de pestañas en la captura completa (un defecto de cómo el script arma la captura, no de la app); en el código, sus tres segundas líneas, "Revisar" en ámbar y los nombres para VoiceOver coinciden con la propuesta. |
| UX-198, pantalla "Sensor de glucosa" | Cumplida (código) | Volver a Hoy o a Configuración según de dónde se llegó, presentación, pasos, campos con "Mostrar", la nota de la contraseña y los mensajes de los campos, con los textos de la propuesta. |
| UX-199, mientras comprueba y si no entra | Cumplida (código) | "Conectando…", campos de solo lectura, la línea de espera y los cinco resultados con sus textos; cualquier cambio saca el aviso de error. |
| UX-200, conectado | Cumplida (código) | "Conectado" con la hora de la última lectura, los avisos de la cuenta (con los pasos cuando no comparte), "Cambiar de cuenta" o "Volver a conectar" y el formulario con "Cancelar". |
| UX-201, desconectar | Parcial (código) | La pregunta, los textos y el aviso final están; pero mientras se ve la pregunta queda arriba el botón "Cambiar de cuenta", que compite con ella (la propuesta decía que el recuadro ocupa el lugar de las acciones). |
| UX-202, "Conectar sensor" en Hoy | Cumplida | `52-glucosa-sin-lecturas.png`: frase, explicación y botón secundario centrados, a buena distancia; "Anotar" sigue siendo el botón principal. |
| UX-203, errores de la cuenta en Hoy | Cumplida (código) | El texto nuevo de la contraseña, los links "Volver a conectar ›" y "Cómo se arregla ›" solo en esos dos casos, y el panel sin la frase "Se guardan solas…" con un problema de la cuenta. |

Retoque:

- **UX-201**: en `SensorConnected.tsx`, mientras `mode === 'confirm'`, no mostrar el botón "Cambiar de cuenta" (que la pregunta ocupe sola el lugar de las acciones). Al cancelar, el foco vuelve a "Desconectar", como ahora.

Para el script de capturas (no es de la app): sumar el estado `sensor-sin-conectar` (`/settings/sensor`, completa) para las próximas revisiones.

A probar en el iPhone: que el teclado de email salga sin mayúscula ni corrector; que el iPhone no ofrezca la contraseña de esta app en el campo de LibreLink ni proponga guardarla; que "Abrir el App Store" abra LibreLinkUp; y que el link "Volver a conectar ›" del encabezado se toque cómodo.
