# Revisión 13 de UX: el Historial, de la misma familia que las demás pantallas

Pedido del usuario (2026-12-12), tal cual: "Decirle al diseñador que mejore esta pantalla, que no se parece en nada a las demás. Que la haga linda, estética, que innove. Que sea homogéneo con las demás pantallas."

La pantalla es el Historial con todos los días cerrados (captura del iPhone del usuario). Capturas de `dev` en `scripts/ux-screens/out/rev13/`: `25-historial.png` (días cerrados), `26-historial-hoy-ayer-full.png` (dos días abiertos), y para comparar `14-alimentos.png`, `32-configuracion.png`, `27-comida-detalle.png`, `61-hoy-guardada-glucosa.png`.

Bocetos (HTML, ancho de iPhone; falta pasarlos a PNG, ver al final):
- `docs/ux/bocetos/historial-a-como-ajustes.html`: A, la lista de días y la pantalla de un día.
- `docs/ux/bocetos/historial-b-huella.html`: B, cada día con su huella.
- `docs/ux/bocetos/historial-c-el-dia.html`: C, el Historial abre en un día.

Las propuestas siguen desde la última usada (UX-188, revisión 12).

**Antecedente que se respeta**: en la revisión 7 el usuario pidió sacar ruido (todo lo que no hace falta, más las diferencias que no significan nada) y rechazó lo que sumaba elementos (la semana con puntos, los conteos). Ese pedido sigue. Lo que cambia ahora es que la pantalla, de tanto sacar, quedó **desnuda**: sin la tarjeta, la flecha ni el ritmo que tienen todas las demás, y por eso se ve como de otra app. La respuesta no es volver a sumar datos, sino ponerle **la misma forma** que ya tienen Configuración y Alimentos.

## 1. Resumen

**Lo que decidió el usuario (2026-12-12):** se hace el **camino A** (los días en tarjetas, como Configuración). Quedan elegidas todas las propuestas de ese camino: **UX-189, UX-190, UX-191 (con los textos con aire), UX-192, UX-193 y UX-194**. Después pidió, tal cual, "Pregúntale al diseñador si puede mejorar la ux": de esa pasada salen **UX-195** (una sola fila por anotación) y **UX-196** (después de borrar, volver al día), que se suman al camino A (§3d). Los conceptos B y C quedan como antecedente.

1. **UX-189, Los días en tarjetas, como Configuración** (recomendada, concepto A): los días van en tarjetas blancas, agrupadas por semana ("Esta semana", "Semana pasada"), con el nombre del día a la izquierda, la fecha en gris a la derecha y la flecha al final, igual que cada renglón de Configuración.
2. **UX-190, Cada día se abre en su pantalla**: tocar un día lleva a "Sábado 12/12", con sus registros en una tarjeta como la lista de Alimentos. Se acaba el desplegable que empuja la lista para abajo.
3. **UX-191, Un solo número de insulina por renglón**: sale "la cuenta daba 8,55" y "calculada 6,62" de la lista; queda la insulina que te pusiste, con la palabra "unidades". Dos números de dosis en el mismo renglón se pueden confundir.
4. **UX-192, "Ver días anteriores" como un renglón más**: deja de ser el botón con borde que hoy es lo más llamativo de la pantalla.
5. **UX-193, El texto de cuando no hay nada, al día**: hoy dice que la primera comida "se carga desde Comida", una pantalla que ya no existe.
6. **UX-194, Cargando y error con la misma forma**: mientras carga, la tarjeta gris del mismo tamaño; si falla, el aviso dentro de la tarjeta.

Por prioridad: **Seguridad** 1 (UX-191), **Uso diario** 3 (UX-189, UX-190, UX-193), **Identidad** 0, **Pulido** 2 (UX-192, UX-194). UX-189 es también la propuesta de identidad del pedido: la homogeneidad es lo que hace que la app se sienta una sola.

## 2. Identidad y sistema visual

No cambia el sistema de las revisiones 1, 3 y 5 (personalidad "robusta, confiable, un poco amigable"; paleta, letra y bordes de `src/index.css`). Esta revisión **aplica** ese sistema a la única pantalla de pestaña que no lo usaba. Lo que la hace homogénea, en palabras:

