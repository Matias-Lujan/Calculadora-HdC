# Revisión 12 de UX: editar algo ya anotado

Pedido (2026-12-09), del usuario: "Hoy querer editar una anotación es un trabalenguas. Soluciónalo".

Se revisó todo el camino para cambiar algo ya anotado, en los tres tipos de registro (comida contada, solo insulina y comida sin conteo): desde el historial o una marca del gráfico de Hoy, el detalle, "Corregir", la hoja en modo corrección y guardar.

Capturas (dev, WebKit, iPhone 15), en `scripts/ux-screens/out/rev12/`:
- `26-historial-hoy-ayer.png`: el historial con hoy y ayer abiertos.
- `27-comida-detalle.png` y `27-comida-detalle-full.png`: el detalle de una comida contada.
- `28-insulina-detalle.png`: el detalle de una insulina rápida.
- `29-sin-conteo-detalle.png`: el detalle de una comida sin conteo.
- `45-inicio-corrigiendo.png`: la hoja "Corregir" de una comida.
- `11-anotar.png` y `13-hidratos-desconocidos.png`: la hoja "Anotar", para comparar.

El script no tiene estados para corregir una insulina ni una comida sin conteo: esos se revisaron en el código (`MealForm.tsx`, `CorrectionNotice.tsx`, `mealCopy.ts`, `MealSheetPage.tsx`).

Bocetos, en `docs/ux/bocetos/` (HTML con los colores de la app, del ancho de un iPhone; hay que pasarlos a PNG para mirarlos desde el teléfono):
- `editar-a-hoja.html`: **A, la recomendada**, en cuatro pantallas (el detalle, la hoja "Editar", cancelar con cambios y después de guardar). Segunda vuelta: solo la propuesta, con los textos comunes (ver abajo).
- `editar-b-en-el-lugar.html`: B, el detalle que se vuelve editable.
- `editar-c-mantener.html`: C, mantener apretado en el historial y "Editar" en el aviso de guardado.

Las propuestas siguen desde la última usada (UX-180, revisión 11).

## Lo que pidió el usuario sobre el boceto (2026-12-09)

Mirando `editar-a-hoja.html`: "Que te dije de los títulos? Saca corregir comida y deja editar. Que sea , minimalista, sin ruido, simple y claro". Títulos y textos comunes, los que la gente ya conoce de otras apps, sin nada armado a medida.

Cambios de esta vuelta (ya volcados en las propuestas de abajo y en el boceto, que quedó solo con la propuesta):
- **"Editar" en todos lados**: el botón, el título de la hoja y lo que lee VoiceOver. Ninguna pantalla dice "Corregir" ni "Corregir comida".
- **El botón de abajo dice "Guardar"**, como en "Anotar" (antes, "Guardar cambios"), y el aviso al terminar, **"Guardado"** (antes, "Cambios guardados").
- **"Descartar cambios" y "Seguir editando"**, sin frase de explicación arriba.
- Los títulos de las partes, "Comida" e "Insulina", sin íconos de más; el destello de lo que cambió sale.

Tercera vuelta, mirando el boceto nuevo: "Que tanto crees que se va a usar ese repetir comida que está ahí? Y eso de él antes y el después para que?".
- **"Repetir esta comida" sale del detalle** (UX-187, nueva): se va a usar poco, porque para volver a comer lo mismo se abre "Anotar", que ya muestra los alimentos de siempre con su última cantidad. Con él se va la pregunta "¿La reemplazás por esta?". El detalle queda con "Editar" arriba y "Borrar comida" abajo.
- **Sale la tarjeta de antes y después** (UX-184): repetía lo que la persona acababa de escribir.

Cuarta vuelta: el usuario preguntó si la propuesta, como quedó, está bien, y dijo de las propuestas: "No existe justificación posible con todos los fundamentos con los que supuestamente está creado". Revisada entera contra sus cuatro frases, sale todo lo que no desenreda la edición:
- **El renglón gris** que había quedado de UX-184: un aviso para un caso raro que no cambia ninguna insulina (ver "Descartadas", abajo).
- **Cambiar la hora** (UX-185) y **"Editar" en el aviso de guardado** (UX-186): funciones o caminos nuevos que nadie pidió y suman renglones y botones.
- **El borde marcado del campo cambiado** y **el aviso "Guardado"** en el detalle: la hoja se cierra cuando se guardó y el detalle ya muestra lo nuevo; ninguna app del iPhone (Calendario, Contactos) agrega nada más.

Quinta vuelta, mirando el boceto: "Estoy viendo flechas que te llevan a otro lugar. Tiene que ser un solo menú". Las flechas eran "Anotada con esta comida: Insulina rápida · 6 unidades ›", que llevaba al detalle aparte de la insulina, y las ⌄ de los HC. Cambio (UX-188, nueva): **un solo detalle por anotación**, con "Comida" e "Insulina" en la misma pantalla, igual que la hoja "Editar"; ninguna fila lleva a otro lado. Las ⌄ salen: los HC de cada alimento siguen abriendo su cuenta en un globo, en el lugar, sin flecha.

Queda: "Editar" arriba (UX-181), la hoja "Editar" sobre el detalle con "Cancelar" y "Guardar" (UX-182), la comida y su insulina juntas (UX-183), el detalle sin "Repetir esta comida" (UX-187) y un solo detalle para todo lo anotado a esa hora, sin flechas (UX-188).

## Lo que decidió el usuario (2026-12-09)

Con el boceto de la quinta vuelta: "Está bien así". Se hacen UX-181, UX-182, UX-183, UX-187 y UX-188; UX-184, UX-185 y UX-186 quedan descartadas.

## 1. Resumen

