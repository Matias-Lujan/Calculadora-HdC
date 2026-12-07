# Revisión 7 de UX: el Historial, sin ruido visual

Pedido del usuario (2026-12-07), tal cual: "Me genera mucho ruido esta pantalla. Arreglalo". La pantalla es el Historial, con la captura del iPhone que mandó el usuario y las capturas de `dev` en `scripts/ux-screens/out/rev7-historial/` (`25-historial.png`, todos los días cerrados; `26-historial-hoy-ayer-full.png`, "Hoy" y "Ayer" abiertos; `27-comida-detalle.png`, el detalle).

Boceto: `docs/ux/bocetos/historial-ruido.html` (cuatro teléfonos: lo de hoy y los tres caminos, con los mismos datos inventados).

Las propuestas siguen desde la última usada (UX-143, revisión 6).

## 1. Resumen

**Lo que decidió el usuario (2026-12-07):** se hace UX-152, con un cambio en el título de cada día: la fecha primero, con sus ceros, un guión y el día de la semana, en todos los días, también hoy y ayer ("07/12 - Lunes"). "Hoy" y "Ayer" no seguían el formato de los demás y la lista no se entendía. Lo de abrir un día (sacar "la cuenta daba…") queda para más adelante. Decisión #182.

**Tercera vuelta (2026-12-07), la que vale.** El usuario rechazó la segunda: sumaba elementos (una semana, puntos, flechas, tarjetas), o sea más ruido visual. Ruido visual, en su definición de diseño: **todo elemento que no hace falta para lo que la persona vino a hacer**, más las diferencias que no significan nada (altos, pesos y largos que cambian sin motivo). Se baja **sacando**, no agregando. Esta vuelta parte de la pantalla de hoy y solo saca cosas (§3c):

1. **UX-152, Cada día, un renglón**: sale el renglón de conteo de cada día, salen las líneas entre días y el nombre del día deja de ir en negrita. Queda la misma lista, con la mitad de cosas.
2. **UX-148, Fechas sin ceros de más** (sigue): "Sábado 5/12".
3. **UX-147, Sin "la cuenta daba…"** en los días abiertos (sigue).

Descartadas: **UX-144, UX-146, UX-149, UX-150 (con sus tres caminos) y UX-151**, porque agregaban o reacomodaban elementos. UX-145 queda dentro de UX-152.

Resumen de la segunda vuelta, como se escribió:

**Segunda vuelta (2026-12-07).** El usuario explicó qué es ruido para él, tal cual: "El ruido para mí es ver demasiadas cosas que me nublan, me marean. No encontrar armonía, simetría y mucho quilombo, mucho ruido, eso es." En diseño, eso tiene nombre: **ruido visual** (o desorden visual). Se le dice así a una pantalla con demasiados elementos a la vez, o con elementos que no siguen un orden (altos, bordes, tamaños y pesos que cambian sin motivo). El ojo no encuentra dónde apoyarse y se cansa, aunque cada cosa por separado se entienda. Lo que cuenta es entonces **cuántas cosas se ven a la vez** y **cuánto orden tienen**, no tanto cuánto se entienden. Con eso, la primera vuelta queda así: el diario corrido (UX-144) y la insulina sin hora (UX-146) quedan **descartados**, porque uno muestra todo a la vez y la otra rompe la columna de las horas. Siguen UX-145, UX-147 y UX-148, que sacan cosas. Las propuestas nuevas están en §3b:

1. **UX-150, Un día por vez** (recomendada): arriba, la semana en siete columnas iguales, y abajo solo el día elegido. En pantalla hay un día, nunca diez.
2. **UX-151, Renglones parejos**: cada registro en un solo renglón, todos del mismo alto, con tres columnas que no se mueven (hora, qué, cantidad) y el borde derecho siempre lleno.
3. **UX-145, El día dice solo qué día es** (sigue): sin el conteo "3 sin conteo · 5 dosis".
4. **UX-147, Un número de dosis por renglón** (sigue, dentro de UX-151): sale "la cuenta daba…" de la lista.
5. **UX-148, Fechas sin ceros de más** (sigue).
6. **UX-149, "Ver días anteriores"** (sigue solo si se elige el camino seguro de UX-150, que conserva la lista de días).

Resumen de la primera vuelta, como se escribió:

1. **UX-144, Diario corrido**: el Historial deja de ser una lista de días cerrados y pasa a mostrar lo que pasó, día por día, sin tocar nada, como los movimientos de una billetera. Es lo que más ruido saca.
2. **UX-145, El día dice solo qué día es**: sale el renglón "3 sin conteo · 5 dosis" de cada día, que se repite diez veces y no responde ninguna pregunta.
3. **UX-146, Lo que se anotó junto, se ve junto**: la insulina que se anotó con una comida va pegada a ella, sin repetir la hora.
4. **UX-147, La comida dice qué comiste y cuánto tenía**: sale "la cuenta daba 8,55" de la lista (sigue en el detalle). En la lista, la única cifra grande es la insulina que te pusiste.
5. **UX-148, Fechas sin ceros de más**: "Sábado 5/12" en lugar de "Sábado 05/12", en toda la app.
6. **UX-149, "Ver días anteriores"** en lugar de "Ver más", y un final claro cuando no hay más.

