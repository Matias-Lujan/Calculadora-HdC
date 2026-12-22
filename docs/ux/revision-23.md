# Revisión 23: Alimentos y la foto de la etiqueta (M30)

Es la sesión 5 del orden recomendado en [revision-18.md](revision-18.md) (§3): la única parte del rediseño que faltaba mirar. Solo diseño; la implementación va en otra sesión (§4).

Capturas (WebKit, iPhone 15, datos y etiquetas inventados): `scripts/ux-screens/out/rev23-claro/` y `rev23-oscuro/`. Se citan por su número, por ejemplo `94`. Lo que no muestran se leyó en `src/` y se dice cuando es así.

---

## 1. Resumen

**El problema de producto.** La foto de la etiqueta ahorra tipear, pero a veces lee mal un número, y ese número queda guardado en el alimento y entra en la dosis de todas las comidas que lo usen. Lo único que lo frena es que la persona compare lo leído con el paquete. La pantalla se lo pide ("Compará con la foto de la etiqueta") y no la deja: **la foto se ve tan chica que no se puede leer** (`94`). Encima, debajo de cada número dice "En la etiqueta: “29 g”", que no es la etiqueta: es otra vez lo que leyó la app. Quien mira rápido cree que ya comparó.

**Lo que propongo:**

1. **UX-250 · Primero los números, con la foto grande.** Una pantalla solo para comparar: la foto a todo el ancho, casi el triple de grande que hoy, y los números debajo. El nombre y lo demás, en la siguiente.
2. **UX-251 · La app no dice que algo está en la etiqueta si solo lo leyó ella.** Sale esa falsa confirmación. Se avisa solo lo que falta o no se entendió.
3. **UX-253 · El aviso, pegado al número que hay que mirar.** Si los HC no cierran con las calorías, se marca y se pregunta ahí, con la foto a la vista, y no al final, cuando el número ya no está en pantalla.
4. **UX-252 · Las columnas de la etiqueta se entienden de un vistazo.**
5. **UX-254 · La espera y los errores, con la foto siempre en el mismo lugar** y lo que se puede hacer sin buscarlo.

Por prioridad: **Seguridad** 3 (UX-250, UX-251, UX-253) y **Uso diario** 2 (UX-252, UX-254).

**La lista de Alimentos, el alta a mano y la edición están bien** (`14`, `22`, `23`): no propongo nada ahí. Ninguna propuesta toca la cuenta, la base ni cómo se lee la foto.

---

## 2. Qué cambia en el resto de la app

Una sola pieza nueva; lo demás ya existe.

