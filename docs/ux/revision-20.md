# Revisión 20: historial y detalle (M14, sesión 2)

Pedido del usuario (2026-12-20), tal cual: «Sesión 2 de diseño de M14». Es la sesión 2 del orden que dejó el diagnóstico ([revision-18.md](revision-18.md) §3): **historial y detalle**, sobre lo que dejó la sesión 1 ([revision-19.md](revision-19.md): el visor como pieza de toda la app, UX-240).

Esta sesión diseña **UX-234** (en el detalle, el número grande es la dosis calculada y no la que la persona se puso) y **los días de UX-243** (el mismo día escrito distinto según la pantalla). Al recorrer las pantallas aparecieron dos cosas chicas que van con lo mismo: **UX-247** (el detalle con las piezas de "Anotar") y **UX-248** (la unidad al lado del número en la lista del día, que es UX-240 aplicada a esa pantalla).

Capturas: `scripts/ux-screens/out/rev20-claro/` y `scripts/ux-screens/out/rev20-oscuro/` (WebKit, iPhone 15, 393 × 659, con las barras de Safari; datos inventados). Se citan por su número, por ejemplo `80-comida-detalle-rapida`. Los tres estados nuevos (`79-historial-dia-rapida`, `80-comida-detalle-rapida`, `81-comida-detalle-sin-rapida`) muestran comidas guardadas como desde M18: la comida sin la dosis adentro y su rápida aparte, a la misma hora. Lo que las capturas no muestran se leyó en `src/`. En las capturas de página completa la barra de pestañas tapa una parte del contenido: es un defecto del script, no de la app.

Bocetos: en `docs/ux/bocetos/`, un teléfono por archivo, de 390 × 844 (la app instalada, sin las barras de Safari), con los colores de `src/index.css`. `rev20-detalle-a-casos` es una lámina con el visor en cada caso. Se citan por su nombre.

---

## 1. Resumen

**El problema de producto.** El historial existe para responder dos preguntas: *¿cuánto me puse?* (antes de ponerse otra vez, o para contárselo al médico) y *¿por qué me subió o me bajó?* (qué comí, cuánto me puse, qué decía la cuenta y cómo siguió la glucosa). Hoy la primera tiene **dos respuestas en dos pantallas seguidas**. En la lista del día, la cena de ayer dice **8 unidades** (`79-historial-dia-rapida`). Al tocarla, el detalle abre con el visor oscuro y, adentro, grande, **"Dosis calculada: 8,08 unidades"**; lo que se puso está más abajo, después de los alimentos (`80-comida-detalle-rapida`). Si no se anotó la rápida, el único número de dosis de la pantalla es el de la cuenta, y nada dice que falta (`81-comida-detalle-sin-rapida`). Es el caso de **todas las comidas guardadas desde M18**. Y para llegar hasta ahí, la persona busca "ayer" en una lista que dice "Sábado", entra a "Sábado 19/12" y el detalle le dice "Ayer, 21:00", con "‹ Sábado 19/12" arriba, en la misma pantalla.

**Lo que más cambiaría la experiencia** (una línea cada una):

1. **UX-234 · En el detalle, primero lo que te pusiste.** El visor del detalle pasa a ser la misma pieza que en "Anotar": los hidratos a la izquierda y, a la derecha y en grande, la rápida que te pusiste, el mismo número que en la lista. Lo que daba la cuenta y el ratio, abajo y en chico. Sin rápida anotada, lo dice. *"¿Cuánto me puse?" tiene una sola respuesta, a la vista, igual en la lista y en el detalle.*
2. **UX-243 · "Hoy" y "Ayer" en todo el historial.** La lista, el día y el detalle nombran el día de la misma forma, con la fecha siempre a la vista. *Lo de anoche se encuentra con la palabra con que se piensa.*
3. **UX-247 · El detalle con las piezas de "Anotar".** Los alimentos y la insulina se ven como en la hoja donde se anotaron (la misma que se abre con "Editar"), con "Rápida" o "Lenta" siempre escrito. *Una comida se ve igual al anotarla, al mirarla y al editarla.*
4. **UX-248 · La unidad al lado del número en la lista del día.** "8 unidades" en una línea, como en el resto de la app.

Por prioridad: **Seguridad** 1 (UX-234), **Uso diario** 1 (UX-243), **Identidad** 2 (UX-247, UX-248).

**Lo que no haría** (§4): sumar totales a la lista o al día, mostrar la diferencia entre lo que te pusiste y la cuenta, ni volver a poner flechas en el detalle.

