# Revisión 18: diagnóstico de toda la app (M14)

Pedido del usuario (2026-12-20), tal cual: «Bueno, vamos a hacer el rediseño de la aplicación. Quiero que hagas un análisis de producto, analizando todo el producto, el diseño, la UX, la UI. Quiero que determines si hay cosas para corregir, cosas para mejorar, cosas para cambiar o si no hay nada.»

Camino elegido por el usuario: **diagnóstico primero**, sin conceptos ni bocetos. Este informe dice qué hay para corregir, mejorar o cambiar, por prioridad, y propone en qué orden trabajarlo; cada pantalla o grupo se diseña después, con tres ideas y bocetos, en su propia sesión (§3).

Capturas: `scripts/ux-screens/out/rev18-claro/` y `scripts/ux-screens/out/rev18-oscuro/` (WebKit, iPhone 15, 393 × 659, con las barras de Safari; datos inventados). Se citan por su número, por ejemplo `09-inicio-rapida`. Lo que las capturas no muestran se leyó en `src/` y se dice cuando es así.

---

## 1. Resumen

**El problema de producto.** La app existe para responder una pregunta: *¿cuántos hidratos tiene lo que voy a comer y cuánta insulina me corresponde?* Hoy esa respuesta es **lo más chico de la hoja "Anotar"**: una línea gris debajo de "Rápida", que con dos o tres alimentos queda fuera de la vista mientras se cargan las cantidades, y que no dice con qué ratio se hizo la cuenta. Llegó ahí sin que nadie lo decidiera: en M17 el visor oscuro de la dosis salió porque la dosis pasaba a escribirse sola en el campo; en M18 el campo quedó vacío (bien: la app no decide por la persona), pero el visor no volvió. Del otro lado, al mirar para atrás pasa lo contrario: en el detalle de una comida, el número grande es la dosis que *daba la cuenta*, y lo que la persona *se puso* está chico, abajo de los alimentos; la lista del día, en cambio, muestra lo que se puso. Dos pantallas seguidas, dos números distintos como "la dosis" de esa comida.

Lo demás es de forma, no de fondo: la app se ve como **tres apps** (Hoy con su franja de color, las listas como Ajustes del iPhone y el visor oscuro del detalle), y la misma cosa aparece con nombres, estilos y comportamientos distintos según la pantalla.

**Lo que más cambiaría la experiencia** (una línea cada una):

1. **UX-233 · La cuenta, protagonista de "Anotar"**: los HC y la dosis se leen de un vistazo mientras se cargan las cantidades, con el ratio a la vista. La dosis deja de poder leerse mal o no leerse.
2. **UX-234 · En el detalle, primero lo que te pusiste**: al buscar "cuánto me apliqué ayer", el número grande es ese, el mismo que muestra la lista.
3. **UX-236 · "Anotar" con lugar para trabajar**: la tarea principal de la app usa la pantalla entera, no tres cuartos, y cada alimento ocupa un renglón y no cuatro.
4. **UX-240 · Una sola forma de mostrar el número que importa**: la glucosa en Hoy, la dosis en "Anotar" y en el detalle, las cantidades en las listas, con la misma familia visual. Es lo que hace que toda la app parezca una sola.
5. **UX-238 · Hoy sin sensor deja de ser una pantalla vacía**: quien no tiene sensor (o lo está cambiando) ve qué anotó hoy.

Por prioridad: **Seguridad** 3 (UX-233 a UX-235), **Uso diario** 5 (UX-236 a UX-239 y UX-243), **Identidad** 1 (UX-240), **Pulido** 2 (UX-241 y UX-242).

**Lo que está bien y no hay que tocar**: la paleta azul tinta y la letra común del iPhone (revisión 5), que en claro y en oscuro se ven sobrias y confiables; el encabezado de Hoy con el número grande y el color según el nivel (`46-glucosa`, `47-glucosa-baja`); el gráfico, que se lee bien y se recorre con el dedo; Configuración como lista del iPhone (`32-configuracion-full`); la confirmación al cambiar el ratio, que dice qué cambia con un ejemplo (`38-configuracion-cambiar-ratio`); cómo se escriben los números (sin ceros de más, ",5" rechazado con un mensaje claro, "1.250,5"; `09-inicio-rapida` oscuro, `43-inicio-cantidad-larga`), como pide ISMP; los errores al lado del campo; el tono de los textos; la navegación (tres pestañas, "Anotar" como único botón grande y Configuración desde Hoy).

---

## 2. Sistema visual: cómo se ve hoy y qué cambia

Este diagnóstico no rediseña el sistema; dice dónde se rompe. Lo nuevo se diseña en las sesiones de §3.

