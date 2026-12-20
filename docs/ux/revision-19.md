# Revisión 19: "Anotar" y la dosis (M14, sesión 1)

Pedido del usuario (2026-12-20), tal cual: «Bueno, vamos a hacer el rediseño de la aplicación. Quiero que hagas un análisis de producto, analizando todo el producto, el diseño, la UX, la UI. Quiero que determines si hay cosas para corregir, cosas para mejorar, cosas para cambiar o si no hay nada.» Al ver el diagnóstico ([revision-18.md](revision-18.md)), eligió empezar por esta sesión: «Sí, por Anotar».

Esta sesión diseña lo que el diagnóstico dejó para la sesión 1: **UX-233** (la cuenta, protagonista), **UX-235** (rápida y lenta), **UX-236** (lugar para trabajar), **UX-237** (la glucosa) y **UX-240** (el número que importa, para toda la app). Al recorrer la hoja aparecieron tres cosas más, chicas, que van con lo mismo: **UX-244** (la alerta de dosis no mira la cuenta), **UX-245** (ceros de más en la dosis) y **UX-246** (la cuenta de un alimento partida en el medio de una operación).

Capturas: `scripts/ux-screens/out/rev19-claro/` (todas) y `scripts/ux-screens/out/rev19-oscuro/` (los estados de "Anotar", el detalle y Hoy). WebKit, iPhone 15, 393 × 659, con las barras de Safari; datos inventados. Se citan por su número (`09-inicio-rapida`). Lo que las capturas no muestran se leyó en `src/`.

Bocetos: en `docs/ux/bocetos/`, un teléfono por archivo, de 390 × 844 (la app instalada, sin las barras de Safari), con los colores de `src/index.css`. Se citan por su nombre (`rev19-anotar-a-visor-arriba`).

---

## 1. Resumen

**El problema de producto.** "Anotar" es el lugar donde la persona responde la pregunta por la que existe la app: *¿cuánto me pongo?* Hoy esa respuesta es una línea gris, chica, abajo de todo, que con dos o tres alimentos no se ve mientras se cambian las cantidades y que no dice con qué ratio se hizo la cuenta. La hoja ocupa tres cuartos de la pantalla y cada alimento se lleva tres o cuatro renglones. La rápida y la lenta son dos renglones gemelos. La glucosa, que la persona mira para decidir, desapareció de la carga. Y el número importante se ve distinto en cada pantalla, por eso la app parece tres apps.

**Lo que más cambiaría la experiencia** (una línea cada una):

1. **UX-233 y UX-236 · La cuenta arriba, siempre a la vista.** "Anotar" usa casi toda la pantalla; con el primer alimento aparece arriba un visor oscuro con los hidratos, la dosis que da la cuenta y el ratio, que queda fijo mientras se carga, pensado para que siga a la vista con el teclado abierto (se confirma en el iPhone, §6). Cada alimento ocupa dos renglones en vez de tres o cuatro. *La dosis no se puede dejar de ver ni leer sin el ratio.*
2. **UX-240 · El visor como firma de la app.** Un número protagonista por pantalla, arriba y sobre su propio fondo (la glucosa en Hoy, la dosis en "Anotar" y en el detalle), y una sola forma de escribir un número con su unidad en todos los renglones. En modo oscuro el visor deja de confundirse con una tarjeta. *Toda la app se reconoce como una sola.*
3. **UX-235 · Rápida y lenta, en dos bloques y con el nombre de la lapicera.** "Rápida · Humalog" arriba, "Lenta · Lantus" aparte con su última dosis. *Escribir la rápida en la lenta deja de ser un descuido fácil.*
4. **UX-244 · La alerta de dosis también mira la cuenta.** Si la cuenta da más que la alerta que la persona configuró, el visor lo dice. *Un error de cantidad o de ratio no pasa en silencio.*
5. **UX-245 · La dosis sin ceros de más.** "2,9 unidades", no "2,90"; "7", no "7,00". *Una coma que no se ve ya no convierte 7 en 700.*
6. **UX-237 · La glucosa vuelve a "Anotar".** Chica, neutra, al lado de la hora. *Se decide la dosis sin cerrar la hoja para mirar.*
7. **UX-246 · La cuenta de un alimento no se parte en el medio de una operación.** (Pulido.)

Por prioridad: **Seguridad** 4 (UX-233, UX-235, UX-244, UX-245), **Uso diario** 2 (UX-236, UX-237), **Identidad** 1 (UX-240), **Pulido** 1 (UX-246).

**Lo que no haría** (detalle en §4): fijar "Guardar" abajo, poner la cuenta abajo junto al pulgar, ni hacer teclas propias por ahora. Las tres cosas tienen sentido en el papel y se pierden con el teclado del iPhone.

**Dos cambios respecto del diagnóstico** (revisión 18), porque al dibujarlos se vieron peor: los alimentos van en **dos** renglones, no en uno (en uno, el nombre se parte y el campo se achica, que es el problema de hoy), y "Guardar" **no** queda fijo (§4).

---

## 2. Sistema visual

Lo que define esta sesión vale para toda la app (UX-240). Se aplica en "Anotar" y "Editar" ahora; en el detalle, el historial, Alimentos y Configuración, en las sesiones 2 y 3.

| Parte | Hoy | Qué cambia | Dónde más cambia |
|---|---|---|---|
| **El número que importa** | Cuatro tratamientos: el número enorme sobre la franja de color (Hoy), el visor oscuro (detalle), una línea gris ("Anotar") y el número a la derecha con la unidad a veces abajo (listas). | **Dos niveles.** *Protagonista*: uno por pantalla, arriba, sobre su propio fondo; el número grande y la unidad en palabras al lado, en la misma línea. *Renglón*: el número en seminegrita a la derecha y la unidad en palabras al lado, más chica y en gris; nunca la unidad abajo del número ni "U". En el visor, un rótulo dice qué es cada número ("Hidratos", "La cuenta da"); en un renglón lo dice la unidad ("g de HC"). | Detalle y lista del día (sesión 2, con UX-234), Alimentos y Configuración (sesión 3). Hoy no cambia. |
| **El visor** | Solo en el detalle. En oscuro casi no se separa de una tarjeta. | La pieza de la dosis: el único bloque oscuro de la pantalla, en "Anotar", "Editar" y el detalle. En oscuro, un azul más encendido que el resto, que se separa del fondo y de las tarjetas. | Detalle (sesión 2). |
| **Encabezado de hoja** | "Anotar" con título de pantalla (grande y negrita), debajo de una franja con la manija y la ✕. Las hojas de Configuración usan un título más chico (`63-configuracion-rango`). | El título, en el tamaño de las demás hojas y en el mismo renglón que la ✕; debajo, un renglón con la hora (y, en "Anotar", la glucosa). Sin manija. | Todas las hojas, en la sesión 3, junto con dónde va la ✕ o "Cancelar" (UX-241) y la manija (UX-239). |
| **Altura de la hoja** | Todas arrancan a la misma altura, un cuarto de pantalla abajo. | "Anotar", "Editar" y el buscador que se abre encima arrancan apenas debajo de la hora del iPhone. Las hojas cortas (Configuración) quedan como están. | "Editar". |
| **Renglón de alimento** | Tres o cuatro renglones: nombre partido, marca, hidratos, el control "Unidades \| Gramos" en su propio renglón y la pista "1 alfajor = 50 g". | Dos renglones: el nombre con la marca en gris y la ✕; debajo, el campo con su unidad y, a la derecha, los hidratos, que forman una columna con los de los otros alimentos. | "Editar". |
| **Campo con unidad para elegir** | No existe. | La unidad dentro del campo ("unidad ⌄") abre un globo con "Unidades" (y cuánto pesa una) y "Gramos". Si el alimento va solo en gramos, la unidad no tiene flecha. | Solo la carga de una comida. |
| Color | Funciona. | Solo el visor en modo oscuro (arriba). | — |
| Letra | Escala cerrada. | Nada nuevo: el visor usa los tamaños que ya existen. | — |
| Movimiento | El fondo del número de la dosis destella un instante cuando cambia. | Se reusa en el visor de "Anotar": al cambiar una cantidad, la dosis destella, sin mover los dígitos. | — |
| Íconos y espaciado | Bien. | Nada. | — |