- **UX-181**: el botón se llama **"Editar"** y está siempre arriba a la derecha del detalle, como en Calendario o Contactos. Ya no hay que bajar a buscarlo.
- **UX-182**: la hoja **"Editar"**, encima del mismo detalle, con "Cancelar" y "Guardar"; al guardar volvés ahí. Desaparecen "¿La reemplazás por esta?", "Reemplaza a la de ayer 21:00" y el salto a Hoy.
- **UX-183**: se edita **todo lo que se anotó junto** (la comida y su insulina) de una vez. También se puede sumar la insulina que te olvidaste o pasar una rápida a lenta.
- **UX-187**: sale "Repetir esta comida" del detalle: se usa poco y "Anotar" ya muestra los alimentos de siempre.
- **UX-188**: un solo detalle por anotación: la comida y su insulina en la misma pantalla, sin flechas a otro lado; "Editar" arriba y "Borrar" abajo.

## 2. Cuál es el trabalenguas

Para cambiar los gramos de la banana y la insulina de la cena de ayer, hoy la persona:

1. Abre la comida en el historial. **"Corregir" no se ve**: en una comida contada está debajo de los alimentos y de "Repetir esta comida", fuera de la pantalla (`27-comida-detalle.png`).
2. Si estaba anotando algo, le aparece **"Tenés una comida a medio cargar. ¿La reemplazás por esta?"**, con "No reemplazar" y "Reemplazar". Cuesta entender qué se reemplaza por qué, y la respuesta segura ("No reemplazar") la deja sin poder corregir.
3. **Cambia de pantalla sin pedirlo**: estaba en el Historial y aparece en Hoy, con la hoja abierta y la pestaña Hoy marcada.
4. La hoja dice **"Corregir"**, debajo "Ayer, 21:00" y debajo otra vez **"Reemplaza a la de ayer 21:00"**, con un ⓘ y un "Cancelar" (`45-inicio-corrigiendo.png`). La misma hora dos veces en tres renglones, y una frase que hay que leer dos veces.
5. Hay **dos salidas con efectos distintos**: la ✕ cierra la hoja pero **deja la corrección guardada como borrador**; "Cancelar" la descarta. Quien sale con la ✕ (lo natural) encuentra después, al tocar "Anotar" para la próxima comida, una hoja que dice "Corregir" con la comida de ayer adentro.
6. Solo se puede corregir **lo que se abrió**: la comida, sin su insulina. Para cambiar la insulina hay que volver, abrir la comida, tocar "Anotada con esta comida", abrir la insulina y repetir los pasos 2 a 5. Una insulina se corrige **sin poder cambiar si era rápida o lenta**, y no se puede **sumar la rápida que faltó** a una comida.
7. **La hora no se puede cambiar.** Si se anotó tarde, hay que borrar y anotar de nuevo, y queda con la hora en que se anotó.
8. Al guardar, **termina en Hoy**, no en lo que estaba mirando. Para ver cómo quedó hay que volver al historial y buscarlo.
9. Al guardar, la app **recalcula con los valores de hoy** de cada alimento y el ratio de hoy. Lo dice el ⓘ, pero no se ve qué número cambió por eso.

El problema de fondo no es un texto: **"Corregir" reusa la hoja de anotar lo nuevo**, con su borrador, su lugar (Hoy) y sus reglas. Por eso choca con lo que se estaba anotando, lleva a Hoy y necesita explicar qué reemplaza a qué. La propuesta separa las dos cosas: **anotar** es empezar algo nuevo desde Hoy; **editar** es cambiar algo que ya está, desde donde está.

## 3. Qué hacen las apps que lo resuelven bien