| Parte | Hoy | Qué cambia |
|---|---|---|
| Color | Azul tinta, fondo cálido, rojo/ámbar/verde solo para error, advertencia y guardado, la familia de la glucosa solo en Hoy y los gráficos. Funciona en claro y en oscuro. | Nada. |
| Letra | La común del iPhone, escala cerrada de `src/index.css`. | Nada en la escala; sí **cómo se usa** para los números que importan (UX-240) y para los títulos de sección (UX-242). |
| Espaciado | Escala de 4 y 8, márgenes de 16. Parejo. | Nada. |
| **El número que importa** | Cuatro tratamientos: 72 en la franja de color (Hoy), visor oscuro con números crema (detalle), línea gris de 15 (Anotar), número a la derecha con la unidad abajo (listas). | **Una familia** con dos tamaños (el protagonista de la pantalla y el de un renglón) y las mismas reglas de unidad. UX-240. |
| Hojas | Todas con una manija arriba que no se arrastra; arrancan a 150 de arriba. | La manija se saca o se arrastra (UX-239); "Anotar" usa la pantalla entera (UX-236). |
| Salir y confirmar | Tres formas de salir sin guardar y dos de confirmar. | Una de cada una (UX-241). |
| Títulos de sección, botones de texto, "agregar" | Dos estilos para el mismo nivel de título; botones de texto con y sin subrayado; un botón punteado único. | Uno por nivel y por función (UX-242). |
| Nombres | El mismo día, la misma insulina y la misma acción, con nombres distintos según la pantalla. | Uno por cosa (UX-243). |
| Íconos | Los de línea de siempre. | Nada. |
| Movimiento | Fundidos cortos, sin movimiento con "Reducir movimiento". | Nada. |
| Modo oscuro | Bien en general. El visor oscuro del detalle casi no se distingue de una tarjeta (1,08 a 1 contra el fondo de las tarjetas): lo separa solo el borde. | Se resuelve con UX-240. |

---

## 3. Qué se trabaja y en qué orden (recomendación)

Cada sesión es una mejora de diseño con conceptos y bocetos; la implementación va después, en tandas.

| Orden | Sesión | Propuestas | Por qué en este orden |
|---|---|---|---|
| 1 | **"Anotar" y la dosis** | UX-233, UX-235, UX-236, UX-237 y UX-240 (el número que importa se define acá, para toda la app) | Es la tarea de todos los días y donde está el riesgo de la dosis. El visor nace acá y las demás pantallas lo heredan. |
| 2 | **Historial y detalle** | UX-234 y el nombre de los días de UX-243 | El otro lugar donde se lee una dosis. Usa lo que deja la sesión 1. Antes, sumar al script de capturas la comida con su rápida (ver UX-234). |
| 3 | **Una sola app** | UX-239, UX-241, UX-242 y el resto de UX-243 | Unificar piezas que ya existen. Una idea por detalle, sin tres conceptos. Toca todas las pantallas, también Configuración, Sensor y Ejercicio, que no necesitan sesión propia. |
| 4 | **Hoy** | UX-238 | Importa sobre todo a quien no tiene sensor; Hoy con sensor está bien. |
| 5 | **Alimentos y foto de la etiqueta** | (sin propuestas todavía) | La confirmación de la foto es la pantalla más delicada de Alimentos (spec §6.1: "el único resguardo real es que el usuario revise esos dos números") y el script de capturas no la muestra. Antes de diseñarla, hay que sumar sus estados al script. La lista y el detalle están bien; reciben lo de la sesión 3. |

**Si la sesión 1 tarda**, dos arreglos chicos se pueden hacer ya, sin diseño: sumar el ratio a la línea de la cuenta en "Anotar" (lo pide el spec, UX-233) y sacar la manija de las hojas (UX-239).

---

## 4. Propuestas

Cada una dice el problema, por qué importa, hacia dónde va y qué recomiendo. Los conceptos (tres por problema importante) y los bocetos van en su sesión.

### UX-233 · La cuenta de la comida no es protagonista en "Anotar" (y no muestra el ratio)