- **Fondo crema y contenido en tarjetas blancas**: así son Alimentos (la lista), Configuración (los grupos) y el detalle (los alimentos). El Historial es hoy la única pantalla donde el contenido flota sobre el fondo sin contenedor.
- **Títulos de grupo en mayúsculas chicas y grises**: los de Configuración ("DOSIS", "INSULINAS"). Un "título de grupo" es el rótulo chico que nombra un bloque de renglones.
- **La flecha a la derecha, en gris claro**: en iPhone, la flecha a la derecha dice "esto abre otra pantalla" (Apple la llama indicador de detalle). Hoy el Historial la pone a la izquierda y apuntando para abajo al abrirse, que en el iPhone quiere decir "esto se despliega acá".
- **Renglones de un solo alto**: los mismos de Configuración, con una línea fina entre ellos que arranca donde arranca el texto.
- **Una columna de valores a la derecha**: en Alimentos, los HC; en Configuración, el valor; en el Historial, la fecha del día y, dentro del día, la insulina.

### Para implementar

- Contenedor: `group` de `styles.ts` (`rounded-card border border-line bg-surface`, `divide-y divide-line`). Títulos: `groupTitle` (13 px, `text-ink-soft`, mayúsculas). Renglones de día: `valueRow.row`, `valueRow.label`, `valueRow.value` y `valueRow.chevron` (el `ChevronRight` que ya usa Configuración).
- Contraste: `ink-soft` #535862 sobre `surface` #ffffff, 7,2:1; `ink` sobre `surface`, 17,4:1; la flecha `line-strong` #82868e sobre blanco, 3,7:1 (pasa el 3:1 de un elemento gráfico, WCAG 2.2 1.4.11). Modo oscuro: los mismos tokens, sin cambios.
- Separación: 24 px entre grupos, 8 px entre el título de grupo y su tarjeta (igual que Configuración).

## 3. Propuestas

### UX-189 — Los días en tarjetas, como Configuración

