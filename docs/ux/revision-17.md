# Revisión 17: conectar Dexcom

Pedido (2026-12-18, M27 tanda 2, parte 6, "Seguí con M27"): diseñar los pasos de Dexcom en la hoja de "Sensor de glucosa" (compartir con un seguidor, la región y la cuenta) y los textos de la pantalla con Dexcom conectado. Ya decidido: la hoja de pasos de la revisión 16 (camino C, UX-210 a UX-222), a la que Dexcom se suma como tercera opción; la región se pregunta en la hoja ("fuera de Estados Unidos" o "en Estados Unidos", sin Japón); un sensor a la vez (decisiones #230 y #233).

No hay capturas: `dev` no existe (decisiones #229). La revisión sale del código (`SensorConnectSheet.tsx` y sus pasos, `ConnectDone.tsx`, `SensorConnected.tsx`, `SensorRow.tsx`, `SensorPage.tsx`, `src/features/settings/sensor.ts`, `src/lib/errors.ts`, el contrato de `glucose-latest`), de spec §6.8, §6.9 y §9.8 y de la revisión 16. Los bocetos están en `docs/ux/bocetos/rev17-*.html` (modo oscuro, un teléfono por archivo, 390 de ancho, con `rev17-base.css`); los PNG los saca la sesión principal.

## 1. Resumen

1. **UX-223, Paso 1 con tres opciones**: Dexcom, LibreLink y Nightscout, en orden alfabético, así Nightscout, la opción para cualquier sensor, queda al final.
2. **UX-224, Dexcom, paso 2: compartir**: prender Compartir e invitar a un seguidor, en dos pasos numerados, y la aclaración de que si alguien ya te sigue, no hay nada que hacer.
3. **UX-225, Dexcom, paso 3: la región**, en su propia pantalla, preguntando dónde se creó la cuenta, no dónde está la persona.
4. **UX-226, Dexcom, paso 4: la cuenta**, con la región elegida a la vista y "Cambiar".
5. **UX-227, Cuando Dexcom no acepta la cuenta, el aviso nombra la región** y la deja cambiar con un toque, porque Dexcom responde igual a una contraseña mal escrita y a la región equivocada. Si frenó la cuenta por intentos, la app sugiere hasta qué hora esperar, sin prohibir.
6. **UX-228 y UX-229, "Sin lecturas" deja de ser un callejón sin salida**: con Dexcom, que no avisa cuando la persona no comparte, el final de la hoja y la pantalla dicen qué revisar y muestran los dos pasos.
7. **UX-230, Volver a conectar en un paso**, sin preguntar de nuevo la región.
8. **UX-232, La app deja de suponer que hay dos sensores**: hoy, con tres, diría mal qué se borra al conectar.

Por prioridad: **Seguridad** 0 (nada de esto toca la dosis; la nota "No se usa para calcular la dosis" sigue en la pantalla), **Uso diario** 9 (UX-223 a UX-230 y UX-232), **Pulido** 1 (UX-231). Esfuerzo total: M, en cinco pedidos chicos (§8).

## 2. Identidad y sistema visual

Esta revisión no cambia el sistema visual: usa la hoja de pasos, los colores, los tamaños y los componentes que dejaron las revisiones 1, 15 y 16 (`docs/ux/revision-1.md` §2 y `docs/ux/revision-16.md` §7). No hay íconos, fuentes ni dependencias nuevas. Lo único nuevo para ver es la línea de la región en el paso de la cuenta (texto chico en gris con un botón de texto) y un botón de texto dentro de un aviso rojo (UX-227); los contrastes están en §8.

La personalidad sigue siendo la de las revisiones anteriores: tranquila, directa y que no asusta. Acá se nota en dos cosas: los pasos le hablan a la persona como alguien que le explica qué tocar en la otra app, y los errores dicen qué revisar en vez de solo "falló".

## 3. Qué hay hoy (desde el código)

Lo que marcaría un director de diseño si Dexcom se sumara sin la parte 6:

- **El código supone dos sensores en varios lugares.** `SensorConnectSheet` decide el texto "Al conectar, se borra…" según el sensor que se está conectando (si no es Nightscout, dice que se borra el sitio de Nightscout), y `ConnectDone` hace lo mismo con "Se borró…". Con Dexcom, conectar Dexcom teniendo LibreLink diría "se borra el sitio de Nightscout", que es falso. `SensorRow` y `SensorConnected` dicen "LibreLink" para todo lo que no sea Nightscout. Ver UX-232.
- **"Todavía no hay lecturas" no lleva a ninguna parte.** Con LibreLink la app sabe cuándo la cuenta no comparte y lo dice con los pasos para arreglarlo (UX-200). Con Dexcom no se puede saber (spec §9.8): Dexcom deja entrar y devuelve la lista vacía. Sin un texto nuevo, la persona ve "Conectado" y "Ninguna todavía" para siempre, sin pista de qué falta. Es la causa más común de que Dexcom Share no ande (https://nightscout.github.io/troubleshoot/dexcom_bridge, punto 1).
- **El error de la cuenta se presta a confusión.** Dexcom no distingue una contraseña mal escrita de una cuenta de la otra región (spec §9.8, `GLUCOSE_LOGIN_FAILED`; pydexcom lo dice igual: https://github.com/gagebenne/pydexcom). Un "Usuario o contraseña incorrectos" a secas manda a la persona a reescribir una contraseña que está bien, y cada intento suma para el bloqueo.
- **El bloqueo por intentos**: conectar devuelve la hora a la que conviene reintentar, pero no la hace cumplir. El texto de LibreLink ("LibreLink pidió esperar. Probá de nuevo a las 23:50.") suena a prohibición; acá tiene que ser una sugerencia con el porqué.

## 4. Cómo lo resuelven otros

- **Dexcom** (https://www.dexcom.com/en-us/faqs/how-do-i-share-my-dexcom-g7-glucose-data-with-followers y https://www.dexcom.com/es-ES/faqs/como-configuro-share-e-invito-a-seguidores): en la G7, Conexiones › Compartir; en la G6 y la ONE+, el ícono Compartir de la pantalla principal; después, "Invitar seguidores". Tomo los nombres de los menús para los pasos, sin depender de una sola versión de la app.
- **Nightscout, solución de problemas de Dexcom Share** (https://nightscout.github.io/troubleshoot/dexcom_bridge): las causas más comunes son Compartir apagado o sin seguidores ("podés agregarte a vos mismo"), usar la cuenta de un seguidor en vez de la del sensor y la región. Tomo las tres como textos de ayuda, cada una donde se puede cometer el error: compartir en el paso 2, la región en el 3 y "no la de un seguidor" en el 4.
- **pydexcom** (https://github.com/gagebenne/pydexcom): Compartir necesita al menos un seguidor; se entra con la cuenta propia, no con la del seguidor; vale el usuario, el email o el teléfono con el código del país; y un error de región se ve como contraseña inválida. De ahí salen el rótulo "Usuario o email" y el aviso de UX-227.
- **WhatsApp, vincular un dispositivo** (https://faq.whatsapp.com/1317564962315842): las instrucciones para hacer algo en *otra* pantalla se escriben como un camino de menú corto ("Dispositivos vinculados › Vincular un dispositivo"), numerado. Es lo que ya hace la app con LibreLink y lo que repito con Dexcom.
- **GOV.UK, opciones de una sola elección** (https://design-system.service.gov.uk/components/radios/): no marcar ninguna de antemano; ordenar alfabéticamente salvo que haya un motivo (y con cuidado si se ordena por lo más común); la ayuda de cada opción, una frase corta sin punto final. De ahí salen el orden del paso 1 (UX-223) y la región sin marcar (UX-225).
- **NN/g, mensajes de error** (https://www.nngroup.com/articles/error-message-guidelines/): no alcanza con decir el problema, hay que ofrecer cómo arreglarlo, cerca de donde está, y dejar corregir sin empezar de nuevo. Es la base de UX-227: el aviso nombra la región y trae el botón para cambiarla, y lo escrito queda.

## 5. Tres caminos

- **A. Como LibreLink, con la región en su paso (recomendado)**. Bocetos `rev17-paso-1.html`, `rev17-a-compartir.html`, `rev17-a-region.html` y `rev17-a-cuenta.html`. Cuatro pasos: de dónde, compartir ("Ya lo hice"), la región y la cuenta. **Gana**: es la misma forma que LibreLink y Nightscout, así que no hay nada nuevo que aprender; la región, que es la pregunta que más fácil se contesta mal, tiene una pantalla entera para explicarse. **Arriesga**: es el camino más largo (cuatro pasos) para quien ya sabe todo; se conecta una sola vez, así que pesa poco.
- **B. La región adentro del paso de la cuenta**. Boceto `rev17-b-cuenta-con-region.html`. Tres pasos: de dónde, compartir y la cuenta, con la región arriba de los campos como dos botones pegados. **Gana**: un paso menos y la región queda pegada a la cuenta, que es a lo que pertenece. **Arriesga**: dos decisiones en una pantalla (va contra "una cosa por página", la base del camino C que eligió el usuario); dos botones pegados en el iPhone siempre traen uno marcado, y marcar uno de antemano es adivinar por la persona; sin marcar, se ven como un filtro roto. Y la región queda chica justo en la pantalla donde el teclado tapa la mitad.
- **C. Sin paso de compartir: la ayuda aparece al final, si hace falta**. Boceto `rev17-c-ayuda-al-final.html`. Tres pasos: de dónde, la región y la cuenta. Si conecta y no llega ninguna lectura, el final dice "Conectado, pero sin lecturas" y muestra los dos pasos de compartir. **Gana**: quien ya tiene seguidores (casi todo el que usa Dexcom con su familia) no lee nada que no necesita; la ayuda aparece cuando el problema se ve. **Arriesga**: quien nunca compartió conecta, ve un final a medias y tiene que ir a la otra app y volver; "sin lecturas" también puede ser un sensor recién puesto, así que el final dudaría en voz alta; y se rompe la simetría con LibreLink, que pide compartir antes.

**Recomiendo A, con lo mejor de C adentro**: el paso de compartir va antes (como LibreLink), y su ayuda dice "Si alguien ya te sigue con Dexcom Follow, ya está", así quien ya comparte lo saltea con un toque. Además, la ayuda de compartir vuelve a aparecer donde se ve el problema: en el final de la hoja si no hay lecturas (UX-228) y en la pantalla mientras no llegue ninguna (UX-229). Así nadie se queda con "Ninguna todavía" sin saber qué hacer.

## 6. Propuestas

### UX-223, Paso 1 con tres opciones

- **Boceto**: `rev17-paso-1.html`.
- **Qué cambia**: en "¿De dónde se lee tu glucosa?", tres opciones, en este orden: **"Dexcom"** (segunda línea **"Sensor Dexcom G7, ONE+ o G6"**), **"LibreLink"** ("Sensor FreeStyle Libre") y **"Nightscout"** (**"Tu propio sitio, con cualquier sensor"**). Con el sensor actual, su segunda línea sigue diciendo "Conectado ahora". El título y la ayuda no cambian.
- **Por qué el orden**: alfabético, como recomienda GOV.UK, que además deja a Nightscout, la opción "para cualquier sensor", al final, donde se busca lo que no está en la lista. **Por qué el texto nuevo de Nightscout**: "Si ya tenés tu sitio, con cualquier sensor" es una condición y una aclaración pegadas; al lado de "Sensor Dexcom G7, ONE+ o G6" y "Sensor FreeStyle Libre" se lee distinto. "Tu propio sitio, con cualquier sensor" dice lo mismo con la forma de las otras dos.
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Cambia**: UX-212 (orden y segunda línea de Nightscout).

### UX-224, Dexcom, paso 2: compartir la glucosa

- **Boceto**: `rev17-a-compartir.html`.
- **Qué cambia**: "Paso 2 de 4". Título **"Primero, compartí la glucosa"** (el mismo de LibreLink); ayuda **"Se hace una sola vez, en la app de Dexcom. Si alguien ya te sigue con Dexcom Follow, ya está."**. Dos pasos numerados, en una tarjeta como los de LibreLink:
  1. **"Prendé Compartir"** — "En la app de Dexcom, abrí Compartir (en la G7 está en Conexiones)."
  2. **"Invitá a un seguidor"** — "Hace falta al menos uno. Puede ser alguien de tu familia, o vos con otro email."
- Botón **"Ya lo hice"**. Sin link a otra app: la app de Dexcom ya está en el teléfono, y no hay una forma confiable de abrirla en el menú justo.
- **Por qué**: es la causa más común de que no lleguen lecturas, y es la única que la app no puede detectar. La ayuda le ahorra la lectura a quien ya comparte.
- **Prioridad**: Uso diario. **Esfuerzo**: S.

### UX-225, Dexcom, paso 3: la región

- **Boceto**: `rev17-a-region.html`.
- **Qué cambia**: "Paso 3 de 4". Título **"¿Dónde se creó tu cuenta de Dexcom?"**; ayuda **"Donde la creaste, no donde estás ahora. Dexcom guarda las cuentas en dos lugares distintos."**. Dos opciones, ninguna marcada: **"Fuera de Estados Unidos"** (segunda línea **"Argentina y el resto del mundo, salvo Japón"**) y **"En Estados Unidos"** (sin segunda línea). Sin elegir y "Seguir": "Elegí una opción.".
- **Por qué así**: la pregunta es sobre la cuenta, no sobre la persona, y eso evita el error de quien viaja o se mudó. "Fuera de Estados Unidos" va primero porque es la que elige casi todo el que usa la app (GOV.UK lo permite con cuidado; acá no hay ningún sesgo que reforzar). Japón queda dicho en la segunda línea, así nadie de allá elige "fuera" y recibe un "contraseña mal".
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Cambia**: nada; aplica la decisión #233.

### UX-226, Dexcom, paso 4: la cuenta

- **Boceto**: `rev17-a-cuenta.html`.
- **Qué cambia**: "Paso 4 de 4". Título **"Entrá con tu cuenta de Dexcom"**; ayuda **"La de la app de Dexcom con tu sensor, no la de un seguidor."**. Debajo, una línea chica: **"Cuenta fuera de Estados Unidos · Cambiar"** (o "en Estados Unidos"), donde "Cambiar" vuelve al paso 3 con la región marcada. Campos **"Usuario o email"** y **"Contraseña"** (con "Mostrar"); la nota **"Se guardan cifrados y solo se usan para traer la glucosa."**; con otro sensor guardado, arriba del botón, la línea de qué se borra (UX-232); botón **"Conectar"**.
- **Por qué la línea de la región**: es la respuesta que más fácil sale mal y la única que el error de Dexcom no puede señalar. Verla justo antes de tocar "Conectar" la deja corregir antes de gastar un intento (Nielsen, prevención de errores).
- **Por qué "Usuario o email"**: Dexcom acepta los dos, y muchas cuentas viejas tienen un usuario que no es un email. Por eso no se revisa que tenga "@" (con LibreLink sí).
- **Prioridad**: Uso diario. **Esfuerzo**: M.

### UX-227, Los errores al conectar Dexcom

- **Bocetos**: `rev17-a-no-entra.html` y `rev17-a-bloqueada.html`.
- Como con LibreLink, lo que dice Dexcom aparece en un aviso rojo arriba de "Conectar", en el paso de la cuenta, con lo escrito intacto y el cursor en el primer campo. Cualquier cambio en un campo o en la región borra el aviso.

| Paso | Caso | Dónde | Texto |
|---|---|---|---|
| 3 | Sin elegir y "Seguir" | Debajo de las opciones | "Elegí una opción." (igual) |
| 4 | Usuario o contraseña vacíos | Debajo del campo, al salir o al tocar "Conectar" | "Completá este campo." (igual) |
| 4 (al volver) | Dexcom no aceptó la cuenta | Aviso rojo arriba del botón | **"Dexcom no aceptó el usuario o la contraseña."** y, en otro renglón, **"Revisalos. Si están bien, puede ser la región: elegiste fuera de Estados Unidos."** (o "en Estados Unidos"), con el botón **"Cambiar la región"**, que lleva al paso 3 |
| 4 (al volver) | Dexcom frenó la cuenta por muchos intentos | Aviso rojo arriba del botón | **"Dexcom frenó la cuenta por muchos intentos. Conviene esperar hasta las 23:50 antes de volver a probar; si probás antes, la espera puede alargarse."** "Conectar" sigue activo. |
| 4 (al volver) | Dexcom no responde | Aviso rojo arriba del botón | **"Dexcom no responde. Probá de nuevo en unos minutos."** |
| 4 (al volver) | Sin internet u otro error | Aviso rojo arriba del botón | "No se pudo comprobar la cuenta. Revisá tu conexión a internet y reintentá." (igual) |

- **Por qué "conviene" y no "probá a las…"**: la app no frena el botón (el servidor no lo hace cumplir), así que el texto no puede sonar a regla. Dice la hora y el motivo, y la decisión queda en la persona.
- **Por qué el botón dentro del aviso**: NN/g pide ofrecer el arreglo junto al problema. "Atrás" también lleva, pero a la persona que acaba de leer "puede ser la región" se le da el camino en el mismo lugar.
- **Prioridad**: Uso diario. **Esfuerzo**: M.

### UX-228, Conectando y Listo con Dexcom

- **Bocetos**: `rev17-listo.html` y `rev17-listo-sin-lecturas.html`.
- **Conectando**: igual que los otros, con el usuario como nombre ("Conectando…", "nombre@ejemplo.com", "Puede tardar hasta 20 segundos.").
- **Listo**: tilde verde, **"Dexcom conectado"**, "La glucosa se muestra en Hoy.", la línea de qué se borró si había otro sensor (UX-232) y el recuadro de la última lectura, como siempre.
- **Sin lecturas, solo con Dexcom**: el recuadro dice "Todavía no hay lecturas." y debajo, en gris, **"Si en unos minutos no aparece ninguna, revisá que Compartir esté prendido en la app de Dexcom y que tengas al menos un seguidor."**. Sigue siendo un "Listo" con tilde verde: la cuenta quedó conectada, y "sin lecturas" puede ser un sensor recién puesto.
- **Por qué solo con Dexcom**: con LibreLink, la app sabe si la cuenta no comparte y lo dice con su propio texto; con Nightscout no hay "compartir". Con Dexcom, "sin lecturas" es la única pista.
- **Prioridad**: Uso diario. **Esfuerzo**: S.

### UX-229, La pantalla con Dexcom conectado

- **Bocetos**: `rev17-conectado.html` y `rev17-sin-lecturas.html`.
- **Qué cambia** (la misma forma que con LibreLink):
  - Grupo **"Dexcom"**: "Conexión" ("✓ Conectado" o "⚠ Revisar la contraseña"), "Última lectura" y **"Cuenta"** con el usuario, cortado con "…" en el medio si es largo. La región no se muestra: una vez que conectó, no ayuda a nada.
  - **Sin ninguna lectura** (conectado, sin error y sin lectura): aviso ámbar **"Dexcom no manda lecturas. Si no estás compartiendo la glucosa, revisá estos dos pasos:"** y la tarjeta con los dos pasos de UX-224, como LibreLink cuando no comparte (UX-200). "Conexión" sigue en "✓ Conectado", porque la conexión anda.
  - **Lecturas viejas** (más de una hora, UX-220): **"No llegan lecturas nuevas de Dexcom. Revisá el teléfono del sensor: que la app de Dexcom no esté cerrada y que Compartir siga prendido."**. La ayuda de Dexcom ONE+ pide que la app esté abierta en ese teléfono para compartir, y que tenga internet.
  - **Contraseña rechazada** (en la pantalla y en Hoy): **"La contraseña guardada ya no funciona. Si la cambiaste en Dexcom, volvé a conectar."**, el mismo de LibreLink con el nombre cambiado; en Hoy, con el link "Volver a conectar ›" de siempre.
  - **Acciones**: "Volver a conectar" (solo con la contraseña rechazada, UX-230), **"Cambiar de sensor o de cuenta"** y "Desconectar", que pregunta **"¿Desconectar Dexcom?"** — **"Hoy deja de mostrar la glucosa y se borran el usuario y la contraseña guardados."**; al terminar, **"Dexcom desconectado. Se borraron el usuario y la contraseña."**.
- **Prioridad**: Uso diario. **Esfuerzo**: M. **Cambia**: spec §6.8 y §6.9.

### UX-230, Volver a conectar Dexcom

- **Boceto**: `rev17-volver-a-conectar.html`.
- **Qué cambia**: con la contraseña rechazada, "Volver a conectar" abre la hoja en un solo paso, sin "Atrás" ni "Paso N de M": "Entrá con tu cuenta de Dexcom", la misma ayuda, los campos vacíos (como LibreLink), la nota de cifrado y **"Si no conecta, no se cambia nada."**. Se conecta con la región guardada, sin preguntarla ni mostrarla: era la correcta, lo que cambió es la contraseña. Si Dexcom no acepta, el aviso dice solo "Dexcom no aceptó el usuario o la contraseña." (sin la parte de la región). Si la lectura no trajo la región, se abre el paso 1 con Dexcom marcado ("Conectado ahora"), como hace Nightscout sin el nombre del sitio.
- **Prioridad**: Uso diario. **Esfuerzo**: S.

### UX-231, Sin sensor y el renglón de Configuración

- **Qué cambia**: la nota de "Sensor de glucosa" sin sensor pasa a **"Funciona con Dexcom, LibreLink (FreeStyle Libre) o un sitio Nightscout. La glucosa se muestra en Hoy y no se usa para calcular la dosis."** (el orden del paso 1). El renglón de Configuración dice **"Dexcom · Conectado"** o **"Dexcom · Revisar"**; para VoiceOver, "Sensor de glucosa, Dexcom, conectado".
- **Prioridad**: Pulido. **Esfuerzo**: S. **Cambia**: spec §6.8.

### UX-232, Tres sensores, no dos

- **Qué cambia**: todo lo que hoy elige entre "LibreLink" y "Nightscout" pasa a elegir entre los tres, según el sensor que corresponde:
  - **"Al conectar, se borra…"** (arriba del último botón) depende del sensor **guardado**, no del que se conecta: "…la cuenta de LibreLink guardada.", "…el sitio de Nightscout guardado." o **"…la cuenta de Dexcom guardada."**.
  - **"Se borró…"** en Listo, igual: "Se borró la cuenta de LibreLink.", "Se borró el sitio de Nightscout." o **"Se borró la cuenta de Dexcom."**.
  - El nombre del grupo, el renglón de Configuración, los avisos, la pregunta de desconectar y "Cambiar de sensor o de cuenta/sitio".
- **Por qué**: con dos sensores, "el otro" era uno solo y el código lo deducía. Con tres, conectar Dexcom teniendo LibreLink diría que se borra el sitio de Nightscout. Es un texto que miente sobre qué se borra, justo cuando la persona decide.
- **Prioridad**: Uso diario. **Esfuerzo**: S.

## 7. Alternativas descartadas

- **Camino B (la región dentro de la cuenta)** y **camino C (la ayuda de compartir solo al final)**: ver §5. De C queda la ayuda cuando no hay lecturas (UX-228 y UX-229).
- **Probar las dos regiones sola, sin preguntar**: lo descartó el usuario (#233): Dexcom alarga el bloqueo con cada intento fallido.
- **Marcar "Fuera de Estados Unidos" de antemano**: sería lo correcto casi siempre, pero es adivinar por la persona (pedido del usuario: la app no decide por ella) y GOV.UK lo desaconseja porque se pasa por alto. Va primera y sin marcar.
- **Mostrar la región como renglón en la pantalla**: no ayuda a nada después de conectar; con la contraseña rechazada, la región no es el problema (antes andaba).
- **Pedir la región de nuevo en "Volver a conectar"**: misma razón.
- **Dejar escrito el usuario en "Volver a conectar"**: ahorraría tipear, pero LibreLink deja los campos vacíos y la app no precarga de más. Va vacío, igual que LibreLink.
- **Un link para abrir la app de Dexcom en el paso 2**: no hay una forma confiable de abrirla en el menú justo, y el App Store no sirve, porque la app ya está instalada.
- **Revisar que el usuario tenga "@"**: Dexcom acepta usuarios que no son emails.
- **Explicar el teléfono con "+54" en el campo**: Dexcom acepta entrar con el número de teléfono, pero es raro y sumaría texto para todos. Va a "A probar en el iPhone".
- **Nombrar el Stelo como "no compatible"**: no anda con Compartir (pydexcom), pero casi no se usa acá; sumaría ruido a la opción.
- **Un ⚠ ámbar en Listo cuando no hay lecturas**: un sensor recién puesto no tiene lecturas y está bien. El tilde verde es verdad (la cuenta quedó conectada); la ayuda en gris dice qué mirar si sigue así.

## 8. Para implementar

Todo usa los componentes y colores que ya existen; no hay dependencias nuevas. Va en **cinco pedidos al implementer**, en este orden (pegando en cada uno el texto de sus propuestas). Al final, el reviewer sobre el conjunto; sin capturas de verificación, porque `dev` no existe.

1. **Los datos de la app** (lógica sin pantallas; implementer y reviewer, con tests):
   - `src/lib/glucose.ts`: `region` en `glucoseErrorSchema` (lo pidió la parte 5; el esquema ya está en el contrato, `glucoseRegionSchema`) y en lo que devuelve `useGlucoseOrigin` (`region: DexcomRegion | null`), con la misma regla que los demás (el de un error gana, entero).
   - `src/features/settings/api.ts` y `queries.ts`: `connectDexcom({ username, password, region })` (usuario sin espacios en los bordes, contraseña tal cual) y `useConnectDexcom`, con las mismas invalidaciones que `useConnectLibre` y la contraseña fuera de la caché (`reset()` en cada resultado). `GlucoseError` lleva `retryAt` también aquí.
2. **Lo puro y los textos** (`src/features/settings/sensor.ts`, `src/lib/errors.ts`, con tests):
   - `ConnectStep` suma `'dexcomShare' | 'dexcomRegion' | 'dexcomAccount'`; `connectSteps('dexcom', …)` = `['source', 'dexcomShare', 'dexcomRegion', 'dexcomAccount']`.
   - `dexcomFieldErrors(username, password)`: solo `REQUIRED` (sin chequeo de "@").
   - `dexcomToReconnect(region)`: `{ step: 'dexcomAccount', region }` o `null` sin región.
   - `sourceName(source)`: `'Dexcom' | 'LibreLink' | 'Nightscout'` (`null` → LibreLink), para el grupo, el renglón y VoiceOver.
   - `errors.ts`: `dexcomConnectErrorMessage(error, region, reconnect)` → `{ lines: string[]; regionAction: boolean }` con los textos de UX-227 (con `retryAt`, la hora redondeada al minuto hacia arriba con el `retryMinuteClock` de LibreLink; `regionAction` solo con `GLUCOSE_LOGIN_FAILED` y sin `reconnect`); `REGION_LABEL` (`ous` → "fuera de Estados Unidos", `us` → "en Estados Unidos"); `DEXCOM_CONNECTED_TITLE`, `DEXCOM_REMOVED_MESSAGE`, `DEXCOM_NO_READINGS_HINT` (UX-228), `DEXCOM_NO_READINGS_MESSAGE` (UX-229), los de desconectar (UX-229), `removesMessage(saved)` y `removedMessage(saved)` por sensor guardado (UX-232); `glucoseErrorMessage` y `staleSensorMessage` con el caso `'dexcom'` (UX-229; Dexcom solo da `GLUCOSE_LOGIN_FAILED` y `GLUCOSE_UNAVAILABLE`); la nota sin sensor (UX-231).
3. **Los tres pasos de Dexcom** (componentes nuevos, todavía sin usar; implementer solo):
   - `DexcomShareSteps.tsx` (como `LibreSteps`, con `Step` de `SetupSteps.tsx`; sin link) y `DexcomShareStep.tsx` (como `LibreShareStep`).
   - `DexcomRegionStep.tsx` (como `NightscoutNeedsKeyStep`, con `StepOptions`; valores `'ous'` y `'us'`, en ese orden; segunda línea solo en `ous`).
   - `DexcomAccountStep.tsx` (copia de `LibreAccountStep`): usuario con `type="text"`, `inputMode="email"`, `autoComplete="off"`, `autoCapitalize="off"`, `autoCorrect="off"`, `spellCheck={false}`, `maxLength={254}`, `enterKeyHint="next"`; contraseña como la de LibreLink (`maxLength={256}`, `enterKeyHint="go"`). La línea de la región, solo si no es `reconnect`: `text-sm text-ink-soft`, a 8 px de la ayuda y 24 px antes del primer campo, con la región en `text-ink` y "Cambiar" como `button` `min-h-11 min-w-11 font-semibold text-accent` (`aria-label="Cambiar la región"`).
   - `SourceStep.tsx`: tres opciones, en el orden y con las segundas líneas de UX-223.
4. **La hoja** (`SensorConnectSheet.tsx`, `ConnectDone.tsx`; implementer solo):
   - Estado: `region: DexcomRegion | null` (sin valor al empezar), `username`, más los de la cuenta como LibreLink. `SensorSheetStart` suma `{ step: 'dexcomAccount'; region: DexcomRegion }`.
   - `startDexcom()`: "Conectando…" con el usuario; con éxito, `finishConnect('dexcom', …)`; con error, `failAboveButton` con las líneas de `dexcomConnectErrorMessage` y, si `regionAction`, el botón "Cambiar la región" dentro del `Notice` (`min-h-11 font-semibold text-accent`, `goTo('dexcomRegion')`, la región queda marcada). Cambiar un campo o la región borra el error.
   - **UX-232**: `Connecting.removes` y `Done.removed` pasan de `boolean` a `GlucoseSource | null` (el sensor guardado al empezar, si es otro y está conectado o para revisar); la línea "Al conectar, se borra…" y "Se borró…" salen de `removesMessage` / `removedMessage` con ese sensor.
   - `ConnectDone`: título por sensor; con Dexcom y `latest.data === null`, la ayuda de UX-228 debajo de "Todavía no hay lecturas." dentro del recuadro (`text-sm text-ink-soft text-left`, `mt-1.5`).
   - El botón del paso 2 de Dexcom dice "Ya lo hice", como el de LibreLink.
5. **La pantalla y el renglón** (`SensorConnected.tsx`, `SensorPage.tsx`, `SensorRow.tsx`; implementer solo):
   - `SensorConnected`: `sourceName` en el título; "Cuenta" con el usuario (`middleCut` ya corta un texto sin "@" por los últimos 10 caracteres); "Cambiar de sensor o de cuenta"; los textos de desconectar por sensor; con Dexcom, conectado, sin error y `reading === null`, el `Notice tone="warning" role="status"` de UX-229 más la tarjeta con `DexcomShareSteps` (la misma forma que el bloque de "No comparte" de LibreLink); "Volver a conectar" con `dexcomToReconnect(region)` o, sin región, `{ step: 'source', current: 'dexcom' }`.
   - `SensorPage`: pasa `region`; la nota sin sensor de UX-231; el aviso de "desconectado" por sensor.
   - `SensorRow`: `sourceName` y el `aria-label` con el nombre.

- **Contrastes** (sin colores nuevos): el botón "Cambiar la región" dentro del aviso rojo, `accent` sobre `danger-soft`: en oscuro, #9dbbeb sobre #3d1512 ≈ 8,2:1; en claro, #1d3d6e sobre #fcedea ≈ 9,5:1. La línea de la región, `ink-soft` sobre `paper`: en oscuro #aab1bb sobre #101317 ≈ 9:1. El resto, los de la revisión 16 §7. Todos pasan AA (4,5:1).
- **Spec y decisiones**: §6.8 (Dexcom en la hoja, la pantalla y el renglón, el orden del paso 1); §6.9 (los mensajes de Dexcom en Hoy); decisión nueva (#234): los pasos de Dexcom (compartir, la región en su paso y la cuenta), el orden alfabético del paso 1, el aviso de "sin lecturas" con los pasos de compartir solo con Dexcom, el error de la cuenta que nombra la región, el bloqueo como sugerencia y "Volver a conectar" sin región. Cambia UX-212 (el orden y la segunda línea de Nightscout).

## 9. Flujos

Las tareas de todos los días (cargar una comida, mirar el historial, cambiar el ratio) no pasan por esta pantalla: con Dexcom, la persona ve la glucosa en Hoy y en Comida igual que con LibreLink.

- **Conectar Dexcom por primera vez, sin seguidores**. Configuración › "Sensor de glucosa" › "Conectar sensor" › Dexcom › lee los dos pasos, va a la app de Dexcom, prende Compartir e invita a alguien, vuelve y toca "Ya lo hice" › "Fuera de Estados Unidos" › usuario y contraseña › "Conectar" › "Dexcom conectado" con la última lectura. Con las propuestas, no hay ningún paso en el que tenga que adivinar.
- **Conectar Dexcom, ya con seguidores**. Lee "Si alguien ya te sigue con Dexcom Follow, ya está" y toca "Ya lo hice" sin salir de la app.
- **Elige la región equivocada**. "Dexcom no aceptó el usuario o la contraseña. Revisalos. Si están bien, puede ser la región: elegiste en Estados Unidos." › "Cambiar la región" › "Fuera de Estados Unidos" › "Seguir" › la cuenta sigue escrita › "Conectar". Sin UX-227, reescribiría la contraseña varias veces y terminaría con la cuenta frenada.
- **Probó muchas veces**. "Dexcom frenó la cuenta… Conviene esperar hasta las 23:50…"; puede cerrar la hoja y volver después, o insistir si quiere.
- **Conectó, pero no comparte**. Listo dice "Todavía no hay lecturas." y qué revisar; en la pantalla, "Ninguna todavía" y el aviso con los dos pasos, hasta que llega la primera lectura.
- **Cambió la contraseña de Dexcom**. En Hoy, "La contraseña guardada ya no funciona. Si la cambiaste en Dexcom, volvé a conectar." y "Volver a conectar ›"; en la pantalla, un solo paso con usuario y contraseña.
- **Pasar de LibreLink a Dexcom**. "Cambiar de sensor o de cuenta" › Dexcom › … › en el último paso, "Al conectar, se borra la cuenta de LibreLink guardada." › "Se borró la cuenta de LibreLink.". Si no conecta, LibreLink sigue.

## 10. A probar en el iPhone

- **Todo con una cuenta de Dexcom real** (el usuario no tiene; lo dice el plan). Hasta entonces, la conexión solo se probó con una cuenta inventada.
- **Los nombres de los menús de la app de Dexcom en español** (G7: ¿"Conexiones" › "Compartir"?; ONE+ y G6: el ícono "Compartir"). Si no coinciden, cambiar el texto del paso 1 de compartir a lo que diga la app.
- **Si alcanza con invitar a un seguidor o tiene que aceptar la invitación.** Si tiene que aceptar, el paso 2 pasa a decir "Invitá a un seguidor y que acepte la invitación en Dexcom Follow".
- **Entrar con el número de teléfono** ("+54…"): si Dexcom lo acepta y alguien lo usa, sumarlo al rótulo ("Usuario, email o teléfono").
- **Que el teclado del usuario muestre la "@"** y que el iPhone no ofrezca la contraseña de esta app.
- **Que "Cambiar" de la línea de la región se toque cómodo** al lado del texto, con letra agrandada.
- **El texto del bloqueo** con una hora real, y que "Conectar" siga activo.

## 11. Fuentes

- Dexcom, compartir la G7 con seguidores: https://www.dexcom.com/en-us/faqs/how-do-i-share-my-dexcom-g7-glucose-data-with-followers
- Dexcom, configurar Share e invitar seguidores (en español): https://www.dexcom.com/es-ES/faqs/como-configuro-share-e-invito-a-seguidores
- Nightscout, problemas con Dexcom Share: https://nightscout.github.io/troubleshoot/dexcom_bridge
- Nightscout, configurar la conexión con Dexcom: https://nightscout.github.io/uploader/setup/
- pydexcom, requisitos, credenciales y regiones: https://github.com/gagebenne/pydexcom
- WhatsApp, vincular un dispositivo: https://faq.whatsapp.com/1317564962315842
- GOV.UK, opciones de una sola elección: https://design-system.service.gov.uk/components/radios/
- GOV.UK, una cosa por página: https://www.gov.uk/service-manual/design/form-structure
- NN/g, mensajes de error: https://www.nngroup.com/articles/error-message-guidelines/
- NN/g, 10 heurísticas (prevención de errores): https://www.nngroup.com/articles/ten-usability-heuristics/
- Revisión 16 de UX (la hoja de pasos): `docs/ux/revision-16.md`

## 12. Lo que decidió el usuario

2026-12-18: vio los bocetos (PNG) y eligió **el camino A**, el recomendado, con la ayuda de compartir que vuelve cuando no llegan lecturas. Van todas, UX-223 a UX-232, en los cinco pedidos de §8.