- **Prioridad**: Seguridad. **Esfuerzo**: M. **Sesión**: 1. **Depende de**: UX-240. Va junto con UX-236.
- **El problema** (`09-inicio-rapida`, `39-inicio-alerta-dosis`, `05-inicio-items`): el total de HC y la dosis que da la cuenta son una línea gris de texto chico debajo de "Rápida": "128 g de HC · la cuenta da **12,83** unidades", del mismo tamaño y color que las notas de ayuda ("1 alfajor = 50 g", "Última: …"). Lo más grande de la hoja son el título y los números que tipea la persona, no el resultado. Con dos o tres alimentos, esa línea queda abajo de todo: mientras se cambia la cantidad del primer alimento, no se ve qué le pasa a la dosis (`05-inicio-items` no la muestra). Además, la línea no dice con qué ratio se hizo la cuenta: el spec pide mostrar "HC total → ÷ ratio → dosis" (§6.6, punto 3, y §1, "el desglose completo"), y en la hoja el ratio no aparece en ningún lado (confirmado en `src/features/meals/components/mealForm/InsulinRows.tsx`: la línea no tiene ratio ni abre su cuenta). Un ratio equivocado (por ejemplo, el 15 que trae una cuenta nueva y nadie cambió, spec §6.8) cambia la dosis y no se ve. La advertencia de dosis alta también es una línea chica debajo del campo.
- **Por qué importa**: es la respuesta principal de la app. "Hacé visualmente distinto lo importante" ([Von Restorff, Laws of UX](https://lawsofux.com/von-restorff-effect/)); visibilidad del estado del sistema ([Nielsen, heurística 1](https://www.nngroup.com/articles/ten-usability-heuristics/)); y la regla de este producto: nada escondido que cambie la dosis.
- **Cómo llegó acá**: decisiones #147 (M17: sale el visor porque la dosis se escribía en el campo) y #161 (M18: el campo queda vacío y la dosis es "solo una referencia"). Cada una tenía sentido; juntas dejaron la dosis sin lugar. El detalle de una comida guardada sí tiene el visor (`27-comida-detalle`): la app muestra mejor la dosis al mirar para atrás que al decidir.
- **Hacia dónde va**: los HC totales y la dosis de la cuenta, con el ratio, **siempre a la vista mientras se carga la comida**, como el resultado de la pantalla, sin escribirse en el campo "Rápida" (el campo sigue vacío: #161 no cambia). La advertencia de dosis alta, pegada a ese resultado, imposible de no ver.
- **Recomendación**: que vuelva el visor oscuro como resultado fijo de "Anotar" (la pieza de UX-240), con el ratio en chico. Las alternativas (otra posición, otro tratamiento) se comparan en la sesión.
- **Cambia**: #147 en parte (vuelve un visor, no la dosis en el campo); spec §6.6 ("La hoja Anotar").
- **Para implementar**: `src/features/meals/components/mealForm/InsulinRows.tsx` (`MealLine`), `MealForm.tsx`, `src/features/meals/breakdown.ts` (`countedDoseLine`). El texto del ratio ya existe para el detalle (`ratioText`); la dosis sigue saliendo de `src/domain/dose/` (regla 2). Mientras no haya sesión, el arreglo mínimo es sumar el ratio a la línea actual.

### UX-234 · En el detalle, el número grande es la dosis calculada, no la que te pusiste

- **Prioridad**: Seguridad. **Esfuerzo**: M. **Sesión**: 2. **Depende de**: UX-240.
- **El problema** (leído en `src/features/meals/components/MealDetail.tsx`; las capturas no lo muestran, ver abajo): desde M18, una comida y su rápida se guardan como dos registros con la misma hora. En la lista del día, la fila de esa comida muestra a la derecha **la rápida que se puso** ("7 unidades", `26-historial-dia`). Al tocarla, el detalle abre con el visor oscuro y adentro, grande, **"Dosis calculada: 6,93 unidades"**; lo que se puso aparece después de los alimentos, en un renglón común, "Rápida · 7 unidades". Para "¿cuánto me apliqué anoche?", la persona ve dos números distintos como "la dosis" en dos pantallas seguidas, y el más grande es el que no se aplicó.
- **Por qué importa**: dos números parecidos en el mismo lugar visual son la clase de confusión que ISMP pide evitar al comunicar dosis ([lista de ISMP](https://home.ecri.org/blogs/ismp-resources/list-of-error-prone-abbreviations)); consistencia interna: "el usuario no debería preguntarse si dos cosas distintas significan lo mismo" ([NN/g, Consistency and Standards](https://www.nngroup.com/articles/consistency-and-standards/)).
- **Hacia dónde va**: en el detalle, el protagonista es lo que se anotó (los HC y la insulina que se puso, igual que la lista); la dosis calculada queda como referencia, más chica, con su ratio.
- **Recomendación**: el visor del detalle con los HC y la rápida aplicada en grande, y "La cuenta daba 6,93 · 1 unidad cada 10 g" en chico; sin rápida anotada, la calculada como única dosis, en el tamaño de referencia.
- **Cambia**: UX-123 y UX-178 (el visor con "Dosis calculada" grande); spec §6.7 ("Detalle").
- **Antes de la sesión**: el script de capturas no tiene ninguna comida con su rápida guardada aparte (las comidas inventadas son todas de antes de M18, con la dosis adentro: `scripts/ux-screens/demoData.ts`). Hay que sumar ese caso (la fila del día y el detalle), que es el de todas las comidas nuevas. `27-comida-detalle` muestra el caso viejo ("Te aplicaste 7").
- **Para implementar**: `MealDetail.tsx` (`CalculatedDose`, la sección "Insulina", `Summary`), `demoData.ts` y un estado nuevo en `capture.ts`.

### UX-235 · Rápida y Lenta se distinguen solo por una palabra y un relleno

- **Prioridad**: Seguridad. **Esfuerzo**: S. **Sesión**: 1.
- **El problema** (`02-inicio-vacio`, `12-insulina-lenta`): los dos renglones de insulina son iguales (mismo campo, mismo tamaño, uno pegado al otro); los separa la palabra y un cuadradito con la jeringa, hueco o lleno. La alerta de dosis alta cubre solo la rápida (spec §8.5), así que una rápida escrita en "Lenta" no avisa, y queda en el historial como lenta (y como "Última" lenta la próxima vez).
- **Por qué importa**: tomar rápida en lugar de lenta es la confusión de insulina más común: el 77,5 % de las consultas de guardia por confusiones en EE. UU. entre 2012 y 2017 ([estudio de vigilancia de CDC y FDA](https://stacks.cdc.gov/view/cdc/121735); [resumen en PSNet](https://psnet.ahrq.gov/issue/outpatient-insulin-related-adverse-events-due-mix-errors-findings-two-national-surveillance)), y la recomendación es hacerlas bien distinguibles. Acá la app no aplica la insulina, pero su registro es lo que la persona consulta para saber si ya se puso la lenta.
- **Hacia dónde va**: que los dos renglones no puedan confundirse de un vistazo, sin depender del color (separación, forma, qué acompaña a cada uno).
- **Recomendación**: la rápida unida al resultado de la cuenta (UX-233) y la lenta aparte, como su propio bloque con su "Última"; se define en la sesión con el resto de la hoja.
- **Cambia**: nada decidido; spec §6.6 ("Insulina").
- **Para implementar**: `InsulinRows.tsx`.

### UX-236 · "Anotar" tiene poco lugar para la tarea principal

- **Prioridad**: Uso diario. **Esfuerzo**: M. **Sesión**: 1. Va junto con UX-233.
- **El problema** (`05-inicio-items`, `08-inicio-advertencias`, `43-inicio-cantidad-larga`):
  - La hoja arranca a 150 px de arriba (`src/components/Sheet.tsx`); arriba queda el velo sobre "Hoy", que no se usa. En Safari quedan unos 500 px para la hoja, y el título "Anotar" con la hora se lleva 100. Con el teclado abierto (no se ve en las capturas) queda mucho menos.
  - Cada alimento ocupa tres o cuatro renglones: el nombre se parte en dos ("Arroz largo / fino") porque el campo se lleva la mitad del ancho, después la marca y los HC; uno en unidades suma el control "Unidades | Gramos" en su propio renglón. Tres alimentos llenan toda la hoja visible.
  - "1 unidades" (`05-inicio-items`): el campo tiene la palabra fija.
  - "Guardar" no está fijo: con alimentos, queda abajo de todo.
- **Por qué importa**: las hojas son para interacciones cortas; para contenido largo conviene la pantalla completa ([NN/g, Bottom Sheets](https://www.nngroup.com/articles/bottom-sheet/)). Esta es la tarea más larga y más frecuente de la app. Con una mano y apurado, cada desplazamiento es un lugar donde perder de vista el resultado.
- **Hacia dónde va**: la tarea principal con toda la pantalla; un renglón por alimento (nombre, cantidad, HC) con el cambio de unidad pegado al número; el resultado (UX-233) y "Guardar" siempre a la vista.
- **Recomendación**: "Anotar" a toda la altura, con el resultado y "Guardar" fijos abajo, y los alimentos compactos. En la sesión se comparan la hoja alta, la pantalla propia y una tercera forma.
- **Cambia**: UX-125 / #161 en la forma (la hoja), no en lo que se anota; spec §6.6.
- **Para implementar**: `Sheet.tsx` (`sheetPanel`), `MealSheet.tsx`, `MealItemCard.tsx`, `MealForm.tsx`. El texto de la unidad dentro del campo tiene que concordar con el número ("unidad"/"unidades"), como ya hace `unitsWord` en `src/domain/dose/`.

### UX-237 · La glucosa desapareció de la carga sin que se decidiera

- **Prioridad**: Uso diario. **Esfuerzo**: S. **Sesión**: 1.
- **El problema**: en "Anotar" no hay glucosa (la hoja no la lee: `MealSheet` no usa `useLatestGlucose`), y el velo tapa el encabezado de Hoy. Para ver cómo viene, hay que cerrar la hoja. La pantalla Comida tenía un renglón con la lectura (#131, #144: "la glucosa de Comida solo se lee"), y el spec todavía lo promete (§2.1, punto 9: "Glucosa del sensor en Hoy y en Comida"; §6.9: "en Comida va un renglón corto"). Se perdió al pasar de Comida a la hoja (M17 y M18) y no hay decisión que lo registre.
- **Por qué importa**: la persona decide cuánto se aplica (spec §6.6, punto 4) y suele mirar la glucosa para eso; la app no la usa en la cuenta (regla 7), pero esconderla obliga a salir y volver. Además, el spec dice algo que la app no hace.
- **Hacia dónde va**: decidir si vuelve. **Recomiendo que vuelva** como un dato neutro y chico arriba de la hoja, sin el color del nivel y sin link (como #144), lejos del resultado de la dosis (regla de UX-80). Si el usuario prefiere que no, se corrige el spec.
- **Cambia**: nada si vuelve (cumple #131 y #144); si no vuelve, spec §2.1 y §6.9.
- **Para implementar**: `MealSheet.tsx` con `useLatestGlucose` de `src/lib/glucose.ts`, sin `glucose-level-*`.

### UX-238 · Hoy sin sensor es una pantalla vacía

- **Prioridad**: Uso diario. **Esfuerzo**: M. **Sesión**: 4.
- **El problema** (`52-glucosa-sin-lecturas`, `10-hoy-comida-guardada`): sin sensor conectado, Hoy es un panel blanco con "Todavía no conectaste tu sensor." y un botón. Después de guardar una comida, la pantalla de inicio no muestra nada de lo que se anotó hoy: ni la comida, ni los HC, ni la insulina. Lo mismo, en parte, mientras se cambia el sensor y no hay lecturas. Para ver el día hay que ir a Historial y abrir el día de hoy.
- **Por qué importa**: la app quiere ser "todo en uno" (plan, "Hacia dónde va") y Hoy es su pantalla de entrada. La pantalla depende de un dato externo para tener contenido: hoy pasa al cambiar el sensor o cuando no manda lecturas, y cuando se abra el registro (#122) no todas las personas van a tener uno conectado.
- **Hacia dónde va**: que Hoy tenga algo propio que mostrar sin sensor: lo anotado hoy. Con sensor, Hoy sigue como está (el gráfico ya marca las comidas).
- **Recomendación**: sin sensor (y sin lecturas), el panel muestra lo anotado hoy con las filas de la pantalla del día, y la invitación a conectar el sensor queda chica, abajo. Con sensor, sin cambios.
- **Cambia**: #139 en parte (sacó "Comidas de hoy" de Hoy, pensando en el gráfico); UX-84; spec §6.11.
- **Para implementar**: `GlucoseChartPage.tsx` (estado sin glucosa configurada), reusar `MealListItem` de la pantalla del día.

### UX-239 · La manija de las hojas no se arrastra

- **Prioridad**: Uso diario. **Esfuerzo**: S. **Sesión**: 3 (o ya, ver §3).
- **El problema** (todas las hojas: `02-inicio-vacio`, `45-detalle-editar`, `38-configuracion-cambiar-ratio`, `66-configuracion-insulinas-lista`): arriba de cada hoja hay una manija, la rayita gris que en el iPhone quiere decir "arrastrá para cerrar". No se arrastra: el código lo dice ("only drawn: it does not drag", `src/components/Sheet.tsx`). Quien la usa como en cualquier otra app, no consigue nada.
- **Por qué importa**: la persona espera que la app funcione como las demás ([Jakob's Law, Laws of UX](https://lawsofux.com/jakobs-law/)); NN/g describe la manija justamente como la forma de cerrar deslizando ([Bottom Sheets](https://www.nngroup.com/articles/bottom-sheet/)). Un elemento que promete una acción que no hace es peor que no tenerlo.
- **Recomendación**: sacarla ya de todas las hojas (la ✕ y el toque afuera siguen cerrando). Si en la sesión 1 "Anotar" sigue siendo una hoja y conviene arrastrarla, se suma el gesto ahí, con la manija.
- **Cambia**: nada decidido.
- **Para implementar**: `SheetHandle` en `Sheet.tsx` y `FoodSearchSheet.tsx`.

### UX-240 · Tres lenguajes visuales para el número que importa

- **Prioridad**: Identidad. **Esfuerzo**: M. **Sesión**: 1 (se define ahí para toda la app; se aplica en las sesiones 2 a 4).
- **El problema**: cada pantalla muestra su dato principal de una forma distinta, y por eso parecen apps distintas, lo que el usuario pidió evitar ("No quiero que una hoja parezca una aplicación y otra hoja parezca otra cosa"):
  - Hoy: el número enorme sobre la franja de color (`46-glucosa`), un "instrumento".
  - El detalle: el visor azul oscuro con los números crema (`27-comida-detalle`), otro instrumento, distinto.
  - "Anotar": la dosis en una línea gris (`09-inicio-rapida`), un formulario.
  - Las listas (Historial, Alimentos, Configuración): el número a la derecha, a veces con la unidad abajo ("7 / unidades", `26-historial-dia`), a veces al lado ("58,0 g / cada 100 g", `14-alimentos`), a veces en gris ("más de 15 unidades", `32-configuracion`), como Ajustes del iPhone.
  - La misma dosis de insulina se escribe de cuatro maneras: "**7** unidades" grande (visor), "Humalog · 2 unidades" (detalle de una insulina, `28-insulina-detalle`), "2" con "unidades" abajo (día), "18 unidades" en una línea gris ("Última", `12-insulina-lenta`).
  - En oscuro, el visor casi no se separa de una tarjeta (1,08 a 1): lo distingue solo su borde (`rev18-oscuro/27-comida-detalle`).
- **Por qué importa**: consistencia interna ([NN/g](https://www.nngroup.com/articles/consistency-and-standards/)); una sola pieza reconocible para "el número que importa" es también lo que le da identidad propia a la app (hoy la tiene solo Hoy).
- **Hacia dónde va**: una familia para los números importantes, con dos niveles (el protagonista de cada pantalla y el número de un renglón), la misma regla para la unidad (al lado, en palabras, concordando) y un fondo que la distinga en claro y en oscuro. La glucosa conserva su franja de color en Hoy; la dosis tiene su visor; los renglones, su número a la derecha.
- **Recomendación**: el visor oscuro como la firma de la app para la dosis (en "Anotar" y en el detalle), con un oscuro propio en modo oscuro que se distinga de las tarjetas; un solo formato de número con unidad para todos los renglones.
- **Cambia**: revisión 5 (UX-126 a UX-135) solo en cómo se usan la letra y el visor, no la paleta; spec §6.6, §6.7.
- **Para implementar**: una pieza compartida en `src/components/` (el visor y el número con unidad) y sus clases en `styles.ts`; tokens `display`/`on-display` de `src/index.css` (el valor oscuro de `display`). Los textos de número y unidad siguen saliendo de `src/domain/dose/` (`formatDose`, `unitsWord`).

### UX-241 · Salir sin guardar y confirmar: tres formas de cada cosa

- **Prioridad**: Pulido. **Esfuerzo**: S a M. **Sesión**: 3.
- **El problema**:
  - Salir sin guardar: ✕ arriba a la derecha (`02-inicio-vacio`, hojas de Configuración); "Cancelar" de texto arriba a la izquierda (`45-detalle-editar`); "Cancelar" como botón grande abajo (`22-alimento-editar-full`, `23-alimento-agregar-a-mano-full`).
  - Confirmar algo que no se deshace: un recuadro rojo que reemplaza los botones en la página (`31-comida-borrar`, `21-alimento-archivar`), y una hoja de acciones desde abajo ("Descartar cambios", M24).
- **Por qué importa**: la misma acción con tres caras obliga a reaprender ([NN/g, Consistency and Standards](https://www.nngroup.com/articles/consistency-and-standards/)).
- **Recomendación**: una sola forma de salir de un formulario (la misma en hojas y en páginas) y una regla para confirmar: **lo que borra** (borrar, archivar, desconectar, descartar), con la hoja de acciones; **lo que hay que revisar** (cambiar el ratio, un rinde raro, las calorías de la etiqueta), con el recuadro al lado del dato, como hoy, porque muestra el número en su contexto.
- **Cambia**: UX-70 y #67 (los recuadros de borrar y archivar); spec §6.5 y §6.7.
- **Para implementar**: `DeleteEntrySection.tsx`, `ArchiveFoodSection.tsx`, `DiscardChangesSheet.tsx` (como base), `FoodForm.tsx`, `EditEntryForm.tsx`, la pregunta de "Desconectar" en `SensorPage.tsx`.

### UX-242 · Títulos de sección y botones de texto con estilos distintos para lo mismo

- **Prioridad**: Pulido. **Esfuerzo**: S. **Sesión**: 3.
- **El problema**:
  - "Comida" e "Insulina" son títulos chicos en mayúsculas en "Anotar" (`02-inicio-vacio`) y títulos grandes en el detalle (`27-comida-detalle`, `28-insulina-detalle`): la misma sección, dos jerarquías.
  - Botones de texto: "Editar" sin subrayado; "Archivar alimento", "Borrar", "Cargar cuánto rinde" y "Deshacer", subrayados (`17-alimento-tabla`, `04-inicio-falta-rinde`, `41-inicio-deshacer`). El subrayado en rojo se ve como un link de una página web.
  - Agregar: "+ Agregar alimento" con borde punteado, el único de la app (`09-inicio-rapida`); "Con foto" con borde y "A mano" relleno, uno al lado del otro (`14-alimentos`), y en el buscador los dos con borde (`04-inicio-falta-rinde`).
- **Recomendación**: un estilo por nivel de título y por función de botón, definido en `styles.ts` y aplicado en todas las pantallas.
- **Cambia**: nada decidido.
- **Para implementar**: `src/components/styles.ts` (`button.text`, `button.dangerText`, `groupTitle`, `cardTitle`) y sus usos.

### UX-243 · El mismo dato, escrito distinto según la pantalla

- **Prioridad**: Uso diario. **Esfuerzo**: S. **Sesiones**: 2 (los días) y 3 (lo demás).
- **El problema**:
  - **El día**: la lista y la pantalla del día dicen "Sábado 19/12" (`25-historial`, `26-historial-dia`); el detalle dice "Ayer, 10:30" como título y "‹ Sábado 19/12" para volver, **en la misma pantalla** (`28-insulina-detalle`). Para buscar "lo de ayer a la noche", la persona tiene que traducir "ayer" a un día de la semana, porque la lista nunca dice "Ayer".
  - **La insulina**: "Rápida" y "Lenta" en "Anotar"; "Humalog" en el día y en el detalle, sin el tipo (#193 y #199 lo decidieron así a propósito).
  - **Agregar un alimento**: "Con foto" y "A mano" (Alimentos), "Foto de la etiqueta" y "Cargar a mano" bajo "Alimento nuevo" (buscador, `04-inicio-falta-rinde`), "Agregar con una foto" y "Agregar alimento" (títulos, `24-alimento-foto`, `23-alimento-agregar-a-mano`).
- **Por qué importa**: reconocer en vez de recordar ([Nielsen, heurística 6](https://www.nngroup.com/articles/ten-usability-heuristics/)) y consistencia (heurística 4).
- **Recomendación**: los días, "Hoy" y "Ayer" también en la lista y en la pantalla del día, con la fecha al lado ("Ayer · 19/12"), igual que el título del detalle; la insulina, el tipo siempre y la marca al lado cuando hay ("Rápida · Humalog"), así no se pierde la distinción de UX-235; agregar un alimento, un solo par de nombres en los tres lugares.
- **Cambia**: M23 y M25 (la lista "sin Hoy ni Ayer", UX-189 y UX-190) y #193 en parte (la marca deja de reemplazar al tipo y va a su lado); spec §6.5, §6.6 y §6.7.
- **Para implementar**: `src/features/meals/eatenAt.ts` (los nombres de los días), `history.ts`, `MealDetail.tsx`, `FoodSearchSheet.tsx`, `FoodsPage.tsx`, `NewLabelFoodPage.tsx`, `NewFoodPage.tsx`.

---

## 5. Descartado

- **Cambiar la navegación** (las tres pestañas, "Anotar" como botón único, Configuración desde el engranaje): funciona, es la de cualquier app del iPhone y no vi ninguna tarea que se trabe por ella.
- **Cambiar la paleta o la letra**: la revisión 5 cumplió; en claro y en oscuro la app se ve sobria y no "de juguete". Lo que falla es cómo se usan los números (UX-240), no los colores.
- **Rehacer Hoy con sensor**: el número, la franja de color y el gráfico son lo mejor de la app. Solo cambia el caso sin sensor (UX-238).
- **Rehacer Configuración**: la lista del iPhone se lee bien y la confirmación del ratio es ejemplar. Recibe lo de la sesión 3, nada más.
- **Sumar contenido a la lista de días del Historial** (cantidades, HC del día): el usuario lo rechazó dos veces como ruido (revisión 7, M23), y la pantalla del día responde con un toque. Solo cambia el nombre del día (UX-243).
- **Escribir la dosis calculada en el campo "Rápida"**: el usuario lo sacó a propósito (#161; la app no precarga ni decide). UX-233 la muestra sin escribirla.
- **La pantalla Ejercicio**: es larga, pero se usa una vez y explica una configuración de otra app paso a paso. Está bien así.
- **El aviso "Guardado" sin detalle** (`10-hoy-comida-guardada`): fue una decisión reciente (#214) y las marcas del gráfico muestran lo guardado. El spec §6.6 ("Al guardar") todavía describe el aviso con el detalle: se corrige el texto del spec, no la app.

## 6. Ideas de producto

- **La última rápida, como la última lenta.** En "Anotar", la lenta dice cuándo fue la última y cuánto; la rápida, no. Resolvería el "¿ya me puse?" antes de aplicarse otra vez, sin abrir el gráfico ni el historial.
- **El ratio en el primer uso.** Una cuenta nueva arranca con ratio 15 y la app pide completar la alerta de dosis, pero no el ratio (spec §6.8). Con UX-233 el ratio se ve en la cuenta; pedirlo al empezar, como la alerta, evitaría dosis calculadas con un ratio que no es el de la persona.

## 7. A probar en el iPhone

- **"Anotar" con el teclado abierto**, en la app instalada: cuánto queda visible de la hoja, si se ven a la vez el alimento que se está cargando y la línea de la cuenta. Si con el teclado no se ve la cuenta, UX-233 y UX-236 suben a lo primero de la sesión 1.
- **Deslizar la hoja hacia abajo**: si el usuario lo intenta sin pensar, se confirma UX-239.
- **La franja de Hoy al sol**: el miel (fuera del rango) y el verde agua (en el rango) con el número negro; en las capturas se distinguen bien, al sol puede no ser así.
- **Letra agrandada en "Anotar"**: con el texto grande del iPhone, cuántos renglones ocupa cada alimento.

**Lo que no se pudo ver desde acá**: la confirmación de la foto de la etiqueta y sus errores (el script de capturas no los tiene), la pantalla "Sensor de glucosa" y la hoja para conectarlo (tampoco), la ventana del aviso de uso, "Anotar" con un sensor conectado, una comida guardada con su rápida aparte (UX-234, leído en el código), el teclado de iOS, la app instalada (sin las barras de Safari) y el notch. Los estados con la alerta de dosis sin configurar no se sacaron (`--sin-alerta`).

## 8. Fuentes consultadas

- Nielsen Norman Group, [10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/).
- Nielsen Norman Group, [Consistency and Standards](https://www.nngroup.com/articles/consistency-and-standards/).
- Nielsen Norman Group, [Bottom Sheets: Definition and UX Guidelines](https://www.nngroup.com/articles/bottom-sheet/).
- Laws of UX, [Von Restorff Effect](https://lawsofux.com/von-restorff-effect/) y [Jakob's Law](https://lawsofux.com/jakobs-law/).
- ISMP, [List of Error-Prone Abbreviations, Symbols, and Dose Designations](https://home.ecri.org/blogs/ismp-resources/list-of-error-prone-abbreviations).
- CDC y FDA, [Outpatient insulin-related adverse events due to mix-up errors](https://stacks.cdc.gov/view/cdc/121735), y su [resumen en PSNet (AHRQ)](https://psnet.ahrq.gov/issue/outpatient-insulin-related-adverse-events-due-mix-errors-findings-two-national-surveillance).
- W3C, [WCAG 2.2](https://www.w3.org/TR/WCAG22/) (1.4.3 y 1.4.11, para el contraste del visor en oscuro).
- Apple, [Human Interface Guidelines: Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets) (la página no se pudo leer desde acá; se cita como referencia general).

## 9. Decisiones del usuario

| Propuesta | ¿Se hace? | Sesión | Nota |
|---|---|---|---|
| Orden de las sesiones (§3) | Se arranca por la sesión 1 | 1 | «Sí, por Anotar» (2026-12-20). Las demás sesiones, después. |
| Arreglos ya: ratio en la línea y sacar la manija | | | |
| UX-233 · La cuenta, protagonista de "Anotar" | Sí | 1 | Idea A de [revision-19.md](revision-19.md), la cuenta fija arriba (2026-12-20). |
| UX-234 · En el detalle, primero lo que te pusiste | Sí | 2 | Idea A de [revision-20.md](revision-20.md), el visor de "Anotar" (2026-12-20). |
| UX-235 · Rápida y Lenta, bien distintas | Sí | 1 | Idea B de [revision-19.md](revision-19.md), dos bloques con su lapicera (2026-12-20). |
| UX-236 · "Anotar" con lugar para trabajar | Sí | 1 | Idea A de [revision-19.md](revision-19.md), junto con UX-233 (2026-12-20). |
| UX-237 · La glucosa vuelve a la carga (o se corrige el spec) | Sí, vuelve | 1 | Como dice [revision-19.md](revision-19.md) (2026-12-20). |
| UX-238 · Hoy sin sensor muestra lo de hoy | Sí | 4 | Idea A de [revision-22.md](revision-22.md), la lista del día (2026-12-22). |
| UX-239 · La manija de las hojas | Sí | 3 | Sin la rayita, el mismo encabezado en todas las hojas y deslizar para cerrar, como dice [revision-21.md](revision-21.md) (2026-12-21). |
| UX-240 · Un solo lenguaje para el número que importa | Sí | 1 | Idea A de [revision-19.md](revision-19.md), el visor como firma (2026-12-20); se aplica en las sesiones 2 y 3. |
| UX-241 · Una forma de salir y una de confirmar | Sí | 3 | Como dice [revision-21.md](revision-21.md) (2026-12-21). |
| UX-242 · Títulos y botones de texto parejos | Sí | 3 | Como dice [revision-21.md](revision-21.md) (2026-12-21). |
| UX-243 · El mismo dato, escrito igual | Los días, sí | 2 | "Hoy" y "Ayer" en todo el historial, como dice [revision-20.md](revision-20.md) (2026-12-20). Lo demás (la insulina y crear un alimento), sí, en la sesión 3, como dice [revision-21.md](revision-21.md) (2026-12-21). |
