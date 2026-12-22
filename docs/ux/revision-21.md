# Revisión 21: una sola app (M14, sesión 3)

Pedido del usuario (2026-12-21), tal cual: «Seguí M14». Según el orden que eligió ([revision-18.md](revision-18.md) §3), la sesión 3: UX-239 (la manija de las hojas), UX-241 (una forma de salir sin guardar y una de confirmar), UX-242 (títulos de sección y botones de texto parejos) y el resto de UX-243 (la insulina y los nombres de agregar un alimento; los días se hicieron en la sesión 2). Como dice el diagnóstico: unificar piezas que ya existen, una idea por detalle, sin tres conceptos. Toca todas las pantallas, también Configuración, Sensor y Ejercicio.

Capturas: `scripts/ux-screens/out/rev21-claro/` y `scripts/ux-screens/out/rev21-oscuro/` (WebKit, iPhone 15, con las barras de Safari; datos inventados). Se citan por su número, por ejemplo `80`. Lo que no muestran (la pantalla Sensor, las preguntas de "Desconectar", "Generar otra clave" y "Descartar cambios", la foto) se leyó en `src/` y se dice cuando es así.

**Qué cambió desde el diagnóstico** (sesiones 1 y 2, decisiones #237 a #242): "Anotar", "Editar" y el buscador ya son hojas altas, sin manija y con el título en el renglón de la ✕ (o "Cancelar", en "Editar"); la rápida y la lenta tienen su tarjeta con la lapicera debajo; el detalle usa el visor y las piezas de "Anotar"; la lista del día dice "8 unidades", "Hoy" y "Ayer". De las cuatro propuestas de esta sesión queda lo que sigue.

Bocetos (HTML, en `docs/ux/bocetos/`): `rev21-detalle`, `rev21-detalle-borrar`, `rev21-detalle-borrar-oscuro`, `rev21-alimento-salir`, `rev21-hoja-ratio`, `rev21-anotar`, `rev21-alimentos`, `rev21-buscador` y `rev21-dia`.

---

## 1. Resumen

**El problema de producto.** Lo que la persona usa todos los días (cargar la comida, leer la dosis, mirar el historial) ya habla un mismo idioma. Lo que todavía la hace sentir en "otra app" son las costuras: cómo se sale de una pantalla, cómo pregunta la app antes de algo que no se deshace, cómo se ven los títulos y los botones chicos, y cómo se llaman las cosas. Cada una cambia según la pantalla:

- **Para preguntar "¿seguro?" hay cuatro caras**: un recuadro rojo dentro de la página (borrar una comida, `31`; archivar un alimento, `21`), un recuadro ámbar con un botón rojo adentro (desconectar el sensor), un recuadro ámbar con dos botones (generar otra clave en Ejercicio) y una hoja desde abajo (descartar cambios en "Editar").
- **Los formularios de alimentos tienen dos salidas y ninguna avisa** (`22`, `23`): "‹ Alimentos" arriba y un "Cancelar" grande pegado a "Guardar". Lo cargado se pierde sin preguntar, también al tocar una pestaña de abajo. "Editar" una comida, en cambio, pregunta.
- **Las hojas de Configuración tienen una rayita que invita a arrastrar y no arrastra** (`38`, `63`, `66`), y el título en otro lugar que en "Anotar".
- **"COMIDA" e "INSULINA" son chicos en "Anotar" y grandes en el detalle** (`45` contra `80`): al tocar "Editar", la misma lista cambia de cara.
- **En la lista del día, la lenta dice "Lantus" y la rápida "Humalog"** (`79`): para saber si ya se puso la lenta, hay que saber qué marca es cuál. En "Anotar" y en el detalle dice "Lenta" y "Rápida".
- **"Agregar alimento" quiere decir dos cosas**: sumar un alimento a la comida (el botón de "Anotar", `41`) y crear uno nuevo (el título del alta a mano, `23`).

**Lo que más cambiaría la experiencia** (una línea cada una):

1. **UX-243 · Cada cosa con un solo nombre**: la lista del día dice "Insulina lenta" e "Insulina rápida", con la lapicera al lado de la hora; "Nuevo alimento" es crear uno y "Agregar alimento" es sumarlo a la comida. Nadie tiene que saberse las marcas para leer su historial.
2. **UX-241 · Una forma de confirmar y una de salir**: todo lo que borra se pregunta igual, con una hoja abajo, al alcance del pulgar; los formularios de alimentos se dejan por un solo lugar y avisan antes de perder lo cargado.
3. **UX-239 · Las hojas, como las del iPhone**: sin la rayita que no hace nada, con el mismo encabezado en todas, y se cierran deslizando hacia abajo.
4. **UX-242 · Títulos y botones parejos**: los títulos de sección iguales en todas las pantallas, los botones de texto sin el subrayado de página web y un solo estilo para "agregar".

Por prioridad: **Seguridad** 1 (UX-243, por la insulina), **Uso diario** 2 (UX-241 y UX-239), **Pulido** 1 (UX-242). Ninguna toca el cálculo ni la base.

**Lo que está bien y no se toca**: el visor y las tarjetas de "Anotar" y del detalle; las listas de Configuración; los recuadros ámbar que piden revisar un número (cambiar el ratio, `38`; un rinde raro, `40`; la dosis por encima de la alerta al guardar), con "Revisar" como principal (#67); el "Cancelar" al lado del campo del buscador, que es el del iPhone; los links "‹" para volver de una página.

---

## 2. Sistema visual: las reglas que valen para toda la app

No hay colores, letras ni íconos nuevos. Hay una pieza que pasa a ser de toda la app (la hoja de confirmación, que hoy tiene solo "Editar") y una regla por cada costura.

| Parte | Hoy | Regla | Dónde cambia |
|---|---|---|---|
| **Salir de una página** | "‹ Lugar" arriba a la izquierda; en los formularios de Alimentos, además un "Cancelar" grande abajo. | Solo "‹ Lugar", arriba a la izquierda. | Nuevo y editar alimento, la foto de la etiqueta (la confirmación y el error). |
| **Salir de una hoja** | Las altas, el título y la ✕ (o "Cancelar") en un renglón. Las cortas, la rayita, la ✕ sola y el título más abajo. | Todas como las altas: el título a la izquierda y la ✕ a la derecha, en el mismo renglón. "Cancelar" en lugar de la ✕ solo donde salir descarta cambios de algo guardado ("Editar"). En un paso dentro de una hoja, "‹ Atrás" a la izquierda. Sin rayita. También se cierran deslizando ese renglón hacia abajo. | Ratio, las dos alertas, Rango objetivo, Insulina rápida y lenta, Otra insulina, conectar el sensor. |
| **Buscar** | "Cancelar" a la derecha del campo. | Igual: es el buscador del iPhone. | — |
| **Perder lo cargado** | Solo "Editar" una comida pregunta. | Todo formulario con algo cambiado pregunta al salir, con la misma hoja ("Descartar cambios" o "Seguir editando"). | Los formularios de alimentos y la foto. |
| **Confirmar lo que borra** | Cuatro caras (ver §1). | Una hoja desde abajo: la pregunta y qué se pierde; la acción en rojo; aparte y abajo, "Cancelar", con el foco. | Detalle de una comida y de un alimento, Sensor, Ejercicio. |
| **Revisar un número raro** | Recuadro ámbar al lado del número, en el lugar de "Guardar". | Igual: tiene que quedar pegado al número. | — |
| **El botón que borra** | Un link rojo subrayado con ícono ("Borrar", "Archivar alimento"); un renglón rojo ("Desconectar"). | Un renglón rojo en su caja blanca, al final de la pantalla, sin ícono. | Detalle de una comida y de un alimento. |
| **Botón de texto** | Con subrayado ("Deshacer", "Cargar cuánto rinde", "Generar otra clave", "Ir a Configuración") o sin ("Editar", "Cancelar"), con tres pesos de letra. | Azul, del peso de "‹ Volver", sin subrayado. El subrayado queda para un link dentro de un párrafo (las fuentes al pie de Configuración). | Todas las pantallas. |
| **Agregar** | "+ Agregar alimento" punteado y gris; "Con foto" con borde y "A mano" celeste; "Foto de la etiqueta" y "Cargar a mano" con borde. | El celeste con letra azul que ya es "agregar" en la app, en los tres lugares. | "Anotar" y "Editar", Alimentos, el buscador. |
| **Títulos** | El de sección, chico y en mayúsculas en unas pantallas y grande en negrita en otras; dentro de una tarjeta, a veces del tamaño de una hoja. | Cuatro niveles, uno por función: **pantalla** (el grande, uno por pantalla); **hoja** (el de "Anotar", en el renglón de la ✕); **sección** (chico, en mayúsculas y gris, corrido hasta donde empieza el texto de la caja de abajo, como en Configuración); **dentro de una tarjeta** (del tamaño del texto, en negrita, como los pasos de Ejercicio). | El detalle, "Anotar", "Editar", Ejercicio, el buscador, el alta de un alimento. |
| **Nombres** | La insulina, por la marca en unas pantallas y por el tipo en otras; "agregar" para dos cosas; "‹ Comida" para volver a "Anotar". | La insulina, el tipo siempre y la lapicera como dato al lado. "Agregar alimento", a la comida; "Nuevo alimento", crear uno, "Con foto" o "A mano". La hoja de la comida se llama "Anotar" en todos lados. | La lista del día, el globo del gráfico, VoiceOver, las altas. |
| **Color** | El rojo es "error". | Igual, con una aclaración que la app ya practica ("Desconectar", "Descartar cambios"): el rojo también marca la acción que borra. Cambia el texto de la regla de `CLAUDE.md` (Estilos), no la paleta. | — |
| Letra, espaciado, íconos, movimiento, modo oscuro | Bien. | Nada nuevo. En oscuro, las cajas de la hoja de confirmación llevan el borde de las tarjetas, para separarse del velo. | — |

---

## 3. Propuestas

### UX-243 · Cada cosa con un solo nombre (la insulina y crear un alimento)

- **Prioridad**: Seguridad (la insulina; lo demás va con ella). **Esfuerzo**: S. **Depende de**: nada.
- **El problema**:
  - **La insulina** (`79`, `28`, `82`): en la lista del día, una insulina sola dice solo la marca, "Lantus" o "Humalog", y debajo la hora. En "Anotar" y en el detalle, la misma insulina dice "Lenta" o "Rápida" con la marca debajo (#240, #242). El globo de una marca del gráfico dice "Humalog, 2 unidades" y VoiceOver lee "10:30. Humalog. 2 unidades." (leído en `glucoseChart.ts` y `history.ts`). Esa lista es la que responde "¿ya me puse la lenta?", y hoy hay que saber qué marca es cuál: un chico, un familiar o alguien que acaba de cambiar de lapicera no lo sabe de memoria. Sin lapicera elegida ya dice "Insulina rápida": la app tiene las dos formas.
  - **Crear un alimento**: "Con foto" y "A mano" en Alimentos (`14`); "Foto de la etiqueta" (partido en dos renglones) y "Cargar a mano" bajo "Alimento nuevo" en el buscador (`03`, `04`); los títulos "Agregar con una foto" (`24`) y "Agregar alimento" (`23`). Y "Agregar alimento" es también el botón de "Anotar" que suma un alimento a la comida (`41`): las mismas palabras para dos acciones distintas.
  - **Volver a la hoja**: desde el alta a mano o con foto abiertas desde "Anotar", el link dice "‹ Comida" (leído en `NewFoodPage.tsx` y `NewLabelFoodPage.tsx`), el nombre de una pantalla que no existe desde M17. La hoja se llama "Anotar".
- **Por qué importa**: reconocer en lugar de recordar y consistencia ([Nielsen, heurísticas 4 y 6](https://www.nngroup.com/articles/ten-usability-heuristics/)). Confundir rápida con lenta es la confusión de insulina más común ([CDC y FDA](https://stacks.cdc.gov/view/cdc/121735), citado en la revisión 18, UX-235), y las marcas se parecen entre sí: Humalog y Humulin, Novolog y Novolin figuran como pares que se confunden en la lista de nombres parecidos de la Joint Commission ([apéndice del VA](https://www.pbm.va.gov/PBM/vacenterformedicationsafety/othervasafetyprojects/AppendixIJCAHOLASA.pdf), según el resumen de la búsqueda; el PDF no se pudo abrir).
- **Recomendación** (bocetos `rev21-dia`, `rev21-buscador`, `rev21-alimentos`):
  - **La insulina, siempre con su tipo.** En la lista del día, el renglón dice qué fue, como el de una comida: "Insulina lenta" o "Insulina rápida"; el renglón gris, "22:00 · Lantus", la lapicera después de la hora (sin lapicera, solo la hora, como hoy). En el globo del gráfico, "Insulina rápida, 2 unidades", sin la marca. VoiceOver, en todos lados: "Insulina lenta, Lantus, 18 unidades". Las tarjetas de "Anotar" y del detalle no cambian ("Lenta", con la lapicera debajo).
  - **Crear un alimento.** "Nuevo alimento" es crear uno; "Agregar alimento" queda solo para sumarlo a la comida. Los botones, "Con foto" y "A mano", iguales en Alimentos y en el buscador; en el buscador, bajo el título de sección "Nuevo alimento". Las dos pantallas de alta se titulan "Nuevo alimento" (la forma se ve en la pantalla: la cámara o los campos); "Editar alimento" y "Revisá los datos" no cambian. Para VoiceOver, "Nuevo alimento con foto" y "Nuevo alimento a mano".
  - **"‹ Anotar"** para volver a la hoja (y "‹ Editar" desde "Editar", como hoy).
- **Cambia**: #193 y #199 (la marca reemplazaba al tipo en el historial, el gráfico y VoiceOver; en "Anotar" y el detalle ya no, #240 y #242). El diagnóstico proponía "Rápida · Humalog" en el mismo renglón; ver §5. Spec §6.3 (título del alta a mano), §6.1 (título de la foto), §6.5 (los botones de Alimentos), §6.6 (el buscador), §6.7 (la lista del día) y §6.10 (el globo de las marcas).
- **Para implementar**:
  - `src/features/meals/history.ts`: `mealRowTitle` de `insulin_only` con el tipo siempre (`insulinDisplayName(type, undefined)`); `mealRowTimeLine` suma la marca (`savedInsulinName`) después de la hora cuando hay, así que pasa a recibir `names`; la frase de VoiceOver de la fila (línea ~500) y la de la rápida (~507), "Insulina rápida, Humalog, 2 unidades". `recordName('insulin_only', type, names)` (el `aria-label` del título del detalle) también con el tipo. Actualizar `history.test.ts` (los casos de las líneas 957 a 988).
  - `src/features/meals/glucoseChart.ts` (`mealMarkName`): el tipo, sin la marca.
  - `FoodsPage.tsx` (los `aria-label`), `FoodSearchSheet.tsx` (la sección con `groupTitle` y el par "Con foto" y "A mano", ver UX-242), `FoodForm.tsx` ("Nuevo alimento"), `NewLabelFoodPage.tsx` ("Nuevo alimento" y "‹ Anotar"), `NewFoodPage.tsx` ("‹ Anotar"). El nombre oculto del buscador ("Agregar alimento", `FoodSearchSheet.tsx:97`) se queda: es sumar a la comida.

### UX-241 · Una forma de confirmar lo que borra y una de salir de un formulario

- **Prioridad**: Uso diario. **Esfuerzo**: M. **Depende de**: nada. Va antes que la parte de los botones rojos de UX-242.
- **El problema**:
  - **Confirmar** (`31`, `21` y, leídas en el código, las de "Desconectar", "Generar otra clave" y "Descartar cambios"): cuatro piezas para la misma pregunta. (1) Un recuadro con fondo rojo, el color de los errores, que reemplaza al botón dentro de la página, con "Borrar" y "No borrar" uno debajo del otro: la página crece y hay que bajar para verlo (`31` ya está desplazada). (2) En Sensor, un recuadro ámbar, el color de las advertencias, con un botón rojo adentro. (3) En Ejercicio, un recuadro ámbar con dos botones con borde. (4) En "Editar", la hoja de abajo, sin recuadro. La persona tiene que aprender cuatro formas de decir "¿seguro?".
  - **Salir de un formulario** (`22`, `23`, `24`): las pantallas para crear o editar un alimento tienen dos salidas, "‹ Alimentos" arriba y "Cancelar" abajo, un botón del ancho de "Guardar" y pegado a él. Ninguna avisa: lo cargado se pierde sin preguntar, también al tocar una pestaña de abajo (que en estas pantallas está a la vista) o "‹" en la confirmación de la foto, después de que la app la leyó. "Editar" una comida sí pregunta (M24). La pantalla de error de la foto suma un tercer "Cancelar".
- **Por qué importa**: la misma acción con caras distintas obliga a reaprender ([NN/g, Consistency and Standards](https://www.nngroup.com/articles/consistency-and-standards/)). Apple usa una hoja de acciones (no una alerta) para las opciones de algo que la persona empezó, con lo destructivo arriba y "Cancelar" abajo ([HIG, Action sheets](https://developer.apple.com/design/human-interface-guidelines/action-sheets): "place these buttons at the top of the action sheet"; "Place the Cancel button at the bottom"), y la misma hoja cuando hay cambios sin guardar ([HIG, Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)). Se pregunta solo ante consecuencias serias ([NN/g, Confirmation Dialogs](https://www.nngroup.com/articles/confirmation-dialog/): "Do not use confirmation dialogs for routine actions"), y entonces siempre igual, para que se lea. Y una pregunta se abre encima: no corre la página.
- **Recomendación** (bocetos `rev21-detalle`, `rev21-detalle-borrar`, `rev21-detalle-borrar-oscuro`, `rev21-alimento-salir`):
  - **Lo que borra o corta algo se confirma con una sola pieza**: la hoja de abajo que ya usa "Editar", para toda la app. En una caja, la pregunta (en negrita) y qué se pierde (el texto de hoy, partido en dos) y, debajo, la acción en rojo con su verbo: "Borrar", "Archivar alimento", "Desconectar", "Generar otra clave", "Descartar cambios". Aparte y abajo, "Cancelar", en azul y negrita, con el foco; en "Descartar cambios" sigue "Seguir editando", porque ahí "Cancelar" sería ambiguo. Tocar afuera es "Cancelar". Mientras borra, la acción dice "Borrando…"; si falla, la hoja queda abierta con el mensaje de error de hoy.
  - **El botón que abre la pregunta**: "Borrar" y "Archivar alimento" pasan a ser un renglón rojo en su caja blanca, al final de la pantalla, sin ícono, como "Desconectar" en Sensor. "Generar otra clave" sigue siendo un botón de texto azul: no borra datos de la persona, y la hoja dice qué deja de andar.
  - **Revisar un número raro no cambia**: el recuadro ámbar al lado del número, en el lugar de "Guardar", con "Revisar" como principal (#67). No pregunta "¿seguro?": dice "mirá este número", y tiene que quedar pegado a él.
  - **Un formulario se deja por un solo lugar**: en las páginas (nuevo alimento, a mano o con foto, y editar alimento), "‹" arriba a la izquierda, como en toda la app; sale el "Cancelar" de abajo, también el de la pantalla de error de la foto ("Cargar a mano", "Reintentar" y "Sacar otra foto" quedan). Si hay algo cambiado, salir por "‹", por una pestaña o con el gesto de volver muestra "Descartar cambios" o "Seguir editando". En la foto, descartar borra la foto subida, como hoy "Cancelar". Sin cambios, sale directo.
- **Cambia**: UX-70 (los recuadros de borrar y archivar) y la forma de preguntar de borrar (§14 #47) y archivar (#40), no lo que hacen; UX-182 (la hoja de "Editar" pasa a ser de toda la app). Spec §6.1 (el "Cancelar" de la foto), §6.3, §6.5 (archivar), §6.7 (borrar), §6.9 (desconectar) y la parte de Ejercicio (M22). `CLAUDE.md`, Estilos: `danger` también para la acción que borra.
- **Para implementar**:
  - **Pieza nueva** `src/components/ConfirmSheet.tsx`, a partir de `DiscardChangesSheet.tsx` (que pasa a usarla): `title?`, `message?`, `actionText`, `pendingText?`, `keepText` (por defecto "Cancelar"), `error?`, `pending`, `onConfirm`, `onKeep`. `role="alertdialog"` con `aria-labelledby` (la pregunta) y `aria-describedby` (el detalle); el foco en el botón seguro; Escape y el velo hacen `onKeep` (no mientras `pending`). Dos cajas `rounded-card bg-surface` (en oscuro, con `border border-line`); la pregunta `font-semibold text-ink`, el detalle `text-sm text-ink-soft`, centrados; la acción `min-h-13 text-danger`, el seguro `min-h-13 font-semibold text-accent`; `pb-[calc(16px+env(safe-area-inset-bottom))]`. La barra de pestañas, inerte mientras está abierta (como en `Sheet`). **Los dos botones no toman toques durante su entrada (unos 300 ms), también con "Reducir movimiento"**: el renglón "Borrar" puede quedar cerca de donde aparece la acción roja, y un doble toque no tiene que confirmar.
  - `DeleteEntrySection.tsx` y `ArchiveFoodSection.tsx`: el botón, `<div className={group}><button className={groupRowDanger}>…</button></div>`; la pregunta, `ConfirmSheet`. `entryDeleteQuestion` (`history.ts`) se parte en pregunta y detalle (dos funciones o un objeto); la navegación al borrar no cambia. Actualizar los tests que busquen "No borrar" o "No archivar".
  - `SensorConnected.tsx` ("Desconectar", con `disconnectText.question` y `.warning`) y `ExercisePage.tsx` ("¿Generar otra clave?" y el texto de hoy) usan `ConfirmSheet`. `Confirmation.tsx` queda para los recuadros de revisar.
  - **Salir de los formularios**: `FoodForm.tsx` y `LabelFoodForm.tsx` sin el "Cancelar" de abajo; `LabelReadError.tsx` sin "Cancelar" (sale su `onCancel`); `NewFoodPage.tsx`, `NewLabelFoodPage.tsx` y `EditFoodPage.tsx` con `useBlocker`, como `EditEntryForm.tsx:161`, mientras haya cambios (en la confirmación de la foto, siempre), y `ConfirmSheet` con "Descartar cambios" y "Seguir editando". Ojo: hoy el "‹" de `NewLabelFoodPage.tsx` (línea 222) es un `Link` que no borra la foto subida; solo `cancel()` la borra (spec §6.1). Al descartar, la misma limpieza. Al guardar, el bloqueo no tiene que saltar.
  - `styles.ts`: sale `button.dangerText` cuando no quede ningún uso.

### UX-239 · Las hojas, como las del iPhone

- **Prioridad**: Uso diario. **Esfuerzo**: S (el encabezado) y M (deslizar para cerrar). **Depende de**: nada; el gesto usa la pregunta de UX-241 en "Editar", que ya existe.
- **El problema** (`38`, `63`, `65`, `66`; en oscuro, `38`): las hojas cortas (Ratio, las dos alertas, Rango objetivo, Insulina rápida y lenta, Otra insulina) y la de conectar el sensor tienen arriba una rayita gris que en el iPhone quiere decir "arrastrá", y no se arrastra (el código lo dice: "only drawn: it does not drag", `Sheet.tsx`). Debajo, un renglón con la ✕ sola y, más abajo, el título. "Anotar" y "Editar" ya no tienen rayita y llevan el título en el renglón de la ✕ (#238): hay dos clases de hoja. Y ninguna se cierra deslizando hacia abajo, que es lo que enseña el iPhone.
- **Por qué importa**: [HIG, Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets) (actualizada el 24 de marzo de 2026): la rayita va en una hoja que cambia de tamaño ("Include a grabber in a resizable sheet"), y "Support swiping to dismiss a sheet. People expect to swipe vertically to dismiss a sheet instead of tapping a dismiss button." La persona espera que la app funcione como las demás ([Jakob's Law](https://lawsofux.com/jakobs-law/)).
- **Recomendación** (boceto `rev21-hoja-ratio`):
  - **Sin rayita en ninguna hoja**: ninguna cambia de tamaño.
  - **El mismo encabezado en todas**: un renglón con el título a la izquierda, del tamaño del de "Anotar", y la ✕ a la derecha. "Cancelar" en el lugar de la ✕ solo en "Editar" (#239). En un paso dentro de una hoja ("Otra insulina", los pasos del sensor), "‹ Atrás" a la izquierda, el título del paso como primera línea del contenido y la ✕ a la derecha, como ya hace el sensor. El buscador sigue con su "Cancelar" al lado del campo.
  - **Se cierran también deslizando hacia abajo desde ese renglón** (el título y, en "Anotar", la hora), como cualquier hoja del iPhone: la hoja sigue al dedo y, si se suelta pasado un tramo, se cierra igual que con la ✕. En "Anotar", lo anotado queda para seguir; en "Editar" con cambios, pregunta (UX-241). Desde la lista, no: ahí deslizar sigue siendo recorrer los alimentos, para que la hoja nunca se cierre sin querer. Mientras se conecta el sensor (que no tiene ✕), no se cierra.
- **Cambia**: #238 (las hojas cortas pasan al encabezado de las altas). Spec §6.6 (la hoja) y §6.8 (las hojas de Configuración).
- **Para implementar**:
  - **Encabezado** (`Sheet.tsx`): sale `SheetHandle`; el renglón `relative flex h-13 shrink-0 items-center px-4` para todas; el título por la prop `title` (que ya existe) en `DoseSheet.tsx`, `RangeSheet.tsx`, `InsulinSheet.tsx` (las dos) y el primer paso de `SensorConnectSheet.tsx`, que dejan su `h2` (el `id` de `labelledBy` lo pone `Sheet`). "Otra insulina" lleva su "‹ Insulina rápida" a `bar[0]` como "‹ Atrás" y deja "Otra insulina" en el contenido.
  - **Deslizar** (hook nuevo `src/components/useSwipeToClose.ts`, usado por `Sheet`): eventos de puntero en el renglón del título y en `header`, con `touch-action: none` solo ahí; se ignora si el toque empieza en un botón, link o campo. Mientras arrastra, `translateY(max(0, dy))` en el panel; al soltar, cierra con más de 120 px (o una cuarta parte del alto) o con un movimiento rápido, llamando al mismo `onClose`; si no, vuelve en 200 ms (`motion-safe`; con "Reducir movimiento", sin animación). Sin `onClose`, nada. El `transform` solo mientras dura el gesto (el buscador se abre dentro del panel de la comida y un `transform` corre sus `fixed`; durante el gesto está cerrado). No va en `FoodSearchSheet`. No choca con `useVisualViewportFit`, que cambia `top` y `height`. Sin dependencias nuevas.

### UX-242 · Títulos de sección y botones de texto parejos

- **Prioridad**: Pulido. **Esfuerzo**: S. **Depende de**: UX-241 para los botones rojos (salen con la hoja de confirmación).
- **El problema**:
  - **Títulos de sección**: "COMIDA" e "INSULINA", chicos, en mayúsculas y grises en "Anotar" y "Editar" (`45`); "Comida", "Insulina" y "Glucosa antes y después", grandes y en negrita en el detalle (`80`, `28`, `57`). Al tocar "Editar", la misma lista cambia de título, y en el detalle los títulos grandes compiten con el visor, que es lo principal. El título chico está escrito tres veces en el código y con dos alineaciones: corrido hasta el texto de los renglones en Configuración (`32`), pegado al borde en "Anotar" y Ejercicio (`02`, `33`). Dentro de una tarjeta, "Cuánto rinde al cocinarlo" va del tamaño del título de una hoja (`22`) y los pasos de Ejercicio, del tamaño del texto (`33`).
  - **Botones de texto**: "Deshacer" (`41`), "Cargar cuánto rinde" (`04`), "Generar otra clave", "Ir a Configuración", "Ir a lo anterior" y "Ver" van subrayados, como los links de una página web; "Editar", "Cancelar" y "‹ Volver", sin subrayado y con tres pesos ("Editar" en negrita en el detalle de una comida, `80`, y más liviano en el de un alimento, `17`).
  - **Agregar**: "+ Agregar alimento", con borde punteado y letra gris (el único así en la app), parece apagado (`41`, `45`); "Con foto" con borde y "A mano" celeste, uno al lado del otro (`14`); "Foto de la etiqueta" y "Cargar a mano", con borde (`03`).
- **Por qué importa**: consistencia; jerarquía (en cada pantalla, una cosa es la principal y lo demás la acompaña). El subrayado es la marca de un link **dentro de un texto** ([WCAG 2.2, Understanding 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html), técnicas G183 y F73, que hablan de los links en un bloque de texto); un botón suelto se reconoce por su lugar y su color, como en el resto del iPhone.
- **Recomendación** (bocetos `rev21-detalle`, `rev21-anotar`, `rev21-alimentos`, `rev21-buscador`):
  - **Cuatro niveles de título, uno por función** (ver §2). En el detalle, "COMIDA", "INSULINA" y "GLUCOSA ANTES Y DESPUÉS ⓘ" pasan al de sección, como en "Anotar". El de sección, en todas las pantallas, corrido hasta donde empieza el texto de la caja de abajo, como en Configuración. "Cuánto rinde al cocinarlo" y "Compará con la foto de la etiqueta", al de dentro de una tarjeta.
  - **Un solo botón de texto**: azul, del peso de "‹ Volver", sin subrayado, con su lugar para el dedo: "Editar", "Cancelar" (de "Editar" y del buscador), "Deshacer", "Cargar cuánto rinde", "Generar otra clave", "Ir a Configuración", "Ir a lo anterior", "Ver". El subrayado queda solo para un link dentro de un párrafo (las fuentes al pie de Configuración). Los rojos subrayados se van con UX-241.
  - **Un solo "agregar"**: el celeste con letra azul que la app ya usa para eso, en "+ Agregar alimento" ("Anotar" y "Editar", con alimentos; sin alimentos sigue el campo "Buscar alimento") y en "Con foto" y "A mano" (Alimentos y el buscador). El recuadro punteado de "Quitaste Banana. Deshacer" se queda: es el hueco del alimento que se sacó, y ahí el punteado dice justo eso.
- **Cambia**: UX-132 (el punteado de "Agregar alimento"); la revisión 5 en cómo se usan los estilos de texto, no en la paleta. Spec §6.6 si nombra el botón punteado.
- **Para implementar**:
  - `src/components/styles.ts`: `button.text` sin `underline decoration-line-strong decoration-1 underline-offset-4` (queda `font-medium text-accent`); `groupTitle` (con `px-4`) también en `EntryFields.tsx` (sale su copia, línea 48) y `ExercisePage.tsx:134`; `cardTitle` (20, seminegrita) pasa a llamarse `sheetTitle` para el renglón de las hojas y `UsageNoticeDialog`, y un `cardTitle` nuevo (`text-base font-semibold`) para `CookingFactorFields.tsx:74`, `LabelFoodForm.tsx:273` y `SetupSteps.tsx:33`.
  - `MealDetail.tsx` ("Comida", línea 177, e "Insulina", línea 98) y `MealGlucose.tsx:238` (el título con su ⓘ, con el ícono a la altura de la letra chica) con `groupTitle`.
  - "Editar" en `MealDetailPage.tsx:159` y `FoodDetailPage.tsx:26`, "Cancelar" en `Sheet.tsx:165` y `FoodSearchSheet.tsx:124`: `font-medium`, como `backLink`.
  - `AddFoodSection.tsx` (con alimentos): `button.soft` con el `+` en azul. `FoodsPage.tsx` y `FoodSearchSheet.tsx`: el par con `button.soft` (`PhotoPickerButton` necesita la variante `soft`).

---

## 4. Cómo partir la implementación

Tres tandas, en este orden, cada una en una sesión nueva, con su rama desde `main` y su PR. Cada parte es un pedido a un implementer (cinco archivos de código como mucho, con el texto de la propuesta pegado); el reviewer revisa al final de cada tanda y el `ux-designer` verifica con capturas de antes y después. Ninguna toca `src/domain/` ni la base. El spec se actualiza en cada tanda con lo suyo.

| Tanda | Propuestas | Partes (un implementer cada una) | Ciclo |
|---|---|---|---|
| **1 · Nombres y estilos** | UX-243 y UX-242 (sin los botones rojos) | **1a**, la insulina: `history.ts`, `glucoseChart.ts` y sus tests. **1b**, crear un alimento: `FoodsPage`, `FoodSearchSheet`, `PhotoPickerButton`, `FoodForm`, `NewFoodPage`, `NewLabelFoodPage`. **1c**, títulos y botones de texto: `styles.ts`, `EntryFields`, `ExercisePage`, `MealDetail`, `MealGlucose`, `AddFoodSection`, `CookingFactorFields`, `LabelFoodForm`, `SetupSteps` y los "Editar" y "Cancelar" (muchos archivos, una o dos líneas cada uno: la sesión principal o un implementer). | Implementer y reviewer (1a cambia la lógica de la lista y sus tests). |
| **2 · Confirmar y salir** | UX-241 (y los botones rojos de UX-242) | **2a**: `ConfirmSheet`, `DiscardChangesSheet`, `DeleteEntrySection`, `ArchiveFoodSection` y la pregunta partida en `history.ts`. **2b**: `SensorConnected` y `ExercisePage`. **2c**, salir de los formularios: `FoodForm`, `LabelFoodForm`, `LabelReadError`, `NewLabelFoodPage`, `NewFoodPage` y `EditFoodPage` (con el borrado de la foto). | Implementer y reviewer (2c toca la navegación y la limpieza de la foto). |
| **3 · Hojas** | UX-239 | **3a**, el encabezado: `Sheet`, `DoseSheet`, `RangeSheet`, `InsulinSheet`, `SensorConnectSheet`. **3b**, deslizar para cerrar: `useSwipeToClose` y `Sheet`. | Implementer y reviewer; 3b se prueba en el iPhone antes de cerrar la tanda (§7, punto 1). |

**Por qué este orden**: la tanda 1 tiene la única parte de seguridad y no cambia cómo se comporta nada (solo palabras y estilos); la 2 saca una pérdida de datos sin aviso; la 3 necesita el iPhone para validar el gesto, por eso va al final. Si el usuario prefiere menos tandas, 3a puede ir con la 2 (no comparten archivos) y 3b quedar sola.

**Para la verificación**, sumar al script de capturas: "Editar alimento" con un cambio y "‹" tocado (la hoja "Descartar cambios"), la pregunta de "Desconectar" con un sensor conectado y la de "Generar otra clave". El estado `comida-borrar` (`31`) ya muestra la hoja nueva.

---

## 5. Descartado

- **La ✕ o "Cancelar" a la izquierda**, como pide la guía de Apple desde marzo de 2026 ("the Cancel button belongs on the leading edge of the top toolbar. When present, the Done button belongs on the trailing edge"). En el iPhone va a la izquierda porque a la derecha va "Listo", en la misma barra; acá "Guardar" va abajo, grande y al alcance del pulgar, y arriba solo queda la salida. El título a la izquierda coincide con el de todas las páginas de la app, y en los pasos del sensor la izquierda ya es "‹ Atrás". Moverlo daría vuelta el encabezado de "Anotar" y "Editar", decidido hace dos días (#238, #239), sin un problema a la vista en las capturas. Queda para probar en el iPhone (§7, punto 2).
- **Una rayita que sí arrastre, con hojas de dos alturas**: la guía la pide solo para hojas que cambian de tamaño, y ninguna lo necesita (las cortas tienen un dato y "Guardar"; las altas ya usan toda la pantalla).
- **Deslizar desde cualquier parte de la hoja**: en "Anotar" la lista de alimentos se recorre con el mismo gesto, y una hoja que se cierra al llegar arriba de la lista se cierra sin querer. Solo desde el encabezado.
- **Pasar los formularios de alimentos a hojas, como "Editar" una comida**: unificaría "crear y editar, en una hoja", pero cambia las rutas, el ida y vuelta con "Anotar" y el paso a paso de la foto, que es lo que diseña la sesión 5 (alimentos y foto de la etiqueta). Se decide ahí; esta sesión les da una sola salida y la pregunta.
- **Preguntar al cerrar una hoja de Configuración con un número cambiado**: es un solo número y no se guardó nada. Preguntar por eso es la confirmación de rutina que enseña a no leer las preguntas (NN/g).
- **Una ventana en el medio de la pantalla para borrar**: la guía de Apple pide la hoja de acciones para lo que la persona empezó, y la hoja de abajo ya existe en la app y queda al alcance del pulgar.
- **"No borrar" o "No archivar" como respuesta segura** (NN/g sugiere verbos que digan qué pasa): "Cancelar" es la palabra del iPhone en esa hoja y la que ya usan "Desconectar" y "Generar otra clave"; la acción roja sí lleva su verbo. En "Descartar cambios" queda "Seguir editando", porque ahí "Cancelar" es ambiguo.
- **Íconos en los renglones rojos** (el tacho, la caja): ningún renglón de caja de la app lleva ícono; el rojo y la palabra alcanzan.
- **Igualar el orden de los botones del ratio con los de "Revisar"** ("Cambiar el ratio" va arriba; en los demás recuadros, "Revisar"): ninguno de los dos es el principal a propósito, el cambio de ratio es raro y se lee con atención. No vi un problema.
- **El número con su unidad en Alimentos y Configuración** (lo dejó para esta sesión la revisión 20): en Alimentos el número ya va con su unidad en un renglón ("58,0 g") y lo de abajo no es la unidad sino de qué cantidad ("cada 100 g crudos"); en Configuración, los valores en gris son la forma de los Ajustes del iPhone y no son el número de un registro. Quedan como están.
- **La marca al lado del tipo, en el mismo renglón** ("Rápida · Humalog", como decía el diagnóstico): una lapicera de 24 letras (`78`) cortaría el renglón de la lista; en el renglón gris, después de la hora, entra siempre.
- **La marca en el globo del gráfico**: es un renglón de un globo, al lado de las comidas, y lo que distingue a una insulina de la otra es el tipo.
- **"‹ Atrás" también en las páginas** (o el nombre del paso anterior dentro de las hojas): en una página, el nombre dice adónde se vuelve, porque se llega desde varios lados; dentro de una hoja siempre es el paso anterior y el renglón tiene que dejar lugar a la ✕.

## 6. Ideas de producto

- **Deshacer en lugar de preguntar, al borrar una comida.** La comida borrada queda en la base con su fecha de borrado; un aviso "Borrado · Deshacer" por unos segundos salvaría el toque equivocado sin frenar a nadie con una pregunta. Necesita poder volver atrás un borrado (una escritura nueva), por eso no entra en esta sesión.

## 7. A probar en el iPhone

1. **Deslizar para cerrar** (tanda 3b), en la app instalada: desde el título de "Anotar", de "Editar" (con cambios tiene que preguntar) y de una hoja de Configuración; que recorrer la lista de alimentos nunca cierre la hoja; con "Reducir movimiento". Si se cierran hojas sin querer, sale el gesto y queda el encabezado de la 3a.
2. **Dónde va el dedo para cerrar una hoja**: si por costumbre de otras apps busca la izquierda, se reabre "la ✕ a la izquierda" (§5).
3. **La hoja de confirmación con una mano**: que quede arriba de la barrita de inicio; que VoiceOver lea la pregunta y quede en "Cancelar"; y que un doble toque sobre el renglón "Borrar" no confirme (los botones no toman toques mientras la hoja aparece).
4. **Dejar "Nuevo alimento" a medio cargar** tocando una pestaña, "‹" y con el gesto de volver: aparece la pregunta. En la foto, al descartar, la foto se borra.
5. **Los botones de texto sin subrayado, al sol**: "Deshacer" y "Cargar cuánto rinde" se tienen que leer como botones.
6. **Letra grande**: el título largo de una hoja ("Alerta por alimento") al lado de la ✕ baja a dos renglones sin cortarse; "Insulina lenta" con "22:00 · Lantus"; la pregunta de borrar en cuatro renglones.
7. **Modo oscuro**: la hoja de confirmación sobre el velo (`rev21-detalle-borrar-oscuro`).

**Lo que no se pudo ver desde acá**: la pantalla Sensor y la hoja de conectarlo (el script no las tiene), las preguntas de "Desconectar", "Generar otra clave" y "Descartar cambios" (tampoco hay estados; leídas en el código), la confirmación y los errores de la foto, el gesto de deslizar, el teclado, la app instalada (sin las barras de Safari) y la letra grande.

## 8. Fuentes consultadas

- Apple, [Human Interface Guidelines: Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets) (leída en su versión de datos; cambio del 24 de marzo de 2026, "Updated guidance for button placement"): la rayita solo en hojas que cambian de tamaño, cerrar deslizando, "Cancelar" a la izquierda y la hoja de acciones si hay cambios sin guardar.
- Apple, [Human Interface Guidelines: Action sheets](https://developer.apple.com/design/human-interface-guidelines/action-sheets): hoja de acciones y no alerta para una acción que empezó la persona; lo destructivo arriba y "Cancelar" abajo.
- Nielsen Norman Group, [Confirmation Dialogs](https://www.nngroup.com/articles/confirmation-dialog/), [Consistency and Standards](https://www.nngroup.com/articles/consistency-and-standards/) y [10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/).
- Laws of UX, [Jakob's Law](https://lawsofux.com/jakobs-law/).
- W3C, [Understanding WCAG 2.2, 1.4.1 Use of Color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) (G183 y F73, los links dentro de un texto).
- Departamento de Asuntos de Veteranos de EE. UU., [lista de nombres que se confunden de la Joint Commission](https://www.pbm.va.gov/PBM/vacenterformedicationsafety/othervasafetyprojects/AppendixIJCAHOLASA.pdf) (Humalog y Humulin, Novolog y Novolin; según el resumen de la búsqueda, el PDF no se pudo abrir). La [lista de ISMP](https://home.ecri.org/blogs/ismp-resources/list-of-confused-drug-names) no se pudo leer.
- CDC y FDA, [Outpatient insulin-related adverse events due to mix-up errors](https://stacks.cdc.gov/view/cdc/121735) (citado en la revisión 18).
- Internos: [revision-18.md](revision-18.md) (§3 y UX-239, UX-241 a UX-243), [revision-19.md](revision-19.md) (§2 y la verificación de la tanda 1, sobre "Cancelar"), [revision-20.md](revision-20.md) (§2 y la verificación, sobre los títulos del detalle), decisiones #67, #193, #199 y #237 a #242.

## 9. Decisiones del usuario

| Propuesta | ¿Se hace? | Nota |
|---|---|---|
| UX-243 · Cada cosa con un solo nombre | Sí | «Las cuatro» (2026-12-21): como lo recomendado. |
| UX-241 · Una forma de confirmar y una de salir | Sí | Como lo recomendado (2026-12-21). |
| UX-239 · Las hojas: el mismo encabezado, sin rayita | Sí | Como lo recomendado, con la ✕ a la derecha (2026-12-21). |
| UX-239 · Las hojas: deslizar hacia abajo para cerrar | Sí | Como lo recomendado; se prueba en el iPhone antes de cerrar la tanda 3 (2026-12-21). |
| UX-242 · Títulos y botones parejos | Sí | Como lo recomendado (2026-12-21). |
| Tandas y orden (§4) | Sí | Tres tandas, en el orden de §4 (2026-12-21). |

## 10. Verificación de la tanda 1

2026-12-21. Antes, `rev21-claro` y `rev21-oscuro`; después, `tanda-m14-4-claro` y `tanda-m14-4-oscuro` (en `scripts/ux-screens/out/`). **Bien para mergear, sin correcciones.**

| Propuesta | Resultado | Dónde se ve |
|---|---|---|
| UX-243 · La insulina con su tipo | Cumplida | `79`: "Insulina lenta" con "22:00 · Lantus" e "Insulina rápida" con "10:30 · Humalog", en claro y en oscuro. `28` y `82`: las tarjetas del detalle siguen iguales. El globo del gráfico y lo que lee VoiceOver se comprobaron en el código: el globo de `60` tiene solo comidas. |
| UX-243 · Crear un alimento | Cumplida | "Con foto" y "A mano", iguales en Alimentos (`14`) y en el buscador (`03`, `04`); "Nuevo alimento" en las dos altas (`23`, `24`). "‹ Anotar" se comprobó en el código. |
| UX-242 · Títulos | Cumplida | Los de sección, iguales en "Anotar" y "Editar" (`05`, `45`), el detalle (`57`, `82`), Ejercicio (`33`) y el buscador (`03`). En el detalle, el visor queda como lo principal. "Cuánto rinde al cocinarlo", del tamaño del texto (`22`). |
| UX-242 · Botones de texto y "agregar" | Cumplida, sin los rojos (tanda 2) | "Deshacer" (`41`), "Cargar cuánto rinde" (`04`), "Editar" (`82`), "Cancelar" (`45`) y "Generar otra clave" (`35`), sin subrayado y del mismo peso; "+ Agregar alimento", celeste (`41`, `45`), también en oscuro. |

**VoiceOver en las marcas del gráfico, sin la lapicera**: está bien. Lo que distingue una insulina de la otra es el tipo, y así se oye lo mismo que se ve; la lapicera está en la lista y en el detalle. Reemplaza el "en todos lados" de UX-243.

**El resto**: en las pantallas que no tenían que cambiar y se miraron (`46`, `64`, `67`), las diferencias son la hora de la captura y hasta dónde quedó desplazada la página de atrás.

**Para la tanda 2, sin frenar esta**: "Editar" en el detalle de un alimento (`17`) termina un poco antes del borde derecho que en el de una comida (`28`). Ya era así; se empareja cuando se toque esa pantalla.

**A probar en el iPhone**:

1. "Deshacer" y "Cargar cuánto rinde", al sol: se tienen que leer como botones (§7, punto 5).
2. Con letra grande: "Insulina lenta" y "22:00 · Lantus" al lado de "18 unidades", y "Con foto" y "A mano" en un renglón.
3. Tocar en el gráfico de Hoy la marca de una insulina sola: el globo dice "Insulina rápida, 2 unidades". Con VoiceOver, lo mismo; en la lista del día, también la lapicera.
4. Desde "Anotar", buscar y tocar "A mano" y "Con foto": el link de arriba dice "‹ Anotar" y vuelve a la hoja con lo cargado.

## 11. Verificación de la tanda 2

2026-12-21. Antes, `m14s3t2-antes-claro` y `m14s3t2-antes-oscuro`; después, `m14s3t2-despues-claro` y `m14s3t2-despues-oscuro` (en `scripts/ux-screens/out/`). **Bien para mergear, con una corrección chica.**

| Propuesta | Resultado | Dónde se ve |
|---|---|---|
| UX-241 · Una forma de confirmar | Cumplida | Borrar (`31`), archivar (`21`), desconectar (`83`) y generar otra clave (`84`): la misma hoja abajo, con la pregunta, qué se pierde, la acción en rojo y "Cancelar" aparte, en claro y en oscuro. La página de atrás ya no crece ni se corre. Que un doble toque no confirme y que quede abierta si falla se comprobaron en el código. |
| UX-241 · Una forma de salir | Cumplida | "Cancelar" ya no está debajo de "Guardar" (`22`, `23`); con cambios, "Descartar cambios" y "Seguir editando" (`85`). La confirmación y los errores de la foto, las pestañas y el gesto de volver se comprobaron en el código, igual que la pregunta en "Editar" una comida. |
| UX-241 · Revisar un número raro | Sin cambios, como se pidió | `40`: el recuadro ámbar sigue pegado al formulario, con "Revisar" como principal. |
| UX-242 · Los botones rojos | Cumplida | "Borrar" (`27`, `28`) y "Archivar alimento" (`17`): un renglón rojo en su caja, sin ícono ni subrayado, igual que "Desconectar". |

**Lo resuelto en la implementación**:

- **"Cancelar" mientras la foto se prepara, se sube o se lee**: está bien. Ahí corta algo que está en marcha, no compite con "Guardar" y hace lo mismo que "‹". Es la excepción a "solo ‹" de §2.
- **La hoja sin animación de entrada**: está bien. Es igual en todos los casos, y la protección contra el doble toque no depende de ella.
- **"Descartar cambios" en letra normal**: está bien. Las acciones rojas quedan iguales y la respuesta segura es la única en negrita.
- **Si falla "Generar otra clave", la hoja queda abierta con el error**: está bien, y es lo que pedía UX-241. Se reintenta en el mismo lugar.

**A corregir**:

1. "Editar" en el detalle de un alimento (`17`, `21`) sigue terminando un poco antes del borde derecho que en el de una comida (`27`). Quedó anotado en §10 para esta tanda. En `FoodDetailPage.tsx:26`, sacar `px-1`. **Corregido** (2026-12-21).

**El resto**: "Editar" una comida (`45`) y Ejercicio (`34`) no cambiaron.

**A probar en el iPhone**:

1. **El borde azul alrededor de "Cancelar" y "Seguir editando"** (`31`, `85`). Es la marca de foco, que en los bocetos no estaba; en las capturas se ve aunque se llegó tocando, y "Revisar" (`40`) no la muestra. Si aparece también en el iPhone, conviene que se vea solo con teclado: parece un campo elegido y casi toca la caja de arriba. El foco se queda ahí igual.
2. La hoja con una mano: arriba de la barrita de inicio, y que un doble toque en "Borrar" no confirme. Con VoiceOver, que lea la pregunta y quede en "Cancelar".
3. Dejar a medias "Nuevo alimento" y "Editar alimento" con "‹", con una pestaña y con el gesto de volver: pregunta, y "Seguir editando" conserva lo cargado. Sin cambios, sale directo.
4. En la foto ya leída, "‹" pregunta siempre. En un error de la foto, "‹" sale sin preguntar.
5. Con letra grande: la pregunta más larga ("Generar otra clave") entra o se puede desplazar hasta "Cancelar".
6. Sin conexión, tocar "Borrar": el error aparece dentro de la hoja y se puede reintentar (no hay captura de ese caso).

## 12. Verificación de la tanda 3

2026-12-21. Antes, `m14s3t3-antes-claro`, `m14s3t3-antes-oscuro` y `m14s3t3-antes-sensor` (el sensor, solo en claro); después, `m14s3t3-despues-claro` y `m14s3t3-despues-oscuro` (en `scripts/ux-screens/out/`). **Bien para mergear, con una corrección chica que viene de antes.** El gesto se leyó en el código, no se probó: se confirma en el iPhone.

| Propuesta | Resultado | Dónde se ve |
|---|---|---|
| UX-239 · Sin rayita | Cumplida | No está en ninguna hoja: Ratio (`38`, `69`), las dos alertas (`67`, `68`), Rango objetivo (`63`, `64`), Insulina rápida (`66`), "Otra insulina" (`65`) y el sensor (`86`, `87`). |
| UX-239 · El mismo encabezado | Cumplida | El título a la izquierda y la ✕ a la derecha, en un solo renglón y del tamaño del de "Anotar" (`11`). El contenido de las hojas cortas sube y "Guardar" queda más cerca del campo. "Otra insulina" (`65`) lleva "‹ Atrás" en el renglón de la ✕, igual que el sensor (`87`). |
| UX-239 · Deslizar para cerrar | Cumplida en el código; falta el iPhone | Se arrastra solo desde el encabezado (en "Anotar" y "Editar", también desde la hora), nunca desde la lista ni desde un botón. La hoja sigue al dedo y, al cerrarse, hace lo mismo que la ✕. Mientras se conecta el sensor no hace nada. Con "Reducir movimiento", vuelve sin animación. |

**Lo resuelto en la implementación**:

- **Los pasos del sensor, también el primero, como estaban**: está bien. La contradicción era del informe, y vale esta versión: todos los pasos se ven iguales y "Paso 1 de 4" dice cuánto falta. Una pregunta entera no entra bien al lado de la ✕.
- **El movimiento rápido cierra desde 30 px**: está bien. Además tiene que ser rápido al soltar, así que un toque que tiembla o un arrastre lento y corto no cierran. Si en el iPhone se cierran hojas sin querer, este es el primer número a subir.
- **Al soltar, la hoja se queda donde está hasta cerrarse**: está bien; volver a subir parecería que no se cerró. En "Editar" con cambios, la pregunta aparece encima y la hoja vuelve a su lugar por detrás. La pregunta no se mueve con ella: es un diálogo aparte.
- **Un título largo, en dos renglones con letra grande**: está bien, y es lo que pedía §7, punto 6. No hay captura.

**A corregir**:

1. En Ratio con error (`69`), una línea separa el campo de su mensaje, que queda pegado a ella; en Rango objetivo (`64`) el mensaje va en el mismo renglón que su campo, sin línea. Ya era así antes de esta tanda, y pasa lo mismo en las dos alertas. En `DoseSheet.tsx`, envolver el renglón del campo y el del error en un solo `<div className="flex flex-col">` dentro de `group`, como hace `RangeSheet.tsx`. **Corregido** (2026-12-21).

**El resto**: "Anotar" (`11`, `77`) y "Editar" (`45`) no cambiaron, salvo la hora de la captura. En el sensor, el contenido baja 4 px por el renglón nuevo: en el paso 2 (`87`), el borde de abajo de "Ya lo hice" queda justo cortado con las barras de Safari a la vista; se llega desplazando y no hace falta corregirlo.

**No se vio**: "Volver a conectar", "Conectando…" y "Listo" del sensor (no hay capturas; en el código, los tres siguen con su título en el contenido), y en oscuro se miraron solo `38`, `63`, `65` y `87`.

**A probar en el iPhone** (en la app instalada):

1. Deslizar hacia abajo desde el título de "Anotar", de Ratio y de Insulina rápida: la hoja sigue al dedo y se cierra. Un arrastre corto y lento vuelve a su lugar.
2. En "Anotar" con alimentos: recorrer la lista, también empezando cerca del visor, nunca cierra la hoja. Después de cerrarla deslizando, lo anotado sigue ahí.
3. En "Editar" con cambios: deslizar pregunta, "Seguir editando" deja la hoja en su lugar con lo cargado. Sin cambios, sale directo.
4. **Con el teclado abierto** (Ratio, que lo abre solo, y una cantidad de "Anotar"): la hoja sigue al dedo sin saltos y el teclado se va al cerrarse.
5. Que deslizar no mueva la página de atrás ni, en Safari, la recargue.
6. Con letra grande, "Alerta por alimento" baja a dos renglones sin tocar la ✕. Con "Reducir movimiento", la hoja vuelve sin animación.
