# Revisión 15: los textos de "Sensor de glucosa"

Pedido (2026-12-15), sobre una captura del iPhone de la pantalla conectada (`scripts/ux-screens/out/sensor-usuario/captura-iphone.png`): "No quiero más estos textos genéricos. Acordate de lo que hablamos. No se entiende nada. O textos super mega personalizados. No se entiende nada." Lo que se habló (2026-12-07, Configuración): títulos y textos comunes, como en otras apps, nada personalizado ("Tus insulinas", "Tu rango").

Revisa los textos de la pantalla de la revisión 14 (UX-198 a UX-201) en sus cuatro casos: sin conectar, conectando, si no entra y conectado (con o sin algo para revisar). El usuario de demo no tiene sensor y el script de capturas no tiene estados de esta pantalla, así que solo el caso conectado se ve en una captura (la del usuario); los demás salen del código (`SensorPage.tsx`, `SensorConnectForm.tsx`, `SensorConnected.tsx`, `LibreSteps.tsx`, `SensorRow.tsx`, `src/lib/errors.ts`).

Las propuestas siguen desde la última usada (UX-203, revisión 14).

Boceto: `docs/ux/bocetos/rev15-sensor-textos.html` (modo oscuro, cuatro teléfonos). Su PNG va en `docs/ux/bocetos/rev15-sensor-textos.png`: este agente no puede generarlo (solo corre el script de capturas), lo saca la sesión principal.

## 1. Resumen

1. **UX-204, Afuera la frase de arriba**: "Tu glucosa aparece en Hoy, para tenerla a mano. No cambia la dosis." se va; lo que importa ("no se usa para calcular la dosis") queda como nota chica debajo del grupo, como en Ajustes del iPhone.
2. **UX-205, Conectado en renglones de dato**: "Conexión: Conectado", "Última lectura: 23:36" (la hora, no "ahora") y "Cuenta: el email", en vez de un título suelto "LibreLink" y una frase.
3. **UX-206, "Cambiar de cuenta" y "Desconectar" como renglones**, como "Cerrar sesión" en Ajustes, en vez de un botón grande y un link subrayado que parece de una página web.
4. **UX-207, Sin conectar: "Cómo conectar" y "Cuenta de LibreLink"**: los pasos dicen dónde tocar, sin "invitate a vos mismo"; el título deja de ser "Tu cuenta de LibreLink".
5. **UX-208, Avisos y errores cortos, con las frases de siempre**: "Email o contraseña incorrectos.", "LibreLink conectado.", "LibreLink desconectado."
6. **UX-209, El renglón de Configuración dice "No conectado"**, en vez de "Tu glucosa, en el gráfico de Hoy".

Por prioridad: **Seguridad** 0, **Uso diario** 4 (UX-204, UX-205, UX-207, UX-208), **Pulido** 2 (UX-206, UX-209). Esfuerzo total: chico (todo es texto y orden), salvo mostrar el email (UX-205), que es mediano.

## 2. Qué se ve hoy

Lo que marcaría un director de diseño en la captura del usuario, en dos segundos:

- **La frase de arriba** es lo primero que se lee y no dice nada que la persona necesite para usar la pantalla. Mezcla las dos cosas que el usuario pidió sacar: es personalizada ("Tu glucosa", "para tenerla a mano") y genérica ("No cambia la dosis": ¿qué cosa no la cambia?).
- **"LIBRELINK" solo**, como título de un grupo que tiene una sola tarjeta, no dice de qué es el grupo.
- **"Última lectura: ahora"**: "ahora" no es un dato; la hora sí ("23:36").
- **No dice qué cuenta está conectada**, que es lo primero que muestra cualquier app con una cuenta enlazada (Ajustes del iPhone, Strava, Spotify en el auto). Sin eso, "Cambiar de cuenta" no tiene contra qué compararse.
- **"Desconectar" subrayado y centrado** parece un link de una página web, no una acción de una app de iPhone.
- **Lo de abajo queda vacío** y lo de arriba apretado: con renglones de dato la pantalla se lee de corrido, como Ajustes.

En los casos que no tienen captura, los textos tienen el mismo problema:

| Dónde | Hoy | Problema |
|---|---|---|
| Sin conectar, arriba | "Tu glucosa aparece en Hoy, para tenerla a mano. No cambia la dosis. Por ahora, con el sensor FreeStyle Libre y su app, LibreLink." | Tres ideas en un párrafo; "por ahora" sobra. |
| Sin conectar, pasos | "Antes de conectar" · "LibreLink comparte tu glucosa solo con quien invitás. Para que esta app la vea, invitate a vos mismo, una sola vez:" | Explica cómo funciona LibreLink por dentro; "invitate a vos mismo" no se entiende hasta leer los pasos. |
| Formulario | "Tu cuenta de LibreLink" | Personalizado. |
| Formulario, nota | "Se guarda cifrada y solo se usa para leer tu glucosa. La app no te la vuelve a mostrar." | La segunda frase sobra. |
| Conectando | "Comprobando tu cuenta con LibreLink. Puede tardar hasta 20 segundos." | El botón ya dice "Conectando…". |
| No entra | "No se pudo entrar con ese email y esa contraseña. Revisá que sean los de tu cuenta de LibreLink." | Largo; todas las apps dicen "Email o contraseña incorrectos." |
| Conectó | "Listo, LibreLink quedó conectado. Tu glucosa aparece en Hoy en unos minutos." | "Listo" y "quedó" sobran. |
| Falta aceptar | "Se conectó, pero falta un paso: abrí la app LibreLinkUp, entrá con tu cuenta y aceptá sus condiciones. Después tu glucosa aparece sola en Hoy." | Largo. |
| No comparte | "Tu cuenta no está compartiendo la glucosa. Hacé estos dos pasos y se arregla sola:" | "se arregla sola" promete. |
| Contraseña vencida | "No se pudo entrar a tu cuenta de LibreLink. Si cambiaste la contraseña, volvé a conectarla." | Bien en el fondo, larga en la forma. |
| Configuración | "Tu glucosa, en el gráfico de Hoy" (sin conectar) | Personalizado y no dice si está conectado. |