**Dos cambios respecto del diagnóstico y de decisiones anteriores**:
- Con una comida sin rápida, el diagnóstico proponía la cuenta como única dosis, en chico. Al dibujarlo, se seguía leyendo como lo que se puso. Recomiendo que el visor diga "No anotada" en el lugar de la rápida y que la cuenta quede abajo, en el mismo lugar que en todas las comidas (UX-234).
- UX-243 vuelve a poner "Hoy" y "Ayer", que el usuario sacó en la revisión 7 porque "no seguían el formato de los demás" (#186). Esa lista tenía otra forma; en la de hoy, "Ayer · 19/12" sigue exactamente el formato de "Viernes · 18/12" (§3, UX-243).

**Las tareas, como se viven hoy**:
- *Encontrar qué comiste ayer a la noche y cuánto te aplicaste*: Historial → hay que saber que ayer fue sábado → "Sábado 19/12" → la fila de las 21:00 dice "8 unidades" (bien) → al tocarla, el número grande es 8,08, y el 8 queda abajo de los alimentos. Es la tarea donde está el riesgo de esta sesión.
- *Corregir una cantidad mal tipeada*: detalle → "Editar" → la hoja abre encima, con el visor de "Anotar" (`45-detalle-editar`). Funciona; lo único es que la hoja y el detalle de abajo muestran los mismos alimentos con formas distintas (UX-247).

---

## 2. Sistema visual

Lo que define esta sesión vale para toda la app. No hay piezas nuevas: el detalle pasa a usar las que ya tienen "Anotar" y "Editar".

| Parte | Hoy | Qué cambia | Dónde más cambia |
|---|---|---|---|
| **El visor** | En "Anotar" y "Editar", la pieza compartida: los hidratos a la izquierda, "La cuenta da" grande a la derecha y el ratio abajo (`74`). En el detalle, otro resumen oscuro, con su propia forma: los hidratos arriba, la dosis dentro de una frase y el ratio en letra de nota (`80`). | **La misma pieza en las tres pantallas, con los mismos lugares.** A la derecha, la dosis que importa en esa pantalla: al anotar, la cuenta ("La cuenta da"); al mirar para atrás, la rápida que te pusiste ("Rápida"). Abajo, cómo se calculó: el ratio en "Anotar"; lo que daba la cuenta y el ratio en el detalle. **El visor es de las comidas**: una insulina sola no lo lleva. | Solo el detalle. |
| **Número con su unidad en un renglón** | En la lista del día, "18" con "unidades" debajo (`79`). En el detalle, "Humalog · 2 unidades", todo en negrita (`28`). | El número en seminegrita y la unidad al lado, más chica y en gris, como definió UX-240. | Alimentos y Configuración, en la sesión 3. |
| **Los días** | "Sábado" y "19/12" en la lista y en el día; "Ayer, 21:00" en el detalle, con "‹ Sábado 19/12" para volver. "Anotar" y el aviso de borrar ya dicen "ayer". | "Hoy", "Ayer" o el día de la semana, siempre con la fecha a la vista en la lista y en el día. | Nada más: el resto de la app ya los usa. |
| **Un alimento en una lista** | En "Anotar", el nombre y la marca en un renglón y los hidratos en el color del texto, chicos. En el detalle, la marca en su propio renglón y los hidratos en negrita, más grandes. | Iguales en las dos (UX-247). | — |
| **Una insulina** | En "Anotar", su tarjeta: la marca hueca o llena, "Rápida" o "Lenta" y la lapicera debajo. En el detalle, la lapicera en lugar del tipo. | La tarjeta de "Anotar", sin el campo (UX-247). | La lista del día y los demás nombres de la insulina, en la sesión 3 (resto de UX-243). |
| **Títulos de sección** | "COMIDA" chico y en mayúsculas en "Anotar"; "Comida" grande en el detalle. | Los bocetos usan los de "Anotar"; se decide en la sesión 3 (UX-242). | Todas las pantallas. |
| Color, letra, espaciado, íconos, movimiento, modo oscuro | Bien. El visor ya tiene su azul en modo oscuro (tanda 1). | Nada. | — |

---

## 3. Propuestas

### UX-234 · En el detalle, primero lo que te pusiste

- **Prioridad**: Seguridad. **Esfuerzo**: M. **Depende de**: UX-240 (la pieza del visor, ya hecha en la tanda 1). Va bien junto con UX-247, que toca el mismo archivo.

**El problema** (`79`, `80`, `81` y `27`, en claro y en oscuro):

- La fila de la cena de ayer dice "8 / unidades" a la derecha: la rápida que se puso (`79-historial-dia-rapida`). Al tocarla, el detalle abre con el visor y, adentro, "81 g de HC" y "Dosis calculada: **8,08** unidades", con el número grande (`80-comida-detalle-rapida`). Lo que se puso aparece en "Insulina", después de los alimentos: en la captura, por debajo del borde de la pantalla; con tres o cuatro alimentos, también en la app instalada. Quien vino a confirmar "8" lee "8,08", y en una comida donde se puso otra cosa que la cuenta (una corrección, un ajuste por ejercicio), lee como "la dosis" un número que no se aplicó.
- **Sin rápida anotada** (`81-comida-detalle-sin-rapida`): el único número de dosis es el de la cuenta, "4,55", grande. Nada dice que la rápida no se anotó: quien se olvidó de anotarla puede leer 4,55 como lo que se puso.
- **Las comidas de antes de M18** se ven al revés (`27-comida-detalle`): "Te aplicaste **7** unidades" grande y "Calculada: 9,93" en chico. La misma pantalla tiene dos jerarquías según la fecha de la comida.
- **El resumen oscuro del detalle no es la pieza de "Anotar"** (`80` contra `74-anotar-visor-foco-rapida`): otra disposición, otros rótulos. Al tocar "Editar", la hoja abre encima con el otro visor (`45-detalle-editar`).

**Por qué importa**: la regla del producto: la dosis se lee sin error. Que el número más grande de la pantalla sea uno que no se aplicó va contra eso. La lista y el detalle tienen que decir lo mismo con el mismo número: "el usuario no debería preguntarse si dos cosas distintas significan lo mismo" ([NN/g, Consistency and Standards](https://www.nngroup.com/articles/consistency-and-standards/)); y lo más importante tiene que ser lo más visible ([Von Restorff, Laws of UX](https://lawsofux.com/von-restorff-effect/)). Es como lo resuelven las bombas de insulina: en el historial de la Omnipod 5, cada bolo dice lo que se administró y, si se usó la calculadora, la cuenta se mira aparte ([guía técnica](https://www.omnipod.com/sites/default/files/omnipod-5_technical-user-guide_CA-EN.pdf)).

**Los conceptos**

| | Concepto | Boceto | Gana | Arriesga |
|---|---|---|---|---|
| **A** | **El visor de "Anotar", con lo que te pusiste** (seguro) | `rev20-detalle-a-visor`, `rev20-detalle-a-oscuro`, `rev20-detalle-a-casos` | La misma pieza que en "Anotar" y "Editar", con los mismos lugares: los hidratos a la izquierda, la dosis que importa a la derecha, la explicación abajo. Repite la fila del día (los hidratos y la rápida, de los mismos lados): al tocarla, el número se reconoce. La cuenta y el ratio siguen a la vista para "¿por qué me subió?". | El lugar grande del visor dice "La cuenta da" en "Anotar" y "Rápida" en el detalle: lo que los distingue es el rótulo. Se justifica: en cada pantalla es la dosis que la persona mira (antes de comer, la cuenta; después, lo que se puso). |
| **B** | **Un solo número, la insulina** (audaz) | `rev20-detalle-b-un-numero` | El número más grande de la pantalla es la respuesta a "¿cuánto me puse?", sin nada al lado que compita. | Los hidratos pasan a una nota, cuando son la otra mitad de la fila del día y del visor de "Anotar". El visor del detalle deja de parecerse al de "Anotar": la pieza compartida se rompe. Y sin rápida anotada el número grande tendría que ser otro, así que el visor cambia de forma según el caso. |
| **C** | **Sin caja, como un recibo** (rompe la forma) | `rev20-detalle-c-sin-caja` | El visor oscuro queda solo donde la app está calculando ("Anotar" y "Editar"): una regla muy clara, "oscuro es la cuenta en vivo". El detalle queda más liviano: números grandes sobre el fondo, con una raya gruesa debajo, como el total de un ticket. | Cambia lo que el usuario eligió hoy en la sesión 1 para el detalle (UX-240, "el visor como firma"). El detalle y la hoja "Editar", que se abre encima, se ven distintos. Sin fondo propio, el número grande compite con el título de la pantalla, que hay que achicar (se ve en el boceto). |

**Recomendación: A.** Es la única que deja la misma respuesta en el mismo lugar en la lista, en el detalle y en "Anotar", y no cambia nada de lo que se eligió en la sesión 1. B gana la pregunta del día pero pierde los hidratos y la pieza compartida. C tiene una regla linda, pero separa el detalle de "Editar" y deja dos títulos compitiendo.

**Cómo es A, caso por caso** (`rev20-detalle-a-casos`):

- **Comida con su rápida**: a la izquierda, "Hidratos" y "81 g"; a la derecha, "Rápida" y "**8** unidades", grande. Abajo, dos renglones chicos: "La cuenta daba 8,08 unidades" y "Ratio: 1 unidad cada 10 g de HC". Sin la ⌄: la cuenta ya está escrita, y el usuario sacó las flechas del detalle porque se leían como "lleva a otro lado" (UX-188).
- **Sin rápida anotada**: a la derecha, "Rápida" y "No anotada", en gris y del tamaño del texto común. Abajo, lo mismo de siempre. La falta se dice; la cuenta queda en su lugar de nota.
- **Una comida de antes de M18**, con su dosis adentro: igual que una nueva ("Rápida", "**7** unidades"; abajo, "La cuenta daba 9,93 unidades"). Sale "Te aplicaste".
- **Sin conteo**: a la izquierda, "Hidratos" y "Sin conteo"; a la derecha, la rápida o "No anotada". Sin renglón de abajo, porque no hubo cuenta (sale "No se calculó la dosis.", que repetía "Sin conteo").
- **La rápida del visor no se repite en "Insulina".** Esa sección muestra lo que no está en el visor (la lenta de la misma hora, `rev20-detalle-a-oscuro`) y, si no queda nada, no aparece. Es la misma regla que la lista del día: la comida y su rápida en una fila; la lenta, en la suya.
- **Una insulina sola** no tiene visor (el visor es de las comidas): se ve como su tarjeta de "Anotar" (UX-247).
- **Una carga vieja con dos rápidas a la misma hora** (desde M18 no se puede crear): el visor no muestra rápida (tampoco "No anotada", porque sí hubo) y las dos van en "Insulina".
- **Con letra grande**, la rápida baja debajo de los hidratos, alineada a la derecha, como en "Anotar".
- **En modo oscuro**, el azul del visor de la tanda 1.
- **VoiceOver** lee el visor de una vez: "Hidratos 81 g. Rápida, 8 unidades. La cuenta daba 8,08 unidades. Ratio: 1 unidad cada 10 g de HC." Sin rápida: "Rápida, no anotada."

**Cambia**: UX-123 y UX-178 (el visor del detalle con "Dosis calculada" grande), UX-66 ("Te aplicaste" con el número en 36 px) y lo que muestra el detalle sin conteo ("No se calculó la dosis."). Spec §6.7: "Detalle" y "Detalle de comida sin conteo".

**Para implementar**:
- `src/components/DoseDisplay.tsx`: que el rótulo de la derecha se pueda elegir ("La cuenta da" en "Anotar" y "Editar"; "Rápida" en el detalle); que la izquierda acepte un texto ("Sin conteo", en el tamaño de los hidratos) en lugar de un número; que la derecha acepte "No anotada" (en `text-base font-normal text-on-display-soft`, no en `figure.hero`) o no estar; y que el renglón de abajo pueda faltar. El destello sigue igual (solo cuando cambia la dosis: en el detalle no destella). El texto para VoiceOver, con el rótulo que corresponda. `warning` en `null` en el detalle (el spec ya dice que el detalle no muestra advertencias).
- `src/features/meals/components/MealDetail.tsx`: salen `Summary`, `SummaryNote`, `CalculatedDose` y `DoseFigure`; la comida contada y la sin conteo usan `DoseDisplay`. Qué rápida va en el visor sale de la misma regla que `dayRows` en `src/features/meals/history.ts` (una sola comida y una sola rápida a esa hora, y la comida sin dosis propia; si la comida tiene dosis propia, de antes de M18, esa es la del visor y la rápida aparte, si hubiera, va en "Insulina"). Conviene sacar esa regla a una función compartida y testeada en `history.ts`, para que la lista y el detalle nunca muestren cosas distintas. "Insulina" lista solo las insulinas que no están en el visor, y no aparece si no queda ninguna.
- El renglón de abajo: dos párrafos en `text-sm text-on-display-soft tabular-nums`: "La cuenta daba {dosis} {unidad}" con `formatDoseCompact` y `unitsWord`, y `ratioText(ratio)`. Sin `CalculationButton`. Los números salen de `src/domain/dose/` (`formatCarbsWhole`, `formatDoseCompact`, `unitsWord`; regla 2): no hay cuentas nuevas ni cambia `CALC_VERSION`. `savedDoseNoteLines` de `breakdown.ts` queda sin uso.
- `history.ts`, `mealRowLabel`: una comida de antes de M18 dice "Te aplicaste 5,5 unidades" para VoiceOver; que diga "Insulina rápida, 5,5 unidades", como las nuevas (una sola forma de decirlo).
- `src/features/meals/pages/MealDetailPage.tsx`: las formas grises de la carga, con el alto del visor nuevo.
- Spec §6.7 y una fila en `docs/decisiones.md`.
- Para verificar: `27`, `29`, `57`, `79`, `80` y `81`, en claro y en oscuro. **Sumar al script un estado** con una comida, su rápida y una lenta a la misma hora (el caso de `rev20-detalle-a-oscuro`), que hoy no existe.

---

### UX-243 · "Hoy" y "Ayer" en todo el historial (la parte de los días)

- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: nada. El resto de UX-243 (los nombres de la insulina y de "agregar un alimento") queda para la sesión 3.

**El problema** (`25-historial`, `79-historial-dia-rapida`, `80-comida-detalle-rapida`, `27-comida-detalle`):
- La lista dice "Domingo · 20/12", "Sábado · 19/12" (`25`); el día, "Sábado 19/12" (`79`); el detalle, "Ayer, 21:00" de título y "‹ Sábado 19/12" para volver, **en la misma pantalla** (`80`). Con algo de hoy, "Hoy, 14:00" debajo de "‹ Domingo 20/12" (`27`).
- Para "¿qué comí anoche?", la persona tiene que traducir "ayer" a un día de la semana para encontrarlo en la lista, y después el detalle le vuelve a decir "ayer".
- El resto de la app ya dice "hoy" y "ayer": "Última: ayer, 22:00 · 18 unidades" en "Anotar" (`74`), "¿Borrar lo anotado ayer a las 21:00?" al borrar.

**Por qué importa**: reconocer en vez de recordar y consistencia ([Nielsen, heurísticas 4 y 6](https://www.nngroup.com/articles/ten-usability-heuristics/)). Es además la convención que la persona ya conoce: Mensajes, WhatsApp y Mail dicen "Ayer" para el día anterior y el día de la semana para los de esa semana. El sistema de diseño Cloudscape (de AWS) recomienda los tiempos relativos porque "son más fáciles de leer", con acceso a la fecha exacta ([Timestamps](https://cloudscape.design/patterns/general/timestamps/)): acá la fecha queda siempre a la vista, al lado.

**La propuesta** (`rev20-historial-hoy-ayer`, `rev20-dia-ayer`):
- **En la lista**, el renglón de hoy dice "Hoy" y el de ayer "Ayer", con la fecha en gris a la derecha, como todos. Los demás no cambian ("Viernes · 18/12").
- **En el día**, el título repite el renglón que se tocó: "Ayer" y, en gris y en el mismo renglón, "19/12"; para otro día, "Viernes" y "18/12" (con el año si no es el actual).
- **El link para volver desde el detalle**: "‹ Ayer", "‹ Hoy" o "‹ Viernes 18/12".
- **El título del detalle no cambia**: "Ayer, 21:00", "Viernes 18/12, 13:05".
- VoiceOver lee el renglón "Ayer, sábado 19 de diciembre".
- "Hoy" y "Ayer" se calculan al abrir la pantalla, como ya hace el detalle.

**Alternativa considerada**: el día de la semana en todos lados, también en el título del detalle ("Sábado 19/12, 21:00"). Respeta #186 tal cual, pero lleva la traducción "ayer → sábado" a más pantallas, justo en la búsqueda más común del historial, y deja a la app diciendo "ayer" en "Anotar" y "sábado" en el historial. No la recomiendo.

**Por qué vale la pena cambiar #186** (decisión del usuario, revisión 7): "Hoy" y "Ayer" salieron porque "no seguían el formato de los demás y la lista no se entendía". En esa lista cada día era un botón que se desplegaba, en negrita y con un conteo debajo, y "Hoy" y "Ayer" iban sin fecha, a diferencia de los demás. Desde M25 (#210) cada día es un renglón con el nombre a la izquierda y la fecha a la derecha: "Ayer · 19/12" tiene exactamente el formato de "Viernes · 18/12". Vuelve la palabra, no el desorden.

**Un detalle a vigilar**: el día de hoy en el historial se llama "Hoy", como la pestaña. Desde el detalle de algo de hoy, "‹ Hoy" vuelve a la pantalla del día si se vino del historial, o a la pestaña Hoy si se vino del gráfico: en los dos casos, adonde se estaba. Se prueba en el iPhone (§6).

**Cambia**: #186 y #210 ("sin Hoy ni Ayer"), UX-190 ("nunca Hoy ni Ayer" en el día). Spec §6.7: "Lista", "La pantalla del día" y el link de volver del "Detalle".

**Para implementar**: `src/features/meals/eatenAt.ts`: `historyDayRow` devuelve "Hoy" o "Ayer" en lugar del día de la semana cuando corresponde (con `todayAndYesterday`), y su `label` pasa a "Ayer, sábado 19 de diciembre"; `formatDayName` (el link de volver) usa los nombres de `formatDayTitle` ("Hoy", "Ayer" o "Sábado 19/12"). El título del día se arma en dos partes en el mismo renglón: el nombre ("Ayer", "Viernes") en el estilo del título y la fecha (`formatShortDate`, con el año si no es el actual) en `font-normal text-ink-soft`; una función que devuelva `{ name, date }`. Lo usan `DayPage.tsx` (título) y `MealDetailPage.tsx` (`backTarget`); `HistoryPage.tsx` no cambia de forma. Tests en `eatenAt.test.ts` y `history.test.ts`: hoy, ayer, ayer en otro mes y ayer en otro año (el 1/1, "Ayer" es el 31/12 del año anterior: el título del día lleva el año, "Ayer 31/12/2026").

---

### UX-247 · El detalle con las piezas de "Anotar"

- **Prioridad**: Identidad. **Esfuerzo**: S. **Depende de**: nada; va con UX-234 (el mismo archivo).

**El problema** (`80`, `28-insulina-detalle`, `74-anotar-visor-foco-rapida`, `45-detalle-editar`):
- **Los alimentos**: en "Anotar" y "Editar", el nombre y la marca van en un renglón (la marca más chica y en gris) y los hidratos en el color del texto, chicos (`45`). En el detalle, la marca va en su propio renglón y los hidratos en negrita y más grandes (`80`). Es el mismo alimento en la misma lista: al tocar "Editar", la tarjeta cambia de cara.
- **La insulina**: en "Anotar", cada una en su tarjeta, con la marca del gráfico (hueca la rápida, llena la lenta), "Rápida" o "Lenta" y la lapicera debajo, chica (`74`). En el detalle, "Humalog · 2 unidades", todo en negrita y sin el tipo (`28`): para saber si fue rápida o lenta hay que reconocer el nombre comercial o el cuadradito.

**Por qué importa**: el usuario pidió que una pantalla no parezca otra aplicación, y en UX-188 que el detalle y "Editar" tengan la misma forma ("tiene que ser un solo menú"). Es el patrón de un resumen: repetir lo que se cargó con la forma del formulario ([GOV.UK, Summary list](https://design-system.service.gov.uk/components/summary-list/): "para resumir, por ejemplo, las respuestas de una persona al final de un formulario"). Y la distinción entre rápida y lenta que se ganó en "Anotar" (UX-235) tiene que seguir al mirar para atrás.

**La propuesta** (`rev20-detalle-a-visor`, `rev20-detalle-a-oscuro`, `rev20-detalle-a-casos`):
- **Cada alimento**, como en "Anotar", sin el campo ni la ✕: arriba, el nombre y la marca en el mismo renglón; abajo, la cantidad ("200 g cocidos") y, a la derecha, los hidratos, del mismo tamaño, color y peso que en "Anotar". Siguen abriendo su cuenta en el globo, sin la ⌄ (UX-188).
- **Cada insulina**, como su tarjeta de "Anotar", sin el campo: la marca hueca o llena, "Rápida" o "Lenta" y la lapicera debajo, en gris; a la derecha, "**18** unidades", con la unidad al lado. Una tarjeta por insulina, como en "Anotar".
- **Los títulos** "Comida" e "Insulina", con el estilo que decida UX-242 en la sesión 3; los bocetos usan los de "Anotar".

**Cambia**: #193 y #199, solo en el detalle (la lapicera deja de reemplazar al tipo y va debajo, como en "Anotar" desde la tanda 3). Spec §6.7: "Detalle" y "Detalle de solo insulina".

**Para implementar**: `MealDetail.tsx`. La fila de un alimento con la estructura de la de `MealItemCard.tsx` sin campo: nombre `font-semibold` y marca `text-sm text-ink-soft` en el mismo párrafo; abajo, `savedItemQuantityText` y los HC con la misma clase que en "Anotar" (`CalculationButton` con `chevron={false}`). La fila de una insulina con la de la tarjeta de `mealForm/InsulinRows.tsx`: `markCircle` o `basalCircle`, el tipo en `font-semibold`, la lapicera con `savedInsulinName` en `text-xs text-ink-soft` y, a la derecha, el número con `figure.row` (UX-248). Para VoiceOver, "Insulina lenta, Lantus: 18 unidades".

---

### UX-248 · La unidad al lado del número en la lista del día

- **Prioridad**: Identidad. **Esfuerzo**: S. **Depende de**: nada. Es UX-240, ya elegida, aplicada a la pantalla que la sesión 1 dejó para esta.

**El problema** (`79-historial-dia-rapida`, `26-historial-dia`): a la derecha de cada fila, "18" y, debajo, chico, "unidades". Es la única pantalla de la app donde la unidad va debajo del número; en el visor, en "Anotar" ("Última: … · 18 unidades") y, con UX-247, en el detalle, va al lado.

**Por qué importa**: la regla de UX-240: un solo formato para un número con su unidad, el mismo en todas las pantallas.

**La propuesta** (`rev20-dia-ayer`): "**8** unidades" en una línea, el número en seminegrita y "unidades" más chica y en gris, nunca separados; la columna sigue alineada a la derecha y centrada en el alto de la fila. El precio: la columna de la derecha se ensancha y un nombre largo ("Arroz largo fino, Pan de campo") pasa a dos renglones. La fila ya admite dos (se corta con "…" en el segundo) y el boceto muestra que el día entra igual en la pantalla.

**Cambia**: UX-191 (el número con "unidades" debajo). Spec §6.7, "La pantalla del día".

**Para implementar**: en `src/components/styles.ts`, `figure.row` (lo definió la revisión 19 y no se llegó a crear): número `text-base font-semibold`, palabra `text-sm font-normal text-ink-soft`, los dos `tabular-nums` y el conjunto `whitespace-nowrap`. En `MealListItem.tsx`, el `span` de la derecha pasa a una línea con esas clases. Con letra grande, si no entra al lado de los nombres, baja entero a su propio renglón, alineado a la derecha (como los hidratos de un alimento en "Anotar", spec §6.6).

---

**Si se eligen las cuatro**: una tanda, en dos partes que tocan archivos distintos. Primero UX-243 y UX-248 (la lista y el día: `eatenAt.ts`, `DayPage.tsx`, `MealListItem.tsx`, `styles.ts`); después UX-234 y UX-247 (el detalle: `DoseDisplay.tsx`, `MealDetail.tsx`, `MealDetailPage.tsx`, `history.ts`). Ninguna toca `src/domain/` ni la base: implementer y reviewer, y la verificación con capturas.

---

## 4. Descartado

- **Mostrar la diferencia entre lo que te pusiste y la cuenta** ("0,08 menos"): es una cuenta nueva (iría a `src/domain/`), se lee como un juicio sobre lo que hizo la persona, y los dos números ya están a la vista.
- **"Te pusiste" como rótulo** en lugar de "Rápida": habla en primera persona (el historial no lo hace desde #150) y no dice qué insulina fue. "Rápida" es como lo llama "Anotar".
- **La lapicera en el rótulo del visor** ("Rápida · Humalog"): la marca no se guarda con cada registro (es la elegida hoy en Configuración, #199), así que no es un dato de esa comida; y un nombre largo no entra arriba del número.
- **Repetir la rápida en "Insulina" además del visor**: el mismo número dos veces en la misma pantalla; nadie lo extrañaría.
- **Volver a poner la ⌄ de la cuenta en el detalle** (en el visor o en los hidratos de cada alimento), como en "Anotar": el usuario las sacó del detalle porque se leían como flechas que llevan a otro lado (UX-188), y la cuenta de la dosis ya está escrita.
- **El visor para una insulina sola**: con una rápida y una lenta a la misma hora quedarían dos dosis del mismo tamaño, una al lado de la otra, lo que UX-235 evitó. La tarjeta de UX-247 alcanza: es lo único de la pantalla.
- **Totales del día** (hidratos e insulina) en la pantalla del día o en la lista: el usuario los rechazó como ruido (revisión 7, M23) y el diagnóstico también los descartó.
- **Un calendario en lugar de la lista de días** (pensado como concepto que rompe la forma para UX-243): cambia una lista que el usuario eligió hace dos semanas (#210, #213), es un componente nuevo y no resuelve cómo se nombra el día en el detalle.
- **"Hoy" y "Ayer" sin la fecha**: la fecha es la que se usa para contarle al médico "el sábado 19"; queda siempre a la vista, en gris.
- **La marca de la jeringa en las filas del día**: lo que confunde en esa lista es el nombre ("Lantus", sin "Lenta"); se resuelve con el resto de UX-243 en la sesión 3, sin sumar íconos.
- **"No se calculó la dosis."** en el visor de una comida sin conteo: repite "Sin conteo".
- **Cambiar el título del detalle** a solo la hora, o al día de la semana: "Ayer, 21:00" es la forma que ya usa toda la app.

## 5. Ideas de producto

- **Buscar en el historial por alimento.** Hoy el historial se recorre solo por día: "¿cuánto me puse la última vez que comí ravioles?" obliga a abrir días uno por uno. Un buscador por alimento lo respondería de una vez, y es lo que la persona usa para comparar con lo que pasó la vez anterior.

## 6. A probar en el iPhone

1. **El detalle con letra grande**: la rápida baja debajo de los hidratos sin cortarse; "No anotada" y los dos renglones de abajo se parten en palabras, nunca entre el número y "unidades".
2. **La lista del día con letra grande**: "18 unidades" entero a la derecha y los nombres en dos renglones con "…". Si la columna deja muy poco lugar al nombre, que el número baje entero a su propio renglón, alineado a la derecha (UX-248, "Para implementar"), en lugar de cortar el nombre a uno.
3. **"‹ Hoy"**: abrir algo de hoy desde el historial y desde el gráfico de Hoy, y volver. Que nadie sienta que lo llevaron a otra pestaña. Si confunde, el link de volver al día de hoy del historial suma la fecha ("‹ Hoy 20/12"), que lo distingue del de la pestaña; no lo sumaría sin verlo fallar.
4. **VoiceOver en el visor del detalle**: una sola frase, con "Rápida, 8 unidades" antes que "La cuenta daba".
5. **El azul del visor de noche**, ahora también en cada detalle.

**Lo que no se pudo ver desde acá**: la app instalada, las fuentes del iPhone, la letra grande y VoiceOver; una comida con su rápida y su lenta a la misma hora (el script no la tiene: la lenta inventada es de las 22:00; lo dibuja `rev20-detalle-a-oscuro`); una carga vieja con dos rápidas a la misma hora; la lista con "Ver días anteriores"; las formas grises de la carga.

## 7. Fuentes consultadas

- Nielsen Norman Group, [10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) y [Consistency and Standards](https://www.nngroup.com/articles/consistency-and-standards/).
- Laws of UX, [Von Restorff Effect](https://lawsofux.com/von-restorff-effect/).
- GOV.UK Design System, [Summary list](https://design-system.service.gov.uk/components/summary-list/) (confirmado: "Use a summary list to summarise information, for example, a user's responses at the end of a form").
- Cloudscape Design System, [Timestamps](https://cloudscape.design/patterns/general/timestamps/) (confirmado: los relativos "are easier for users to read", con acceso a la fecha exacta).
- Insulet, [Omnipod 5, guía técnica del usuario](https://www.omnipod.com/sites/default/files/omnipod-5_technical-user-guide_CA-EN.pdf) (el detalle del historial: si el bolo vino de la calculadora, la cuenta se mira con un botón aparte; leído en el resumen de la búsqueda, no en el PDF completo).
- ISMP, [List of Error-Prone Abbreviations, Symbols, and Dose Designations](https://home.ecri.org/blogs/ismp-resources/list-of-error-prone-abbreviations): la dosis sin ceros de más ni "U", que se mantiene en todo lo propuesto.
- W3C, [WCAG 2.2](https://www.w3.org/TR/WCAG22/) (1.4.4, cambiar el tamaño del texto: el visor y las filas bajan de renglón sin cortarse).
- Internos: [revision-18.md](revision-18.md) (UX-234, UX-243), [revision-19.md](revision-19.md) (§2 y UX-240), [revision-13.md](revision-13.md) (UX-189 a UX-196), [revision-12.md](revision-12.md) (UX-188) y [revision-7.md](revision-7.md) (#186).

## 8. Decisiones del usuario

| Propuesta | ¿Se hace? | Concepto | Nota |
|---|---|---|---|
| UX-234 · En el detalle, primero lo que te pusiste | Sí | A, el visor de "Anotar" | «Sí» (2026-12-20). |
| UX-243 · "Hoy" y "Ayer" en todo el historial (los días) | Sí | — | «Sí» (2026-12-20). Cambia #186. |
| UX-247 · El detalle con las piezas de "Anotar" | Sí | — | «Sí» (2026-12-20). |
| UX-248 · La unidad al lado del número en la lista del día | Sí | — | «Sí» (2026-12-20). |

## 9. Verificación (2026-12-20)

Capturas de antes: `scripts/ux-screens/out/rev20-claro/` y `rev20-oscuro/`. Después: `m14s2-despues-claro/` y `m14s2-despues-oscuro/` (todas las pantallas, con el estado nuevo `82-comida-detalle-rapida-lenta`).

| Propuesta | Resultado | Dónde se ve |
|---|---|---|
| UX-234 · En el detalle, primero lo que te pusiste | **Cumplida** | `80`: "Rápida **8** unidades" grande y, abajo, "La cuenta daba 8,08 unidades" y el ratio, sin ⌄. `81`: "No anotada" en gris, del tamaño del texto común. `27` (de antes de M18): igual que una nueva, sin "Te aplicaste". `29`: "Sin conteo" a la izquierda, la rápida a la derecha y sin renglón de abajo. `82`: la rápida en el visor y solo la lenta en "Insulina". `57`: el visor nuevo arriba del gráfico. En oscuro, el azul de la tanda 1. |
| UX-243 · "Hoy" y "Ayer" (los días) | **Cumplida** | `25`: "Hoy 20/12", "Ayer 19/12", el resto con el día de la semana. `26` y `79`: título "Ayer" y "19/12" en gris en el mismo renglón. `80`, `81`, `29`, `28`: "‹ Ayer"; `27`: "‹ Hoy". El título del detalle no cambió. |
| UX-247 · El detalle con las piezas de "Anotar" | **Cumplida, con un detalle pendiente** | Los alimentos (`80`, `81`) tienen la forma de los de "Editar" (`45`): nombre y marca en un renglón, cantidad y hidratos abajo. Cada insulina es su tarjeta de "Anotar" (`28`, `82`): la marca hueca o llena, "Rápida" o "Lenta", la lapicera debajo y "**18** unidades". Pendiente: los títulos "Comida" e "Insulina" siguen grandes y en negrita, y en "Anotar" y "Editar" van chicos en mayúsculas (ver abajo). |
| UX-248 · La unidad al lado del número | **Cumplida** | `26` y `79`: "**8** unidades" en un renglón, alineado a la derecha; los nombres largos pasan a dos renglones y el día entra igual. |

**"Anotar" y "Editar" no cambiaron**: `74`, `75` (con la advertencia dentro del visor) y `45` se ven igual que antes, con "La cuenta da", la ⌄ y el destello.

**Lo que hay que corregir antes de mergear**: nada. La dosis se lee sin error en todos los casos que muestra el script, y la lista del día y el detalle muestran el mismo número para la misma comida (la regla es una sola, `joinedRapid`).

**Pasada de detalle**

- **Los títulos de sección del detalle** ("Comida", "Insulina", `80`, `28`) no son los de "Anotar" y "Editar" ("COMIDA", "INSULINA", chicos y en gris, `45`, `74`). Al tocar "Editar", el título cambia de cara justo sobre la misma lista. UX-247 lo dejó para UX-242 (sesión 3), así que no bloquea; lo anoto para que la sesión 3 lo resuelva en las dos pantallas a la vez.
- **El detalle repite "Ayer"** en el link de volver y en el título ("‹ Ayer" sobre "Ayer, 21:00"). Era esperable (UX-243 no cambia el título) y se lee bien: el link es chico y azul, el título es el dato. No propongo cambiarlo.
- **Las capturas "-full"** de las pantallas con barra de pestañas (`26-historial-dia-full`, `82-comida-detalle-rapida-lenta-full`) cortan el contenido debajo de la barra en lugar de mostrar la página entera: es del script, no de la app. Para ver "Borrar" con la lenta en `82` hay que mirarlo en el teléfono.
- Nada empeoró en otras pantallas: Hoy, Alimentos, Configuración y las hojas se ven como en la revisión 20.

**Para probar en el iPhone** (lo que no se ve desde acá; sigue valiendo §6)

1. Letra grande en el detalle: la rápida baja debajo de los hidratos, "No anotada" y los dos renglones de abajo no se cortan entre el número y "unidades".
2. Letra grande en la lista del día: "18 unidades" entero; si no entra, baja a su renglón alineado a la derecha.
3. "‹ Hoy" desde el historial y desde el gráfico de Hoy: que vuelva adonde se estaba.
4. VoiceOver en el visor del detalle: "Hidratos 81 g. Rápida, 8 unidades. La cuenta daba 8,08 unidades…", y "Rápida, no anotada." sin rápida.
5. Una comida con su rápida y su lenta a la misma hora, con scroll hasta "Borrar".
6. El azul del visor de noche, en cada detalle.