- **Calendario del iPhone**: se toca el evento y después **"Editar"**, arriba a la derecha; ahí se cambia también la hora ([Apple, Calendario](https://support.apple.com/guide/iphone/create-and-edit-events-in-calendar-iph3d110f84/ios)). Tomo: la palabra, el lugar y que la hora se edita en la misma pantalla.
- **Las hojas del iPhone** (Apple HIG, [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)): "Cancelar" a la izquierda arriba; cancelar cierra sin guardar; si hay cambios y se desliza la hoja para cerrarla, se pregunta con una hoja de acciones. Y en [Modality](https://developer.apple.com/design/human-interface-guidelines/modality): pedir confirmación antes de cerrar si se pierde lo que la persona escribió, y que la tarea de la hoja sea "simple, corta" para no perder de vista lo que se dejó atrás. Tomo: una sola salida, con una sola pregunta.
- **Mensajes del iPhone**: un mensaje recién mandado se edita manteniéndolo apretado, dentro de los 15 minutos ([Apple, Mensajes](https://support.apple.com/guide/iphone/unsend-or-edit-messages-iphe67195653/ios)). Tomo: el error más común se ve enseguida, y ahí tiene que estar "Editar".
- **Strava, "Quick Edit"**: después de subir una actividad, una hoja para retocarla, con "Advanced Edit" para lo demás ([Strava](https://support.strava.com/hc/en-us/articles/30536414943757-Activity-Quick-Edit)). Tomo: ofrecer editar en el momento en que se guarda.
- **MyFitnessPal**: en el diario, tocar el renglón de un alimento abre el formulario para cambiar la porción ([comunidad de MyFitnessPal](https://community.myfitnesspal.com/en/discussion/comment/45126056)). Tomo: editar es cambiar la cantidad donde está, no volver a cargar la comida.
- **Contactos del iPhone**: "Editar" vuelve editable la misma ficha (el concepto B).

Principios: [NN/g, heurísticas](https://www.nngroup.com/articles/ten-usability-heuristics/) 3 ("Users often perform actions by mistake": control y libertad para deshacer), 4 ("Users should not have to wonder whether different words, situations, or actions mean the same thing": la ✕ y "Cancelar" hoy hacen cosas distintas) y 6 (reconocer en vez de recordar: "Editar" a la vista, y ver lo que cambia en vez de acordarse de lo que había). Ley de Jakob ([Laws of UX](https://lawsofux.com/jakobs-law/)): la gente espera que la app funcione como las que ya usa.

## 4. Tres formas de resolverlo

### A. Una hoja "Editar" sobre el mismo detalle (recomendada)

Boceto: `docs/ux/bocetos/editar-a-hoja.html`.

"Editar" arriba a la derecha del detalle abre una hoja con la misma forma que "Anotar" (los mismos renglones de comida e insulina, para no aprender nada nuevo), pero con su propio borrador, encima del detalle. Trae todo lo que se anotó junto. Al guardar, volvés al detalle.

- **Gana**: cada paso hace lo que dice; no se pisa con lo que estabas anotando; un solo lugar para cambiar la comida y su insulina; se parece a Calendario.
- **Arriesga**: es el cambio más grande de los tres para el que lo implementa (la hoja vive en otra ruta y tiene su propio borrador).

### B. El detalle se vuelve editable

Boceto: `docs/ux/bocetos/editar-b-en-el-lugar.html`.

Como Contactos: "Editar" convierte el mismo detalle en un formulario, con "Cancelar" y "Guardar" arriba, y el recuadro oscuro se recalcula mientras escribís.

- **Gana**: no se abre nada encima; lo que ves es lo que cambiás.
- **Arriesga**: es una segunda forma de cargar una comida, distinta de "Anotar", que hay que mantener igual en todo (alertas, errores, unidades); sumar un alimento igual abre el buscador; y un recuadro oscuro que cambia en vivo en una comida de ayer se puede leer como la dosis de ahora.

### C. Sin entrar al detalle

Boceto: `docs/ux/bocetos/editar-c-mantener.html`.

Mantener apretado un renglón del historial (o una marca del gráfico) abre un menú con "Editar", "Repetir esta comida" y "Borrar", como en Mensajes. Y "Editar" en el aviso de "Guardado" de Hoy.

- **Gana**: llegar a editar desde donde estás.
- **Arriesga**: mantener apretado es un gesto escondido (no puede ser el único camino) y en la web del iPhone choca con el menú propio de Safari sobre los links.

### Recomendación

**A**, sola. B duplica el formulario de carga y deja el recuadro oscuro de la dosis cambiando en una comida vieja; el menú de C1 queda para más adelante, si el uso lo pide.

## 5. Identidad y sistema visual en este flujo

No cambia la identidad: se usan los componentes que ya tiene la app (`docs/ux/revision-1.md` §2 y las revisiones que siguieron). Lo que se suma:

- **Personalidad**: clara, tranquila y confiable. Editar no tiene que dar miedo: ningún paso borra o reemplaza algo sin que lo veas.
- **"Editar"**: botón de texto en el color de la app, seminegrita, en la barra de arriba del detalle (como "‹ Historial", a la izquierda).
- **"Cancelar"**: botón de texto en el color de la app, sin negrita, arriba a la izquierda de la hoja (iOS).
- **"Guardar"**: el botón principal de siempre, abajo, de ancho completo (el mismo de "Anotar").
- **Cancelar con cambios**: la hoja de acciones del iPhone, con "Descartar cambios" en rojo y "Seguir editando" en negrita, sin frase arriba.

### Para implementar

| Elemento | Token o clase | Contraste |
|---|---|---|
| "Editar", "Cancelar" | `button.text`, `text-accent` (#1d3d6e) sobre `paper` (#f5f4f1) | 9,8:1 |
| "Descartar cambios" | `text-danger` (#b3261e) sobre `surface` | 6,6:1 |

Todo de 44 px de alto como mínimo.

## 6. Propuestas

### UX-181 — "Editar", arriba a la derecha, en los tres tipos

- **Pantallas**: `scripts/ux-screens/out/rev12/27-comida-detalle.png`, `28-insulina-detalle.png`, `29-sin-conteo-detalle.png`.
- **Qué se observa**: en una comida contada, "Corregir" queda debajo de los alimentos y de "Repetir esta comida", fuera de la pantalla: en la captura no se ve. En la insulina y en la comida sin conteo es un botón grande en el medio. La persona dice "editar"; la app dice "Corregir".
- **Por qué importa**: reconocer en vez de recordar y consistencia con lo conocido ([NN/g](https://www.nngroup.com/articles/ten-usability-heuristics/), heurísticas 4 y 6); Calendario y Contactos ponen "Editar" arriba a la derecha ([Apple](https://support.apple.com/guide/iphone/create-and-edit-events-in-calendar-iph3d110f84/ios)).
- **Propuesta**: en el renglón de "‹ Historial" (o "‹ Hoy"), a la derecha, el botón de texto **"Editar"**, en los tres tipos. Sale el botón "Corregir" de abajo. Abajo queda solo "Borrar" ("Repetir esta comida" sale, UX-187; el detalle es uno solo para la comida y su insulina, UX-188). Para VoiceOver: "Editar comida", "Editar insulina" o "Editar comida sin conteo".
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: nada (sola, abre la hoja de hoy; con UX-182, la nueva).
- **Cambia**: spec §6.7 ("Repetir y corregir": el nombre y el lugar del botón).

#### Para implementar

`MealDetail.tsx` y `CopyMealSection.tsx` (sale "Corregir"); el renglón del link de volver está en `MealDetailPage.tsx`: pasa a `flex items-center justify-between`, con "Editar" como `button.text` en seminegrita, `min-h-11`, `aria-label` según el tipo (`recordName`).

### UX-182 — La hoja "Editar", encima del mismo detalle

- **Pantallas**: `45-inicio-corrigiendo.png` (hoy) y el boceto `editar-a-hoja.html` (pantallas 2, 3 y 4).
- **Qué se observa**: "Corregir" usa la hoja de "Anotar": comparte su borrador (de ahí "¿La reemplazás por esta?"), vive en Hoy (de ahí el salto de pestaña), necesita el aviso "Reemplaza a la de ayer 21:00" con su ⓘ, y tiene dos salidas: la ✕, que **deja la corrección guardada como borrador de "Anotar"**, y "Cancelar", que la descarta. Al guardar, lleva a Hoy.
- **Por qué importa**: Apple HIG, [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets): "The Cancel (or Close) button dismisses a sheet without saving any changes", y si hay cambios al deslizar para cerrarla, se confirma con una hoja de acciones; [Modality](https://developer.apple.com/design/human-interface-guidelines/modality): la tarea de una hoja tiene que ser simple y corta, para no perder lo que se dejó atrás. NN/g, heurística 3 (control y libertad).
- **Propuesta**:
  1. "Editar" abre una hoja **encima del detalle**, que sigue debajo del velo. La pestaña marcada no cambia.
  2. Arriba, a la izquierda, **"Cancelar"**; el título **"Editar"** y debajo, chico, el día y la hora del registro ("Ayer, 21:00"), como "Anotar". Sin ✕, sin "Reemplaza a la de…" y sin su ⓘ. La hora no se cambia: se guarda la exacta de antes.
  3. Adentro, lo mismo que "Anotar": "Comida" con sus alimentos (o la casilla "Sin contar hidratos" con su texto) e "Insulina" con "Rápida" y "Lenta" (UX-183), con las mismas reglas de errores y alertas.
  4. Abajo, **"Guardar"**. Si no cambió nada, solo cierra la hoja (no crea un registro nuevo).
  5. **Cancelar, deslizar la hoja hacia abajo o tocar el velo**: sin cambios, cierra. Con cambios, la hoja de acciones del iPhone, sin frase arriba: **"Descartar cambios"** (rojo) y **"Seguir editando"** (negrita, el seguro).
  6. **Lo que se está anotando en "Anotar" no se toca nunca**: editar tiene su propio borrador. Desaparece "¿La reemplazás por esta?" para editar.
  7. **Al guardar**, la hoja se cierra y quedás **en el detalle de lo editado**, sin aviso aparte: la hoja se cierra solo cuando se guardó, y el detalle ya muestra lo nuevo. "‹ Historial" sigue volviendo a la lista, en la misma posición.
  8. Si no se pudo guardar: el mensaje de siempre ("No se pudo guardar. Revisá la conexión y reintentá.") junto al botón, sin perder nada. Si se guardó lo nuevo pero no se pudo borrar lo anterior: en el detalle nuevo, el aviso ámbar de hoy, "Se guardaron los cambios, pero no se pudo borrar lo anterior. Borralo desde el historial.", con "Ir a lo anterior".
  9. Si en la comida hay un alimento que ya no está en Alimentos (o que perdió cuánto rinde o su peso por unidad), aparece **en su lugar**, en gris, con "Ya no está en Alimentos: al guardar, la comida queda sin él." (o el motivo que corresponda), en vez del aviso ámbar de arriba de todo.
- **Prioridad**: Uso diario. **Esfuerzo**: L. **Depende de**: UX-181.
- **Cambia**: decisiones #76 (adónde lleva y cómo se cancela) y #146 (la hoja solo se abría desde Hoy); spec §6.6 ("Repetir y corregir", "Corregir una comida", "La comida en curso se conserva": la corrección deja de ser parte del borrador de "Anotar") y §6.7. El registro sigue sin editarse: se crea el nuevo y se borra el anterior, como hoy (#76).

#### Para implementar

- Ruta nueva `/history/:mealId/edit` (la hoja sobre `MealDetailPage`, como `/meal` sobre Hoy), que reemplaza el envío de `mealCopyState` con `mode: 'correct'` a `/meal`. "Repetir" sigue yendo a `/meal`.
- Borrador propio en `sessionStorage`, con otra clave que el de `mealDraftStorage.ts` (y que también borre el cierre de sesión), para sobrevivir a la foto, al alta a mano y a una recarga; `mealHandoff.ts` vuelve a la ruta que abrió el buscador.
- La hoja de acciones: un diálogo propio (no `window.confirm`), con "Seguir editando" enfocado al abrir.
- Al guardar: `navigate('/history/<id nuevo>', { replace: true, state: … })`, conservando el `DetailBack` de origen.
- "Sin cambios": comparar lo cargado con lo que se trajo (los textos tal como se cargaron, `LoadedValue`), sin cuentas.
- Se reutilizan los componentes de `mealForm/` (`MealItemList`, `InsulinRows`, `UncountedSection`, `SaveSection`); `CorrectionNotice.tsx` sale.

### UX-183 — Editar todo lo que se anotó junto

- **Pantallas**: `27-comida-detalle.png` ("Anotada con esta comida", en una comida de después de M18) y `28-insulina-detalle.png`.
- **Qué se observa**: desde M18, una carga de "Anotar" guarda la comida y cada insulina como registros separados, con la misma hora. "Corregir" abre solo uno: para cambiar la comida y su insulina hay que corregir dos veces, desde dos detalles. Corrigiendo una insulina se ve solo su renglón, así que **no se puede pasar de rápida a lenta**, y a una comida **no se le puede sumar la rápida que faltó**.
- **Por qué importa**: la persona piensa en "lo que anoté a las 21" (su modelo mental), no en tres registros. Reconocer en vez de recordar (NN/g, heurística 6).
- **Propuesta**: "Editar", desde la comida o desde cualquiera de sus insulinas, abre la hoja con **todo lo guardado a esa misma hora**: la comida (si hay) y los dos renglones, "Rápida" y "Lenta", con sus números o vacíos. Se puede:
  - cambiar cualquier número o alimento;
  - **escribir en un renglón vacío** (la rápida que faltó);
  - **pasar el número de un renglón al otro** (era lenta, no rápida);
  - **vaciar un renglón**: esa insulina se quita al guardar; el renglón vacío lo dice solo, sin aviso aparte.
  - Si se vacía todo: el mensaje de siempre junto al botón, "Escribí qué comiste o cuánta insulina te pusiste."; para borrar todo está "Borrar".
  - Una comida de antes de M18, con su insulina adentro, se edita igual: al guardar quedan separadas (como hoy).
  - "Última: ayer, 22:00 · 18 unidades" debajo de "Lenta" no va al editar (como hoy).
- **Prioridad**: Uso diario. **Esfuerzo**: M. **Depende de**: UX-182.
- **Cambia**: la regla de UX-123 y spec §6.6 ("Repetir y corregir": "solo con lo que se corrige, sin poder sumar otra cosa") y "Vaciar el renglón de la insulina que se corrige no la borra".

#### Para implementar

- Lo de la misma carga se lee por el `eaten_at` exacto (el vínculo de #162): hace falta una lectura que, desde cualquier registro, traiga los no borrados con ese instante (hoy `useEntryInsulins` lo hace solo desde la comida).
- Guardar: `create_entry` con todas las partes nuevas (todo o nada, como "Anotar") y después el borrado lógico de **todos** los registros anteriores de la carga, en un solo pedido (`update … set deleted_at … where id in (…)`, con RLS) o uno por registro. Sin función nueva en la base.
- La clave de la carga se renueva con cada cambio, como hoy, para que un reintento no duplique.

### UX-184, UX-185 y UX-186 — Descartadas (cuarta vuelta)

Revisadas contra el pedido ("simple y claro", "sin ruido") y contra la pregunta del usuario sobre su justificación, no se sostienen:

- **UX-184, el renglón gris** ("Se usa tu ratio de hoy…"): agregaba un aviso para un caso raro que no cambia ninguna dosis. Desde M18 la insulina es su propio registro y se guarda tal como se escribió; lo único que se recalcula en una comida editada es la dosis calculada, que es una referencia y se ve entera debajo de "Rápida" antes de guardar. Sale, junto con el ⓘ de hoy que decía lo mismo.
- **UX-185, cambiar la hora**: es una función nueva, no parte de desenredar la edición, y suma un renglón más a la hoja. Si hace falta, va como su propia mejora.
- **UX-186, "Editar" en el aviso de guardado**: un segundo camino para lo mismo y un botón más en un aviso que ya tiene texto y ✕. Con "Editar" siempre en el mismo lugar del detalle alcanza.

Lo de abajo queda como antecedente.

#### (Descartada) UX-184 — Un solo renglón, solo si cambió algo que no tocaste

- **Pantallas**: boceto `editar-a-hoja.html`, pantalla 2.
- **Qué se observa**: al guardar una edición, la comida se recalcula con los valores de hoy de cada alimento y el ratio de hoy; hoy lo avisa solo un ⓘ. Si el ratio cambió desde ese día, los números de una comida vieja cambian sin que la persona haya tocado nada.
- **Por qué importa**: que ningún número que tiene que ver con la dosis cambie sin que la persona lo vea es lo único que no se negocia (NN/g, heurística 1, visibilidad del estado). Lo que la persona cambió a mano no hace falta repetirlo: lo acaba de escribir, el campo queda marcado y la cuenta debajo de "Rápida" ya da el resultado.
- **Propuesta**: **sin tarjeta de antes y después** (tercera vuelta, pedido del usuario). Arriba de "Guardar", un renglón gris, **solo cuando pasa**:
  - si cambió el ratio: "Se usa tu ratio de hoy: 1 unidad cada 12 g de HC.";
  - si cambiaron los valores de un alimento: "Se usan los valores de hoy de Arroz largo fino.";
  - si pasan las dos cosas, los dos renglones.
  - En el caso común (mismo ratio y mismos alimentos), no aparece nada.
  - Sin color ni ícono, y no pide confirmar. VoiceOver lo lee como descripción de "Guardar".
- **Prioridad**: Seguridad. **Esfuerzo**: S. **Depende de**: UX-182.
- **Cambia**: nada registrado; reemplaza al ⓘ del aviso de la corrección (UX-63).

#### Para implementar

- Comparar el `carb_ratio_g_per_unit` guardado con el de Configuración, y los HC cada 100 g y el rinde guardados en cada ítem con los del alimento del catálogo. Es una comparación, no una cuenta; los textos con `ratioText` y el nombre guardado del alimento.
- `text-sm text-ink-soft` (7,1:1 sobre `surface`, más de 6:1 sobre `paper`), en la franja fija de abajo de la hoja, encima del botón.

#### (Descartada) UX-185 — Cambiar la hora al editar

- **Pantallas**: `45-inicio-corrigiendo.png` (la hora solo se lee) y el boceto `editar-a-hoja.html`.
- **Qué se observa**: desde M17 la hora es siempre la de "Guardar", y una corrección conserva la del registro. Si se anotó tarde (comí a las 20:15 y lo anoté a las 21), no hay arreglo: queda mal en el gráfico, en "Glucosa antes y después" y en el historial.
- **Por qué importa**: en Calendario la hora se cambia desde "Editar" ([Apple](https://support.apple.com/guide/iphone/create-and-edit-events-in-calendar-iph3d110f84/ios)); en Strava, la hora de una actividad manual se edita ([Strava](https://support.strava.com/en-us/articles/15402188-uploading-manual-activities)).
- **Propuesta**: en la hoja "Editar", debajo del título, el renglón **"Fecha"** con la fecha y la hora en una pastilla gris ("Ayer, 21:00"), que abre el selector de fecha y hora del iPhone. Cambia la hora de todo lo de esa carga (UX-183). Sin hora futura: "No puede ser más tarde que ahora." al salir del selector. Mientras no se toque, se guarda la hora exacta de antes (con sus segundos), como hoy. "Anotar" sigue sin hora: es siempre "ahora".
- **Prioridad**: Uso diario. **Esfuerzo**: S (con UX-182). **Depende de**: UX-182.
- **Cambia**: decisión #146 (la hora es la de "Guardar") y spec §6.6 ("una corrección conserva la exacta del registro corregido"), solo al editar.

#### Para implementar

`<input type="datetime-local">` en hora de Buenos Aires con `eatenAt.ts` (como el "¿Cuándo?" de antes de M17), dentro de un renglón de 52 px; `max` en la hora actual. El texto cargado se guarda como `LoadedValue` para conservar el instante exacto.

#### (Descartada) UX-186 — "Editar" en el aviso de guardado

- **Pantallas**: el aviso flotante de Hoy después de guardar (spec §6.11) y el boceto `editar-c-mantener.html`, pantalla C2.
- **Qué se observa**: el error más común es el de tipeo, y se ve justo después de guardar, leyendo el aviso ("99 g de HC · Insulina rápida **6** unidades": era 7). Para arreglarlo hay que ir al historial, abrir el día y el registro.
- **Por qué importa**: Mensajes deja editar lo recién mandado ([Apple](https://support.apple.com/guide/iphone/unsend-or-edit-messages-iphe67195653/ios)); Strava ofrece "Quick Edit" apenas se sube la actividad ([Strava](https://support.strava.com/hc/en-us/articles/30536414943757-Activity-Quick-Edit)). NN/g, heurística 3.
- **Propuesta**: en el aviso de "Guardado", entre el texto y la ✕, el botón de texto **"Editar"**, que abre la hoja "Editar" de esa carga (sobre su detalle; "Cancelar" vuelve a ese detalle, no a Hoy, para no sumar otro camino). No aparece en el aviso ámbar de un borrado fallido.
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: UX-182 y UX-183.
- **Cambia**: spec §6.6 ("Al guardar") y §6.11 (el aviso).

#### Para implementar

El aviso ya viaja con el id de lo guardado (`entrySavedNoticeState`); "Editar" navega a `/history/<id de la comida, o de la primera insulina>/edit`. `button.text`, `min-h-11`; el texto del aviso se corta a dos renglones antes que empujar a "Editar".

### UX-187 — Sacar "Repetir esta comida" del detalle

- **Pantallas**: `27-comida-detalle.png` y el boceto `editar-a-hoja.html`, pantalla 1.
- **Qué se observa**: en el detalle de una comida, "Repetir esta comida" es un botón de ancho completo, el más visible de las acciones. Pero para volver a comer lo mismo, la persona no va al historial: abre "Anotar", y el buscador ya le muestra sus alimentos de siempre, con la última cantidad. Repetir desde el detalle es raro, y además trae su propia pregunta ("Tenés una comida a medio cargar. ¿La reemplazás por esta?").
- **Por qué importa**: cada elemento se gana su lugar ([NN/g](https://www.nngroup.com/articles/ten-usability-heuristics/), heurística 8, diseño estético y minimalista: lo que se usa poco compite con lo importante). Pedido del usuario: "minimalista, sin ruido, simple y claro".
- **Propuesta**: sale "Repetir esta comida" del detalle, y con él la pregunta de reemplazar. El detalle queda con "Editar" arriba y "Borrar" abajo. Volver a comer lo mismo sigue siendo "Anotar" y los alimentos de siempre.
- **Prioridad**: Pulido. **Esfuerzo**: S. **Depende de**: nada.
- **Cambia**: decisión #75 (UX-09, "Repetir esta comida" en el detalle) y spec §6.6 ("Repetir una comida", desde el detalle) y §6.7 ("Repetir y corregir").

#### Para implementar

Sale `CopyMealSection.tsx` del detalle (con UX-182, editar ya no lo usa); en `mealCopy.ts` queda solo lo que use la hoja "Editar", sin el modo `repeat` si nadie más lo llama.

### UX-188 — Un solo detalle por anotación

- **Pantallas**: `27-comida-detalle.png`, `28-insulina-detalle.png` y el boceto `editar-a-hoja.html`, pantallas 1 y 4.
- **Qué se observa**: lo que se anotó junto (la comida y su insulina) se ve en detalles separados. La comida lleva una fila "Anotada con esta comida: Insulina rápida · 6 unidades ›" que abre otra pantalla, con su propio "Borrar", y desde ahí se vuelve con "‹ Comida de ayer, 21:00". Si la hoja "Editar" ya trata todo junto (UX-183), el detalle tiene que mostrarlo igual.
- **Por qué importa**: pedido del usuario: "Tiene que ser un solo menú". Lo que se ve y lo que se edita tienen la misma forma (NN/g, heurística 4, consistencia).
- **Propuesta**:
  - Abrir cualquier parte de una anotación (desde el historial o desde una marca del gráfico, sea la comida o una insulina) abre **el mismo detalle**: el título con el día y la hora, el resumen oscuro de la comida (si hay), **"Comida"** con sus alimentos (o "Sin conteo" y su descripción) y **"Insulina"** con un renglón por insulina ("Rápida · 6 unidades", con su marca), sin flecha. Sin comida, solo "Insulina". "Glucosa antes y después" sigue debajo.
  - Ninguna fila lleva a otro lado. Los HC de cada alimento siguen abriendo su cuenta en un globo, en el lugar, pero sin la ⌄.
  - Arriba, "Editar" (UX-181); abajo, **"Borrar"**, que borra todo lo anotado a esa hora, con la confirmación de siempre: "¿Borrar lo anotado ayer a las 21:00? Se borran la comida y la insulina rápida. No se puede deshacer." y "Borrar" / "No borrar".
  - En el historial siguen siendo renglones separados (la comida y su insulina), pero los dos abren este mismo detalle.
- **Prioridad**: Uso diario. **Esfuerzo**: M. **Depende de**: UX-183 (la misma lectura de todo lo de esa hora).
- **Cambia**: spec §6.7 ("Detalle", "Anotada con esta comida", "Detalle de solo insulina", "Borrar", "Volver" desde una insulina) y la decisión #162 en lo que muestra el detalle (no en cómo se guarda).

#### Para implementar

- `MealDetail.tsx`: sale `EntryInsulins` (la fila con ›) y el detalle propio de la insulina; el detalle lee todo lo de ese `eaten_at` (la misma lectura de UX-183) y arma las dos secciones. `/history/:id` sigue andando con el id de cualquiera de las partes.
- Los HC de cada ítem: `CalculationButton` sin el ícono ⌄, con `aria-expanded` y el nombre "Ver la cuenta de {nombre}" como hoy.
- "Borrar": un solo pedido con el borrado lógico de todos los registros de esa hora (como en UX-183); después, a `/history`.

## 7. Pasada de detalle

- **Detalle de una comida** (`27-comida-detalle.png`): "Repetir esta comida" (secundario, de ancho completo) se lleva el peso visual de las acciones y "Corregir" queda fuera de la pantalla; con UX-181 y UX-187 queda solo "Borrar comida" abajo. En la captura completa (`27-comida-detalle-full.png`) la barra de pestañas aparece en el medio, tapando el botón: es un efecto de la captura de página entera con la barra fija, no de la app, pero conviene mirar en el iPhone que al final de la página "Borrar comida" quede por encima de la barra.
- **Detalle de una insulina** (`28-insulina-detalle.png`): el recuadro oscuro, el botón grande "Corregir" y "Borrar insulina" quedan apilados arriba con media pantalla vacía. Con UX-181, el detalle es el recuadro y "Borrar insulina": está bien que sea corto; no hace falta llenarlo.
- **Detalle sin conteo** (`29-sin-conteo-detalle.png`): bien. "Sin conteo" grande y "No se calculó la dosis." chico se leen en el orden correcto.
- **Hoja "Corregir"** (`45-inicio-corrigiendo.png`): "Corregir", "Hoy, 00:02" y "Reemplaza a la de hoy 00:02" dicen la hora dos veces en tres renglones; el aviso gris ocupa un renglón de 44 px que no aporta nada que el título no diga. La ✕ y "Cancelar" están a 50 px una de otra y hacen cosas distintas. Todo sale con UX-182.
- **Nombres largos en la hoja**: "Arroz largo fino" se parte en dos renglones porque el campo de cantidad ocupa casi la mitad del ancho; en la hoja "Editar" (y en "Anotar") el nombre debería tener prioridad y el campo achicarse a lo que necesita "1.250,5 g cocidos". Es de "Anotar", no de este pedido: lo anoto para una revisión de esa hoja.
- **Historial** (`26-historial-hoy-ayer.png`): la comida de las 21:00 y su rápida de las 21:00 aparecen como dos renglones sueltos; nada dice que van juntas. Con UX-183 la edición ya las trata juntas; agruparlas también en la lista sería el paso siguiente (no lo propongo ahora: es otra mejora).

## 8. Flujos

| Tarea | Hoy | Con las propuestas |
|---|---|---|
| Corregir los gramos de un alimento de la cena de ayer | Historial, abrir el día, la comida, bajar hasta "Corregir", quizás contestar "¿La reemplazás por esta?", aparecer en Hoy, cambiar los gramos, "Guardar" y terminar en Hoy, sin ver cómo quedó. | Historial, el día, la comida, **"Editar"** (arriba), cambiar los gramos, **"Guardar"** y quedar en la comida, con lo nuevo. |
| Corregir los gramos y la insulina de esa cena | Lo de arriba dos veces: una desde la comida y otra desde "Anotada con esta comida" → la insulina. | Una sola vez, desde un solo detalle que ya muestra las dos (UX-188): la hoja trae la comida y la insulina. |
| Me equivoqué al tipear la rápida y lo veo en el aviso de "Guardado" | Historial, el día, la insulina, "Corregir", pasos de arriba. | Historial, el día, la insulina, **"Editar"**, cambiar el número, "Guardar". |
| Anoté como rápida lo que era lenta | No se puede: hay que borrarla y anotarla de nuevo, y queda con la hora en que se anotó. | "Editar", pasar el número de "Rápida" a "Lenta", "Guardar". |
| Me olvidé de anotar la rápida con la comida | "Anotar" una insulina sola, que queda con otra hora y separada de la comida. | "Editar" la comida, escribir la rápida, "Guardar": queda con la comida, a su hora. |
| Empecé a editar y me arrepiento | La ✕ deja la corrección escondida en "Anotar"; "Cancelar" la descarta. | "Cancelar" (o deslizar): "¿Descartar los cambios?", y lo que estaba en "Anotar" sigue intacto. |
| Cargar una comida con dos alimentos y guardarla; agregar un alimento con foto; cambiar el ratio | No cambian. | No cambian. |

## 9. A probar en el iPhone

- **Deslizar la hoja "Editar" hacia abajo con cambios**: que pregunte "¿Descartar los cambios?" y no la cierre de golpe. Si en la PWA el gesto no se puede frenar, recomiendo que la hoja no se deslice para cerrar mientras haya cambios (solo "Cancelar").
- **El gesto de volver desde el borde izquierdo** con la hoja abierta: que haga lo mismo que "Cancelar".
- **El teclado y "Guardar"**: con el teclado abierto, el botón fijo de abajo no tiene que tapar el campo que se está escribiendo.
- **VoiceOver**: que "Editar" se lea con el tipo ("Editar insulina") y que el renglón de valores de hoy, si está, se lea con "Guardar".

## 10. Fuentes consultadas

- Apple, Human Interface Guidelines, [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets) y [Modality](https://developer.apple.com/design/human-interface-guidelines/modality).
- Apple, [Crear y editar eventos en Calendario](https://support.apple.com/guide/iphone/create-and-edit-events-in-calendar-iph3d110f84/ios).
- Apple, [Anular el envío o editar mensajes](https://support.apple.com/guide/iphone/unsend-or-edit-messages-iphe67195653/ios).
- Strava, [Activity Quick Edit](https://support.strava.com/hc/en-us/articles/30536414943757-Activity-Quick-Edit) y [Uploading manual activities](https://support.strava.com/en-us/articles/15402188-uploading-manual-activities).
- MyFitnessPal, [comunidad: editar la porción en el diario](https://community.myfitnesspal.com/en/discussion/comment/45126056).
- Nielsen Norman Group, [10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/).
- Laws of UX, [Jakob's Law](https://lawsofux.com/jakobs-law/).
- GOV.UK Design System, [Button](https://design-system.service.gov.uk/components/button/).

## 11. Verificación de la tanda (2026-12-09)

Capturas de la rama `mejora-editar-anotacion` (servidor local sobre `dev`): `scripts/ux-screens/out/m24-verif/` (estados 26 a 31; el 45, `inicio-corrigiendo`, falla como corresponde: ese camino ya no existe).

| Propuesta | Resultado | Qué muestra |
|---|---|---|
| UX-181, "Editar" arriba | **Cumplida** | `27-comida-detalle.png`, `28-insulina-detalle.png`, `29-sin-conteo-detalle.png`: "Editar" a la derecha del renglón de "‹ Historial", en los tres tipos; "Corregir" ya no está. El nombre para VoiceOver sale del tipo ("Editar comida", "Editar insulina"). |
| UX-187, sin "Repetir esta comida" | **Cumplida** | `27-comida-detalle-full.png`: debajo de los alimentos queda solo "Borrar". |
| UX-188, un solo detalle | **Cumplida en lo que se ve; parcial en la verificación** | Sin flechas ni ⌄: los HC abren el globo en el lugar (`30-comida-ver-la-cuenta.png`); la insulina es un renglón sin flecha (`28`). "Borrar" pregunta en el lugar (`31-comida-borrar.png`). Los datos de demo no tienen una comida con su insulina guardada aparte (todas son de antes de M18 o sueltas), así que **no se pudo ver "Comida" e "Insulina" juntas** ni la pregunta "¿Borrar lo anotado…? Se borran la comida y la insulina rápida." (está en el código, `entryDeleteQuestion`). |
| UX-182, la hoja "Editar" | **Sin capturar** | El script no tiene estados de la hoja, y este agente no puede tocarlo. En el código: "Cancelar" arriba a la izquierda en lugar de la ✕, título "Editar" con el día y la hora debajo, "Guardar" abajo, sin cambios cierra sin guardar, borrador propio (no toca "Anotar"), y al guardar vuelve al detalle de lo nuevo con el aviso si no se pudo borrar lo anterior. Coincide con lo pedido. |
| UX-183, la comida y su insulina juntas | **Sin capturar** | Mismo motivo. En el código, la hoja trae todos los registros de esa hora y "Rápida" y "Lenta" con sus valores. |
| "Descartar cambios" | **Sin capturar** | En el código: dos botones abajo, sin frase, "Descartar cambios" en rojo y "Seguir editando" en negrita con el foco; el velo y Escape equivalen a "Seguir editando". Coincide. |

### Estados que faltan en el script (para quien lo actualice)

Al final de la lista, sin guardar nada salvo el último:

1. `editar-comida`: detalle de la comida más reciente de hoy → "Editar comida": la hoja abierta, arriba de todo.
2. `editar-comida-insulina`: lo mismo sobre una anotación con comida **y** su rápida guardadas a la misma hora. Hace falta que los datos de demo tengan una (guardar una con "Anotar" una vez, con alimentos y "Rápida"); de paso muestra el detalle de UX-188 con las dos secciones y su pregunta de "Borrar".
3. `editar-insulina`: desde `insulina-detalle` → "Editar insulina": "Rápida" con 2 y "Lenta" vacía.
4. `editar-descartar`: en `editar-comida`, cambiar una cantidad y tocar "Cancelar": la hoja "Descartar cambios" / "Seguir editando".
5. `editar-guardado`: en `editar-comida-insulina`, cambiar una cantidad y "Guardar": el detalle con lo nuevo (guarda de verdad en `dev`, como `hoy-comida-guardada`).

Y sacar `inicio-corrigiendo`, que ya no tiene a qué llegar.

**Hecho después de la verificación** (sesión principal, 2026-12-09): los tres retoques ("Editar" sin subrayado y en seminegrita, "Sin conteo" una sola vez, "de hoy a las 00:02" al borrar un registro), vistos en `scripts/ux-screens/out/m24-2c/`; `inicio-corrigiendo` pasó a `detalle-editar`, la hoja abierta (`45-detalle-editar.png`).

### Pasada de detalle sobre lo nuevo

- **"Editar" subrayado al lado de "‹ Historial" sin subrayar** (`27`, `28`, `29`): en el mismo renglón, dos botones del mismo tipo con distinto aspecto. En Calendario y Contactos "Editar" es texto de color, sin subrayado. Recomiendo sacarle el subrayado y dejarlo en seminegrita, como pedía UX-181 ("botón de texto en seminegrita"). Para implementar: en `MealDetailPage.tsx`, una clase sin `underline` (o una variante `button.nav` en `styles.ts`), `font-semibold text-accent min-h-11`.
- **"Sin conteo" dos veces** (`29`): el resumen oscuro dice "Sin conteo" y la tarjeta de "Comida" empieza otra vez con "Sin conteo". Recomiendo sacar el rótulo de la tarjeta y dejar solo la descripción.
- **La pregunta de borrar de un solo registro** (`31`): "¿Borrar la comida de hoy 00:02?" se lee cortado; con más de uno dice "lo anotado hoy a las …". Recomiendo lo mismo en los dos: "¿Borrar la comida de hoy a las 00:02? …" (`entryDeleteQuestion`, con `atMealMoment`).
- **El detalle de la insulina** (`28`): corto y claro; está bien que no llene la pantalla.
- Contrastes y tamaños: "Editar" usa el mismo color de acento y alto de toque que "‹ Historial"; "Descartar cambios" y "Seguir editando" tienen el alto de los botones grandes. Sin problemas.

### A probar en el iPhone

- Abrir "Editar", cambiar algo y deslizar la hoja hacia abajo o usar el gesto de volver: tiene que aparecer "Descartar cambios" / "Seguir editando".
- Guardar una edición de una comida con su rápida y ver que vuelve al detalle con las dos, y que "‹ Historial" vuelve a la misma posición de la lista.
- Con el teclado abierto en una cantidad, que "Guardar" no tape el campo.
- Que lo que estaba a medio anotar en "Anotar" siga igual después de editar y cancelar.