Principio: la heurística 2 de Nielsen pide "las palabras, frases y conceptos que conoce la persona" y seguir las convenciones del mundo real; la 8, no poner información irrelevante, porque compite con la que importa (https://www.nngroup.com/articles/ten-usability-heuristics/).

## 3. Tres caminos

- **A. Solo reescribir los textos** (seguro): misma pantalla, frases más cortas y comunes. Gana: lo más rápido. Arriesga: la pantalla sigue armada con frases, y las frases vuelven a crecer con cada caso nuevo.
- **B. Como Ajustes del iPhone** (recomendado): los datos en renglones "nombre — valor" ("Conexión — Conectado", "Última lectura — 23:36"), las acciones como renglones, y la única explicación que importa como nota chica debajo del grupo. Gana: casi no hacen falta frases, se lee de un vistazo y se parece a lo que la persona ya conoce de su teléfono. Arriesga: poco; mostrar el email pide un cambio chico en lo que devuelve el servidor (se puede hacer sin el email primero).
- **C. Sin pantalla cuando está conectado**: el renglón de Configuración muestra todo ("LibreLink · Conectado · 23:36") y al tocarlo abre una hoja con "Cambiar de cuenta" y "Desconectar"; la pantalla queda solo para conectar. Gana: un lugar menos. Arriesga: rompe lo de Ejercicio, que tiene su pantalla, y el aviso de "algo para revisar" no tiene dónde vivir.

**Recomendación: B.** Es lo que pidió el usuario (textos como en otras apps) llevado a la forma de la pantalla, no solo a las palabras.

## 4. Propuestas

### UX-204, Afuera la frase de arriba

- **Pantallas**: todas (captura del usuario).
- **Qué cambia**: debajo del título no va nada. Lo útil pasa a una nota chica debajo del primer grupo:
  - Conectado: **"La glucosa se muestra en Hoy. No se usa para calcular la dosis."**
  - Sin conectar (debajo de los pasos): **"Funciona con el sensor FreeStyle Libre. La glucosa se muestra en Hoy y no se usa para calcular la dosis."**
- **Por qué**: "No cambia la dosis" no dice qué cosa; "no se usa para calcular la dosis" sí, y sigue la regla 7 (la glucosa es solo de referencia). Ir como nota del grupo es lo que hace Ajustes del iPhone.
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Cambia**: el texto de UX-198.

### UX-205, Conectado en renglones de dato

- **Pantallas**: conectado (captura del usuario).
- **Qué cambia**: el grupo **"LibreLink"** pasa a tener tres renglones con el nombre a la izquierda y el valor a la derecha:
  - **"Conexión"** — **"✓ Conectado"** (verde, como ahora). Si hay algo para revisar: **"⚠ No entra"** (contraseña vencida), **"⚠ Falta un paso"** (aceptar condiciones) o **"⚠ No comparte"** (no comparte la glucosa), en el color de advertencia.
  - **"Última lectura"** — la hora: **"23:36"**; si no es de hoy, **"Ayer, 18:02"** o **"12/12, 18:02"**. Sin lecturas: **"Ninguna todavía"**. Si no se pudo leer: **"No se pudo leer"**.
  - **"Cuenta"** — el email de LibreLink (**"nombre@ejemplo.com"**), cortado con "…" en el medio si es largo.
- **Por qué**: todas las apps que enlazan una cuenta muestran cuál es; "ahora" no es un dato, la hora sí.
- **Prioridad**: Uso diario. **Esfuerzo**: S sin el email; M con el email (la función que lee la glucosa tiene que devolverlo; cambia spec §9.8). Se puede hacer en dos pasos.

### UX-206, "Cambiar de cuenta" y "Desconectar" como renglones

- **Qué cambia**: cada acción es un renglón de lista en su propio grupo, a lo ancho: **"Cambiar de cuenta"** (o **"Volver a conectar"**, si la contraseña dejó de andar) en el color de acento, y **"Desconectar"** en rojo, sin subrayado. La pregunta de antes de desconectar queda igual, con el texto de UX-208.
- **Por qué**: es como "Cerrar sesión" en Ajustes; un link subrayado y centrado es cosa de página web.
- **Prioridad**: Pulido. **Esfuerzo**: S. **Cambia**: la forma de UX-200 y UX-201.

### UX-207, Sin conectar: "Cómo conectar" y "Cuenta de LibreLink"

- **Qué cambia**:
  - Título del grupo de los pasos: **"Cómo conectar"**, sin el párrafo de "invitate a vos mismo".
  - Paso 1: **"En LibreLink"** — "Menú › Aplicaciones conectadas › LibreLinkUp › Agregar contacto. Poné tu propio email."
  - Paso 2: **"En LibreLinkUp"** — "Instalá la app, entrá con la misma cuenta y aceptá la invitación." + "Abrir el App Store".
  - Título del formulario: **"Cuenta de LibreLink"**. Nota: **"Se guarda cifrada y solo se usa para traer la glucosa."**
  - Conectando: el botón dice **"Conectando…"** y abajo solo **"Puede tardar hasta 20 segundos."**
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Cambia**: los textos de UX-198 y UX-199.

### UX-208, Avisos y errores cortos

| Caso | Texto nuevo |
|---|---|
| No entra | **"Email o contraseña incorrectos."** |
| LibreLink no responde | "LibreLink no responde. Probá de nuevo en unos minutos." (igual) |
| LibreLink pidió esperar | "LibreLink pidió esperar. Probá de nuevo a las 23:50." (igual) |
| Conectó | **"LibreLink conectado. La glucosa aparece en Hoy en unos minutos."** |
| Falta aceptar | **"Falta aceptar las condiciones en LibreLinkUp. Abrí la app, entrá y aceptalas."** |
| No comparte | **"LibreLink no está compartiendo la glucosa con esta app. Revisá estos dos pasos:"** |
| Contraseña vencida | **"La contraseña guardada ya no funciona. Si la cambiaste en LibreLink, volvé a conectar."** |
| Pregunta de desconectar | **"¿Desconectar LibreLink?"** — **"Hoy deja de mostrar la glucosa y se borran el email y la contraseña guardados."** |
| Desconectó | **"LibreLink desconectado. Se borraron el email y la contraseña."** |
| Al cambiar de cuenta | "Si no entra, queda conectada la que estaba." (igual) |

- **Prioridad**: Uso diario. **Esfuerzo**: S. **Cambia**: textos de UX-199 a UX-201 y de UX-203 (el aviso de Hoy usa el mismo texto de "contraseña vencida").

### UX-209, El renglón de Configuración

- **Qué cambia**: la segunda línea dice **"No conectado"** / **"LibreLink · Conectado"** / **"LibreLink · Revisar"**. Lo mismo para VoiceOver ("Sensor de glucosa, no conectado").
- **Prioridad**: Pulido. **Esfuerzo**: S. **Cambia**: UX-197.

### Revisado y sin cambios

- **"Sensor de glucosa"** como título y **"Email"**, **"Contraseña"**, **"Mostrar"**, **"Conectar"**, **"Cancelar"**: comunes, quedan.
- **"Todavía no conectaste tu sensor."** en Hoy: es personal pero es la frase de siempre en estos casos; queda.

## 5. Para implementar

- Archivos: `SensorPage.tsx` (sacar el `<p>` de la bajada), `SensorConnected.tsx` (grupo con renglones de `valueRow` o equivalente, cada uno de 48 px de alto mínimo; acciones como renglones dentro de `group`, `text-accent` y `text-danger`, sin `underline`), `SensorConnectForm.tsx` y `LibreSteps.tsx` (títulos y notas con `groupNote`), `SensorRow.tsx`, y los textos en `src/lib/errors.ts`. `connectedLine` (`src/features/settings/sensor.ts`) pasa a dar el valor del renglón con la hora (`Intl.DateTimeFormat` en `America/Argentina/Buenos_Aires`, "Ayer, HH:mm" o "dd/MM, HH:mm" si no es de hoy), con `tabular-nums`.
- Las notas de grupo van en `text-sm text-ink-soft` con el mismo margen interno que los títulos de grupo (16 px).
- El email (UX-205) necesita que `glucose-latest` lo devuelva junto al estado de la cuenta (spec §9.8); hecho (2026-12-16, decisiones #228); si la función no lo devuelve, el renglón "Cuenta" no se muestra.
- Contrastes en modo oscuro (sin cambios de color): `ink-soft` #aab1bb sobre `surface` #1a1e24 ≈ 8,4:1; `warning` #ffd27a sobre `surface` ≈ 12:1; `danger` #ffb3a8 sobre `surface` ≈ 10:1. Todos pasan AA.

## 6. Flujos

- **Conectar el sensor por primera vez**: hoy lee un párrafo sobre cómo LibreLink comparte la glucosa antes de saber qué hacer. Con UX-207, lee "Cómo conectar", dos pasos que dicen dónde tocar, y el formulario.
- **Ver si anda**: hoy lee "Conectado" y "ahora". Con UX-205 ve la hora de la última lectura y con qué cuenta.
- **La contraseña dejó de andar**: hoy, un aviso largo y "Volver a conectar". Con UX-205 y UX-208, el renglón dice "No entra" y el aviso dice qué hacer en una frase.

## 7. A probar en el iPhone

- Que un email largo en el renglón "Cuenta" se corte bien con la letra agrandada (si no entra, el valor pasa abajo del nombre, como en Ajustes).
- Que "Desconectar" en rojo sobre el fondo oscuro se lea al sol.

## 8. Fuentes

- Nielsen Norman Group, 10 heurísticas: https://www.nngroup.com/articles/ten-usability-heuristics/
- Apple HIG, escritura: https://developer.apple.com/design/human-interface-guidelines/writing (la página no se pudo leer desde acá; se cita como referencia general)
- Cómo nombran los pasos de LibreLinkUp otras apps (Aplicaciones conectadas › LibreLinkUp, aceptar condiciones): https://docs.customtypeone.com/cgm-connection
- Conexiones en apps de glucosa: https://www.dexcom.com/en-gb/faqs/data-sharing

## 9. Lo que decidió el usuario

2026-12-15: el camino B, con las seis propuestas (UX-204 a UX-209), incluido el email en el renglón "Cuenta".