**Cambio posterior (2026-12-12, a pedido del usuario, decisiones #213):** "Esta semana" y "Semana pasada" quedan; los días más viejos se agrupan por mes ("Noviembre", "Diciembre 2025") en vez de por semana con sus fechas.

- **Pantallas**: Historial, días cerrados (captura del usuario; `scripts/ux-screens/out/rev13/25-historial.png`); para comparar, `32-configuracion.png` y `14-alimentos.png`.
- **Qué se observa** (lo que vería un director de diseño en dos segundos):
  - Es la única pantalla de pestaña **sin tarjeta**: siete renglones sueltos sobre el fondo, con mucho aire entre ellos y nada que los contenga. Se ve como un borrador.
  - **Lo más fuerte de la pantalla es "Ver más"**: un botón con borde, de ancho completo, más llamativo que los días. La jerarquía está al revés.
  - **La flecha a la izquierda** no se usa en ninguna otra lista de la app (en Configuración va a la derecha) y en el iPhone se lee como "desplegar".
  - **"12/12 - Sábado"**: el guión y la fecha adelante hacen que el comienzo de cada renglón sea casi igual ("12/12", "11/12", "10/12"), y lo que distingue al día (el nombre) queda en el medio, sin alinear.
  - Desde la mitad de la pantalla para abajo, vacío. No está mal en sí, pero junto con lo anterior da sensación de pantalla sin terminar.
- **Por qué importa**: consistencia (heurística 4 de NN/g: "los usuarios no deberían tener que preguntarse si palabras, situaciones o acciones distintas significan lo mismo", https://www.nngroup.com/articles/ten-usability-heuristics/); ley de Jakob, la gente espera que la app funcione como las que ya conoce, y la lista agrupada en tarjetas es la de Ajustes del iPhone (https://lawsofux.com/jakobs-law/); ley de la región común, lo que está dentro de un mismo contenedor se lee como un grupo (https://lawsofux.com/law-of-common-region/); efecto estético-usabilidad, lo que se ve cuidado se siente más fácil (https://lawsofux.com/aesthetic-usability-effect/). Apple HIG, listas y tablas: https://developer.apple.com/design/human-interface-guidelines/lists-and-tables.

**Los tres conceptos**

| | A. Como Configuración (seguro) | B. Cada día con su huella (audaz) | C. El Historial abre en un día (rompe) |
|---|---|---|---|
| **Cómo es** | Días en tarjetas blancas, una por semana, con su título ("ESTA SEMANA", "SEMANA PASADA", "DEL 23/11 AL 29/11"). Cada renglón: "Sábado" a la izquierda, "12/12" en gris a la derecha, flecha ›. Tocar un día abre su pantalla (UX-190). | Lo mismo que A, y debajo del nombre de cada día una línea fina de 0 a 24 h con una marca por cada cosa anotada, en su hora: las mismas marcas del gráfico de Hoy (vacía para comida o rápida, llena para la lenta). | No hay lista: el Historial abre en ayer (o en hoy si ya hay algo), con una banda gris arriba como la de Hoy, el nombre del día y ‹ › para pasar de día. Debajo, el gráfico de la glucosa de ese día y la tarjeta con sus registros. Tocar la fecha abre un calendario del mes en una hoja. |
| **De dónde sale** | Ajustes del iPhone y Configuración de esta app (lista agrupada en tarjetas); la app Fitness agrupa los entrenamientos por período con un título por grupo (https://iphonelife.com/content/how-to-view-sort-your-apple-watch-workout-history). | Los anillos del historial de Fitness y el calendario de contribuciones de GitHub: una forma chica que dice "cómo fue el día" sin leer números. Se reinventa como una línea de horas, que es lo que se busca acá ("ayer a la noche"). | La vista diaria de Salud del iPhone y el informe diario de las apps de los sensores: un día por pantalla, con su gráfico y sus registros; y la banda de Hoy, para que las dos pestañas sean hermanas. |
| **Qué gana** | La pantalla queda de la misma familia que Configuración y Alimentos, sin agregar ningún dato. Los nombres de los días alinean a la izquierda y las fechas a la derecha: dos columnas limpias. La semana da un marco para ubicarse ("el jueves de la semana pasada"). | Se encuentra "la cena de ayer" sin abrir nada: la marca está cerca del borde derecho. Cada día tiene una forma propia, y la pantalla gana personalidad con lo que ya es de la app (las marcas del gráfico). | Las dos pestañas principales se parecen entre sí. Se ve la glucosa del día junto a lo que se comió, que es lo que la persona quiere entender. Es la propuesta más original. |
| **Qué arriesga** | Es la menos sorprendente: linda y ordenada, pero no "wow". Abrir un día pasa a ser ir a otra pantalla (un paso de ida y otro de vuelta). | Suma un elemento por renglón, justo lo que el usuario rechazó en la revisión 7 (ruido). Las marcas son chicas y no se pueden tocar una por una. Con dos cosas a la misma hora, se pisan. | Para ir a un día de hace dos semanas hacen falta varios toques o el calendario. Parecido al "Un día por vez" que se descartó en la revisión 7 (sin la semana con puntos, pero con flechas y gráfico). Es la más cara de construir. |

- **Recomendación: A.** Es la que responde exactamente al pedido (homogénea, linda, ordenada) sin contradecir lo que el usuario pidió en la revisión 7 (nada de datos de más). La "innovación" acá está en tomar la gramática que la app ya tiene y que funciona, y llevarla a la única pantalla que la había perdido. B es la evolución natural si después de usar A se extraña ver "qué pasó" sin abrir el día: se le puede agregar la huella más adelante sin tocar nada más. C la dejaría para cuando la app tenga más cosas por día (por ejemplo, ejercicio y glucosa juntos), porque cambia cómo se navega.
- **Cómo queda (A)**:
  - Título "Historial", como hoy.
  - Grupos por semana, de lunes a domingo (como el calendario argentino). Títulos: "Esta semana", "Semana pasada" y, desde ahí, "Del 23/11 al 29/11" (en mayúsculas por el estilo, como en Configuración). Si la semana es de otro año, "Del 29/12/2025 al 04/01/2026".
  - Cada día, un renglón: el nombre del día a la izquierda ("Sábado", en tinta, peso normal), la fecha a la derecha ("12/12", gris, cifras del mismo ancho) y la flecha ›. Sin "Hoy" ni "Ayer", como decidió el usuario (#186): todos los días con el mismo formato.
  - Solo aparecen los días con algo anotado (como hoy). Una semana sin nada no tiene grupo.
  - VoiceOver: "Sábado 12 de diciembre" y el aviso de que abre otra pantalla (lo dice solo, por ser un link).
- **Prioridad**: Uso diario (y la identidad que pide el usuario). **Esfuerzo**: M. **Depende de**: UX-190.
- **Cambia**: la decisión #186 (el día se escribe "Sábado" y "12/12" en dos columnas, en lugar de "12/12 - Sábado" en un renglón; siguen los ceros, que mantienen la columna de fechas alineada, y sigue sin negrita ni conteos) y spec §6.7 (lista agrupada por semana).

#### Para implementar

- `HistoryPage.tsx`: en lugar de la `ul` actual, una sección por semana: `<h2 className={groupTitle}>` + `<ul className={group}>`, separadas con `gap-6` (24 px); título a tarjeta `gap-2`.
- Agrupar en `src/features/meals/history.ts` (no es cuenta de HC ni de dosis, no va en `domain/`): `groupDaysByWeek(days, now)`, semana de lunes a domingo según el día de Buenos Aires, con `eatenAt.ts` para los textos ("Esta semana", "Semana pasada", "Del 23/11 al 29/11"). Con la paginación actual, la última semana puede llegar incompleta: al cargar más días se completa el mismo grupo (misma clave de semana), sin título repetido.
- Renglón del día: un `Link` a `/history/day/2026-12-12` con `valueRow.row` (`min-h-13`), `valueRow.label` con el día de la semana, `valueRow.value` con `dd/mm` (`tabular-nums`) y `ChevronRight` en `valueRow.chevron`. `aria-label` "Sábado 12 de diciembre".
- `MealDayGroup.tsx` y `DisclosureIcon` dejan de usarse en el Historial (siguen en "Más opciones").

### UX-190 — Cada día se abre en su pantalla

- **Pantallas**: Historial con días abiertos (`26-historial-hoy-ayer-full.png`).
- **Qué se observa**: al abrir un día, sus registros se meten entre los días y empujan todo para abajo; con dos días abiertos la lista se vuelve una pared, y no hay borde que diga dónde termina un día y empieza el otro. Va contra la regla de que nada empuja la pantalla.
- **Por qué importa**: Apple reserva la flecha a la derecha para ir a otra pantalla, y Configuración, Alimentos y el detalle ya funcionan así (HIG, listas y tablas, arriba). Una pantalla por día da un título claro ("Sábado 12/12") y un "‹ Historial" para volver, igual que el detalle de un alimento.
- **Propuesta**:
  - Ruta nueva del día: arriba "‹ Historial"; título "Sábado 12/12" (el tamaño de título de pantalla); debajo, **una tarjeta blanca** con los registros del día, del más reciente al más viejo, con el renglón nuevo de UX-191 (qué fue a todo el ancho, la hora y los HC debajo, la insulina a la derecha).
  - Tocar un registro abre el detalle, como hoy. En el detalle, el link de volver dice **"‹ Sábado 12/12"** y vuelve al día.
  - "‹ Historial" vuelve a la lista en la misma posición.
  - Si el día quedó vacío (se borró lo único que tenía), "No hay nada anotado este día." en gris y "‹ Historial".
- **Por qué no se queda el desplegable**: dentro de una tarjeta, abrir un día obligaría a meter una lista dentro de otra lista; queda más chico, más angosto y más confuso. Ir a otra pantalla es lo que el iPhone hace siempre en este caso. Es un toque más para volver, y la experiencia es más clara.
- **Prioridad**: Uso diario. **Esfuerzo**: M. **Depende de**: nada (UX-189 depende de esta).
- **Cambia**: #172 (ya no hay días plegados y abiertos: cada día es su pantalla) y spec §6.7 (ruta del día, el link de volver del detalle y el scroll al volver).

#### Para implementar

- Ruta `/history/day/:day` (`DayPage.tsx` en `features/meals/pages/`), con la pestaña Historial marcada (`appTabs.ts`). La lectura del día: los registros de la lista ya cargados si están; si se entra por URL, una lectura nueva por rango de `eaten_at` del día de Buenos Aires (en `api.ts` y `queries.ts`; sin backend nuevo).
- Tarjeta: `ul` con `rounded-card border border-line bg-surface px-4 divide-y divide-line` (la misma de Alimentos) y `MealListItem` dentro.
- El detalle recibe en el estado de navegación de dónde viene (`fromDay: '2026-12-12'`) para el texto del link de volver; sin estado, "‹ Historial" como hoy.
- El scroll de la lista se restaura al volver, como hoy con el detalle (`ScrollRestoration`). Desaparece `openDaysFromState`/`toggledDays`.

### UX-191 — Un solo número de insulina por renglón

- **Pantallas**: día abierto (`26-historial-hoy-ayer-full.png`).
- **Qué se observa**: "Arroz largo fino, Banana / 99 g de HC · calculada 6,62" con "7 unidades" a la derecha: dos números de dosis en el mismo renglón, uno chico y gris, otro grande. En la comida de las 17:26, "la cuenta daba 8,55" sin insulina a la derecha. Ya se había propuesto (UX-147, revisión 7) y quedó para más adelante.
- **Por qué importa**: la dosis se tiene que leer sin error, y dos cifras de dosis juntas invitan a leer la que no es (guía de factores humanos de la FDA, presentar un solo valor por decisión; ISMP, siempre la palabra completa "unidades": https://www.ismp.org/recommendations/error-prone-abbreviations-list). Además es ruido (heurística 8 de NN/g).
- **Propuesta**: el renglón dice qué fue y, debajo en gris, solo "99 g de HC" (o "Sin conteo"). A la derecha, solo la insulina que te pusiste, con "unidades" debajo. "La cuenta daba…" sigue en el detalle, donde está el resumen oscuro.
- **Textos con aire** (pedido del usuario al ver los bocetos, 2026-12-12: "que mejores la disposición de los textos que quedan muy acotados"): en la primera versión, la hora ocupaba una columna fija a la izquierda y la insulina otra a la derecha, y los nombres quedaban apretados en el medio, partidos en dos renglones ("Yogur bebible de frutilla, / Pan lactal integral"). Ahora cada registro tiene **dos columnas**, no tres:
  - **Izquierda, a todo el ancho**: qué fue ("Arroz largo fino, Banana"), y debajo, en gris, la hora y los HC juntos: **"16:40 · 99 g de HC"**. Una insulina sola: "Insulina rápida" y debajo "17:26". Una comida sin conteo: su descripción y "13:05 · Sin conteo".
  - **Derecha**: la insulina ("7" y debajo "unidades"), centrada en el alto del renglón.
  - El nombre gana el lugar de la hora y en la mayoría de los casos entra en un renglón; si es muy largo, hasta dos y se corta con "…". Cada registro mide lo mismo cuando entra en un renglón, así la lista tiene un ritmo parejo.
  - Así se escriben también los movimientos en Mercado Pago o en Wallet: qué fue arriba, la hora chica abajo, el importe a la derecha. La hora no se pierde: es lo primero que se lee del renglón gris y va con cifras del mismo ancho.
  - Lo mismo en los otros dos conceptos (el día del concepto C también usa esta tarjeta). En B, cada día suma un poco más de aire entre el nombre y su huella. En C, el nombre del día arriba baja un escalón de tamaño para que "Miércoles 09/12" entre cómodo entre las flechas.
- **Tamaño de la insulina**: igual que el valor de la derecha en Alimentos (seminegrita, del tamaño del texto común, "unidades" chico debajo). Hoy es un poco más grande que todo lo demás; al pasar a la tarjeta, se alinea con la familia. Sigue en seminegrita y es lo único en negrita de la columna derecha, así que se encuentra igual.
- **Prioridad**: Seguridad. **Esfuerzo**: S. **Depende de**: nada.
- **Cambia**: spec §6.7 (la fila de la lista: "el HC total, la dosis calculada…").

#### Para implementar

- `history.ts`: `mealRowSubtitle` devuelve solo `formatCarbs(...) + ' de HC'` o "Sin conteo"; sin "la cuenta daba" ni "calculada". `mealRowLabel` (VoiceOver) igual.
- `MealListItem.tsx`: el número de la derecha de `font-display text-xl leading-6` a `text-base font-semibold tabular-nums` (como `FoodListItem.tsx`); "unidades" `text-xs text-ink-soft`.
- Disposición del renglón: `grid grid-cols-[1fr_auto] items-center gap-x-4 py-3.5 min-h-16` (64 px). Sale la columna de la hora. Izquierda: el nombre `line-clamp-2 break-words` (como hoy) y debajo `text-sm text-ink-soft tabular-nums` con `${formatEatenTime(eaten_at)} · ${subtitle}` (sin subtítulo, solo la hora). El orden de lectura de VoiceOver (`mealRowLabel`) no cambia: sigue empezando por la hora.

### UX-192 — "Ver días anteriores" como un renglón más

- **Pantallas**: `25-historial.png`, captura del usuario.
- **Qué se observa**: "Ver más" es un botón con borde de ancho completo, lo más visible de la pantalla, y no dice "más qué".
- **Propuesta**: el último renglón de la última tarjeta, en el color de la app: **"Ver días anteriores"**. Mientras carga, "Cargando…" en gris en el mismo lugar. Si falla, debajo de la tarjeta, el aviso de siempre ("No se pudo cargar…") y el mismo renglón sirve para reintentar. Cuando no hay más, el renglón no está.
- **Por qué importa**: jerarquía (Refactoring UI: una acción secundaria no debería ganarle al contenido); texto que dice lo que hace (GOV.UK, botones: https://design-system.service.gov.uk/components/button/).
- **Prioridad**: Pulido. **Esfuerzo**: S. **Depende de**: UX-189.

#### Para implementar

- `HistoryPage.tsx`: un `li` más en la `ul` del último grupo, con `groupRow` (`text-accent`, 52 px) y el mismo `onClick`/`disabled` de hoy.

### UX-193 — El texto de cuando no hay nada, al día

- **Pantalla**: Historial sin registros (no tiene captura; se lee en `HistoryPage.tsx`).
- **Qué se observa**: dice "Acá van a aparecer tus comidas. La primera se carga desde Comida.". La pantalla "Comida" ya no existe: se anota desde "Anotar", en Hoy. Además habla solo de comidas, y el historial también muestra insulinas.
- **Propuesta**: centrado en el lugar de las tarjetas, en gris: **"Todavía no anotaste nada."** y debajo **"Lo que anotes en Hoy va a aparecer acá."**.
- **Por qué importa**: heurística 2 de NN/g, hablar el idioma de la persona y lo que ve hoy en pantalla.
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: nada.
- **Cambia**: spec §6.7 si cita el texto.

### UX-194 — Cargando y error con la misma forma

- **Qué se observa**: mientras carga, tres barras grises sueltas; con error, el aviso y "Reintentar" sueltos. Con UX-189 la pantalla cargada tiene título de grupo y tarjeta: lo que carga tiene que tener la misma silueta, para que nada salte.
- **Propuesta**: mientras carga, una tarjeta gris del alto de seis renglones con un título de grupo gris corto encima. Con error, el aviso de error y "Reintentar" como hoy, pero alineados con las tarjetas.
- **Prioridad**: Pulido. **Esfuerzo**: S. **Depende de**: UX-189.

#### Para implementar

- `LoadingShapes` con una sola forma `h-78` (6 × 52 px) y `rounded-card`; encima, una forma `h-4 w-24` en la posición del título de grupo.

## 3d. Mejoras de UX sobre el camino A (2026-12-12)

Recorriendo A como lo usaría la persona (buscar la cena de ayer, editarla, borrar algo), aparecen dos cosas que se pueden hacer mejor sin sumar nada a la pantalla.

### UX-195 — Una sola fila por anotación

- **Pantalla**: la del día (UX-190); boceto `historial-a-como-ajustes.html`, segundo teléfono.
- **Qué se observa**: una comida y la rápida que se anotó con ella son dos filas con la misma hora ("17:26 Alfajor…, 128 g de HC" y "17:26 Insulina rápida, 8 unidades"), y las dos abren **el mismo detalle** desde M24 (UX-188). En la lista parecen dos cosas distintas; al tocar cualquiera aparece lo mismo. Es una sorpresa y duplica renglones.
- **Por qué importa**: heurística 4 de NN/g (lo mismo se muestra igual en todos lados: si el detalle es uno, la fila es una) y heurística 8 (sin repetir); ley de proximidad, lo que va junto se ve junto (https://lawsofux.com/law-of-proximity/). En la revisión 7 se pidió "lo que se anotó junto, se ve junto" (UX-146) y quedó afuera porque rompía la columna de horas; con la hora debajo del nombre (UX-191) ya no rompe nada.
- **Propuesta**: lo que se anotó a la misma hora con una comida va en **una fila**:
  - Izquierda: los alimentos (o la descripción de una comida sin conteo) y debajo "17:26 · 128 g de HC".
  - Derecha: la insulina rápida que se anotó con ella, "8" y "unidades". Sin rápida, la derecha queda vacía, como hoy.
  - **La lenta nunca se junta**: si a esa hora también hay una lenta, va en su propia fila, "Insulina lenta" con su número. Así un número de la derecha en una fila de comida es siempre la rápida, y una lenta nunca se puede leer como la rápida de una comida.
  - Una insulina sola (sin comida a esa hora) sigue con su fila: "Insulina rápida" (o la marca elegida) y debajo la hora.
  - VoiceOver lee la fila entera: "17:26. Alfajor de chocolate, Arroz largo fino, Banana. 128 g de HC. Insulina rápida, 8 unidades.".
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: UX-190 y UX-191.
- **Cambia**: spec §6.7 ("En el historial siguen siendo renglones separados (la comida y su insulina)", de M24) y UX-146 de la revisión 7 (descartada entonces; vuelve en esta forma).

#### Para implementar

- `history.ts`: al armar el día, juntar en una fila la comida (contada o sin conteo) con la rápida del mismo `eaten_at` exacto (la misma carga, como ya usa `inEntryOrder`); la lenta queda aparte. Una carga vieja con dos rápidas a la misma hora: sin juntar (como no se puede editar, §6.7, se muestra como hoy). Una comida de antes de M18 con `applied_dose_units` ya trae su dosis: se muestra esa.
- `MealListItem.tsx` recibe la fila (comida + rápida opcional) y lleva al detalle de la comida; `mealRowLabel` suma "Insulina rápida, N unidades." (con la marca si hay, #193).

### UX-196 — Después de borrar, volver al día

- **Pantallas**: detalle, "Borrar" (`31-comida-borrar.png`).
- **Qué se observa**: hoy, después de borrar, se vuelve a la lista del Historial, arriba de todo. Con el día como pantalla propia (UX-190), eso saca a la persona de donde estaba: si estaba limpiando el viernes, tiene que volver a buscarlo.
- **Propuesta**: al borrar, se vuelve **a la pantalla del día**, que ya no muestra lo borrado. Si era lo único del día, se vuelve a la lista (el día ya no está), en la misma posición. Si el detalle se abrió desde una marca del gráfico de Hoy, se vuelve a Hoy, como ahora.
- **Por qué importa**: heurística 3 de NN/g (control y libertad) y el criterio de M24 de quedarse donde se estaba al editar (UX-183); lo mismo al borrar.
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: UX-190.
- **Cambia**: spec §6.7 ("Abre arriba … después de borrar").

#### Para implementar

- En el borrado del detalle, si el estado de navegación trae `fromDay`, `navigate(-1)` (vuelve al día, que se vuelve a leer al invalidar la lista); si el día quedó sin registros, la pantalla del día hace `navigate('/history', { replace: true })` y la lista recupera su scroll.

### Pasada de detalle (lo que marcaría un director de diseño)

- **Historial hoy** (captura del usuario): sin contenedor; flecha a la izquierda; "Ver más" como protagonista; el guión de "12/12 - Sábado" es un signo de máquina, no de calendario; el texto empieza a 28 px del borde (después de la flecha) mientras el título empieza a 16: dos márgenes izquierdos distintos. Todo eso lo resuelven UX-189 y UX-192.
- **Día abierto** (`26-…-full.png`): la hora va en negrita y el nombre en normal, bien; pero la hora y "7" no comparten línea base con el nombre (están alineados arriba, y el "7" es más grande, así que flota). La sangría del día abierto (28 px) no coincide con nada. Con dos días abiertos no se sabe dónde termina uno. Lo resuelven UX-190 y UX-191.
- **Alimentos** (`14-alimentos.png`): la referencia de esta revisión. Un detalle: el valor de la derecha ("58,0 g") y su pie ("cada 100 g") están bien alineados a la derecha; en el Historial nuevo, "unidades" tiene que ir igual.
- **Configuración** (`32-configuracion.png`): la otra referencia. Bien.
- **Detalle** (`27-comida-detalle.png`): coherente con la propuesta; solo cambia el texto del link de volver cuando se viene de un día (UX-190).
- **Hoy** (`61-hoy-guardada-glucosa.png`): tiene su banda de color arriba y es distinta a propósito (es la pantalla de la glucosa). No se propone copiarla en el Historial salvo en el concepto C.

## 4. Flujos

| Tarea | Hoy | Con las propuestas |
|---|---|---|
| Encontrar qué comiste ayer a la noche y cuánto te aplicaste | Historial; tocar "11/12 - Viernes"; el día se despliega entre los demás; leer el último renglón, que tiene dos números de dosis ("calculada 6,62" y "7"). | Historial; "Esta semana", tocar "Viernes"; se abre "Viernes 11/12" con su tarjeta; el renglón de las 21:00 con un solo número, "5,39 unidades". "‹ Historial" para volver. |
| Corregir una cantidad mal tipeada | Historial; abrir el día; tocar el registro; "Editar". | Historial; tocar el día; tocar el registro; "Editar"; al guardar, el detalle; "‹ Viernes 11/12" vuelve al día. |
| Ver un día de hace dos semanas | Desplazar entre renglones iguales, quizás "Ver más". | Bajar hasta el grupo "Del 23/11 al 29/11"; el título de semana ayuda a ubicarse. |
| Cargar una comida, agregar un alimento con foto, cambiar el ratio | Sin cambios. | Sin cambios. |

## 5. A probar en el iPhone

- Que los títulos de semana ("ESTA SEMANA") se lean bien al sol, en gris chico; si cuestan, subirlos a seminegrita como en Configuración (ya lo son).
- Ir y volver: lista, día, detalle, "Editar", guardar, volver al día y a la lista, y que la lista quede en la misma posición.
- Con la letra agrandada: que "Miércoles" y "09/12" entren en un renglón; si no, la fecha baja (como el valor de Configuración, que nunca se corta).
- Modo oscuro: que las tarjetas se distingan del fondo como en Configuración.

## 6. Fuentes consultadas

- NN/g, 10 heurísticas (consistencia y estándares; diseño estético y minimalista): https://www.nngroup.com/articles/ten-usability-heuristics/
- Apple HIG, listas y tablas: https://developer.apple.com/design/human-interface-guidelines/lists-and-tables
- Laws of UX: ley de Jakob https://lawsofux.com/jakobs-law/, región común https://lawsofux.com/law-of-common-region/, efecto estético-usabilidad https://lawsofux.com/aesthetic-usability-effect/
- La app Fitness agrupa el historial de entrenamientos por período: https://iphonelife.com/content/how-to-view-sort-your-apple-watch-workout-history
- ISMP, abreviaturas propensas a error: https://www.ismp.org/recommendations/error-prone-abbreviations-list
- GOV.UK Design System, botones: https://design-system.service.gov.uk/components/button/
- WCAG 2.2, contraste de elementos gráficos (1.4.11): https://www.w3.org/TR/WCAG22/

## 7. Verificación (2026-12-12)

Capturas de antes: `scripts/ux-screens/out/rev13/`. Después: `scripts/ux-screens/out/rev13-verif/` (estados `historial`, `historial-dia`, `comida-detalle`, `insulina-detalle`, `sin-conteo-detalle`, `comida-borrar` y `detalle-editar`; todos se capturaron sin errores). Se comparó también con el boceto `docs/ux/bocetos/historial-a-como-ajustes.png`.

| Propuesta | Resultado | Dónde se ve |
|---|---|---|
| UX-189, días en tarjetas por semana | Cumplida. "Esta semana" y "Semana pasada", el día a la izquierda, la fecha en gris a la derecha con la flecha; igual que el boceto. | `rev13-verif/25-historial.png` |
| UX-190, cada día en su pantalla | Cumplida. "‹ Historial", "Viernes 11/12" y una tarjeta blanca con los registros; el detalle vuelve con "‹ Viernes 11/12" (o "‹ Sábado 12/12"). | `26-historial-dia.png`, `27-comida-detalle.png`, `28-insulina-detalle.png`, `29-sin-conteo-detalle.png` |
| UX-191, un solo número de insulina | Cumplida. Ya no aparece "calculada" ni "la cuenta daba"; la hora y los HC van juntos debajo del nombre; el número de la derecha es del tamaño del texto común, en seminegrita. | `26-historial-dia.png` (antes: `rev13/26-historial-hoy-ayer.png`) |
| UX-192, "Ver días anteriores" como renglón | Cumplida. Último renglón de la última tarjeta, en el color de la app. | `25-historial.png` |
| UX-193, el texto de cuando no hay nada | Cumplida en el código ("Todavía no anotaste nada." / "Lo que anotes en Hoy va a aparecer acá."); no hay captura de este estado. | `HistoryPage.tsx` |
| UX-194, cargando con la misma forma | Cumplida en el código (título de grupo y tarjeta de seis renglones); no hay captura de la carga. | `HistoryPage.tsx` |
| UX-195, una sola fila por anotación | Parcial: está en el código (la comida y su única rápida a la misma hora se juntan; la lenta va aparte), pero los datos de demo no tienen una comida con su rápida anotada aparte, así que ninguna captura lo muestra. | `history.ts` |
| UX-196, volver al día después de borrar | Cumplida en el código (vuelve al día; si quedó vacío, a la lista); no se puede capturar porque el script no borra. | `DeleteEntrySection.tsx`, `history.ts` |

**Pasada de detalle sobre lo nuevo**

- La lista de días se ve de la misma familia que Configuración: márgenes iguales a los dos lados, fechas alineadas a la derecha con cifras del mismo ancho, flechas en una columna. Bien.
- El renglón del día respira: los nombres largos ("Dos empanadas de carne y un café con leche") ocupan dos renglones sin pisar la columna de la insulina, y "unidades" queda alineado a la derecha con su número, como en Alimentos.
- La pantalla del día no muestra con la captura "completa" todo el contenido: el script corta en el alto de la pantalla porque el desplazamiento es interno (pasaba lo mismo antes). No es un problema de la app, pero impide ver el final del día en la captura.
- En el detalle de hoy, el link de volver dice "‹ Sábado 12/12" y el título "Hoy, 17:28". No es un error (el título ya decía "Hoy" y la lista no lo usa por #186), y se entiende; no se propone cambiar.
- Contrastes: los mismos tokens de Configuración (ver la sección 2, "Para implementar"); nada nuevo.

**Retoques**: ninguno en la app. En el script de capturas, dos que ayudarían a verificar lo que hoy no se ve: un estado con el día de hoy (o una comida de demo con su rápida anotada aparte, para ver UX-195) y la captura completa de la pantalla del día con su desplazamiento interno.

**A probar en el iPhone**: una comida con su rápida en la misma anotación se ve en una sola fila, y una lenta a la misma hora queda aparte; borrar desde un día vuelve a ese día, y borrar lo único de un día vuelve a la lista en la misma posición; ir y volver lista, día, detalle, "Editar" y guardar; con letra agrandada, "Miércoles" y "09/12" en un renglón; modo oscuro de las tarjetas.