---

## 3. Propuestas

### UX-233 y UX-236 · La cuenta a la vista y lugar para trabajar

Son dos propuestas del diagnóstico que se resuelven con la misma forma de la hoja, así que se comparan juntas. En la tabla de decisiones van separadas.

- **UX-233**: prioridad **Seguridad**, esfuerzo **M**. **UX-236**: prioridad **Uso diario**, esfuerzo **M**. **Dependen de**: UX-240 (la pieza del visor). Van juntas.

**El problema** (capturas de `rev19-claro`):

- `09-inicio-rapida` y `39-inicio-alerta-dosis`: el total y la dosis son una línea gris de texto chico debajo de "Rápida" ("128 g de HC · la cuenta da **12,83** unidades"), del tamaño de las notas de ayuda. Lo más grande de la hoja es lo que tipea la persona, no la respuesta. El ratio no aparece en ningún lado.
- `05-inicio-items`: con tres alimentos, la hoja muestra dos y medio. Mientras se cambia la cantidad del primero, la dosis está fuera de la vista. El alfajor ocupa cuatro renglones (nombre partido, marca, hidratos, "Unidades | Gramos") y dice "1 unidades".
- `11-anotar`: la hoja arranca a un cuarto de la pantalla; arriba queda el velo sobre Hoy, que no se usa. El título "Anotar" es más grande que el de cualquier otra hoja (`63-configuracion-rango`).
- Lo que no se ve en las capturas: con el teclado abierto queda menos de la mitad.

**Qué le pasa a la persona.** Tiene dos momentos donde necesita la respuesta: mientras ajusta las cantidades ("si como 200 g y no 250, ¿cuánto me pongo?"), con el teclado abierto, y cuando escribe la rápida, que es copiar o redondear el número de la cuenta. Hoy, en el primero no la ve y en el segundo la ve chica. **Qué gana el producto**: la respuesta principal de la app pasa a ser lo primero que se ve, y el ratio, el dato que más cambia la dosis sin que nadie lo note, queda siempre a la vista.

