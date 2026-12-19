# Revisión 16: elegir el sensor y conectar Nightscout

Pedido (2026-12-18, M27 tanda 1, "Seguí con M27"): diseñar, en "Sensor de glucosa" (Configuración), cómo se elige de dónde se lee la glucosa (LibreLink o Nightscout), cómo se conecta Nightscout con su dirección y su clave (opcional) y cómo se ve todo con Nightscout conectado: la pantalla, el renglón de Configuración y los textos del formulario. Un solo sensor a la vez: conectar uno borra el otro, y "Desconectar" borra todo (decisiones #230).

No hay capturas: el proyecto `dev` ya no existe (decisiones #229) y el script no se usa contra `prod`. La revisión sale del código (`SensorPage.tsx`, `SensorConnectForm.tsx`, `SensorConnected.tsx`, `SensorRow.tsx`, `LibreSteps.tsx`, `src/features/settings/sensor.ts`, `src/lib/errors.ts`), de spec §6.8, §6.9 y §9.8, y de la revisión 15, que dejó esta pantalla como Ajustes del iPhone (camino B, UX-204 a UX-209).

**El usuario eligió el camino C, el paso a paso** (2026-12-18, §11). Las propuestas de §5 son las del C, numeradas desde UX-210; reemplazan a las de la primera versión de este informe, que eran del camino A (los bocetos `rev16-a-*.html` quedan como antecedente). Los bocetos están en `docs/ux/bocetos/rev16-*.html` (modo oscuro, un teléfono por archivo, 390 de ancho); los PNG los saca la sesión principal.

## 1. Resumen

1. **UX-210, Sin sensor, un solo botón**: "Sensor de glucosa" muestra "Conexión: No conectado" y "Conectar sensor".
2. **UX-211, Una hoja que pregunta de a una cosa**: "Paso N de M", una barrita de avance, "‹ Atrás", ✕ para cerrar sin guardar y un botón para seguir.
3. **UX-212, Paso 1: de dónde se lee la glucosa**, LibreLink o Nightscout.
4. **UX-213, Nightscout, paso 2: la dirección**, con el link que trae la clave adentro resuelto con un toque.
5. **UX-214, Nightscout, pasos 3 y 4: ¿pide clave? y la clave**; con "No", se conecta en el paso 3.
6. **UX-215, LibreLink en pasos**: compartir la glucosa y la cuenta, en tres pasos.
7. **UX-216, Conectando y Listo**: la hoja termina mostrando la hora de la última lectura, la prueba de que anda, y dice qué se borró.
8. **UX-217, Cada error en su paso**: si algo falla al conectar, la hoja vuelve al paso del problema con el mensaje debajo del campo.
9. **UX-218, Con un sensor conectado**: "Conexión", "Última lectura" y "Sitio" o "Cuenta", como en la revisión 15.
10. **UX-219, Cambiar, volver a conectar y desconectar**: "Cambiar de sensor o de sitio" abre la hoja desde el paso 1; "Volver a conectar" la abre directo en la clave.
11. **UX-220, Aviso cuando el sensor deja de mandar lecturas** por más de una hora.
12. **UX-221, El renglón de Configuración**: "Nightscout · Conectado".
13. **UX-222, Dos arreglos a la revisión 15**: "No entra" pasa a "Revisar la contraseña"; el formulario de LibreLink pasa a ser un paso.

Por prioridad: **Seguridad** 0 (nada de esto toca la dosis; la nota "No se usa para calcular la dosis" sigue en la pantalla), **Uso diario** 11 (UX-210 a UX-220), **Pulido** 2 (UX-221, UX-222). Esfuerzo total: L, en cuatro partes (§7).

## 2. Qué hay hoy (desde el código)

Lo que marcaría un director de diseño si viera hoy la pantalla con Nightscout conectado, sin la parte 6:

- **No hay dónde elegir Nightscout.** Sin conectar, la pantalla va directo a los pasos de LibreLink y a "Cuenta de LibreLink".
- **Con Nightscout conectado, diría LibreLink en todos lados**: el título del grupo, "Cambiar de cuenta", el aviso "Si la cambiaste en LibreLink…" y el renglón de Configuración, "LibreLink · Conectado". Lo marcó el reviewer de la parte 5.
- **Los textos provisorios del formulario** (`errors.ts`):

| Caso | Texto provisorio | Problema |
|---|---|---|
| Clave rechazada | "La clave no es correcta, o tu sitio pide una." | Mezcla dos casos que la app sí puede separar: sabe si el campo de la clave estaba vacío. |
| El sitio no responde o no es Nightscout | "No se pudo leer la glucosa de ese sitio. Revisá la dirección y probá de nuevo." | No dice la otra causa común: que el sitio esté caído. |
| Dirección con http | "La dirección tiene que empezar con https://." | Termina en "://." y se lee raro. |
| Dirección inválida | "Revisá la dirección. Es la que abrís en el navegador para ver tu Nightscout." | Repite lo que ya dice la ayuda del paso. |

- **Un caso sin resolver**: Nightscout comparte el acceso como un link con la clave adentro (`https://sitio/?token=…` o `https://clave@sitio`; https://nightscout.github.io/nightscout/security/ y https://navid200.github.io/xDrip/docs/Follow/FollowNightscout.html). Hoy, con el primero la clave se pierde en silencio (la función descarta lo que va después del "?"), y el sitio responde "clave rechazada" sin que la persona entienda por qué; con el segundo, la app dice "Revisá la dirección", que está bien escrita. Ver UX-213.

## 3. Cómo lo resuelven otros

- **Wi-Fi del iPhone** (Ajustes › Wi-Fi; https://support.apple.com/en-us/111786): la red conectada arriba, con su información; conectar otra suelta la anterior. Es el mismo modelo que "un solo sensor a la vez" (base del camino A).
- **Mail › Agregar cuenta** (https://support.apple.com/guide/iphone/add-and-remove-email-accounts-iph44d1ae58a/16.0/ios): primero se elige el servicio y después cada uno pide lo suyo. Es el paso 1 del C.
- **Home Assistant** (https://companion.home-assistant.io/docs/getting_started/): la app se conecta a un servidor de la persona, como Nightscout, y pide la dirección en una pantalla propia. Es el paso 2 del C.
- **Apps de diabetes que leen Nightscout** (xDrip, Sugarmate, Gluroo; https://nightscout.github.io/nightscout/downloaders y https://gluroo.com/support/faqs/): eligen el origen en una lista y piden la dirección, a veces con la clave pegada adentro (`https://clave@sitio`). Tomo la elección del origen; no tomo meter la clave en la dirección, que es lo que más confunde (UX-213).
- **GOV.UK**: una cosa por página (https://www.gov.uk/service-manual/design/form-structure), que es la idea del C; la ayuda, una frase corta arriba del campo (https://design-system.service.gov.uk/patterns/question-pages/). **NN/g** (https://www.nngroup.com/articles/form-design-placeholders/): el ejemplo no va adentro del campo, porque se borra al escribir. **NN/g, errores** (https://www.nngroup.com/articles/error-message-guidelines/): el mensaje, al lado de lo que hay que arreglar, con palabras comunes y conservando lo escrito.

## 4. Tres caminos

- **A. Como Wi-Fi** — boceto `rev16-a-lista.html`. Sin conectar, "Conectar con" y dos renglones: "LibreLink" (Sensor FreeStyle Libre) y "Nightscout" (Si ya tenés tu sitio, con cualquier sensor). Cada uno abre su pantalla. Con uno conectado, sus datos arriba y el otro abajo, en "Otro sensor". **Gana**: se lee de un vistazo cuál está activo y cuál no; se parece a dos pantallas que la gente ya usa (Wi-Fi y Mail). **Arriesga**: un toque más para conectar LibreLink que hoy, y dos pantallas nuevas.
- **B. Selector arriba** — boceto `rev16-b-selector.html`. Un control de dos partes (LibreLink | Nightscout) debajo del título que cambia el formulario de abajo, en la misma pantalla. **Gana**: todo en un lugar, sin navegar. **Arriesga**: ese control parece un filtro para "ver" una u otra cosa, no una elección que borra la otra cuenta; con uno conectado no queda claro qué muestra la otra parte; con Dexcom quedan tres partes con nombres largos.
- **C. Paso a paso (elegido)** — bocetos `rev16-c-paso-1.html` a `rev16-c-paso-4.html`, `rev16-c-conectando.html` y `rev16-c-listo.html` (`rev16-c-paso-a-paso.html` es el mismo paso 3). En "Sensor de glucosa", sin nada conectado, un botón "Conectar sensor" abre una hoja que pregunta de a una cosa: de dónde, la dirección, si pide clave y la clave; después, "Conectando…" y "Listo" con la última lectura. **Gana**: cada pantalla tiene una sola cosa para hacer, con lugar para explicarla; lo opcional se vuelve una pregunta de sí o no; el final muestra una lectura real, que es la mejor confirmación de que quedó bien. **Arriesga**: es el camino más largo para gente que ya sabe su dirección y su clave; no se parece al resto de Configuración; volver atrás, fallar en un paso y "Volver a conectar" suman estados para construir y probar.

En la primera versión recomendé A y, como alternativa, mezclar A con la hoja de C. El usuario vio los seis bocetos de C y lo eligió entero ("ES GENIAL LA C"). Lo que me preocupaba del C queda resuelto así: el camino largo es para conectar, que se hace una vez; "Volver a conectar" no recorre los pasos (UX-219), y los errores vuelven solos a su paso (UX-217).

## 5. Propuestas (camino C)

### UX-210, Sin sensor, un solo botón

- **Boceto**: `rev16-c-sin-conectar.html`.
- **Qué cambia**: debajo del título, un grupo sin título con un renglón de dato, **"Conexión — No conectado"** (la misma forma que con un sensor, así la pantalla no cambia de estructura). Debajo, la nota **"Funciona con LibreLink (FreeStyle Libre) o con un sitio Nightscout. La glucosa se muestra en Hoy y no se usa para calcular la dosis."** Después, el botón principal **"Conectar sensor"**, a lo ancho, que abre la hoja de UX-211 en el paso 1. Si se acaba de desconectar, arriba de todo, el aviso verde de UX-219. La hoja no se abre sola al entrar: la abre la persona.
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Cambia**: spec §6.8 (sin cuenta, ya no van "Cómo conectar" ni el formulario en la pantalla).

### UX-211, La hoja de pasos

- **Bocetos**: `rev16-c-paso-1.html` a `rev16-c-paso-4.html`.
- **Qué cambia**: una hoja casi a pantalla completa, la misma de "Anotar". En cada paso:
  - **Arriba**: "‹ Atrás" a la izquierda (no está en el primer paso que se muestra), **"Paso 2 de 4"** al centro y ✕ a la derecha. Debajo, una barrita con un tramo por paso, los hechos en el color de la app.
  - **Una pregunta como título grande** y, debajo, una frase de ayuda en gris.
  - **Una sola cosa para hacer**: elegir una opción o completar un campo.
  - **El botón**: "Seguir" o, en el último paso, "Conectar".
- **Reglas**: las opciones no vienen marcadas (lo elige la persona), salvo el sensor actual cuando se cambia (UX-219); tocar una opción la marca y no avanza sola; "Atrás" y "Seguir" conservan todo lo elegido y escrito mientras la hoja está abierta. ✕, Escape o un toque afuera cierran sin guardar y sin preguntar: no se guardó nada todavía. El total de pasos depende de lo elegido: Nightscout, 4 (3 si no pide clave); LibreLink, 3.
- **Por qué**: una cosa por página (GOV.UK). La barrita y "Paso N de M" dicen cuánto falta, que es lo que hace tolerable un camino largo.
- **Prioridad**: Uso diario. **Esfuerzo**: M. **Cambia**: spec §6.8; decisión nueva (conectar en una hoja de pasos).

### UX-212, Paso 1: de dónde

- **Boceto**: `rev16-c-paso-1.html`.
- **Qué cambia**: título **"¿De dónde se lee tu glucosa?"**, ayuda **"Se puede cambiar después. Se usa uno a la vez."**. Dos opciones grandes, de una sola elección: **"LibreLink"** (segunda línea "Sensor FreeStyle Libre") y **"Nightscout"** ("Si ya tenés tu sitio, con cualquier sensor"). Botón "Seguir". Con Dexcom (tanda 2), se suma una tercera opción.
- **Prioridad**: Uso diario. **Esfuerzo**: S.

### UX-213, Nightscout, paso 2: la dirección

- **Bocetos**: `rev16-c-paso-2.html`, `rev16-a-clave-en-direccion.html` (la franja, igual en el C).
- **Qué cambia**: título **"¿Cuál es la dirección de tu Nightscout?"**, ayuda **"La que abrís en el navegador para ver tu glucosa, como https://nombre.ejemplo.com"**. Un campo grande, con el teclado de direcciones (sin mayúscula inicial ni corrector). Botón "Seguir"; la tecla de la derecha del teclado también sigue.
- **La clave dentro del link**: si lo escrito o pegado trae una clave (`?token=…` o `clave@` antes del nombre del sitio), debajo del campo aparece una franja suave del color de la app: **"Esta dirección trae una clave."** con el botón **"Pasarla a Clave"**. Al tocarlo, la dirección queda limpia, el paso 3 queda en "Sí" y la clave ya escrita en el paso 4, con **"Se tomó de la dirección."** debajo. La app no la mueve sola: lo decide la persona con el toque. Si toca "Seguir" sin usarla, debajo aparece **"Esta dirección trae una clave: tocá «Pasarla a Clave»."**, para que la clave no se pierda en silencio.
- **Prioridad**: Uso diario. **Esfuerzo**: M. **Cambia**: spec §6.8.

### UX-214, Nightscout, pasos 3 y 4: la clave

- **Bocetos**: `rev16-c-paso-3.html`, `rev16-c-paso-4.html`.
- **Paso 3**: título **"¿Tu sitio pide una clave?"**, ayuda **"Si para ver tu Nightscout en el navegador tenés que poner una clave, sí."**. Opciones **"Sí, tengo una clave"** (segunda línea "La principal o una de acceso") y **"No, se ve sin clave"**. Con "Sí", el botón dice "Seguir"; con "No", dice **"Conectar"** y el avance pasa a "Paso 3 de 3".
- **Paso 4**: título **"Pegá la clave"**, ayuda **"Mejor una de solo lectura (token). También sirve la principal del sitio (API_SECRET)."** (aprobada así por el usuario: son los nombres que la persona ve en su propio Nightscout). Un campo con "Mostrar", la nota **"Se guarda cifrada y solo se usa para traer la glucosa."**, y si hay una cuenta de LibreLink guardada, arriba del botón **"Al conectar, se borra la cuenta de LibreLink guardada."**. Botón **"Conectar"**.
- **Prioridad**: Uso diario. **Esfuerzo**: M. **Cambia**: spec §6.8; excepción a la regla 4 para "token" y "API_SECRET", aprobada por el usuario.

### UX-215, LibreLink en pasos

- **Bocetos**: `rev16-c-libre-paso-2.html`, `rev16-c-libre-paso-3.html`.
- **Qué cambia**: con LibreLink en el paso 1, la hoja sigue en tres pasos:
  - **Paso 2 de 3**: título **"Primero, compartí la glucosa"**, ayuda **"Se hace una sola vez, en las apps de LibreLink."**, y los dos pasos numerados de siempre ("En LibreLink" y "En LibreLinkUp", con "Abrir el App Store"). Botón **"Ya lo hice"**.
  - **Paso 3 de 3**: título **"Entrá con tu cuenta de LibreLink"**, ayuda **"La misma que usás en la app LibreLink."**, campos **"Email"** y **"Contraseña"** (con "Mostrar"), la nota **"Se guardan cifrados y solo se usan para traer la glucosa."**, y si hay un sitio Nightscout guardado, arriba del botón **"Al conectar, se borra el sitio de Nightscout guardado."**. Botón **"Conectar"**.
- **Por qué**: si Nightscout va en pasos y LibreLink no, la misma pantalla tendría dos maneras de conectar. Lo de compartir, que hoy es un bloque que se lee de corrido, pasa a ser un paso con un botón que dice "Ya lo hice", y eso deja claro que se hace antes.
- **Prioridad**: Uso diario. **Esfuerzo**: M. **Cambia**: spec §6.8 (UX-207 queda dentro de la hoja).

### UX-216, Conectando y Listo

- **Bocetos**: `rev16-c-conectando.html`, `rev16-c-listo.html`.
- **Conectando**: después de "Conectar", la hoja muestra solo un círculo que gira, **"Conectando…"**, el nombre del sitio (o el email, con LibreLink) y **"Puede tardar hasta 20 segundos."**, sin "Atrás" ni ✕ (el pedido ya salió). Si falla, vuelve al paso del problema (UX-217).
- **Listo**: un tilde verde, el título **"Nightscout conectado"** (o **"LibreLink conectado"**), la frase **"La glucosa se muestra en Hoy."**, más **"Se borró la cuenta de LibreLink."** (o **"Se borró el sitio de Nightscout."**) si había otro, y un recuadro con **"Última lectura: 23:36"** (mientras llega, "Buscando la última lectura…"; si el sensor no tiene, "Todavía no hay lecturas."; si la lectura falla, el recuadro no está). Botón **"Listo"**, que cierra la hoja y deja ver "Sensor de glucosa" con sus datos; ahí no se repite el aviso.
- **LibreLink con las condiciones sin aceptar** (la cuenta queda guardada): en vez del tilde, un ⚠ ámbar, el título **"Falta un paso"** y **"La cuenta quedó guardada. Falta aceptar las condiciones en LibreLinkUp: abrí la app, entrá y aceptalas."**, con "Listo".
- **Prioridad**: Uso diario. **Esfuerzo**: S.

### UX-217, Cada error en su paso

- **Boceto**: `rev16-c-error-direccion.html`.
- Lo que se puede revisar sin el servidor aparece al salir del campo o al tocar el botón. Lo que dice el servidor después de "Conectar" hace volver a la hoja, sola, al paso que hay que arreglar, con el error debajo del campo y el cursor ahí; lo demás que se cargó queda.

| Paso | Caso | Dónde | Texto |
|---|---|---|---|
| 1 y 3 | Sin elegir y "Seguir" | Debajo de las opciones | **"Elegí una opción."** |
| 2 | Vacía | Debajo del campo | "Completá este campo." |
| 2 | Con http | Debajo del campo | **"La dirección tiene que ser https, no http."** |
| 2 | No es de un sitio (IP, nombre interno, mal escrita) | Debajo del campo | **"Revisá la dirección: no parece la de un sitio."** |
| 2 | Trae una clave y no se pasó | Debajo de la franja | **"Esta dirección trae una clave: tocá «Pasarla a Clave»."** |
| 2 (al volver de Conectar) | El sitio no responde, no es Nightscout o la dirección está bloqueada | Debajo del campo | **"No se pudo leer la glucosa de ese sitio. Revisá que la dirección sea la de tu Nightscout y que esté andando."** |
| 4 | Vacía y "Conectar" | Debajo del campo | "Completá este campo." |
| 4 (al volver) | El sitio no aceptó la clave | Debajo del campo | **"El sitio no aceptó esa clave."** |
| 3 → 4 (al volver) | Se dijo "No" y el sitio pide clave | Paso 4, debajo del campo vacío; el paso 3 queda en "Sí" y el avance pasa a 4 | **"Tu sitio pide una clave."** |
| Último paso | Sin internet u otro error | Aviso rojo arriba del botón | "No se pudo comprobar el sitio. Revisá tu conexión a internet y reintentá." (con LibreLink, "…comprobar la cuenta…") |
| LibreLink 3 | Email vacío o incompleto | Debajo del campo | "Completá este campo." / "Escribí el email completo, como nombre@ejemplo.com." (igual) |
| LibreLink 3 (al volver) | Email o contraseña rechazados | Aviso rojo arriba del botón | "Email o contraseña incorrectos." (igual) |
| LibreLink 3 (al volver) | LibreLink no responde o pidió esperar | Aviso rojo arriba del botón | "LibreLink no responde. Probá de nuevo en unos minutos." / "LibreLink pidió esperar. Probá de nuevo a las 23:50." (igual) |

- **Prioridad**: Uso diario. **Esfuerzo**: M. **Cambia**: los textos provisorios de la parte 5 (`errors.ts`).

### UX-218, Con un sensor conectado

- **Bocetos**: `rev16-c-conectado.html`; los estados con algo para revisar se ven como en `rev16-a-revisar-clave.html` y `rev16-a-sin-lecturas-nuevas.html`, sin el grupo "Otro sensor" y con las acciones de UX-219.
- **Qué cambia** (la forma de la revisión 15, por origen):
  - El grupo lleva el nombre del sensor, **"Nightscout"** o **"LibreLink"**. **"Conexión"**: "✓ Conectado" en verde, o en ámbar **"⚠ Revisar la clave"** (Nightscout rechaza la clave), **"⚠ Revisar la contraseña"** (LibreLink, UX-222), "⚠ Falta un paso" o "⚠ No comparte". **"Última lectura"**: como hoy ("23:36", "Ayer, 18:02", "Ninguna todavía", "No se pudo leer"). **"Sitio"** (el nombre del sitio, `nombre.ejemplo.com`) o **"Cuenta"** (el email), cortados con "…" en el medio si son largos.
  - Nota: "La glucosa se muestra en Hoy. No se usa para calcular la dosis."
  - Con algo para revisar, el aviso ámbar con el texto de Hoy: con Nightscout, "Nightscout no deja leer la glucosa. Si cambiaste la clave, volvé a conectar."; con LibreLink, los de siempre (si no comparte, también los dos pasos).
- **Prioridad**: Uso diario. **Esfuerzo**: M. **Cambia**: spec §6.8.

### UX-219, Cambiar, volver a conectar y desconectar

- **Bocetos**: `rev16-c-conectado.html`, `rev16-c-volver-a-conectar.html`.
- **Qué cambia**: debajo de los datos, renglones de acción, cada uno en su grupo:
  - **"Volver a conectar"** (en el color de la app), solo si se rechazó la clave o la contraseña guardada. Abre la hoja **en un solo paso**, sin "Atrás" ni "Paso N de M": con Nightscout, **"Pegá la clave nueva"**, con la ayuda **"De nombre.ejemplo.com. Mejor una de solo lectura (token); también sirve la principal del sitio (API_SECRET)."**; con LibreLink, **"Entrá con tu cuenta de LibreLink"** (email y contraseña). Debajo, **"Si no conecta, no se cambia nada."** y "Conectar". Termina en "Conectando…" y "Listo" como siempre.
  - **"Cambiar de sensor o de sitio"** (con LibreLink, **"Cambiar de sensor o de cuenta"**). Abre la hoja en el paso 1 con el sensor actual marcado y, en su opción, **"Conectado ahora"** como segunda línea. Desde ahí se sigue como al conectar por primera vez; si no conecta, queda lo que estaba.
  - **"Desconectar"** (en rojo, al final). Pregunta **"¿Desconectar Nightscout?"** — **"Hoy deja de mostrar la glucosa y se borran la dirección y la clave guardadas."** (con LibreLink, la pregunta y el texto de hoy), con "Desconectar" en rojo y "Cancelar", que recibe el foco; mientras, "Desconectando…"; al terminar, la pantalla de UX-210 con **"Nightscout desconectado. Se borraron la dirección y la clave."** (o "LibreLink desconectado. Se borraron el email y la contraseña."). Si falla, como hoy.
- **Por qué "Volver a conectar" en un paso**: el sitio ya se sabe y lo único que cambió es la clave; recorrer de nuevo los cuatro pasos sería trabajo sin sentido.
- **Prioridad**: Uso diario. **Esfuerzo**: M. **Cambia**: spec §6.8 (reemplaza "Cambiar de cuenta" y el formulario que se abría en el lugar).

### UX-220, Aviso cuando el sensor deja de mandar lecturas

- **Boceto**: `rev16-a-sin-lecturas-nuevas.html` (sin "Otro sensor").
- **Qué cambia**: si el sensor está conectado pero la última lectura tiene **más de una hora**, el valor de "Última lectura" va en ámbar con "⚠" y, debajo del grupo, un aviso ámbar: con Nightscout, **"Tu sitio no recibe lecturas nuevas. Revisá la app que le manda la glucosa."**; con LibreLink, **"No llegan lecturas nuevas de LibreLink. Revisá el sensor y la app LibreLink."**. "Conexión" sigue en "✓ Conectado", porque la conexión anda. Si hay un problema de la cuenta, gana su aviso.
- **Por qué**: con Nightscout pasa seguido que el sitio responde, pero el teléfono que le manda los datos se quedó sin batería. Una hora deja afuera los cortes cortos, que Hoy ya marca a los 15 minutos (spec §6.9).
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Cambia**: spec §6.8.

### UX-221, El renglón de Configuración

- **Boceto**: `rev16-configuracion.html`.
- **Qué cambia**: la segunda línea dice de dónde se lee: **"Nightscout · Conectado"** o **"Nightscout · Revisar"** ("Revisar" en ámbar), igual que con LibreLink; "No conectado" queda igual. Para VoiceOver, "Sensor de glucosa, Nightscout, conectado".
- **Prioridad**: Pulido. **Esfuerzo**: S. **Cambia**: spec §6.8 (Conexiones).

### UX-222, Dos arreglos a la revisión 15

- **"⚠ No entra" pasa a "⚠ Revisar la contraseña"**: dice qué hacer y va con "Revisar la clave" y con el "Revisar" del renglón de Configuración. "Falta un paso" y "No comparte" quedan.
- **El formulario "Cuenta de LibreLink" pasa a ser el paso 3 de la hoja** (UX-215), con el título "Entrá con tu cuenta de LibreLink".
- **Sin cambios**: los dos pasos de compartir, la nota "No se usa para calcular la dosis", "Conectando…" con "Puede tardar hasta 20 segundos.", "Desconectar" en rojo al final.
- **Prioridad**: Pulido. **Esfuerzo**: S. **Cambia**: UX-205 y UX-207.

## 6. Alternativas descartadas

- **Camino A y la mezcla de A con la hoja de C**: el usuario eligió el C entero. Del A queda la forma de la pantalla con un sensor conectado (los datos), que el C también necesita; se va el grupo "Otro sensor", porque cambiar de sensor pasa por la hoja (UX-219).
- **Camino B (selector arriba)**: ver §4.
- **Avanzar solo al tocar una opción**: más rápido, pero sorprende y no deja corregir un toque errado antes de seguir. Se avanza con "Seguir".
- **Pedir confirmación al cerrar la hoja a mitad de camino**: no se guardó nada y volver a cargar es poco; una pregunta más estorba más de lo que protege.
- **Un solo campo que entienda tanto un email de LibreLink como una dirección de Nightscout**: la app tendría que adivinar, y el usuario pidió que no lo haga.
- **El ejemplo de dirección adentro del campo**: se borra al escribir y tiene poco contraste (NN/g). Va en la ayuda del paso.
- **Mover la clave del link sola, sin preguntar**: se ofrece con un botón (UX-213).
- **Un renglón con el estado de la clave ("guardada / sin clave")**: la función no lo devuelve (spec §9.8: solo `source` y `site`), y los errores de UX-217 ya lo dicen.

## 7. Para implementar

Todo usa los componentes y colores que ya existen; no hay dependencias nuevas. Va en cuatro pedidos al implementer, en este orden:

1. **Lo puro y los textos** (`src/features/settings/sensor.ts`, `src/lib/errors.ts`, con tests):
   - `connectSteps(source, needsKey)`: la lista de pasos (`'source' | 'address' | 'needsKey' | 'key' | 'share' | 'account'`) para "Paso N de M" y la barrita. Nightscout con clave: `source, address, needsKey, key`; sin clave: `source, address, needsKey`; LibreLink: `source, share, account`.
   - `embeddedKey(text): { address: string; key: string } | null`: con `new URL` (agregando `https://` si no tiene esquema, como la función); toma el parámetro `token` de la query o, si no hay, el `username` (con `password` también, no ofrece nada); `address` es el origen y la ruta, sin query, `#` ni usuario. Tests: query con token, `clave@sitio`, sin clave, `usuario:contraseña@`, sin esquema.
   - `connectionText(review, source)` (Nightscout + `GLUCOSE_LOGIN_FAILED` → "Revisar la clave"; LibreLink → "Revisar la contraseña"); `isStale(reading, now)` con `STALE_SENSOR_MS = 60 * 60_000`; `middleCut(text)` que generaliza `emailParts` (para el sitio, la cola va desde el anteúltimo punto, hasta 16 caracteres).
   - `errors.ts`: los textos de UX-217 (`NIGHTSCOUT_ADDRESS_ERRORS` con `NOT_HTTPS` e `INVALID` nuevos; `nightscoutKeyErrorMessage(hadKey)`; el de "Elegí una opción."; el de la clave en el link), los de Listo y "Falta un paso" (UX-216), los de desconectar de Nightscout, los dos de lecturas viejas y "Si no conecta, no se cambia nada.".
2. **La hoja y los pasos de Nightscout**: `src/features/settings/components/SensorConnectSheet.tsx` (el mismo componente de hoja que usa "Anotar"), con el estado de la hoja (paso, origen, respuesta del paso 3, dirección, clave) en estado local, y un componente por paso (`SourceStep`, `NightscoutAddressStep`, `NightscoutNeedsKeyStep`, `NightscoutKeyStep`). Se conecta con `useConnectNightscout`; la clave sale de la caché de la mutación como hoy (`reset()` en cada resultado) y del estado al cerrar la hoja.
   - **Barra**: `min-h-12`; "‹ Atrás" con `backLink` (`min-w-11`); "Paso N de M" en `text-sm text-ink-soft`, con `aria-live="polite"`; ✕ de la hoja. Barrita: `flex gap-1.5 justify-center`, tramos `h-1 w-7 rounded-full`, `bg-accent` los hechos y `bg-line` los demás, `aria-hidden`.
   - **Título** del paso: `h2` con `text-title font-bold` (28 px), `tabIndex={-1}`; ayuda `text-sm text-ink-soft` debajo (`mt-2 mb-6`), en el `aria-describedby` del campo o del grupo de opciones.
   - **Opciones**: `role="radiogroup"` con un `button role="radio" aria-checked` por opción, `min-h-16 rounded-card border border-line-strong bg-surface px-4`; marcada, `border-2 border-accent bg-accent-soft`; segunda línea `text-xs text-ink-soft`. Error "Elegí una opción." con `FieldMessage` debajo, foco en la primera opción.
   - **Campos**: el `field` de siempre, más alto (`min-h-13`). Dirección: `type="url"`, `inputMode="url"`, `autoCapitalize="off"`, `autoCorrect="off"`, `spellCheck={false}`, `autoComplete="off"`, `enterKeyHint="next"`, `maxLength={2048}`. Clave: como la contraseña de LibreLink, con "Mostrar", `maxLength={256}`, `enterKeyHint="go"`. La tecla del teclado hace lo mismo que el botón.
   - **Foco**: al cambiar de paso, en el campo si el paso tiene uno (dentro del mismo toque, para que el iPhone abra el teclado) o en el título si no.
   - **Botón**: `button.primary w-full`. En los pasos con campo va 24 px debajo de la última nota, no pegado abajo, para que el teclado no lo tape; en los pasos con opciones, abajo de la hoja, con el margen de la zona segura.
   - **Franja de la clave en el link**: `rounded-control bg-accent-soft px-3 py-1`, ícono `KeyRound` de lucide en `text-accent`, texto `text-sm text-ink`, botón `min-h-11 font-semibold text-accent`; reemplaza al error de la dirección mientras está.
   - **Línea de "se borra"**: `text-center text-sm text-ink`, `mb-3` arriba del botón, solo si `useGlucoseOrigin().source` es el otro origen y está conectado o para revisar.
   - **Volver al paso del error**: `GLUCOSE_LOGIN_FAILED` → paso de la clave (si se dijo "No", se cambia a "Sí" y se agrega el paso); `GLUCOSE_UNAVAILABLE` → paso de la dirección; lo demás → el último paso, con `Notice tone="error" role="alert"` arriba del botón. Cualquier cambio en un campo borra el error que vino del servidor.
3. **LibreLink en pasos, Conectando y Listo**: `LibreShareStep` (reusa `LibreSteps`, botón "Ya lo hice"), `LibreAccountStep` (la lógica de campos de `SensorConnectForm`, que deja de ser una sección de la pantalla), `ConnectingStep` (círculo con `animate-spin`, sin él con "Reducir movimiento"; `role="status"`) y `ConnectDone` (tilde `Check` en un círculo `size-16 rounded-full border-2 border-success bg-success-soft text-success`; recuadro de la lectura con `card` y `tabular-nums`, de `useLatestGlucose`). La variante "Falta un paso" usa `TriangleAlert` con `warning`. Mientras conecta, la hoja no se cierra (sin ✕, Escape ni toque afuera).
4. **La pantalla y el renglón**: `SensorPage.tsx` (sin sensor, UX-210, con `button.primary` "Conectar sensor"; con sensor, `SensorConnected`), `SensorConnected.tsx` (recibe `source` y `site` de `useGlucoseOrigin`; título del grupo por origen; renglón "Sitio" con `middleCut`; `glucoseErrorMessage(review, source)` en el aviso, como pidió el reviewer de la parte 5; UX-220 con `TriangleAlert` y `font-semibold text-warning` en el valor y `Notice tone="warning"`; acciones con `groupRow` y `groupRowDanger`, que abren la hoja en el paso 1 con el origen actual marcado, o en el paso de la clave o la cuenta solo, para "Volver a conectar") y `SensorRow.tsx` (nombre del origen de `useGlucoseOrigin().source`, `null` → LibreLink; `aria-label` "Sensor de glucosa, Nightscout, conectado"). Los links de Hoy ("Volver a conectar ›", "Cómo se arregla ›") siguen llevando a `/settings/sensor`.

- **Contrastes** (sin colores nuevos): modo oscuro, `ink-soft` #aab1bb sobre `surface` #1a1e24 ≈ 8,4:1 y sobre `paper` #101317, más; `accent` #9dbbeb sobre `surface` ≈ 8,6:1; `ink` #eef1f5 sobre `accent-soft` #1e2c42 ≈ 12,4:1 y `accent` sobre `accent-soft` ≈ 7,2:1 (opción marcada y franja); `warning` #ffd27a sobre `surface` ≈ 12:1. Modo claro, `accent` #1d3d6e sobre `accent-soft` #e7edf6 ≈ 9,2:1. Todos pasan AA (4,5:1).
- **Spec y decisiones**: §6.8 (Conexiones y pantalla "Sensor de glucosa", reescrita para la hoja); decisión nueva con la hoja de pasos (camino C, elegido por el usuario), la clave en el link, "Volver a conectar" en un paso, el aviso de lecturas de más de una hora y la excepción de "token" y "API_SECRET" a la regla 4.

## 8. Flujos

Las tareas de todos los días (cargar una comida, mirar el historial, cambiar el ratio) no pasan por esta pantalla; lo único que ven de Nightscout es la glucosa en Hoy y en Comida, igual que con LibreLink.

- **Conectar Nightscout por primera vez**. Configuración › "Sensor de glucosa" › "Conectar sensor"; elige Nightscout, pega la dirección (si trae la clave, un toque la separa), dice si su sitio pide clave, la pega y toca "Conectar". Ve "Conectando…" y "Nightscout conectado" con la hora de la última lectura; "Listo" y queda la pantalla con sus datos.
- **Conectar LibreLink por primera vez**. "Conectar sensor" › LibreLink › los dos pasos de compartir ("Ya lo hice") › email y contraseña › "Conectar". Si faltan las condiciones, "Falta un paso" dice qué hacer.
- **Pasar de LibreLink a Nightscout**. "Cambiar de sensor o de cuenta" abre la hoja con LibreLink marcado ("Conectado ahora"); elige Nightscout y sigue; en el último paso lee "Al conectar, se borra la cuenta de LibreLink guardada."; "Listo" confirma qué se borró. Si no conecta, LibreLink sigue.
- **Cambió la clave del sitio**. En Hoy, "Nightscout no deja leer la glucosa…" y "Volver a conectar ›"; en la pantalla, "⚠ Revisar la clave" y "Volver a conectar", que abre un solo paso: pega la clave nueva y "Conectar".
- **El teléfono que manda los datos se quedó sin batería**. La pantalla dice "✓ Conectado", la hora en ámbar y "Tu sitio no recibe lecturas nuevas. Revisá la app que le manda la glucosa."
- **Desconectar**. La pregunta, y la pantalla vuelve a "Conectar sensor" con el aviso de qué se borró.

## 9. A probar en el iPhone

- **Que el teclado no tape el botón** en los pasos con campo, y que la tecla de la derecha del teclado siga. Si lo tapa, subir el botón o dejar solo la tecla del teclado más un botón arriba del campo.
- Que al pasar al paso de la dirección o de la clave se abra el teclado solo. Si el iPhone no lo abre, dejar el foco en el título y que la persona toque el campo.
- Que un toque afuera de la hoja no la cierre sin querer a mitad de camino (queda poco borde arriba). Si pasa, que en esta hoja solo cierren ✕ y Escape.
- Pegar el link que da Nightscout al compartir el acceso y ver la franja "Esta dirección trae una clave.".
- Que el iPhone no ofrezca la contraseña de esta app en la clave ni pregunte si guardarla.
- Un nombre de sitio largo con la letra agrandada, en "Sitio" y en "Pegá la clave nueva".
- La prueba con un Nightscout real queda pendiente (el usuario no tiene uno; lo dice el plan).

## 10. Fuentes

- Nightscout, seguridad, claves de acceso y roles: https://nightscout.github.io/nightscout/security/
- Nightscout, apps que leen el sitio: https://nightscout.github.io/nightscout/downloaders
- xDrip, seguir un Nightscout (formatos con la clave en la dirección): https://navid200.github.io/xDrip/docs/Follow/FollowNightscout.html
- Gluroo, orígenes de la glucosa: https://gluroo.com/support/faqs/
- Apple, Wi-Fi del iPhone: https://support.apple.com/en-us/111786
- Apple, agregar una cuenta en Mail: https://support.apple.com/guide/iphone/add-and-remove-email-accounts-iph44d1ae58a/16.0/ios
- Home Assistant, conectar la app a un servidor propio: https://companion.home-assistant.io/docs/getting_started/
- GOV.UK, una cosa por página: https://www.gov.uk/service-manual/design/form-structure
- GOV.UK, páginas de preguntas: https://design-system.service.gov.uk/patterns/question-pages/
- NN/g, ejemplos dentro de los campos: https://www.nngroup.com/articles/form-design-placeholders/
- NN/g, mensajes de error: https://www.nngroup.com/articles/error-message-guidelines/
- NN/g, 10 heurísticas: https://www.nngroup.com/articles/ten-usability-heuristics/
- Apple HIG, controles segmentados: https://developer.apple.com/design/human-interface-guidelines/segmented-controls (la página no se pudo leer desde acá; se cita como referencia general)

## 11. Lo que decidió el usuario

2026-12-18: vio los bocetos de los tres caminos y pidió los cuatro pasos del C dibujados; al verlos, eligió **el camino C entero** ("ES GENIAL LA C. ES APB"), no la mezcla con A. Aprobó el paso 4 con "token" y "API_SECRET" en la ayuda. Las propuestas que quedan son UX-210 a UX-222 (§5).

2026-12-18: aprobó también lo que sumó el diseñador al reescribir para el C: LibreLink en pasos (UX-215) y el aviso de lecturas de más de una hora (UX-220). Van todas, UX-210 a UX-222.