## 2. Identidad y sistema visual

La identidad es la del concepto D de la revisión 5 (#170): azul tinta sobre blanco cálido, la letra del iPhone, bordes finos. Esta revisión no la cambia; suma dos piezas que el Historial necesita y que la app ya usa en otras pantallas:

- **Título de día**: un rótulo chico y gris, en seminegrita, que queda fijo arriba mientras se desplaza el día (como los títulos de las secciones de Contactos o de Ajustes del iPhone).
- **Tarjeta de registros**: la misma tarjeta blanca con borde fino del detalle de una comida, con los renglones separados por una línea que empieza donde empieza el texto (no en el borde).

Personalidad, paleta, tipografía, espaciado, profundidad, movimiento y modo oscuro: sin cambios respecto de la revisión 5 §2.

### Para implementar

- Título de día: `text-sm font-semibold text-ink-soft`, `sticky top-0 bg-paper`, `pt-6 pb-2 px-1` (el primero, `pt-2`). Es un `h2`. Sobre `paper`, `ink-soft` (#535862 sobre #f5f4f1) da 6,5:1 (AA para texto chico).
- Tarjeta: la de `styles.ts` que usa el detalle (fondo `surface`, borde `line`, esquinas como el detalle). Renglones: `divide-y divide-line`; la línea arranca a 16 px del borde.

## 3. Propuestas

### UX-144 — Diario corrido

> **Descartada (segunda vuelta).** Pone todos los registros de todos los días a la vista. Saca palabras, pero suma cosas para mirar, que es justo lo que marea. El camino B (tira del día) también queda descartado: diez tiras con puntos en lugares distintos dan otra vez una pantalla despareja. El camino C pasa a ser UX-150, con un diseño más cuidado.

- **Pantallas**: Historial. Captura del usuario (iPhone) y `scripts/ux-screens/out/rev7-historial/25-historial.png`.
- **Qué se observa**: desde #172 (hoy mismo) todos los días arrancan cerrados. La pantalla queda en diez renglones del mismo tamaño, cada uno en dos líneas: el día en negrita y un conteo en gris ("1 dosis", "3 sin conteo · 5 dosis", "1 comida · 72,3 g de HC"). Diez flechas a la izquierda, diez líneas divisorias, diez veces la palabra "dosis". Nada destaca, porque todo pesa igual, y no se ve ningún registro: para saber qué pasó, hay que abrir un día por vez. Es un índice sin contenido. Además, la flecha a la izquierda es al revés de lo que hace el iPhone (la flecha de "abrir" va a la derecha).
- **Por qué importa**: NN/g muestra que los acordeones (listas de secciones que se abren y se cierran) sirven como índice cuando la persona tiene que elegir una sección entre muchas distintas; acá los días son todos iguales y la pregunta es casi siempre "qué pasó ayer" o "qué pasó recién", que se contesta mejor viendo los registros directamente (https://www.nngroup.com/articles/mobile-accordions/). Apple pide textos cortos y fáciles de recorrer en las listas y usa títulos de sección para agruparlas (https://developer.apple.com/design/human-interface-guidelines/lists-and-tables). Ley de Jakob: la gente espera que un registro de movimientos se vea como los que ya usa (https://lawsofux.com/jakobs-law/). Ley de la región común: lo que está dentro de un mismo recuadro se lee como un grupo (https://lawsofux.com/law-of-common-region/).

**Los tres caminos** (boceto: `docs/ux/bocetos/historial-ruido.html`):

| | A. Diario corrido | B. Tira del día | C. Un día por vez |
|---|---|---|---|
| **Cómo es** | Los registros a la vista, agrupados por día. Cada día, un título chico ("Hoy", "Ayer", "Sábado 5/12") que queda fijo arriba al desplazar, y sus registros en una tarjeta blanca. No se abre ni se cierra nada. | Los días siguen cerrados, pero cada uno es un solo renglón: el día y una tira de 24 horas con una marca por registro (comida, sin conteo, rápida, lenta), las mismas formas que en el gráfico. Al tocar, se abre como hoy. | Arriba, la semana (L a D) con un punto en los días con algo; abajo, solo el día elegido. Se pasa al día anterior deslizando de costado o tocando el día. "Calendario" abre el mes. |
| **De dónde sale** | Los movimientos de Mercado Pago, Revolut y la Billetera del iPhone; los separadores de fecha de WhatsApp; los títulos fijos de Contactos. | Las barras de Tiempo en pantalla y del sueño en Salud; los "anillos" del historial de Fitness: un dibujo que resume un día sin palabras. | La tira de semana de Calendario y de Fitness; los diarios día por día de MyFitnessPal y de las apps de registro de bebés. |
| **Qué gana** | Se ve qué pasó sin tocar nada. Es la forma que todo el mundo conoce: no hay nada que aprender. "Ayer a la noche" está a un desplazamiento. Se va todo el texto repetido. | Conserva la decisión #172 (todo cerrado) y la vista de muchos días a la vez. Sin palabras: se ve de un golpe qué días fueron tranquilos y cuáles cargados, y a qué hora. Tiene personalidad. | La pantalla más limpia de las tres: un día, sin nada más. Muy bueno para "¿qué hice el sábado?". |
| **Qué arriesga** | Un día con muchos registros (el demo tiene uno de 22) empuja a los siguientes; se compensa con renglones más bajos (UX-146 y UX-147) y con el título fijo, que siempre dice en qué día estás. Cambia #172. | Hay que aprender qué es cada marca (lleva una leyenda). Con muchos registros a la misma hora, las marcas se pisan (hay que agruparlas, como en el gráfico). Para VoiceOver, cada día necesita una frase. Sigue haciendo falta un toque para ver algo. | Ver varios días seguidos cuesta más (de a uno). Deslizar de costado no se descubre solo, y la tira de semana es una pieza nueva para construir y mantener. Es el cambio más grande. |

- **Recomendación: A, Diario corrido.** Es lo que la gente ya conoce de su billetera y de WhatsApp, saca el ruido de raíz (no hay renglón de conteo, ni flechas, ni días por abrir) y contesta las dos preguntas de siempre, "qué pasó recién" y "qué pasó ayer", sin tocar nada. Lo que llevó a cerrar todos los días en #172 (que "Hoy" y "Ayer" abiertos hacían la lista larga y pesada) se resuelve con renglones más livianos (UX-146, UX-147) y con el título del día fijo arriba. Si preferís conservar los días cerrados, B es la alternativa: mantiene #172 y cambia el ruido por un dibujo.
- **Cómo queda (A)**:
  - Título "Historial", igual que hoy.
  - Por cada día, de más nuevo a más viejo: el título del día ("Hoy", "Ayer", "Sábado 5/12", con el año si no es el actual) y debajo una tarjeta con sus registros, en el orden de hoy.
  - Cada registro, como hoy (hora, qué es, la insulina grande a la derecha), con UX-146 y UX-147.
  - Al final, "Ver días anteriores" (UX-149).
  - Al volver del detalle, la lista queda donde estaba (como hoy, con `ScrollRestoration`).
  - Sin registros: el texto de hoy ("Acá van a aparecer tus comidas…").
  - Un día que la página siguiente todavía puede completar no se marca de ninguna forma: muestra lo que ya llegó, y "Ver días anteriores" trae el resto debajo, en el mismo día (como hoy no muestra conteos incompletos, ahora no hay conteos).
- **Prioridad**: Uso diario. **Esfuerzo**: M. **Depende de**: nada; queda mejor con UX-145 a UX-147.
- **Cambia**: la decisión #172 (y la #77 y la #62 que la anteceden: los días dejan de abrirse y cerrarse) y spec §6.7 ("Agrupada por día"). El estado de los días abiertos en la entrada del historial del navegador (`openDaysFromState`, `toggledDays`) deja de hacer falta.

#### Para implementar

- `HistoryPage.tsx`: en lugar de `MealDayGroup` con botón, cada día es un `<section aria-labelledby>` con un `h2` (el título de día de §2) y una `ul` en la tarjeta. Sin `aria-expanded`.
- El `h2` es `sticky top-0` con `bg-paper` para que no se transparente lo que pasa por debajo. Verificar en el iPhone que no quede debajo de la barra de estado (ver §5).
- Sale el `pl-7` de los registros (era la sangría bajo la flecha). Los registros van con `px-4` dentro de la tarjeta.
- `formatDayTitle` sigue igual (con UX-148).
- Script de capturas: `historial` y `historial-hoy-ayer` pasan a ser un solo estado `historial` (arriba) y `historial-desplazado` (con el título de un día fijo arriba).

### UX-145 — El día dice solo qué día es

- **Pantallas**: Historial (captura del usuario; `25-historial.png`).
- **Qué se observa**: debajo de cada día, un conteo por tipo: "1 comida · 72,3 g de HC · 1 sin conteo · 2 dosis". Con los registros a la vista (UX-144), el conteo repite lo que ya se ve. Y aun con los días cerrados, no contesta nada que se pregunte: nadie busca "el día de 5 dosis". "3 sin conteo" ni siquiera dice tres qué. Los HC del día, además, engañan cuando hubo comidas sin conteo: la suma es solo de las contadas, así que el día parece de menos HC de los que tuvo.
- **Por qué importa**: cada elemento tiene que ganarse su lugar; el texto que no se lee es ruido que compite con lo que sí (Refactoring UI, "Hierarchy is everything"; NN/g, heurística 8, diseño estético y minimalista: https://www.nngroup.com/articles/ten-usability-heuristics/).
- **Propuesta**: el título del día lleva solo el día. Sale el resumen.
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: nada (sirve también con B: la tira reemplaza al conteo).
- **Cambia**: spec §6.7 (la cantidad de comidas y los HC de cada día; "En el día", UX-110 y #163).

#### Para implementar

- Sale `daySummaryText` y `DAY_SUMMARY_SEPARATOR` de la pantalla. `sumCarbs` sigue en el dominio si lo usa otra parte (en Hoy, el total del día).

### UX-146 — Lo que se anotó junto, se ve junto

> **Descartada (segunda vuelta).** Dejar el lugar de la hora vacío y sacar la línea hace que unos renglones se vean distintos de otros: la columna de horas queda con huecos y los altos cambian. Para el usuario, la armonía vale más que no repetir la hora. En UX-151 todos los renglones llevan su hora.

- **Pantallas**: Historial con días abiertos (`26-historial-hoy-ayer-full.png`); en la cuenta del usuario, la mayoría de los días son comidas sin conteo con su insulina.
- **Qué se observa**: desde M18, la insulina que se anota con una comida es su propio registro. En la lista se ven dos renglones separados por una línea, cada uno con la misma hora: "21:00 Milanesa con puré / Sin conteo" y "21:00 Insulina rápida 6 unidades". La hora repetida y la línea entre los dos hacen parecer dos cosas distintas lo que fue una sola.
- **Por qué importa**: ley de proximidad, lo que va junto se ve más cerca (https://lawsofux.com/law-of-proximity/); en WhatsApp, los mensajes seguidos de la misma persona no repiten el nombre ni la hora.
- **Propuesta**: cuando un registro de insulina tiene el mismo instante que la comida de arriba (lo que hoy ya se usa para "Anotada con esta comida", #162), va pegado a ella: sin la hora (el lugar de la hora queda vacío), sin línea arriba y con menos aire. "Insulina rápida" en gris; el número de la dosis, igual de grande que siempre. Sigue siendo su propio link a su detalle.
- **Seguridad de la dosis**: el número no cambia de tamaño, de lugar ni de columna; solo se le saca la hora repetida.
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: nada.
- **Cambia**: spec §6.7 (la fila de la lista). VoiceOver sigue leyendo la hora en el renglón de la insulina ("21:00. Insulina rápida. 6 unidades."), aunque no se vea.

#### Para implementar

- `MealListItem.tsx`: un prop `withPrevious` (lo calcula la página comparando `eaten_at` exacto con el registro anterior del mismo día, que ya viene ordenado comida, rápida, lenta por `inEntryOrder`). Con `withPrevious`: la hora se renderiza invisible (`invisible`, para mantener la columna) y `aria-label` sin cambios; `pt-0` y sin borde arriba (el `divide-y` se reemplaza por `border-t` condicional); el nombre en `text-ink-soft`.
- El renglón sigue con alto mínimo 44 px.

### UX-147 — La comida dice qué comiste y cuánto tenía

- **Pantallas**: Historial con días abiertos (`26-historial-hoy-ayer-full.png`).
- **Qué se observa**: debajo de los alimentos de cada comida, "128,3 g de HC · la cuenta daba 8,55" (o "· calculada 6,62" en las de antes de M18). Son dos números más, en gris, en cada renglón. Desde M18 la insulina que te pusiste está en el renglón de abajo (UX-146), y lo que daba la cuenta está en el detalle, en el recuadro oscuro, donde se lee bien.
- **Por qué importa**: en la lista, el número que se busca es cuánto te pusiste; dos números de dosis por comida (la que daba la cuenta, chiquita, y la que te pusiste, grande) obligan a pensar cuál es cuál. ISMP recomienda que la dosis se lea sin ambigüedad (https://www.ismp.org/recommendations/error-prone-abbreviations-list); acá, menos números de dosis a la vista es menos chance de confundir uno con otro.
- **Propuesta**: debajo de los alimentos, solo "128,3 g de HC". "La cuenta daba…" y "calculada…" salen de la lista y quedan en el detalle, como hoy.
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: nada.
- **Cambia**: spec §6.7 (el subtítulo de la fila, UX-11, #77, UX-123).

#### Para implementar

- `mealRowSubtitle` (en `history.ts`): devuelve solo los HC (`formatCarbs`) o "Sin conteo". `mealRowLabel` para VoiceOver, igual criterio.

### UX-148 — Fechas sin ceros de más

- **Pantallas**: Historial, detalle (el título), el aviso de guardado y "Repetir" (todas usan la misma fecha).
- **Qué se observa**: "Sábado 05/12", "Viernes 04/12". El cero de adelante no dice nada y hace que todas las fechas se vean iguales de lejos.
- **Por qué importa**: en español rioplatense la fecha corta se escribe "5/12"; las apps de Apple en español tampoco ponen el cero. Mismo dato, escrito igual en todos lados.
- **Propuesta**: "Sábado 5/12", "Miércoles 31/12/2025", "la comida del sábado 5/12 13:05". La hora sigue con dos cifras ("09:30").
- **Prioridad**: Pulido. **Esfuerzo**: S. **Depende de**: nada.
- **Cambia**: spec §6.7 (el formato del día, UX-66) y §6.6 donde lo cita.

#### Para implementar

- `formatDayTitle` y lo que arme la fecha corta en `eatenAt.ts`: `day: 'numeric', month: 'numeric'` en el `Intl.DateTimeFormat`. Revisar los tests que comparan el texto.

### UX-149 — "Ver días anteriores" y un final claro

> **Segunda vuelta**: sigue solo si se elige el camino seguro de UX-150 (la lista de días). Con "Un día por vez" no hay botón al final: los días se recorren con la semana.
>
> **Descartada (tercera vuelta)**: cambia un texto y agrega otro al final; no saca ruido visual.

- **Pantallas**: Historial (`25-historial.png`).
- **Qué se observa**: al final, un botón ancho "Ver más". No dice más de qué. Cuando ya no hay más, la lista termina sin decir nada.
- **Por qué importa**: GOV.UK pide que el texto de un botón diga lo que hace (https://design-system.service.gov.uk/components/button/).
- **Propuesta**: "Ver días anteriores" (mientras carga, "Cargando…", como hoy). Cuando no quedan más, en gris y centrado, "No hay registros anteriores.".
- **Prioridad**: Pulido. **Esfuerzo**: S. **Depende de**: nada.
- **Cambia**: spec §6.7.

#### Para implementar

- `HistoryPage.tsx`: el texto del botón; con `!list.hasNextPage` y la lista no vacía, un `p` `text-sm text-ink-soft text-center py-6`.

### Pasada de detalle (lo que marcaría un director de diseño)

- **Flecha a la izquierda** (captura del usuario): en el iPhone la flecha de abrir va a la derecha y la de desplegar, a la derecha también. Con A desaparece; si se elige B, va a la derecha, en gris claro.
- **Diez líneas divisorias de borde a borde** entre días: con A, los días se separan con aire (24 px) y las líneas quedan solo dentro de la tarjeta, empezando donde empieza el texto.
- **El renglón de conteo se parte distinto en cada día** ("1 sin conteo · 2 dosis" en una línea; en el demo, "3 comidas · 225,6 g de HC · 1 sin conteo · 2 dosis" llega al borde): sale con UX-145.
- **El título "Historial" repite la pestaña marcada**: se queda; es el título grande de iOS y ancla la pantalla. Está bien.
- **El último día antes de "Ver más" ("Miércoles 02/12") sin resumen** (`25-historial.png`) se ve distinto de los demás y parece un error: con UX-145 todos los días se ven igual.
- **Columna de la dosis**: bien alineada a la derecha y con cifras del mismo ancho; se mantiene.

## 3b. Segunda vuelta: ruido visual (2026-12-07)

Lo que describió el usuario es **ruido visual** (desorden visual): demasiados elementos a la vez, sin un orden que se repita. Así aparece en la pantalla de hoy:

- **Muchas cosas a la vez**: diez días, cada uno con dos renglones, diez flechas y diez líneas. Abiertos, cada registro suma uno, dos o tres renglones más.
- **Bordes desparejos**: cada conteo tiene otro largo ("1 dosis" al lado de "1 comida · 72,3 g de HC"), así que el borde derecho del texto zigzaguea. Con los días abiertos pasa lo mismo: unos registros tienen un número a la derecha y otros no, unos ocupan un renglón y otros tres.
- **Pesos que saltan**: negrita, gris, negrita, gris, diez veces, y en los registros tres tamaños distintos por renglón.
- **Nada se repite con ritmo**: los altos cambian de un renglón a otro, y el ojo no encuentra un patrón donde descansar.

El principio es la ley de Prägnanz: la gente lee lo que ve en su forma más simple, y una forma ordenada y repetida cansa menos que una irregular (https://lawsofux.com/law-of-pragnanz/). Además, lo que se ve ordenado se siente más fácil de usar (efecto estético-usabilidad, https://lawsofux.com/aesthetic-usability-effect/). En esta pantalla, la simetría y el ritmo parejo son lo que el usuario pide, así que mandan.

### UX-150 — Un día por vez

> **Descartada (tercera vuelta)**, con sus tres caminos (lista en calma, un día por vez y el mes). Agregaba elementos (la semana, los puntos, las flechas, las tarjetas, la hoja), y eso es más ruido visual, no menos. Lo único que sirve de la lista en calma (un renglón por día) pasa a UX-152, sin la tarjeta.

- **Pantallas**: Historial (captura del usuario; `25-historial.png`, `26-historial-hoy-ayer-full.png`).
- **Qué se observa**: lo de arriba. El problema de fondo es que la pantalla muestra muchos días, cerrados o abiertos.
- **Por qué importa**: Prägnanz y estético-usabilidad (arriba); ley de Hick, cuantas menos cosas para elegir, más rápido se decide (https://lawsofux.com/hicks-law/); Apple sugiere mostrar solo los títulos cuando el contenido es mucho y abrir el resto aparte (https://developer.apple.com/design/human-interface-guidelines/lists-and-tables).

**Los tres caminos** (boceto: `docs/ux/bocetos/historial-ruido.html`):

| | Seguro: Lista de días en calma | Audaz: Un día por vez | Rompe: El mes |
|---|---|---|---|
| **Cómo es** | La lista de días de hoy, todos cerrados (#172), pero cada día es **un solo renglón** del mismo alto, con el nombre a la izquierda y la flecha a la derecha, y nada más. Al abrir un día, sus registros con renglones parejos (UX-151). | Arriba, la semana: siete columnas iguales (L a D) con el número del día y un punto debajo si hay algo anotado. Abajo, el día elegido con su nombre ("Ayer", y en gris "domingo 6/12") y sus registros (UX-151). Abre en Hoy. Se cambia de día tocando la semana o deslizando de costado, y de semana con las flechas ‹ ›. | Un calendario del mes: una grilla de 7 × 5, con un punto en los días que tienen algo. Al tocar un día se abre una hoja desde abajo con sus registros, y al cerrarla se vuelve al mes. |
| **De dónde sale** | Las listas de Ajustes y de Notas del iPhone: renglones iguales, un dato cada uno. | La tira de semana de Calendario, Fitness y Salud del iPhone, y los diarios día por día de MyFitnessPal y de las apps de registro de bebés. | La vista de mes de Calendario y el historial de los anillos de Fitness. |
| **Qué gana** | Es lo más parecido a lo de hoy: cambia poco y ya calma. Una columna de días pareja, sin zigzag. | En pantalla hay **un día**, nunca diez. La semana es simétrica por naturaleza (siete columnas iguales) y queda fija: el ojo siempre sabe dónde está. Lo que se busca casi siempre es hoy o ayer, que están a cero o un toque. | La pantalla más ordenada de todas: una grilla perfecta, sin texto. Se ve el mes de un golpe. |
| **Qué arriesga** | Sigue siendo una pila de renglones que hay que abrir. Diez nombres de días seguidos, sin otro dato, se pueden sentir vacíos. | Para ver varios días hay que pasarlos de a uno. Deslizar de costado no se descubre solo (por eso también se puede tocar la semana). Es una pieza nueva para construir. | Para ver cualquier registro hacen falta dos pasos (el día y la hoja), también para hoy. En un iPhone chico, los días de la grilla quedan justos para el dedo. |

- **Recomendación: Un día por vez.** Es el que mejor responde a lo que dijo el usuario: nunca hay más de un día a la vista, la semana da un marco simétrico y quieto arriba, y los registros abajo van parejos (UX-151). Las preguntas de siempre ("qué pasó hoy", "qué pasó ayer a la noche") quedan a la vista o a un toque. "El mes" es más lindo de lejos, pero agrega un paso para todo; la lista en calma es el plan B si se quiere cambiar poco.
- **Cómo queda**:
  - Título "Historial".
  - Debajo, en un renglón: el mes y el año ("Diciembre 2026") a la izquierda y, a la derecha, las flechas ‹ › para la semana anterior y la siguiente (la siguiente, apagada si es la semana actual).
  - La semana: L M M J V S D en gris chico y, debajo de cada letra, el número del día en un círculo; el elegido, en círculo relleno azul tinta con el número blanco; hoy, con el número en azul si no está elegido; un punto chico debajo si el día tiene registros. Los días futuros, en gris claro y sin toque.
  - El día elegido: "Hoy", "Ayer" o "Sábado" (20 px, seminegrita) y, al lado, en gris, la fecha ("domingo 6/12"; para Hoy y Ayer).
  - Sus registros en la tarjeta, con UX-151. Sin registros: "No anotaste nada este día." en gris, centrado en la tarjeta.
  - Al volver del detalle, el mismo día elegido.
- **Prioridad**: Uso diario. **Esfuerzo**: L. **Depende de**: UX-151.
- **Cambia**: #172 (y #77, #62): ya no hay lista de días. Spec §6.7 ("Agrupada por día", "Ver más", el scroll al volver).

#### Para implementar

- Lectura nueva en `src/features/meals/api.ts` y `queries.ts`: los registros de un día (rango de `eaten_at` del día de Buenos Aires, de 00:00 a 24:00, con `eatenAt.ts`) y los días con registros de una semana (para los puntos). Sin backend nuevo: son consultas con filtro de fecha sobre la misma tabla.
- El día elegido va en el estado de la entrada del historial del navegador (como hoy los días abiertos), para volver del detalle al mismo día. Desde la barra, Hoy.
- Semana: `grid grid-cols-7`, cada día un `button` de 44 × 56 px como mínimo, con `aria-pressed` y `aria-label` ("Domingo 6 de diciembre, con registros"). El número en `size-9 rounded-full`, el elegido `bg-accent text-on-accent`, hoy `text-accent`; el punto `size-1.5 rounded-full bg-accent`. Letras `text-xs text-ink-soft`. Flechas ‹ ›: botones de 44 px con `aria-label` "Semana anterior" y "Semana siguiente".
- Deslizar de costado: con `touch-action: pan-y` y un umbral de 48 px en horizontal; también cambia el día con las flechas del teclado. Movimiento: el día entra 16 px desde el costado con fundido, 200 ms; sin movimiento si `prefers-reduced-motion`.
- Título del día: `text-xl font-semibold`; fecha `text-sm text-ink-soft`, alineados por la línea base.

### UX-151 — Renglones parejos

> **Descartada (tercera vuelta).** Reacomodaba los registros (cosas que cambian de lugar y textos nuevos a la derecha) en vez de sacar. De acá queda solo UX-147.

- **Pantallas**: Historial con días abiertos (`26-historial-hoy-ayer-full.png`).
- **Qué se observa**: un registro ocupa uno, dos o tres renglones según el largo de los nombres; debajo hay un subtítulo gris de largo variable ("128,3 g de HC · la cuenta daba 8,55"), y a la derecha unos tienen número y otros nada. El resultado es una pared de altos distintos y un borde derecho con huecos.
- **Propuesta**: cada registro, **un renglón**, todos del mismo alto, en tres columnas fijas:
  - **Izquierda**, la hora ("21:00"), siempre, también en la insulina anotada con una comida (deja sin efecto UX-146).
  - **Medio**, qué fue, en **un solo renglón** cortado con "…": los alimentos ("Arroz largo fino, Banana"), la descripción de una comida sin conteo ("Milanesa con puré") o "Comida sin conteo", "Insulina rápida" o "Insulina lenta".
  - **Derecha**, siempre algo, alineado a la derecha: la insulina, "**7** unidades" (el número en seminegrita y en tinta, la palabra en gris); los HC de una comida, "99,3 g de HC" (en gris y sin negrita); en una sin conteo, "Sin conteo" (en gris).
  - Sale el subtítulo, y con él "la cuenta daba…" y "calculada…" (UX-147); siguen en el detalle.
- **Seguridad de la dosis**: la insulina es lo único en tinta y seminegrita de la columna derecha, y siempre lleva la palabra "unidades" pegada; los HC siempre llevan "g de HC". Así un "99,3" nunca se puede leer como una dosis. Ninguna dosis se abrevia ("U" se confunde con 0 o 4, ISMP: https://www.ismp.org/recommendations/error-prone-abbreviations-list). Una comida de antes de M18 con dosis aplicada muestra la dosis a la derecha (es lo que se busca) y no los HC, que están en el detalle.
- **Por qué importa**: ritmo vertical parejo y alineación por columnas (Refactoring UI, "Hierarchy" y "Layout and spacing"); ley de semejanza: lo que se ve igual se lee como del mismo tipo (https://lawsofux.com/law-of-similarity/).
- **Prioridad**: Uso diario. **Esfuerzo**: M. **Depende de**: nada (sirve con cualquiera de los tres caminos de UX-150).
- **Cambia**: spec §6.7 (la fila de la lista, UX-11, #77, UX-123; los otros tipos de registro, #150). Con un nombre largo se pierde el final en la lista; está completo en el detalle.

#### Para implementar

- `MealListItem.tsx`: `grid grid-cols-[3rem_1fr_auto] items-baseline gap-3 px-4 h-13` (52 px; con letra agrandada, `min-h-13` y que crezca). Hora `font-semibold tabular-nums`. Medio `truncate`. Derecha: insulina `<span class="font-semibold tabular-nums">7</span> <span class="text-sm text-ink-soft">unidades</span>` (con `appliedDoseParts`); HC `text-sm text-ink-soft tabular-nums` (`formatCarbs`). Todo en la misma línea base.
- La dosis baja de 20 a 17 px: en la lista, el número deja de ser el protagonista (lo es en el detalle). En el boceto se lee bien; si al probar en el iPhone se ve chico, subir a `text-lg` sin cambiar el resto.
- `mealRowSubtitle` sale; `mealRowLabel` (VoiceOver) sigue diciendo todo: "21:00. Milanesa con puré. Sin conteo.", "13:15. Arroz largo fino, Banana. 99,3 g de HC.", "13:15. Insulina rápida. 7 unidades.".

### Pasada de detalle de la segunda vuelta

- **Márgenes**: 16 px a los dos lados en toda la pantalla; la semana y la tarjeta, del mismo ancho.
- **Un tamaño por nivel**: título de pantalla, título del día (20 px), renglón (17 px), gris chico (15 y 13 px). Nada más.
- **Una sola negrita por renglón**: la hora; en la insulina, también su número.
- **Líneas**: solo entre los registros, dentro de la tarjeta, arrancando donde arranca el texto. Ninguna de borde a borde.
- **Semana**: los siete círculos del mismo tamaño y centrados en su columna, y el punto centrado debajo del número; si un día no tiene punto, deja el lugar igual, para que los números no salten.

## 3c. Tercera vuelta: sacar (2026-12-07)

Partiendo de la captura del iPhone del usuario, esto es lo que hay en pantalla y si hace falta para lo que se viene a hacer (encontrar un día y abrirlo):

| Elemento | Cuántos | ¿Hace falta? |
|---|---|---|
| Nombre del día | 10 | Sí: es lo que se busca. |
| Renglón de conteo ("1 dosis", "3 sin conteo · 5 dosis") | 10 | No: no ayuda a elegir el día, tiene largos distintos y repite "dosis" siete veces. |
| Línea entre días | 10 | No: con un renglón por día y el mismo alto, el aire alcanza para separar. |
| Negrita en el nombre del día | 10 | No: si los diez van en negrita, ninguno destaca; solo suma peso. |
| Flecha | 10 | Sí: dice que el día se abre. Queda en gris. |
| Ceros de adelante ("05/12") | 7 | No. |

### UX-152 — Cada día, un renglón

- **Pantallas**: Historial, días cerrados (captura del usuario; `scripts/ux-screens/out/rev7-historial/25-historial.png`).
- **Qué se observa**: lo de la tabla. Diez días ocupan toda la pantalla porque cada uno lleva dos renglones, una línea y negrita.
- **Por qué importa**: ruido visual es todo lo que está en pantalla sin hacer falta. NN/g lo pone como heurística 8: "las interfaces no deberían tener información irrelevante o que rara vez se necesita; cada unidad de información extra compite con la importante" (https://www.nngroup.com/articles/ten-usability-heuristics/). Refactoring UI lo resuelve sacando bordes y énfasis antes que sumando cosas.
- **Propuesta**, solo sacar:
  - Sale el renglón de conteo de cada día (UX-145).
  - Salen las líneas entre días.
  - El nombre del día va en peso normal, sin negrita.
  - "Sábado 5/12", sin el cero (UX-148).
  - La flecha queda donde está, en gris.
  - Todo lo demás (título, orden, cómo se abre un día, "Ver más") queda igual.
- **Resultado**: los diez días entran en algo más de la mitad de la pantalla, como una lista de nombres parejos, sin zigzag a la derecha.
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: nada.
- **Cambia**: spec §6.7 (el resumen del día, "En el día", #163 y UX-110). No cambia #172.

#### Para implementar

- `MealDayGroup.tsx`: sale el `span` del resumen (`daySummaryText`); el nombre pasa de `font-semibold` a peso normal; el botón queda con `min-h-12` (48 px).
- `HistoryPage.tsx`: la `ul` de los días sin `divide-y divide-line`. Dentro de un día abierto, las líneas entre registros siguen (separan cosas de varios renglones).
- `eatenAt.ts`: `day: 'numeric', month: 'numeric'` (UX-148).
- `history.ts`: `mealRowSubtitle` sin "la cuenta daba…" ni "calculada…" (UX-147).

## 4. Flujos

> **Segunda vuelta**, con UX-150 (un día por vez) y UX-151: *qué comiste ayer a la noche*: Historial, tocar el día de ayer en la semana, mirar los últimos renglones (cada uno con su hora y su cantidad a la derecha). *Qué pasó hoy*: Historial, ya está a la vista. *Corregir*: Historial, elegir el día, tocar el registro, "Corregir". *Un día de hace dos semanas*: Historial, ‹ dos veces, tocar el día. La tabla de abajo es de la primera vuelta.

| Tarea | Hoy | Con las propuestas (A) |
|---|---|---|
| Encontrar qué comiste ayer a la noche y cuánto te aplicaste | Historial; buscar "Ayer" entre renglones iguales; tocarlo; leer la última comida y, en el renglón de abajo, la insulina (con la hora repetida) | Historial; desplazar hasta "Ayer"; la comida de las 21:00 con su insulina pegada abajo, sin abrir nada |
| Ver qué pasó hoy | Historial; tocar "Hoy" | Historial: está arriba |
| Corregir una cantidad mal tipeada | Historial; abrir el día; tocar la comida; "Corregir" | Historial; tocar la comida; "Corregir" |
| Cargar una comida y guardarla | Sin cambios (la hoja "Anotar") | Sin cambios; al guardar, aparece arriba del Historial con su insulina pegada |
| Agregar un alimento con foto / cambiar el ratio | Sin cambios | Sin cambios |

## 5. A probar en el iPhone

- **El título del día fijo arriba**: que no quede tapado por la barra de estado ni se vea lo de abajo a través de él en la app instalada. Si se ve mal, recomiendo darle el fondo `paper` hasta el borde de arriba de la pantalla.
- **Un día largo** (más de 10 registros): que el título fijo alcance para saber en qué día estás.
- **Volver del detalle**: que la lista quede en el mismo lugar.
- **Con la letra agrandada**: que "Insulina rápida" y la dosis no se pisen.

## 6. Fuentes consultadas

- Apple, Human Interface Guidelines, Lists and tables: https://developer.apple.com/design/human-interface-guidelines/lists-and-tables
- Nielsen Norman Group, Accordions on Mobile: https://www.nngroup.com/articles/mobile-accordions/
- Nielsen Norman Group, 10 Usability Heuristics: https://www.nngroup.com/articles/ten-usability-heuristics/
- Laws of UX, Jakob, región común y proximidad: https://lawsofux.com/jakobs-law/, https://lawsofux.com/law-of-common-region/, https://lawsofux.com/law-of-proximity/
- GOV.UK Design System, Button: https://design-system.service.gov.uk/components/button/
- ISMP, Error-prone abbreviations list: https://www.ismp.org/recommendations/error-prone-abbreviations-list
- Comunidad de Monzo, pedidos de totales por día en el listado de movimientos (muestra que el total por día se pide en finanzas, donde sí suma algo; acá no): https://community.monzo.com/t/keep-the-daily-amount-visible/35505
- Monzo, cómo arman su listado de actividad ordenado por tiempo: https://monzo.com/blog/how-we-unified-our-customers-activity-on-the-new-home-screen