**Por qué importa**:
- Lo importante tiene que verse distinto de todo lo demás ([Von Restorff, Laws of UX](https://lawsofux.com/von-restorff-effect/)) y la pantalla tiene que mostrar en todo momento el resultado de lo que uno hace ([Nielsen, heurística 1](https://www.nngroup.com/articles/ten-usability-heuristics/)).
- Apple recomienda, para tareas largas o complejas, no usar hojas chicas, y pone de ejemplo las de escribir en Mail y Mensajes, que se muestran solo a toda la altura "para dar lugar a crear contenido" ([HIG, Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)). NN/g no recomienda una hoja desde abajo cuando la persona va a pasar tiempo revisando lo que muestra ([Bottom Sheets](https://www.nngroup.com/articles/bottom-sheet/)).
- Un dato técnico que decide entre los conceptos: Safari en el iPhone no achica la página cuando aparece el teclado ([caniuse, `interactive-widget`](https://caniuse.com/mdn-html_elements_meta_name_viewport_interactive-widget); [WebKit, bug 259770](https://bugs.webkit.org/show_bug.cgi?id=259770)). Lo que está fijo abajo queda tapado por el teclado, salvo que la app lo mueva con código.

**Los conceptos**

| | Concepto | Boceto | De dónde sale | Gana | Arriesga |
|---|---|---|---|---|---|
| **A** | **El visor arriba** (seguro) | `rev19-anotar-a-visor-arriba`, `rev19-anotar-a-cantidad-teclado`, `rev19-anotar-a-vacia`, `rev19-anotar-a-unidad`, `rev19-anotar-a-oscuro-alerta` | El visor de la pantalla Comida (M1 a M17), que vivió meses en el iPhone fijo arriba; el visor de una calculadora (el resultado arriba, lo que se tipea abajo); Hoy, donde el número también está arriba. | La cuenta se ve en los dos momentos: mientras se tipea una cantidad (lo de arriba no lo tapa el teclado) y al escribir la rápida (al tocarla, la hoja la deja justo debajo del visor). El protagonista está en el mismo lugar que en Hoy. Es la pieza que menos cosas nuevas necesita. | Ocupa una franja fija arriba (un séptimo de la pantalla instalada). Con muchos alimentos, la rápida queda lejos del visor hasta que se la toca. Hay que comprobar que con el teclado la hoja no se corra para arriba (§6). |
| **B** | **La cuenta abajo, con la rápida** (audaz) | `rev19-anotar-b-cuenta-abajo` | El total de un carrito de compras, fijo abajo con el botón de pagar; la zona cómoda del pulgar, abajo ([Hoober, en Smashing](https://www.smashingmagazine.com/2016/09/the-thumb-zone-designing-for-mobile-users/)). | La cuenta, la rápida y "Guardar" en un solo bloque, al alcance del pulgar: la rápida queda pegada a la cuenta por construcción (UX-235 resuelto de entrada). | Con el teclado abierto, el bloque queda tapado justo cuando se cambian las cantidades; para verlo, la app tendría que subirlo sobre el teclado con código, y entonces se lleva la mitad de lo que queda. Sin teclado, el bloque fijo se lleva un tercio de la pantalla. La rápida cambia de lugar según haya o no alimentos. |
| **C** | **La calculadora** (rompe la forma) | `rev19-anotar-c-calculadora` | Las apps de transferencias y la Calculadora del iPhone, con teclas propias; el visor arriba de A. | La app no usa el teclado del iPhone: dibuja sus propias teclas, grandes, y sabe siempre cuánto lugar tiene. Nada salta ni queda tapado; el visor y el alimento que se edita se ven siempre. | Hay que construir un teclado entero y que funcione con VoiceOver; se pierden el dictado y pegar; las demás pantallas siguen con el teclado del iPhone (dos formas de escribir números en la misma app). Ocupa casi lo mismo que el del iPhone: gana en control, no en lugar. Esfuerzo L. |

**Recomendación: A.** Es la única que muestra la cuenta en los dos momentos sin depender de mover cosas con código sobre el teclado, y pone la dosis donde la app ya pone su número más importante (arriba, como en Hoy). Si en el iPhone el visor se corre con el teclado y el arreglo técnico no alcanza (§6), el paso siguiente es C, no B: B empeora justo con el teclado.

**Cómo es A** (los bocetos de A):

1. **La hoja, casi a pantalla completa.** Arranca apenas debajo de la hora del iPhone; arriba queda una tira del velo sobre Hoy, para que se entienda que al cerrar se vuelve ahí. La ✕, Escape y tocar el velo cierran como hoy. Sin manija (no se arrastra; UX-239). El buscador, que se abre en el lugar de la hoja, también.
2. **El encabezado, en un renglón.** "Anotar" en el tamaño de título de las demás hojas, en el renglón de la ✕. Debajo, "Hoy, 13:05" y, a la derecha, la glucosa (UX-237).
3. **El visor, con el primer alimento.** Sin alimentos (o con "Sin contar hidratos") no hay visor: "Comida" queda primera, como hoy (`rev19-anotar-a-vacia`). Con alimentos, el visor aparece arriba y queda fijo mientras se baja; lo que pasa por debajo se esfuma. Adentro:
   - a la izquierda, "Hidratos" y el total ("128 g"); a la derecha, "La cuenta da" y la dosis grande ("12,83 unidades"), sobre la misma línea;
   - debajo, "Ratio: 1 unidad cada 10 g de HC", con la flecha que abre la cuenta en el globo de siempre ("128,3 ÷ 10 = 12,83 unidades"). La flecha se gana su lugar: el total se ve redondeado y la división con él no da exactamente la dosis;
   - si falta completar un alimento, "—" en los dos números y, en el lugar del ratio, "Se calcula al completar los alimentos." (el visor no cambia de alto mientras se tipea); con el ratio inválido o un total que desborda, los mensajes de hoy, en ese mismo lugar;
   - si la cuenta pasa la alerta, el aviso en el visor (UX-244).
   La dosis **nunca se escribe** en "Rápida" (#161 no cambia) y sale la línea "la cuenta da…" de debajo de "Rápida": ya está arriba.
4. **Cada alimento, dos renglones** (`rev19-anotar-a-visor-arriba`). Arriba, el nombre y la marca en gris, con la ✕ a la derecha. Abajo, el campo con su unidad y, a la derecha, sus hidratos con la flecha de su cuenta. Los hidratos de todos los alimentos quedan en columna, uno debajo del otro, como en una cuenta escrita (la idea de [Soulver](https://apps.apple.com/us/app/soulver-3/id1508732804), que pone cada resultado al lado de su línea). El campo es más ancho que hoy: "1.250,5 g cocidos" entra sin achicar la letra.
5. **La unidad, pegada al número** (`rev19-anotar-a-unidad`). Sale el renglón "Unidades | Gramos" y la pista "1 alfajor = 50 g". En un alimento que se puede cargar en unidades, la unidad dentro del campo es un botón ("unidad ⌄") que abre un globo con "Unidades · 1 alfajor = 50 g" y "Gramos", la elegida con su tilde. Es lo que hace la Calculadora del iPhone al convertir: se toca la unidad al lado del número ([MacRumors, guía de iOS 18](https://www.macrumors.com/guide/ios-18-calculator-app/)). Cambiar vacía el campo, como hoy. La palabra concuerda con el número ("1 unidad", "2 unidades"); se acaba el "1 unidades".
6. **La insulina, en dos bloques** (UX-235).
7. **"Guardar", al final, no fijo.** Con un alimento se ve sin bajar; con más, queda justo debajo de la insulina, que la persona igual tiene que completar antes de guardar (§4).

**Cambia**: #147 en parte (vuelve un visor; la dosis sigue sin escribirse en el campo) y UX-125 / #161 en la forma (la hoja alta, sale la línea bajo "Rápida"). Spec §6.6, "La hoja Anotar" (altura, encabezado, el visor, "Debajo de la rápida…"), "Cada ítem" (dos renglones, sin el control de dos opciones ni la pista) y "El orden".

**Para implementar**:
- `src/components/Sheet.tsx`: una variante alta de `sheetPanel` con `top: calc(8px + env(safe-area-inset-top))` para "Anotar", "Editar" y `FoodSearchSheet`; sin `SheetHandle` en esas hojas. El encabezado, en la banda de la ✕: título `text-xl font-semibold` a la izquierda (hoy `pageTitle`) y la ✕ a la derecha; debajo, el renglón de la hora (`text-sm text-ink-soft`).
- El visor, una pieza nueva compartida, `src/components/DoseDisplay.tsx` (UX-240), que también usará `MealDetail` en la sesión 2. Va primero dentro del contenedor que se desplaza, `sticky top-0 z-10`, con la franja del fondo de la hoja debajo que se desvanece en 12 px (como el visor de M11, UX-61). Números `font-display tabular-nums font-semibold`: los hidratos `text-2xl`, la dosis `text-4xl`, la palabra `text-base font-normal`, en la misma línea base (`items-baseline`); con letra grande o pantalla angosta, la dosis baja debajo de los hidratos. Rótulos `text-xs text-on-display-soft`. El renglón del ratio, 44 px, con un borde arriba en `on-display` al 16 %; su flecha es `CalculationButton` con las líneas de `doseLine` (`src/features/meals/breakdown.ts`). La columna de los hidratos con un ancho mínimo, para que la dosis no se corra al pasar a "—". La dosis con `animate-dose-flash` (`motion-safe:`) cuando cambia.
- `MealForm.tsx` y `InsulinRows.tsx`: sale `MealLine` y `countedDoseLine`; los mensajes de la comida (`INVALID_RATIO_MESSAGE`, `MEAL_OUT_OF_RANGE_MESSAGE`, "Se calcula al completar los alimentos.") pasan al visor, y `MEAL_LINE_ID` (adonde lleva el foco "Guardar" cuando el problema es el total) pasa a ese mensaje. El orden de los problemas al guardar sigue siendo ítems, total, rápida, lenta.
- Todo lo que recibe el foco dentro de la hoja lleva `scroll-margin-top` igual al alto del visor más 20 px, para que el visor nunca tape el campo enfocado ([WCAG 2.4.11](https://www.w3.org/TR/WCAG22/#focus-not-obscured-minimum)); así, al tocar "Rápida", queda justo debajo del visor.
- Con el teclado: si en el iPhone la hoja fija se corre y el visor se va por arriba, ajustar el alto de la hoja a `window.visualViewport.height` (evento `resize`). Si tampoco alcanza, la alternativa es que "Anotar" desplace la página entera con el aspecto de hoja, como la pantalla Comida de M1 a M17, donde el visor fijo arriba funcionó.
- `MealItemCard.tsx`: dos renglones (nombre con la marca en `text-sm text-ink-soft` en el mismo párrafo y la ✕; después, campo y `CalculationButton` de los hidratos, `justify-between`). Sale el `segmented`; el campo pasa a `w-46` y deja de achicar la letra (`quantityLetter`). Un componente nuevo para la unidad dentro del campo (por ejemplo, `UnitPicker`), con el mismo globo que `CalculationDetails` e `InfoTip`: dos botones con `aria-pressed`, 52 px, y "1 {unit_label} = {peso} g" debajo de "Unidades". El texto de la unidad, con `foodUnitsWord` de `src/domain/dose/format.ts` (regla 2). Para VoiceOver, el botón dice "Cantidad en unidades. Cambiar".
- "Editar" (`EditEntryForm.tsx`) usa el mismo formulario: hereda todo.
- Sin cambios en `src/domain/` ni en la base.

---

### UX-235 · Rápida y lenta, imposibles de confundir

- **Prioridad**: Seguridad. **Esfuerzo**: S. **Depende de**: nada (va con UX-233).

**El problema** (`11-anotar`, `12-insulina-lenta`): los dos renglones son iguales y están en la misma tarjeta, uno pegado al otro; los separan la palabra y un cuadradito con la jeringa, hueco o lleno. La alerta de dosis alta cubre solo la rápida (spec §8.5): una rápida escrita en "Lenta" no avisa y queda en el historial como lenta, y como "Última" la próxima vez.

**Por qué importa**: tomar rápida en lugar de lenta es la confusión de insulina más común: el 77,5 % de las consultas de guardia por confusiones en EE. UU. entre 2012 y 2017, y la recomendación es hacerlas más distinguibles ([estudio de CDC y FDA](https://stacks.cdc.gov/view/cdc/121735); [ISMP Canadá](https://www.ismp-canada.org/download/posters/Poster25-MedicationIncidentsInvolvingInsulin.pdf) recomienda guardarlas separadas por cómo actúan). Lo que comparte un recuadro se lee como un grupo de cosas del mismo tipo ([Ley de la región común, Laws of UX](https://lawsofux.com/law-of-common-region/)): la tarjeta de hoy dice "son dos versiones de lo mismo". Y la persona tiene en la mano una lapicera con una marca, no con la palabra "rápida".

**Los conceptos**

| | Concepto | Boceto | Gana | Arriesga |
|---|---|---|---|---|
| **A** | **La misma tarjeta, con la lapicera** (seguro) | `rev19-insulina-a-misma-tarjeta` | Lo mínimo: debajo de "Rápida" y "Lenta", el nombre de la lapicera elegida en Configuración ("Humalog", "Lantus"), y más aire entre los dos renglones. | Siguen en un mismo recuadro, con el mismo campo a la misma altura: se leen como hermanos. |
| **B** | **Dos bloques, cada uno con su lapicera** (recomendado) | `rev19-anotar-a-vacia`, `rev19-anotar-a-visor-arriba`, `rev19-anotar-a-oscuro-alerta` | La rápida, en su tarjeta, primero, justo después de la comida; la lenta, en otra, más separada, con su "Última:". Cada una con su marca del gráfico y el nombre de su lapicera. Las dos se ven siempre, como eligió el usuario (#161). | Sin alimentos, las dos tarjetas quedan una arriba de la otra: separa el recuadro y el aire, no la distancia. |
| **C** | **La lenta, a pedido** (rompe la forma) | `rev19-insulina-c-lenta-a-pedido` | La hoja tiene un solo campo de insulina, el de la rápida. La lenta es un renglón con su última dosis y "Anotar", que abre su campo ahí mismo. Escribir la rápida en la lenta por descuido deja de ser posible. | Un toque más para la lenta, y la pantalla cambia al tocarlo. Contradice #161, que eligió las dos a la vista hace dos semanas. |

**Recomendación: B.** Rompe el grupo sin esconder nada y suma la señal más fuerte del mundo real: el nombre que está escrito en la lapicera. Si después de usarla la confusión sigue pasando, C es el paso siguiente.

**Detalle**: el nombre de la lapicera va debajo del tipo, chico y en gris; sin marca elegida, no va nada. La lenta conserva "Última: ayer, 22:00 · 18 unidades" debajo de su campo. El orden no cambia (rápida, después lenta).

**Cambia**: spec §6.6, "Insulina" (dos tarjetas, el nombre de la lapicera); #193 en parte (acá la marca va al lado del tipo, no en su lugar), como recomendó UX-243.

**Para implementar**: `InsulinRows.tsx`: una tarjeta por tipo, con 20 px entre ellas (`gap-3` más `mt-2` en la de la lenta). El nombre de la lapicera sale de `useSettings()` (`rapid_insulin_name`, `basal_insulin_name`), en `text-xs text-ink-soft` debajo de "Rápida"/"Lenta"; para VoiceOver, el rótulo pasa a "Insulina rápida, Humalog (unidades)".

---

### UX-237 · La glucosa vuelve a "Anotar"

- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: UX-236 (el encabezado).

**El problema**: en "Anotar" no hay glucosa y el velo tapa el encabezado de Hoy. Para ver cómo viene hay que cerrar la hoja y volver a abrirla. El spec la promete (§2.1, punto 9; §6.9) y se perdió sin una decisión al pasar de la pantalla Comida a la hoja.

**Por qué importa**: la persona decide cuánto se pone (spec §6.6, punto 4) y suele mirar la glucosa para eso. Las calculadoras de las bombas la muestran en la misma pantalla de la dosis (por ejemplo, [Omnipod 5](https://www.omnipod.com/sites/default/files/Omnipod_5_Caregiver_Guide_iOs.pdf), que además la usa en la cuenta; esta app no, regla 7).

**La propuesta** (`rev19-anotar-a-visor-arriba`, `rev19-anotar-a-vacia`): en el renglón de la hora, a la derecha, "Glucosa **135** mg/dL → · hace 3 min", en el gris de las notas, con el valor en seminegrita. Sin el color del nivel, sin link y lejos del número de la dosis en tamaño y en peso (reglas de UX-80 y #144). Con una lectura vieja, el valor en gris, sin flecha, y "· hace 22 min · puede no ser la actual"; si no entra, baja a su propio renglón. Sin lecturas: "Glucosa: sin lecturas por ahora."; si falla: "Glucosa: no se pudo leer."; sin sensor conectado, nada. Mientras carga, solo la hora (el renglón ya existe, así que nada salta). Para VoiceOver, como en #131: "Glucosa del sensor: 135 mg/dL, estable, hace 3 minutos. No cambia la dosis."

En "Editar" no va: lo que se edita es de otra hora y la glucosa de ahora no dice nada de eso.

**Descartadas**: un renglón propio arriba del título, como en la pantalla Comida (se lleva un renglón entero, que es lo que UX-236 busca ganar), y dejar a la vista el encabezado de Hoy arriba de la hoja (pondría el color del nivel al lado de la dosis, UX-80, y le quita lugar a la hoja).

**Cambia**: nada decidido (cumple #131, #144 y el spec §2.1 y §6.9); spec §6.6 la describe en la hoja.

**Para implementar**: `MealSheet.tsx` con `useLatestGlucose()` de `src/lib/glucose.ts`, sin `glucose-level-*`; los textos de antigüedad con `minutesSince` e `isStaleReading` (`src/features/meals/glucose.ts`), y los mensajes de `src/lib/errors.ts`. Un componente chico para el renglón (no `LatestGlucose`, que es el encabezado de Hoy).

---

### UX-240 · Un solo lenguaje para el número que importa

- **Prioridad**: Identidad. **Esfuerzo**: M (la pieza; aplicarla en las demás pantallas va en las sesiones 2 y 3). **Depende de**: nada; UX-233 depende de esta.

**El problema** (`46-glucosa`, `27-comida-detalle`, `09-inicio-rapida`, `26-historial-dia`, `14-alimentos`): cada pantalla muestra su dato principal de una forma distinta, y la misma dosis se escribe de cuatro maneras ("**7** unidades" grande, "2" con "unidades" abajo, "18 unidades" en gris, "Humalog · 2 unidades"). En oscuro, el visor del detalle casi no se separa de una tarjeta (`rev19-oscuro/27-comida-detalle`; su fondo y el de las tarjetas están a 1,08 a 1).

**Por qué importa**: el usuario pidió que una hoja no parezca otra aplicación. La misma cosa tiene que verse igual en todas partes ([NN/g, Consistency and Standards](https://www.nngroup.com/articles/consistency-and-standards/)), y una pieza reconocible para "el número que importa" es lo que le da identidad propia a la app (hoy la tiene solo Hoy).

**Los conceptos**

| | Concepto | Boceto | Gana | Arriesga |
|---|---|---|---|---|
| **A** | **El visor como firma** (seguro) | `rev19-numero-a-sistema` | La glucosa conserva su franja de color en Hoy; la dosis tiene su visor oscuro en "Anotar" y el detalle; los renglones, su número a la derecha con la unidad al lado. Un protagonista por pantalla, siempre arriba. Es lo que la app ya tiene, ordenado. | Dos piezas protagonistas (franja y visor) en vez de una. Se justifica: la franja cambia de color con el nivel y el visor nunca. |
| **B** | **La franja para todo** (audaz) | `rev19-numero-b-franja` | Todo protagonista ocupa una franja de lado a lado arriba, como Hoy: en "Anotar", azul tinta con el título, la cuenta y el ratio. Una sola forma en toda la app. | La franja de Hoy cambia de color con la glucosa; una franja azul en "Anotar" se lee como un nivel más. Y es más alta que el visor: le quita lugar a la carga. |
| **C** | **Sin caja: la letra es la firma** (rompe la forma) | `rev19-numero-c-tipografia` | Sin visor: los números grandes sobre el fondo, con una raya gruesa debajo, como el total de un ticket. Lo más liviano, y en oscuro no hay nada que separar. | El resultado se parece a los números que se tipean en los campos y compite con ellos; pierde lo que lo hace inconfundible. |

**Recomendación: A.** El visor oscuro es el único bloque así en una pantalla clara: se distingue sin depender del tamaño, y separa "lo que la app calcula" de "lo que la persona escribe", como el visor de una calculadora. B confunde la dosis con un nivel de glucosa; C la confunde con los campos.

**Las reglas** (§2): dos niveles, protagonista y renglón; la unidad siempre en palabras, al lado, en la misma línea y concordando ("1 unidad", "2 unidades"); el número con cifras del mismo ancho, para que no baile al cambiar. En el visor, un rótulo dice qué es cada número; en un renglón lo dice la unidad. **En modo oscuro**, el visor pasa a un azul más encendido: contra el fondo queda a 2 a 1 y contra una tarjeta a 1,8 a 1 (hoy, 1,08), y la letra crema sobre él, a 8,8 a 1 (la gris, 5,6; la del aviso, 6,5).

**Cambia**: revisión 5 (UX-126 a UX-135) solo en cómo se usan el visor y la letra de los números, no la paleta; el valor oscuro del token del visor. Spec §6.6 y §6.7 (sesión 2).

**Para implementar**:
- `src/index.css`, modo oscuro: `--color-display: #274778` (hoy `#17243a`). Contrastes calculados: con `paper` 2,0:1, con `surface` 1,8:1; `on-display` 8,8:1, `on-display-soft` 5,6:1, `on-display-warning` 6,5:1, `on-display-danger` 5,4:1. El borde `dark:border-line-raised` del visor del detalle deja de hacer falta.
- `src/components/DoseDisplay.tsx` (el visor: rótulos, números, renglón de abajo y aviso) y, en `styles.ts`, las clases del número con unidad: `figure.hero` (protagonista: número `text-4xl`, palabra `text-base font-normal`) y `figure.row` (renglón: número `text-base font-semibold`, palabra `text-sm text-ink-soft`), las dos `tabular-nums whitespace-nowrap`. Los textos siguen saliendo de `src/domain/dose/` (`formatDoseCompact`, `unitsWord`, `foodUnitsWord`; regla 2).
- En esta sesión se aplica en "Anotar" y "Editar". El detalle, la lista del día, Alimentos y Configuración lo toman en las sesiones 2 y 3.

---

### UX-244 · La alerta de dosis también mira la cuenta

- **Prioridad**: Seguridad. **Esfuerzo**: S. **Depende de**: UX-233 (el visor).

**El problema**: desde #164, la dosis que da la cuenta no avisa nunca, ni con "Rápida" vacía (spec §8.5: "la calculada es solo una referencia y ya no advierte"). En `39-inicio-alerta-dosis` el aviso aparece solo porque se escribió 20 en "Rápida"; con el campo vacío, una cuenta de 20,36 con una alerta de 15 no dice nada. Con UX-233, esa dosis pasa a ser el número más grande de la hoja: una cantidad mal tipeada o un ratio equivocado se muestran en grande y en silencio. Y Configuración le promete a la persona lo contrario: "si una dosis es alta, la app te avisa".

**Por qué importa**: la regla del producto: ninguna advertencia que se pueda pasar por alto. La persona se aplica lo que lee; el aviso tiene que estar donde lee.

**La propuesta** (`rev19-anotar-a-oscuro-alerta`): si la cuenta pasa la alerta, abajo del ratio, dentro del visor, en su ámbar y con el ícono: "Más que tu alerta de 15 unidades.". El de la rápida escrita sigue debajo de su campo. Cada aviso al lado de su número: si los dos pasan, se ven los dos. No pide confirmación ni bloquea (#169 no cambia). Para VoiceOver se anuncia al aparecer.

**Cambia**: #164 en parte (la cuenta vuelve a avisar, en el visor); spec §8.5 (`DOSE_ABOVE_THRESHOLD`) y §6.6.

**Para implementar**: el cálculo ya la da: `calculateMeal` sigue poniendo `DOSE_ABOVE_THRESHOLD` en `warnings` (`src/domain/dose/calculate.ts`); solo la pantalla dejó de mostrarla. `DoseDisplay` lee ese aviso del resultado y lo muestra en `text-on-display-warning` con `TriangleAlert`, en una región `role="status"` que está siempre en el visor (WCAG 4.1.3). El texto, del mismo lugar que el de la rápida en `src/lib/errors.ts`. Sin cambios en `src/domain/`.

---

### UX-245 · La dosis de la cuenta, sin ceros de más

- **Prioridad**: Seguridad. **Esfuerzo**: S. **Depende de**: nada (se puede hacer ya).

**El problema**: la dosis que da la cuenta se escribe siempre con dos decimales (`formatDose`): una comida de 29 g con ratio 10 da "**2,90** unidades", y una de 70 g da "**7,00**". La dosis que se puso, en cambio, se escribe sin ceros de más ("7"), con un comentario en el código que explica por qué: "un '7,00' se puede leer como '700'" (`src/domain/dose/format.ts`). Con UX-233, la de la cuenta pasa a ser el número más grande de la hoja.

**Por qué importa**: los ceros al final de un decimal están en la [lista de ISMP](https://home.ecri.org/blogs/ismp-resources/list-of-error-prone-abbreviations) de formas de escribir dosis que llevan a errores, porque cuando no se ve la coma la dosis se multiplica: "usar ceros al final (por ejemplo, 1.0 mg, que se puede leer como 10 mg)" es una de las causas de los errores de diez veces ([Pharmacy Times, por el editor de las alertas de ISMP](https://www.pharmacytimes.com/view/preventing-10fold-dosage-errors)).

**La propuesta**: la dosis de la cuenta, en todos lados, sin ceros de más y con hasta dos decimales, como la que se puso: "12,83", "2,9", "7". Es el mismo valor; solo deja de agregar ceros.

**Cambia**: spec §6.6, "Formatos" ("la dosis calculada con `formatDose` (2 decimales)").

**Para implementar**: en los lugares que muestran la dosis calculada (`breakdown.ts`: `savedDoseNoteLines`, `doseLine`, `doseText`; `MealDetail.tsx`: `CalculatedDose`; y el visor nuevo), `formatDoseCompact` en lugar de `formatDose`. No cambia el cálculo ni `CALC_VERSION`; se ajustan los tests de `breakdown` que esperan "8,50".

---

### UX-246 · La cuenta de un alimento no se parte en el medio de una operación

- **Prioridad**: Pulido. **Esfuerzo**: S.

**El problema** (`06-inicio-ver-la-cuenta`): en el globo de la cuenta del arroz, la línea se parte en "Cocido: 78,0 × 100 ÷" / "260 = 30,0 g de HC cada 100 g". El "÷" queda colgando al final y el divisor arranca el renglón siguiente; se lee como dos cuentas. El spec cuida que no se parta un número ni el "=", pero no el "×" ni el "÷".

**La propuesta**: dentro de una línea de la cuenta, la operación entera ("78,0 × 100 ÷ 260 = 30,0 g") no se parte; el renglón se corta solo en las palabras de antes o de después ("Cocido:", "de HC cada 100 g").

**Cambia**: spec §6.6, "Desglose en vivo" (la regla de cortes).

**Para implementar**: `itemCalculationLines` en `breakdown.ts` (espacios que no se cortan, U+00A0, alrededor de ×, ÷ y =, y entre el último número y su "g"), o la operación en un `whitespace-nowrap` dentro de `CalculationDetails.tsx`.

---

## 4. Descartado

- **Fijar "Guardar" abajo** (lo proponía el diagnóstico). Con el teclado abierto queda tapado o, si se lo sube sobre el teclado, se lleva lugar justo cuando más falta. Además, la persona siempre pasa por la insulina antes de guardar, y "Guardar" está justo después: con un alimento se ve sin bajar, con más queda a un deslizamiento corto, que la persona igual hace para escribir la rápida (medido en los bocetos de A).
- **Un renglón por alimento** (lo proponía el diagnóstico). Con el campo, los hidratos y la ✕ en el mismo renglón, al nombre le quedan unos 13 caracteres y se parte en dos o tres renglones, que es el problema de hoy. En dos renglones el nombre entra entero y los números quedan en columna.
- **La cuenta escrita al final de la lista, como un ticket** (la línea de hoy, agrandada, con "÷ 10 = 12,83"). Tiene el mismo problema que hoy: con dos o tres alimentos queda fuera de la vista mientras se cambian las cantidades, y fijarla abajo choca con el teclado. Su mejor idea, los hidratos en columna, está en A.
- **La hoja a media altura, o que crece al arrastrarla.** El velo tapa Hoy (para que la glucosa con su color no quede al lado de la dosis, UX-80), así que la media altura no muestra nada útil arriba; Apple pone de ejemplo las hojas de escribir de Mail y Mensajes, que van solo a toda la altura.
- **"Anotar" como pantalla, sin hoja.** Pierde el "cerrar y vuelvo a Hoy" y se separa de "Editar"; la hoja alta gana el mismo lugar. Queda como arreglo técnico si la hoja fija se corre con el teclado (UX-233, "Para implementar").
- **Escribir la dosis de la cuenta en "Rápida", o volver a los valores de la lapicera**: el usuario los sacó a propósito (#147, #161): la app no precarga ni elige.
- **Dejar la línea "la cuenta da…" debajo de "Rápida"**: repetiría el visor.
- **La glucosa con el color de su nivel, o como link al gráfico**: UX-80 y #144.
- **La lenta como otro botón en Hoy**: #161 eligió un solo "Anotar".
- **Teclas propias ahora** (concepto C de UX-233): esfuerzo grande y riesgo con VoiceOver para un problema que primero hay que confirmar en el iPhone (§6).
- **Dónde va la ✕ o "Cancelar"**: queda para la sesión 3 (UX-241). Dato para esa sesión: Apple actualizó en marzo de 2026 su guía de hojas y pone "Cancelar" (o cerrar) a la izquierda ([HIG, Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)); la app hoy la tiene a la derecha.
- **Quitar un alimento deslizándolo**: un gesto escondido; la ✕ queda.

## 5. Ideas de producto

- **Ratios por horario.** Con el ratio a la vista en el visor, quien usa uno distinto para el desayuno y la cena va a notar que la app usa uno solo y que lo tiene que cambiar en Configuración cada vez. El spec ya lo deja previsto (§2.2, "ratios distintos por comida"); si es el caso del usuario, es el paso siguiente de la cuenta.

## 6. A probar en el iPhone

1. **El visor con el teclado, en la app instalada.** Con tres alimentos: tocar la cantidad del tercero y después "Rápida". ¿El visor sigue arriba? Si la hoja se corre y el visor se va, ajustar el alto de la hoja a lo visible (UX-233, "Para implementar"); si tampoco alcanza, "Anotar" con la página entera desplazándose. El antecedente que funcionó (el visor de la pantalla Comida) era una página, no una hoja: por eso esto va primero.
2. **Letra grande.** Con el texto más grande del iPhone, la dosis baja debajo de los hidratos y el visor crece. Si se lleva más de un cuarto de la pantalla, recomiendo fijar el tamaño de los números del visor, como el de la glucosa de Hoy, que no crece con la letra.
3. **El globo de la unidad con una mano**, con el plato adelante: que se abra donde llega el pulgar y que elegir no tape el campo.
4. **El visor oscuro de noche**: que el azul nuevo no encandile. Si molesta, bajarlo un punto, sin bajar de 1,6 a 1 contra las tarjetas.
5. **Nombres de lapicera largos** debajo de "Lenta": que bajen a otro renglón sin empujar el campo.
6. **Al sol**: la crema sobre el azul del visor y el gris de la glucosa en el encabezado.

**Lo que no se pudo ver desde acá**: el teclado de iOS (los bocetos lo dibujan), la app instalada y el notch; la hoja con letra grande; "Editar" con el visor (se dibujó solo "Anotar"); los estados sin la alerta configurada (`--sin-alerta`).

## 7. Fuentes consultadas

- Apple, [Human Interface Guidelines: Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets) (versión de marzo de 2026: tareas complejas, hojas de escribir a toda la altura, la manija, "Cancelar" a la izquierda).
- Nielsen Norman Group, [10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/), [Consistency and Standards](https://www.nngroup.com/articles/consistency-and-standards/) y [Bottom Sheets](https://www.nngroup.com/articles/bottom-sheet/).
- Laws of UX, [Von Restorff Effect](https://lawsofux.com/von-restorff-effect/) y [Law of Common Region](https://lawsofux.com/law-of-common-region/).
- W3C, [WCAG 2.2](https://www.w3.org/TR/WCAG22/) (2.4.11, foco no tapado; 1.4.11, contraste de lo que no es texto; 4.1.3, mensajes de estado).
- CDC y FDA, [Outpatient insulin-related adverse events due to mix-up errors](https://stacks.cdc.gov/view/cdc/121735); ISMP Canadá, [Medication incidents involving insulin](https://www.ismp-canada.org/download/posters/Poster25-MedicationIncidentsInvolvingInsulin.pdf).
- ISMP, [List of Error-Prone Abbreviations, Symbols, and Dose Designations](https://home.ecri.org/blogs/ismp-resources/list-of-error-prone-abbreviations) (la página no muestra la tabla desde acá); M. J. Gaunt, [Preventing 10-Fold Dosage Errors](https://www.pharmacytimes.com/view/preventing-10fold-dosage-errors), Pharmacy Times (los ceros al final, confirmado).
- caniuse, [`interactive-widget`](https://caniuse.com/mdn-html_elements_meta_name_viewport_interactive-widget); WebKit, [bug 259770](https://bugs.webkit.org/show_bug.cgi?id=259770).
- Smashing Magazine, [The Thumb Zone](https://www.smashingmagazine.com/2016/09/the-thumb-zone-designing-for-mobile-users/) (la investigación de Steven Hoober).
- [Soulver](https://apps.apple.com/us/app/soulver-3/id1508732804) (cada resultado al lado de su línea); MacRumors, [la Calculadora de iOS 18](https://www.macrumors.com/guide/ios-18-calculator-app/) (la unidad al lado del número).
- Insulet, [Omnipod 5, guía para cuidadores](https://www.omnipod.com/sites/default/files/Omnipod_5_Caregiver_Guide_iOs.pdf) (la glucosa del sensor en la pantalla de la dosis).

## 8. Decisiones del usuario

| Propuesta | ¿Se hace? | Concepto | Nota |
|---|---|---|---|
| UX-233 · La cuenta arriba, siempre a la vista | Sí | A, el visor arriba | Elegido por el usuario (2026-12-20). |
| UX-236 · "Anotar" con lugar para trabajar | Sí | A (va con UX-233) | Elegido por el usuario junto con UX-233 (2026-12-20). |
| UX-235 · Rápida y lenta, en dos bloques | Sí | B, dos bloques con su lapicera | Lo recomendado; el usuario: «Sí, lo recomendado» (2026-12-20). |
| UX-237 · La glucosa vuelve a "Anotar" | Sí | — | Lo recomendado (2026-12-20). |
| UX-240 · El visor como firma de la app | Sí | A, el visor como firma | Lo recomendado (2026-12-20). |
| UX-244 · La alerta de dosis también mira la cuenta | Sí | — | Lo recomendado (2026-12-20). |
| UX-245 · La dosis sin ceros de más | Sí | — | Lo recomendado (2026-12-20). |
| UX-246 · La cuenta de un alimento sin cortes en el medio | Sí | — | Lo recomendado (2026-12-20). |

## 9. Verificación de la tanda 1

Capturas: antes en `scripts/ux-screens/out/m14t1-antes-{claro,oscuro}/`, después en `m14t1-despues-{claro,oscuro}/` y, para el azul en otras pantallas, `m14t1-despues-oscuro-otras/`. No entran acá los alimentos en dos renglones, la unidad pegada al número, UX-246, UX-235 ni UX-237 (tandas 2 y 3).

**Qué se ve bien (cumplido)**

- **UX-233 y UX-236, la hoja**: alta, sin manija, "Anotar" con la ✕ en un renglón y la hora debajo (`11-anotar`). Sin alimentos o con "Sin contar hidratos" no hay visor (`02-inicio-vacio`, `13-hidratos-desconocidos`). Con alimentos, el visor queda fijo arriba al bajar (`09-inicio-rapida`), con los hidratos a la izquierda, la dosis grande a la derecha sobre la misma línea y el ratio debajo con su flecha. Con un alimento incompleto, "—" y "Se calcula al completar los alimentos." sin que el visor cambie de alto (`07`, `42`). Salió la línea "la cuenta da…" de debajo de "Rápida" (`09`). Al tocar "Rápida" queda justo debajo del visor, nunca tapada (`74-anotar-visor-foco-rapida`); al guardar con error, el campo con el problema también queda a la vista (`42`). El buscador también ocupa la hoja alta (`44`). La cantidad larga entra en el campo (`43`).
- **UX-240**: el visor es la misma pieza en "Anotar" y "Editar" (`45-detalle-editar`). En oscuro el azul nuevo se separa claramente del fondo y de las tarjetas, y la letra se lee bien (`m14t1-despues-oscuro/75`, `74`). En el detalle de una comida también queda bien y ya no se confunde con una tarjeta (`m14t1-despues-oscuro-otras/27-comida-detalle`). Hoy y Configuración no usan ese color: no cambian (`10-hoy-comida-guardada`, `32-configuracion`).
- **UX-244**: con la cuenta por encima de la alerta, el aviso aparece dentro del visor, en ámbar con su ícono (`75-anotar-visor-alerta`, `43`); con una rápida escrita que también pasa, se ven los dos, cada uno al lado de su número (`39-inicio-alerta-dosis`).
- **UX-245**: la cuenta sin ceros de más: "10,4" (`41-inicio-deshacer`), "12,83" (`05`), y en el detalle "Calculada: 9,93" (`27`).

**Para corregir en esta tanda**

1. *Menor.* **Los dos "—" del visor no están a la misma altura** (`07-inicio-error-cantidad`, `42-inicio-guardar-con-error`): el de los hidratos queda abajo y corto, el de la dosis arriba y largo, y este último se lee como una raya de separación más que como "todavía no hay número". Que los dos se apoyen en la misma línea que usarían los números, con el mismo largo.
2. *Menor.* **"Editar" tiene otro encabezado que "Anotar"** (`45-detalle-editar` contra `11-anotar`): "Cancelar" a la izquierda y el título centrado, cuando "Anotar" tiene el título a la izquierda y la ✕ a la derecha. Son dos hojas hermanas con el mismo formulario; recomiendo el mismo armado: "Editar" a la izquierda, en el mismo tamaño, y "Cancelar" a la derecha en el lugar de la ✕ (se conserva la palabra porque descarta cambios). Si no entra en esta tanda, que vaya en la 2.

Ninguno afecta la lectura de la dosis. **La tanda queda bien para mergear**; los dos puntos son de pulido.

**Qué se hizo** (sesión principal, 2026-12-20): el punto 1 se corrigió en esta tanda (el "—" de la dosis tiene el tamaño del de los hidratos y se apoya en la misma línea). El punto 2 pasa a la tanda 2: cambia dónde va "Cancelar", que hoy decide la hoja "Editar" (#209) y que el informe dejó para UX-241.

**A probar en el iPhone** (además de §6)

- §6, punto 1, primero: con tres alimentos, tocar la cantidad del tercero y después "Rápida", con la app instalada y el teclado abierto. El visor tiene que seguir arriba y el campo tocado, a la vista entre el visor y el teclado. Si el visor se va por arriba o el campo queda debajo del teclado, avisar: el ajuste a lo visible no alcanzó y hay que pasar a la página entera (§3, UX-233, "Para implementar").
- Que la hoja alta no quede pegada al notch ni deje una franja rara arriba en la app instalada.
- Con letra grande (§6, punto 2): que "12,83 unidades" baje debajo de los hidratos sin cortarse, y cuánto crece el visor.
- El aviso nuevo del visor con VoiceOver: que se anuncie una sola vez al aparecer, no en cada tecla.
- El azul del visor de noche y al sol (§6, puntos 4 y 6), también en el detalle de una comida.

## 10. Verificación de la tanda 2

Capturas: antes en `scripts/ux-screens/out/m14t2-antes-claro/` y, para "Editar" y el modo oscuro, `m14t1-despues-{claro,oscuro}/`; después en `m14t2-despues-{claro,oscuro}/`. Se miraron `05`, `06`, `07`, `08`, `09`, `13`, `30`, `42`, `43`, `45`, `74`, `75` y `76`. No entran acá UX-235 ni UX-237 (tanda 3).

**Qué se ve bien (cumplido)**

- **UX-233 y UX-236, cada alimento en dos renglones** (`05-inicio-items`): arriba el nombre con la marca en gris en el mismo renglón y la ✕; abajo el campo y, en la otra punta, los hidratos. Salieron el control "Unidades | Gramos" y la pista "1 alfajor = 50 g" debajo del campo: el alfajor pasó de ocupar casi un tercio de la pantalla a lo mismo que el arroz, y con tres alimentos ahora entran los tres enteros debajo del visor (antes, dos y medio). Los tres campos tienen el mismo ancho y los hidratos quedan en una misma columna a la derecha.
- **La unidad dentro del campo**: "unidad ⌄" se distingue del resto de las unidades (en azul, con una línea que la separa del número), así que se entiende que se toca y que "g cocidos" o "g" no. El globo (`76-anotar-unidad-globo`) se abre encima, sin correr nada, con la tilde en la opción elegida y "1 alfajor = 50 g" debajo de "Unidades", que es donde sirve. La palabra concuerda con el número ("1 unidad"); con el campo vacío dice "unidades". En oscuro, el botón abierto y el globo se separan bien del fondo (`m14t2-despues-oscuro/76`).
- **Errores y avisos** siguen pegados al campo: "Tiene que ser mayor que 0." (`07`), "Poné cuántos gramos comiste." (`42`) y el aviso de los 500 g (`08`, `43`, `75`). La cantidad larga "1.250,5 g cocidos" entra en el campo (`43`).
- **UX-246**: en el globo de la cuenta ninguna operación se parte (`06-inicio-ver-la-cuenta`, `30-comida-ver-la-cuenta`); antes, "78,0 × 100 ÷" quedaba en un renglón y "260 = 30,0 g" en el siguiente. Ahora lo único que baja es "de HC cada 100 g", que es texto.
- **"Editar"** (`45-detalle-editar`): mismo encabezado que "Anotar", con el título a la izquierda en el mismo tamaño y "Cancelar" a la derecha. Las dos hojas se leen como hermanas.

**Los hidratos en gris y del tamaño de antes: ¿alcanza?**

Para la columna, sí: lo que la arma es que todos estén alineados a la derecha en la misma vertical y a la altura del campo, y eso está. No hace falta agrandarlos ni ponerlos en negrita: el protagonista es el total del visor, y unos subtotales grandes competirían con él. Lo que no cierra es el gris: los hidratos de cada alimento son un dato que la persona controla (¿el arroz dio 75?), no una aclaración, y en el detalle de la misma comida se ven en negro y negrita (`30`). Recomiendo el color del texto normal, mismo tamaño y peso que hoy (ver punto 1).

**Para corregir**

1. *Menor.* **Los hidratos de cada alimento, en el color del texto y no en gris** (`05`, contra `30`). Así se leen como dato y la misma cifra se ve parecida en "Anotar" y en el detalle. Tamaño y peso, los de hoy; la flecha sigue en azul.
2. *Menor, viene de antes.* **Más aire arriba del primer alimento que entre alimentos** (`05`, `45`): del borde de la tarjeta al primer nombre hay bastante más espacio que de una línea divisoria al nombre siguiente, y la tarjeta se ve "caída". Ya pasaba antes de esta tanda; ahora que los alimentos son más bajos se nota más. Que el primer alimento empiece a la misma distancia del borde que los demás de su línea.

Ninguno afecta la lectura de la dosis. **La tanda queda bien para mergear**; los dos puntos son de pulido y pueden ir en la tanda 3.

**Qué se hizo** (sesión principal, 2026-12-20): los dos puntos se corrigieron en esta tanda. Los hidratos de cada alimento van en el color del texto, con el mismo tamaño y peso. El aire de más arriba del primer alimento venía del relleno de la tarjeta, que la lista no llegaba a anular: ahora el primero empieza a la misma distancia que los demás, y lo mismo abajo del último (`m14t2-arreglos/05`, `45`).

**A probar en el iPhone** (además de §6 y §9)

- Tocar "unidad ⌄" con el teclado abierto en ese campo: el teclado no tiene que cerrarse solo, y el globo tiene que quedar a la vista (si el alimento está abajo, que no quede detrás del teclado).
- Con letra grande: que el nombre largo con su marca baje a dos renglones sin pisar la ✕, y que los hidratos bajen a su propio renglón sin cortarse.
- Con VoiceOver: que el botón de la unidad se anuncie como "Cantidad en unidades. Cambiar" y que al cerrar el globo el foco vuelva al botón.
- El globo de la cuenta del último alimento de la lista: que no se salga por abajo de la pantalla.

## 11. Verificación de la tanda 3

Capturas: antes en `scripts/ux-screens/out/m14t2-despues-{claro,oscuro}/`; después en `m14t3-despues-{claro,oscuro}/` (y `m14t3-despues-oscuro-2/`, una segunda corrida de `09`, `11` y `12` en oscuro). Se miraron `02`, `05`, `09`, `11`, `12`, `13`, `39`, `42`, `45`, `74` y `75`. Para UX-237 se leyó el código (`MealSheetGlucose.tsx`, `MealSheet.tsx`, `MealSheetPage.tsx`), porque ninguna captura lo muestra (ver abajo).

**Qué se ve bien (cumplido)**

- **UX-235, rápida y lenta en dos tarjetas** (`02-inicio-vacio`, `09-inicio-rapida`, `74-anotar-visor-foco-rapida`, contra `m14t2-despues-claro/11-anotar`): cada una en su recuadro, con más aire antes de la lenta que entre los renglones de cualquier tarjeta, así que ya no se leen como dos versiones de lo mismo. Debajo de "Rápida" dice "Humalog" y debajo de "Lenta", "Lantus", chico y en gris: se lee como aclaración, sin competir con el tipo. Los campos quedan a la misma altura que antes y del mismo ancho. La lenta conserva "Última: ayer, 22:00 · 18 unidades" dentro de su tarjeta. El aviso de la rápida por encima de la alerta queda adentro de la tarjeta de la rápida, pegado a su número (`39-inicio-alerta-dosis`), y el error de un número mal escrito también (`m14t3-despues-oscuro/09`). Con la rápida enfocada, queda justo debajo del visor (`74`). En oscuro las dos tarjetas se separan bien del fondo y las marcas (hueca la rápida, llena la lenta) siguen distinguiéndose (`m14t3-despues-oscuro/02`). Para VoiceOver, el rótulo dice "Insulina rápida, Humalog (unidades)", como pedía la propuesta.
- **UX-237, la glucosa en el renglón de la hora** (por código): "Glucosa **135** mg/dL → · hace 3 min" a la derecha de la hora, en el gris de las notas, con el valor en seminegrita y sin el color del nivel ni link. Una lectura vieja va sin flecha, con el valor en gris y "· puede no ser la actual"; si no entra, baja entera a su renglón y solo se corta en los puntos. Sin lecturas, "Glucosa: sin lecturas por ahora."; si falla sin una lectura en pantalla, "Glucosa: no se pudo leer."; si falla con una en pantalla, la conserva (#131); sin sensor conectado o mientras carga, solo la hora, así que nada salta. VoiceOver lee "Glucosa del sensor: 135 mg/dL, estable, hace 3 minutos. No cambia la dosis." Solo la recibe "Anotar": "Editar" muestra solo la hora (`45-detalle-editar`). No toca el cálculo (regla 7).
- **Nada empeoró** en el visor, los alimentos ni "Editar" (`05`, `13`, `42`, `45`, `75` iguales a la tanda 2, salvo la insulina).

**Lo que las capturas no muestran**

- (Resuelto después con los estados `77` y `78`, ver "Agregado" abajo.) **La glucosa en "Anotar" no aparece en ninguna captura**: los estados de "Anotar" corren sin sensor conectado, que es justo el caso en que no se muestra nada. No se pudo ver cómo queda al lado de la hora, si entra en un renglón con "hace 12 min", ni la lectura vieja bajando a su renglón. Haría falta un estado de "Anotar" con sensor (normal y viejo); no se agregó, como pidió la sesión principal.
- ~~**Una lapicera con nombre largo**~~: ya se vio (ver "Agregado", abajo).
- **La glucosa en "Anotar" con letra grande** y con "hace más de una hora": no hay captura; por el código, el renglón de la glucosa baja entero debajo de la hora.
- **Las capturas `09` (en oscuro, las dos corridas) y `12` muestran un número tipeado a medias** (",5" en lugar de "8,5"; "8" en lugar de "18"), y `12` además arrastra la comida del estado anterior. Es el script: escribe más rápido que la selección de todo el texto que hace el campo al recibir el foco (UX-15), y el segundo carácter reemplaza al primero; un dedo no llega a escribir en ese instante. No es de esta tanda (el campo no cambió), pero conviene confirmarlo en el iPhone (abajo).

**Para corregir**

Nada más que la glucosa vieja (ver "Agregado" abajo). Una observación, sin cambio: en "Editar" la marca de la lapicera es la de Configuración hoy, no la que se usó en esa comida. Si la persona cambió de lapicera, verá la nueva en una comida vieja; el número y el tipo, que es lo que se guarda, son los correctos. No lo cambiaría: la marca ayuda a no confundir el campo, no es un registro.

**La tanda queda bien para mergear.** La dosis se lee igual que en la tanda 2 y la confusión entre rápida y lenta queda más difícil.

**Agregado: la glucosa y la lapicera larga, con capturas** (`scripts/ux-screens/out/m14t3-glucosa/` y `m14t3-glucosa-oscuro/`, estados `77-anotar-glucosa` y `78-anotar-glucosa-vieja`)

- **La lectura reciente** (`77`, claro y oscuro): "Hoy, 13:43" a la izquierda y "Glucosa **135** mg/dL → · hace 3 min" a la derecha, en un solo renglón, en el gris de las notas y en la misma línea base que la hora. Se lee como dato de referencia: es chica al lado del 12,83 del visor, no tiene color y el 135 no compite con la cuenta. La flecha queda centrada con el texto. En oscuro se lee igual. **Cumplido.**
- **La lectura vieja** (`78`): no entra en el renglón de la hora, baja a su renglón y ahí tampoco entra entera, así que queda en tres renglones ("Hoy, 13:44" / "Glucosa 143 mg/dL · hace 22 min" / "· puede no ser la actual"), con el último arrancando con el punto. Son tres renglones grises arriba del visor (le quita el lugar que UX-236 ganó) y un renglón que empieza con "·" se lee como un error. **Para corregir** (abajo).
- **La lapicera con nombre largo** (`78` claro, "Glargina del dispensario"): baja a dos renglones dentro de su columna, sin correr el campo ni la línea de "Última:", y la tarjeta crece pareja. **Cumplido**; sale de "Lo que las capturas no muestran".

**Para corregir: la glucosa vieja, en un renglón.** En "Anotar", la lectura vieja se muestra igual que la reciente pero sin "· puede no ser la actual": "Glucosa 143 mg/dL · hace 22 min", con el valor en gris y sin flecha. Así entra en el renglón de la hora como la reciente (y con letra grande baja entera a su renglón, como ya hace). Que es vieja ya lo dicen tres cosas a la vista (los minutos, el gris del valor y la falta de flecha), y la frase sigue en lo que lee VoiceOver; en Hoy, donde hay lugar, queda como está. No se descarta solo por espacio: es una referencia que no entra al cálculo, y la frase en un tercer renglón pesaba más que el dato.

- *Para implementar*: en `MealSheetGlucose.tsx`, sacar el `<span>` de `GLUCOSE_STALE_TEXT` (el resto del componente y `glucoseSheetLabel` no cambian). Con "hace más de una hora", el renglón entero baja debajo de la hora sin cortarse, porque cada parte ya va sin cortes. Spec §6.6: donde describa la lectura vieja de la hoja, sacar "puede no ser la actual" del texto visible y dejarlo en VoiceOver.
- *Descartado*: dejarla siempre en su propio renglón con la frase en uno más (tres renglones, el mismo problema); poner el separador al final del renglón anterior en vez del principio (sigue siendo un tercer renglón); acortar la frase a "puede ser vieja" (no entra igual al lado de la hora y suma un texto distinto del de Hoy para lo mismo).

**A probar en el iPhone** (además de §6, §9 y §10; las tres tandas juntas)

- **La glucosa al lado de la hora**, con el sensor conectado: que entre en el mismo renglón que "Hoy, 13:40"; con una lectura de más de 15 minutos, que baje a su renglón sin cortarse en el medio; que se actualice sola con la hoja abierta (cada minuto, como Hoy). Con letra grande, que baje entera debajo de la hora. Con VoiceOver, que diga "No cambia la dosis.". Si en el renglón se ve apretada o compite con la hora, avisar: la alternativa es dejarla siempre en su propio renglón, debajo de la hora.
- **Que se lea como referencia y no como dato de la dosis**: con el visor justo debajo, que el 135 no se confunda con un número de la cuenta. Si alguien lo lee como parte de la dosis, hay que bajarle el peso al valor (sin seminegrita).
- **Las dos tarjetas de insulina** al sol y de noche: que "Humalog" y "Lantus" en gris se lean; que, con la hoja bajada hasta la insulina, se note que son dos recuadros distintos.
- **Escribir rápido en "Rápida" y en "Lenta"** tocando el campo y tipeando enseguida: que no se pierda la primera cifra. Si se pierde, es la selección al tocar el campo (UX-15) y hay que corregirla en todos los campos de números.
- **Un nombre de lapicera largo** (elegir "Otra…" en Configuración con un nombre largo): que baje a dos renglones sin empujar el campo (§6, punto 5).