| Parte | Hoy | Qué cambia | Dónde |
|---|---|---|---|
| **La foto de la etiqueta** | Tres tamaños: chica y con franjas grises al costado (`94`), mediana (`93`, `108`) y a pantalla completa (`106`). En el detalle del alimento no se puede agrandar (`113`). | Una sola pieza: a todo el ancho, siempre igual de alta, y se agranda ahí mismo. | La espera, los errores, la confirmación y el detalle de un alimento. |
| **Un número con su nombre** | En la confirmación, el nombre arriba, la "(g)" en el nombre y dos campos lado a lado. En el alta a mano, la "g" dentro del campo (`23`). | El nombre a la izquierda y el campo a la derecha, con la "g" adentro, como los renglones de las cajas blancas del resto de la app. | La confirmación. El alta a mano no cambia. |
| **El aviso ámbar de un campo** | Un cuadro dentro de otro cuadro (`99`, `101`) o un cuadro aparte (`100`). | El renglón entero en ámbar y su motivo debajo. | La confirmación. |
| **Volver un paso** | "‹ Atrás" en las hojas con pasos (decisión #246). | El mismo "‹ Atrás" entre las dos pantallas de la foto. | La confirmación. |

El visor oscuro **no** se usa acá: es la pieza de la dosis (UX-240), y "58,0 g cada 100 g" no es una dosis.

---

## 3. Propuestas

### UX-250 · Primero los números, con la foto grande

- **Prioridad**: Seguridad. **Esfuerzo**: M. **Depende de**: nada. **Cambia**: decisión #80 (la foto fija de un quinto de la pantalla) y spec §6.1 (la confirmación, de una pantalla a dos).

**El problema** (`94`, `95`, `96`, `102`):
- *Comparar*: en la foto fija no se distingue ningún número. Para leer uno hay que abrirla entera (`106`), y ahí los campos desaparecen: hay que acordarse del número, cerrar y mirar. Nada indica que la foto se puede tocar.
- *Terminar*: al bajar a la marca o la nota (`96`), la foto sigue ocupando un quinto de la pantalla, cuando ya no hay nada que comparar.
- *Los datos importantes, mezclados*: la porción y los HC cambian la dosis; el nombre y la nota, no. Hoy están en la misma pantalla larga, con un solo "Guardar" al final.
- *Datos que se guardan sin verse*: la marca que leyó la foto queda dentro de "Más opciones", cerrada (`94`, `96`; en el código arranca siempre cerrada).
- *La pantalla se corre*: al tocar "No" en "¿Se cocina antes de comer?", aparece "Guardar también 1 alfajor = 50 g" más arriba y empuja la pregunta que se acaba de contestar (`94` y `95`).

**Por qué importa.** No es un riesgo teórico. En la prueba con etiquetas reales ([gemini-probe.md](../notas/gemini-probe.md)), una foto movida dio 37 en lugar de 38, y el control de calorías no lo detecta: "solo detecta la revisión contra el paquete". Y no hay que hacer recordar un dato de una pantalla a otra ([Nielsen, heurística 6](https://www.nngroup.com/articles/ten-usability-heuristics/)).

**Los conceptos**

| | Concepto | Boceto | Gana | Arriesga |
|---|---|---|---|---|
| **A** | **Una pantalla, con la foto grande** (seguro) | `rev23-foto-a-una-pantalla` | La foto se lee. Es lo que menos cambia. | La foto ocupa más de un tercio de la pantalla también mientras se carga el nombre o cuánto rinde, y queda poco lugar para los campos. Los números siguen mezclados con lo demás. |
| **B** | **Primero los números, después el alimento** (audaz) | `rev23-foto-b-comparar`, `rev23-foto-b-datos`, `rev23-foto-b-oscuro` | Una pantalla con una sola tarea, que entra entera: foto, números y "Continuar". La segunda es el mismo formulario que "A mano": una cosa menos para aprender. | Una pantalla más, y "Continuar" se puede tocar sin mirar (hoy pasa lo mismo con "Guardar"). |
| **C** | **La persona escribe y la app compara** (rompe la forma) | `rev23-foto-c-escribir` | Es la forma que más errores encuentra: hay que leer el paquete sí o sí. | Se tipean igual los dos números, que es lo que la foto venía a ahorrar. Con las etiquetas que se leen bien, se siente como un trámite, y empuja a cargar a mano sin foto. |

De dónde salen:
- **A**: de los programas que leen facturas. Dejan el documento al lado de los campos, con zoom, en vez de en otra ventana ([Microsoft Dynamics](https://learn.microsoft.com/en-us/dynamics365/finance/accounts-payable/invoice-capture-workspace), [UiPath](https://docs.uipath.com/activities/other/latest/document-understanding/compact-validation-station.md)).
- **B**: suma a eso la regla de los formularios del gobierno británico: una cosa por página, un "Back" arriba y "Continue" abajo ([GOV.UK](https://design-system.service.gov.uk/patterns/question-pages/)).
- **C**: de la carga doble de datos. En un estudio con estudiantes, revisar a ojo dejó muchísimos más errores que cargar dos veces (Barchard y Pace, 2011; el resumen se vio en los resultados de búsqueda, no se pudo leer el artículo).

**Recomiendo la B.** Lo que hoy falla es que no se puede comparar, y eso lo arreglan A y B; B además hace que comparar sea lo único que hay para hacer. C es la más segura en el papel, pero castiga todas las cargas por las pocas que salen mal. Si después de usar B siguen pasando números mal leídos, C es el paso siguiente: usa la misma pantalla.

**Cómo queda, en palabras:**
- *Pantalla 1, "Revisá los números"*: la foto a todo el ancho, y arranca mostrando el centro. Se mueve con un dedo, se agranda con dos o con la lupa. Debajo, una caja con la porción, los HC en la porción y los HC cada 100 g con su cuenta. "Continuar". Si hay que elegir la columna, o si los HC son de una porción o cada 100 g, también va acá.
- *Pantalla 2, "Nuevo alimento"*: arriba, "HC cada 100 g · 58,0 g", ya revisado (con "crudos" si se cocina). Después, el mismo formulario que "A mano". Sin foto: para el nombre no hace falta. "Más opciones" arranca abierta si la foto leyó la marca. "Guardar también 1 alfajor = 50 g" va **debajo** de la pregunta.
- "‹ Atrás" vuelve a los números sin perder nada. "‹ Alimentos" (o "‹ Anotar") sigue preguntando antes de descartar (UX-241).
- "Cargar a mano" después de un error usa las mismas dos pantallas, con los campos vacíos.

**Para implementar**
- Componente nuevo `LabelPhoto` (reemplaza a `StickyLabelPhoto`, a `photoView` de `NewLabelFoodPage` y a la imagen de `FoodPhoto`): de borde a borde (`-mx-4`), alto `36svh`, `bg-sunken`, `overflow-hidden`. Escala mínima, la foto entera; inicial, el ancho del marco, centrada en vertical; máxima, 4×. `touch-action: none` solo en el marco, `setPointerCapture` y `transform`; no hace falta una dependencia.
- Botón de 44 px con lupa abajo a la derecha: "Agrandar la foto" (2× en el centro de lo que se ve) y "Achicar la foto" (vuelve al ancho). Un toque en la foto agranda en ese punto. Es la alternativa a los gestos que piden [WCAG 2.5.1](https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html) y [2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html). Fondo `rgb(12 18 28 / 0.75)` e ícono blanco, igual en los dos modos (token nuevo, por ejemplo `--color-on-photo-control`). El diálogo a pantalla completa sale.
- En la pantalla 1 la foto es `sticky` como hoy; ajustar el `scroll-mt` del formulario al alto nuevo.
- `LabelFoodForm` guarda el paso (`numbers` | `food`) en su estado: los textos y `useFoodFormState` siguen siendo uno. "Continuar" muestra solo los errores de `labelErrors` (`column`, `basis`, `portion`, `labelCarbs`, `fiber`) y no avanza si hay alguno; "Guardar" valida todo, como hoy. Al cambiar de paso, arriba de todo y el foco en el título.
- El gesto de volver en la pantalla 2 tiene que llevar a la 1, no preguntar: `useBlocker` ya frena esa navegación; si `historyAction` es `POP` y el paso es `food`, `reset()` y volver al paso `numbers`. Una pestaña sigue preguntando.
- Caja: `card` con renglones de 56 px separados por `divide-line`; campo de 128 px con `suffix="g"`, número en `text-xl` seminegrita y `tabular-nums`. Con letra grande, el campo baja a su renglón.
- Resultado: `carbsLine` se parte en la cuenta y el resultado (`formatCarbs`), sin cambiar la cuenta. Cada 100 g y sin fibra no hay cuenta: el renglón no aparece.
- "Más opciones" en la pantalla 2: abierta si `texts.brand` no está vacío.

### UX-251 · La app no dice que algo está en la etiqueta si solo lo leyó ella

- **Prioridad**: Seguridad. **Esfuerzo**: S. **Depende de**: se puede hacer sola. **Cambia**: spec §6.1 y §9.7 (las notas de los campos).

**El problema** (`101`, `94`, `105`):
- En `101` la foto dice 12,5 g y la pantalla afirma: "En la etiqueta: “125 g”". Es falso. Repite la lectura con otras palabras y parece una segunda fuente que confirma la primera.
- En un campo vacío se dice lo mismo dos veces, en ámbar y en rojo: "No se lee en la foto. Completalo vos." y "Poné cuántos gramos es la porción." (`105`). En el nombre, además, en el orden inverso.

**Por qué importa.** El riesgo de una lectura automática es creerle de más. Un texto que la confirma sin haberla comprobado va justo en contra de la revisión que la pantalla pide.

**La propuesta** (`rev23-foto-b-comparar`, `rev23-foto-no-se-lee`): un número leído se muestra solo, sin comentarios. Hay texto únicamente cuando falta algo:

| Caso | Hoy | Propuesta |
|---|---|---|
| Se leyó un número | En la etiqueta: “29 g” | (nada) |
| Se leyó algo que no es un número | En la etiqueta dice “menos de 1 g”. Completalo vos. | Se leyó “menos de 1 g”. Completalo. |
| No se lee | No se lee en la foto. Completalo vos. | No se lee en la foto. Completalo. |
| No está | La etiqueta no lo trae. Completalo vos. | No aparece en la foto. Completalo. |

"La etiqueta no lo trae" también afirma de más: puede haber quedado fuera de la foto.

**Para implementar**: `fieldNote` devuelve `null` con un número leído. El error de validación reemplaza a la nota ámbar del mismo campo (y a `nameNote`), en lugar de sumarse. Actualizar los tests de `labelForm.ts` de esos textos. La observación ("Al leer la foto: …") queda como está.

### UX-252 · Las columnas de la etiqueta se entienden de un vistazo

- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: mejor con UX-250.

**El problema** (`97`, `98`): "Porción · porción: 30 g (6 galletitas) · HC: 20 g" repite la palabra, junta tres datos con puntos y se corta dejando una "g" sola en otro renglón. Es la primera decisión que se le pide a la persona, y hay que descifrarla.

**La propuesta** (`rev23-foto-columnas`): una caja con un renglón por columna. A la izquierda, qué es ("Cada 100 g", "Porción de 30 g") y en chico el detalle que traiga ("6 galletitas", "preparado"); a la derecha, "20 g de HC", en columna con la otra. Ninguna viene elegida, como hoy.

**Para implementar**: `columnOptionText` pasa a devolver título, detalle y valor. Título según `basis`; si no se sabe, el encabezado impreso o "Columna 2". Con la porción ilegible, "Una porción" y el detalle "No se leen los gramos". Con los HC ilegibles, "No se lee". Renglones de 56 px, el radio a la izquierda y todo el renglón se toca. El valor va en `whitespace-nowrap`.

### UX-253 · El aviso, pegado al número que hay que mirar

- **Prioridad**: Seguridad. **Esfuerzo**: S. **Depende de**: UX-250. **Cambia**: decisión #56 (dónde se confirma y su texto) y spec §6.1.

**El problema** (`101`, `102`, `100`):
- *Las calorías*: el aviso son cinco renglones y queda en parte debajo de la barra (`101`). Al tocar "Guardar", la app pregunta al final de la pantalla (`102`): ahí ya no se ven los HC, y la foto está pero no se lee. Se pide revisar un número que no está a la vista.
- *La fibra*: es otro número para comparar con el paquete, pero está en un cuadro aparte, lejos de los HC que cambia (`100`).

**Por qué importa.** Es la red que atrapa la coma perdida. En `101`, el yogur se guardaría con 65,8 g cada 100 g en lugar de 6,6: diez veces más. Conviene pedir la confirmación antes de que la persona siga adelante, no después ([Nielsen, heurística 5](https://www.nngroup.com/articles/ten-usability-heuristics/)).

**La propuesta** (`rev23-foto-calorias`, `rev23-foto-fibra`):
- El renglón de los HC entero en ámbar y, debajo: "Es mucho para “118 kcal”, lo que dice la etiqueta. Puede faltar una coma."
- Al tocar "Continuar" sin corregirlo, la pregunta aparece en esa misma pantalla, en el lugar del botón: "Los HC no cierran con las calorías de la etiqueta.", con "Revisar" (principal) y "Continuar igual". No se puede llegar a "Guardar" sin haberla contestado.
- La fibra, un renglón más de la caja, debajo de los HC y con el motivo siempre a la vista: "“Total Carbohydrate” puede incluir la fibra. Si está en la etiqueta, ponela y se resta." Aparece en los mismos casos que hoy.

**Para implementar**: `energyWarning` y `ENERGY_CONFIRMATION_TEXT` cambian solo el texto; cuándo avisa no cambia (`carbsExceedLabelEnergy`). `handleSubmit` se parte: la energía se confirma en "Continuar" y cuánto rinde, en "Guardar", cada una con `UnusualYieldConfirmation` (el texto del botón pasa por prop). Si se vuelve a los números y se cambia uno, se pregunta de nuevo. El campo suma el aviso a su `aria-describedby`, y la zona del aviso sigue siendo `aria-live`.

### UX-254 · La espera y los errores, con la foto siempre en el mismo lugar

- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: la pieza de la foto de UX-250. **Cambia**: decisión #80 (los tres pasos numerados).

**El problema**:
- *La espera* (`93`): "Preparando" y "Subiendo" son pasos de la app, no de la persona, y ocupan un tercio de la pantalla. "Leyendo la etiqueta" está escrito dos veces. Al terminar, la foto cambia de tamaño y de lugar.
- *Los errores* (`108`, `109`, `110`): la foto empuja los botones debajo de la barra. En `109`, "Reintentar" casi no se ve.
- *El botón principal no siempre es el que lo resuelve*: si la foto es del frente del paquete (`110`), el destacado es "Cargar a mano", cuando alcanza con sacar otra foto. Si el servicio no responde (`109`), también, pero si no se pudo subir (`112`) es "Reintentar".

**La propuesta** (`rev23-foto-leyendo`, `rev23-foto-no-es-etiqueta`): la misma foto, en el mismo lugar que en "Revisá los números". Debajo, un solo texto con lo que está pasando ("Preparando la foto…", "Subiendo la foto…", "Leyendo la etiqueta…") y "Cancelar". Con un error, el mensaje y los botones, primero el que lo resuelve:

| Qué pasó | Principal | Secundario |
|---|---|---|
| La foto no es de una tabla nutricional, o no se pudo leer la imagen | Sacar otra foto | Cargar a mano |
| El servicio no responde, o un error inesperado | Reintentar | Cargar a mano |
| Se llegó al máximo de lecturas del día | Cargar a mano | — |
| No se pudo subir | Reintentar | — |

**Para implementar**: `LabelProgress` queda en un texto con `aria-live`, "Puede tardar unos segundos." solo en la lectura y la franja de luz de hoy. Mientras no hay foto ("Preparando"), el marco vacío del mismo alto. `LabelReadError` ordena por la acción que llega; un solo `button.primary` (`PhotoPickerButton` ya tiene variantes: usar la principal). En la espera y los errores la foto no necesita la lupa. En el detalle del alimento (`FoodPhoto`), el mismo marco con lupa: así se puede volver a revisar un número y "Archivar alimento" queda más cerca.

---

## 4. Cómo se implementa

Tres pedidos seguidos, en una sesión, con el reviewer al final de todo. Sin planner (está decidido) ni tester (no cambia `src/domain/` ni la base). Nada para llevar a `prod`.

| Pedido | Qué | Archivos |
|---|---|---|
| **1. La foto** | La pieza `LabelPhoto` y UX-254, más el detalle del alimento. | `LabelPhoto` (nuevo), `LabelProgress`, `LabelReadError`, `NewLabelFoodPage`, `FoodPhoto` |
| **2. Las dos pantallas** | UX-250. | `LabelFoodForm`, `FoodFields`, `useDiscardChanges`; se borra `StickyLabelPhoto` |
| **3. Los textos y los avisos** | UX-251, UX-252 y UX-253. | `labelForm.ts` y sus tests, `LabelFoodForm`, `FormControls`, `UnusualYieldConfirmation` |

Para el implementer, tests solo de lo que tiene riesgo: que "Continuar" no avance con un error ni con el aviso de calorías sin contestar, que volver atrás no pierda nada y que se guarde lo mismo que hoy.

Después, la sesión principal ajusta los estados `foto-*` del script de capturas (ahora hay dos pantallas) y el `ux-designer` verifica contra `rev23-claro`.

**Si se quiere empezar por lo mínimo**: UX-251 sola es chica, no depende de nada y saca la falsa confirmación.

---

## 5. Descartado

| Qué | Por qué no |
|---|---|
| Un tilde de "Ya lo comparé" para poder seguir | Se marca sin mirar. No prueba nada y suma un paso siempre. |
| Marcar en verde los números "leídos bien" | La app no lo sabe: en las pruebas, el 37 mal leído también vino como legible. |
| Un porcentaje de seguridad por número, como los programas de facturas | La lectura no lo informa, y "87 %" no le dice a nadie qué hacer. |
| Abrir la foto ya agrandada en el renglón de los HC | La lectura no dice dónde está cada número; adivinarlo puede mostrar otro renglón. Ver §6. |
| Sacar la barra de abajo en esta pantalla para agrandar más la foto | Entra sin sacarla, y quedaría distinta de las demás pantallas de Alimentos. |
| Mostrar la foto también en la segunda pantalla | El nombre se corrige con el paquete en la mano y no cambia la dosis. Sería la idea A. |
| Esconder el motivo de la fibra detrás de un ⓘ | Cambia los HC que se guardan: tiene que verse siempre. |
| Usar el visor oscuro para los HC cada 100 g | Es la pieza de la dosis; acá se confundiría. |
| Cambios en la lista, el alta a mano y la edición | Se miraron (`14`, `22`, `23`) y no hay un problema que lo justifique. |

---

## 6. Ideas de producto

Ninguna es parte de las propuestas.

- **Comparar las dos columnas entre sí.** Cuando la etiqueta trae "cada 100 g" y "por porción", las dos tienen que dar casi lo mismo. Si no, un número está mal leído. Encontraría errores que las calorías no ven. Es una cuenta nueva (`src/domain/label/`), con tests; ninguna de las etiquetas reales probadas traía las dos columnas, así que serviría pocas veces.
- **Que la foto se abra en el renglón de los HC.** Necesita que la lectura diga dónde está cada número, y probar si lo dice bien. Cambia cómo se lee la foto, que M30 dejó afuera.

---

## 7. A probar en el iPhone

| Qué | Qué recomiendo según salga |
|---|---|
| **Leer los números de una etiqueta real sin agrandar**, a la distancia de siempre y al sol | Si cuesta en paquetes con la tabla chica, subir el alto de la foto antes que arrancar agrandada. |
| **Mover y agrandar con los dedos** sin que se mueva la página ni salte el zoom de Safari | Si pelea con el desplazamiento, dejar el movimiento de un dedo solo con la foto agrandada. |
| **Corregir un número con el teclado abierto**: que se vean el campo y la foto | Si la foto queda tapada, ajustar su alto a lo que queda a la vista, como hace "Anotar" (`useVisualViewportFit`). |
| **Deslizar desde el borde para volver**, con la foto de borde a borde | Si el gesto agarra la foto, dejarle un margen a los costados. |
| **Safari sin instalar**: "Continuar" puede quedar cerca de la barra | Aceptable: la app se usa instalada y se llega desplazando. |

---

## 8. Fuentes consultadas

- [NN/g, 10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/): prevenir errores (5) y reconocer antes que recordar (6).
- [GOV.UK, Question pages](https://design-system.service.gov.uk/patterns/question-pages/): una cosa por página, volver y "Continue".
- [Microsoft, Invoice capture workspace](https://learn.microsoft.com/en-us/dynamics365/finance/accounts-payable/invoice-capture-workspace) y [UiPath, Validation Station](https://docs.uipath.com/activities/other/latest/document-understanding/compact-validation-station.md): el documento al lado de los campos, con zoom.
- [WCAG 2.5.1, gestos](https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html) y [2.5.7, arrastrar](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html): una alternativa de un solo toque.
- Barchard y Pace (2011), *Preventing human error*, Computers in Human Behavior 27(5), [doi:10.1016/j.chb.2011.04.004](https://doi.org/10.1016/j.chb.2011.04.004): solo a través de los resultados de búsqueda; no se pudo leer el artículo.
- [docs/notas/gemini-probe.md](../notas/gemini-probe.md): qué errores de lectura pasaron de verdad.

---

## 9. Decisiones del usuario

| Propuesta | Recomendado | Decisión |
|---|---|---|
| UX-250 · Primero los números, con la foto grande | Idea B | Sí, la idea B (2026-12-22) |
| UX-251 · Sin falsa confirmación | Sí | Sí (2026-12-22) |
| UX-252 · Las columnas | Sí | Sí (2026-12-22) |
| UX-253 · El aviso pegado al número | Sí | Sí (2026-12-22) |
| UX-254 · La espera y los errores | Sí | Sí (2026-12-22) |

---

## 10. Verificación

Antes: `rev23-claro/` y `rev23-oscuro/`. Después: `m30-claro/` y `m30-oscuro/`. Las capturas tienen 659 px de alto (Safari con sus barras); lo que se dice de la app instalada es una cuenta, no una captura.

| Propuesta | Resultado | Dónde se ve |
|---|---|---|
| UX-250 · Primero los números | **Cumplida.** Los números de la foto se leen sin agrandarla, la lupa la agranda sin tapar los campos y la segunda pantalla es el formulario de "A mano", con la marca a la vista y "Guardar también…" debajo de la pregunta. | `94`, `106`, `95`, `104`, `114` |
| UX-251 · Sin falsa confirmación | **Cumplida.** Un número leído va solo; en un campo vacío hay un solo mensaje. | `94`, `99`, `105`, `115` |
| UX-252 · Las columnas | **Cumplida.** Los dos valores quedan en columna y ninguna viene elegida. | `97`, `98` |
| UX-253 · El aviso pegado al número | **Cumplida.** El número, su aviso, el renglón de la foto y la pregunta se ven juntos. | `101`, `102`, `100` |
| UX-254 · La espera y los errores | **Cumplida.** La foto no cambia de lugar ni de tamaño, y el botón principal es el que lo resuelve. | `93`, `108` a `110`, `112`, `113` |

**Para arreglar antes de publicar**: nada.

**Los botones tapados por la barra en Safari**: no frenan la publicación.
- *La pregunta de las calorías* (`102`): "Revisar", el botón seguro, se ve entero, y "Continuar igual" asoma. En la app instalada, en un iPhone de 852 px de alto, entran los dos.
- *Con la fibra además* (sin captura): en Safari quedan los dos debajo de la barra y se llega desplazando. En la app instalada se ve "Revisar". No se puede seguir sin contestar, así que no se escapa ningún número.
- *Foto que no es etiqueta* (`110`): "Sacar otra foto" se ve entero y "Cargar a mano" asoma. En la app instalada entran los dos.

**Puede quedar para después**
1. *El detalle de un alimento* (`113`): deslizar con el dedo sobre la foto mueve la foto, no la página, y la foto va de borde a borde. Con la foto sin agrandar, ahí convendría que se mueva la página (`touch-pan-y` en lugar de `touch-none` en `LabelPhoto`, solo en el detalle). Hecho después de esta verificación (lo marcó también el reviewer); falta probarlo en el iPhone.
2. *"No se lee en la foto. Completalo."* sigue en ámbar después de completar el campo (leído en el código; antes pasaba lo mismo). Convendría sacar el aviso al salir del campo con un número válido.

**No se pudo ver**: los gestos con los dedos, el teclado de iOS, "Preparando la foto…" y "Subiendo la foto…" (leídos en el código) y la app instalada. Siguen en §7.
