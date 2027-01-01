# Revisión 26: la glucosa, protagonista de Hoy

**Actualización:** el usuario prefirió la idea C. Su versión ajustada está en el punto 7; los puntos 1 a 6 son la primera vuelta.

Revisión acotada al encabezado de Hoy (y de `/glucose`, que es la misma página). Pedido del usuario, con una captura de su iPhone: "Dale más protagonismo al kpi de glucemia". Capturas de la app: `scripts/ux-screens/out/rev26-antes/`. Bocetos en imagen: `scripts/ux-screens/out/revision-26/`. Todos los datos son inventados.

## 1. Resumen

**El problema.** La persona abre la app para ver un número, y ese número comparte el lugar. Ocupa menos de la mitad del ancho, al lado queda un hueco vacío, y lo más brillante de la franja de color no es la glucosa: es el botón azul del período elegido.

**La idea: la franja de color es solo de la glucosa.**

1. **UX-260 · El número, dos tercios más grande.** Ocupa casi el triple de superficie y se lee con el teléfono apoyado en la mesa. La flecha crece con él, y la unidad y la hora quedan juntas a su lado.
2. **UX-261 · El período baja al gráfico.** Cambia el gráfico, no la glucosa, así que va con el gráfico. Además pasa a verse como los otros selectores de la app y deja de competir con el número.

**Lo que cuesta:** el gráfico queda un 7 % más bajo.

## 2. Las tres ideas

| | Idea | Boceto | Gana | Arriesga | Gráfico |
|---|---|---|---|---|---|
| **A** | El mismo encabezado, con el número un tercio más grande | `rev26-hoy-a-mas-grande` | El cambio más chico. Nada se mueve de lugar. | El botón azul sigue siendo lo más brillante y queda el hueco del medio. | De 450 a 430 |
| **B** (recomendada) | La franja es solo del número, y el período va con el gráfico | `rev26-hoy-b-solo-el-numero` | Un solo protagonista. Cada cosa está con lo suyo. | El período cambia de aspecto: hay que volver a reconocerlo el primer día. | De 450 a 418 |
| **C** | El número al centro y a todo el ancho | `rev26-hoy-c-pantalla-de-numero` | El número más grande posible, el doble que hoy. | Se lleva casi un cuarto del gráfico, que es lo que dice cómo viene el día. La flecha queda lejos del número. | De 450 a 342 |

El alto del gráfico está en px, en un iPhone de 402 × 874 con la app instalada.

**Recomiendo la B.** El número no se destaca solo por crecer, sino porque lo de al lado deja de gritar. De dónde sale:

- Nielsen Norman: ["Bigger elements stand out more and attract users' attention"](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/), pero con un máximo de dos elementos grandes, y los colores brillantes se guardan para lo importante. Hoy el color brillante lo tiene el período.
- Nielsen Norman, sobre la cercanía: ["Items close together are likely to be perceived as part of the same group"](https://www.nngroup.com/articles/gestalt-proximity/). El período, pegado al gráfico, se lee como parte del gráfico.
- Las vistas de reloj de [Nightscout](https://nightscout.github.io/nightscout/discover/): el valor y la flecha sobre un color que dice el nivel, y la antigüedad cuando la lectura es vieja. De ahí salen B y C.

## 3. Propuestas

### UX-260 · El número, dos tercios más grande

- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: va con UX-261; sola, el gráfico pierde lo mismo y el botón azul sigue compitiendo. **Cambia**: spec §6.10 ("El valor actual") y #142, en el tamaño del número y el lugar de la hora.
- **El problema** (`48-glucosa`, `49-glucosa-baja`): el número, la flecha, la unidad, la hora y el engranaje están repartidos en dos puntas, con un vacío en el medio. La hora, que dice si el número vale, está lejos de él.
- **Recomendación**: el número crece hasta donde entran tres cifras, la flecha y el engranaje. "mg/dL" sigue debajo de la flecha, como pidió el usuario en la revisión 3, y "hace 3 min" va en el renglón de abajo. A la derecha queda solo el engranaje.

**Cada caso**

| Caso | Qué se ve | Boceto |
|---|---|---|
| Dos o tres cifras | El mismo tamaño siempre. Con dos cifras, la flecha y los textos se acercan al número. | `b-dos-cifras`, `b-claro` |
| Baja | Fondo rojo y todo en blanco, como hoy. Sin el período adentro, el rojo es solo del número. | `b-baja`, `b-baja-claro` |
| Muy alta | Fondo naranja, como hoy. | `b-muy-alta` |
| Lectura vieja | Sin color, número gris, sin flecha ni hora. Debajo, "Hace 22 min · puede no ser la actual". | `b-vieja` |
| Actualizando | Igual que la vieja, con "Actualizando…" en ese renglón. | `b-actualizando` |
| No se pudo actualizar | El mensaje va en ese mismo renglón, debajo del número. | Sin boceto |
| Sin lectura | "Hoy" y el mensaje, como ahora. | `b-sin-lectura` |
| Letra agrandada | El número no cambia. La unidad y la hora bajan a un renglón propio. | `b-letra-grande` |
| iPhone chico | El número se achica con el ancho de la pantalla. Sigue siendo más de la mitad más grande que hoy. | `b-pantalla-chica` |

Los nombres de los bocetos llevan adelante `rev26-hoy-`.

**Para implementar**

- `src/index.css`: `--text-hero: clamp(96px, 30vw, 132px)`. Da 120,6 px en 402 de ancho, 117 en 390, 112,5 en 375, 96 en 320 y 132 desde 440. Sigue sin crecer con la letra; actualizar el comentario. Lo usa solo `GlucoseNow`.
- `GlucoseNow.tsx`, el renglón: `relative grid grid-cols-[auto_1fr] grid-rows-[auto_1fr] gap-x-3 pt-1`, sin `min-h-18`, con tres hijos:
  1. **Número**: `row-span-2 -ml-[0.04em] text-hero leading-[0.8] font-semibold tracking-[-0.03em] tabular-nums`. El interlineado de 0,8 saca el aire de arriba y de abajo. El borde de arriba de las cifras queda a la misma altura que hoy, unos 34 px debajo de la zona segura, fuera de lo que iOS difumina (#141).
  2. **Flecha**: en un `span` con `text-hero leading-none`, el ícono con `size-[0.44em] -mt-[0.02em] -ml-[0.07em]` y `strokeWidth={2.5}`. Mide 53 px en 402 y crece con el número.
  3. **Textos**: `col-start-2 self-end flex flex-col text-sm font-medium tabular-nums`, con "mg/dL" y `ago`, en el color `soft`. "mg/dL" pasa de `text-xs` a `text-sm`. El último renglón apoya en la línea base de las cifras.
- Con una lectura vieja no hay flecha ni `ago`: los textos siguen en la segunda fila, así "mg/dL" no sube.
- Con la letra agrandada: `@container` en el `<header>` y, en los textos, `@max-[14rem]:col-span-2 @max-[14rem]:col-start-1 @max-[14rem]:row-start-3 @max-[14rem]:mt-3 @max-[14rem]:flex-row @max-[14rem]:flex-wrap @max-[14rem]:gap-x-2`. El corte va en `rem` para que dependa de la letra: en 402 de ancho actúa desde unos 26 px.
- Los renglones de la lectura vieja y de "No se pudo actualizar.": `mt-3` en lugar de `mt-2`.
- `LatestGlucose.tsx`: `corner` pasa a `absolute -top-1 right-0`. El `<header>` pasa de `pb-3` a `pb-4`. La franja mide 62 + 24 + 4 + 96,5 + 16 = 202,5 (hoy, 230).
- Cargando: la forma gris, `mt-1 h-[calc(var(--text-hero)*0.8)] w-[calc(var(--text-hero)*1.8)]`, para que la franja no cambie de alto cuando llega el número.
- No cambian los colores de nivel, los contrastes de UX-80, el fundido, el texto de VoiceOver ni los cortes de los niveles.

### UX-261 · El período baja al gráfico

- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: nada. **Cambia**: spec §6.10 ("la franja del encabezado" y "El período"), #142 en el lugar del selector, y UX-131, que lo llenaba de azul.
- **El problema** (`48-glucosa`): hay dos bloques azules llenos en la pantalla, el período y "Anotar", y el primero está pegado al número. Además, la app tiene dos selectores distintos para lo mismo: este y el de los formularios de alimentos.
- **Recomendación**: el selector va arriba del gráfico, sobre su fondo, con el aspecto de los formularios: una bandeja y la opción elegida con borde. Así "Anotar" es el único botón lleno de la pantalla.
- **Por qué cambiar UX-131**: se llenó de azul porque, sobre el color de la franja, la opción con borde parecía una calcomanía. Fuera de la franja ese motivo no está.

**Para implementar**

- Sacar el `role="group"` del `<header>` y ponerlo justo después, en `<div className="-mx-4 bg-surface px-4 pt-3">`. Se muestra siempre que no haya lista (`!withList`), también cargando y con error. La franja y este bloque van pegados, sin borde (#143).
- Grupo: `segmented.group`. Opciones: `segmented.option` con `segmented.pressed`, más `px-1 tabular-nums`; las no elegidas, en `text-ink-soft`. Mide 52 de alto y cada opción, 44.
- Borrar `segmented.bare`, `bareOption` y `filled`, y las variantes del selector sobre el rojo de la baja: no las usa nadie más.
- `GlucoseChartPage.tsx`: el `panel` pasa de `pt-3` a `pt-2`.
- VoiceOver: el mismo nombre del grupo y los mismos textos. El foco al cerrar el aviso de guardado sigue yendo al `<header>`.

### El alto del gráfico, con las dos

| Pantalla | Hoy | Con la B | Diferencia |
|---|---|---|---|
| 402 × 874, instalada | 450 | 418 | −32 (7 %) |
| 402 × 874, lectura vieja | 422 | 386 | −36 |
| 390 × 844, instalada | 435 | 405 | −30 |
| 375 × 667, instalada | 319 | 293 | −26 |
| 393 × 659, en Safari | 331 | 301 | −30 |

En todos queda arriba del mínimo de 260, sin desplazar la pantalla. En un iPhone de 375 × 667 dentro de Safari, con sus barras a la vista, la pantalla ya se desplaza hoy; con la B, unos 26 px más.

## 4. Descartado

- **Agrandar el número y dejar el período azul en la franja** (idea A): crece el número, pero lo más brillante de la franja sigue siendo un control.
- **El número centrado, en su primera versión** (idea C; retomada en el punto 7): con 342 de alto, el gráfico pierde 108 de 450. Y Hoy es el gráfico desde #139.
- **Animar el número o hacerlo latir**: las cifras nunca se mueven, para que se lean sin error. Ya estaba decidido en la revisión 3.
- **Pintar el número del color del nivel**: el fondo ya lo dice, y un número de color sobre un fondo de color pierde contraste.
- **Una palabra como "Alta" o "Baja"**: descartada en la revisión 3, porque suena a indicación.
- **Sacar "mg/dL" del encabezado porque está en el gráfico**: el usuario lo pidió ahí, y un valor sin unidad queda incompleto.
- **El período abajo del gráfico**: queda pegado a "Anotar" y es fácil tocar uno por otro.

## 5. A probar en el iPhone

1. **El borde de arriba del número** contra el difuminado de la barra de estado. Si se ve borroso, el `pt-1` del renglón pasa a `pt-2`.
2. **Tres cifras con "hace 12 min"**: que no se corte ni baje de renglón con la letra normal.
3. **La baja al sol**, en modo claro y oscuro.
4. **El selector en modo oscuro**: que la opción elegida se distinga. Si cuesta verla, el texto elegido pasa a `text-accent`.
5. **Letra agrandada al máximo**: que la unidad y la hora bajen debajo del número.

Los bocetos en imagen usan la letra Inter, parecida a la del iPhone pero no igual, con el ancho de las cifras ajustado al medido en el teléfono. Abiertos en el iPhone, los HTML usan la letra real.

## 6. Fuentes consultadas

- Nielsen Norman, jerarquía visual: https://www.nngroup.com/articles/visual-hierarchy-ux-definition/
- Nielsen Norman, cercanía: https://www.nngroup.com/articles/gestalt-proximity/
- Nightscout, vistas de reloj: https://nightscout.github.io/nightscout/discover/
- FreeStyle Libre 3, qué muestra su inicio: https://pro.freestyle.abbott/uk-en/freestyle-portfolio/digital-health-solutions/freestyle-libre-3-app.html
- WCAG 2.2, contraste de lo que no es texto (3:1 para la opción elegida): https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html

## 7. Segunda vuelta: la C ajustada

Lo que dijo el usuario al ver las tres ideas: "Me gusta la C, pero no quiero perder sinceridad en el gráfico. La pierdo?". Después: "Pedile una imagen de la versión C y que achique un poco el kpi".

**¿Se pierde sinceridad?** Los datos no cambian: son las mismas lecturas, la misma escala de 40 a 300 y las mismas horas. Cambia cuán empinada se ve la curva, porque el ancho es el mismo y el alto es menor. Con la C anterior, una subida se veía un 28 % menos alta que hoy y faltaban los números 100 y 150. Con la nueva se ve un 18 % menos alta y están todos los números.

Comparación en imagen: `comparar-c.png` (como está, C anterior y C nueva).

### UX-262 · El número al centro, un poco más chico

- **Prioridad**: Uso diario. **Esfuerzo**: S. **Reemplaza** a UX-260. **Depende de**: UX-261, con un ajuste de espacio. **Cambia**: spec §6.10 ("El valor actual" y "Escala") y #142; la distancia entre números del eje, de #112.
- **Recomendación**: el número baja un 14 % respecto de la C anterior y sigue siendo un 79 % más grande que hoy. Todo lo demás va en un solo renglón debajo: la flecha, la unidad y la hora. Los avisos usan ese mismo renglón, así el gráfico no cambia de alto cuando una lectura queda vieja.

**Alto del gráfico, en px**

| Pantalla | Hoy | C anterior | C nueva | Respecto de hoy | Números del eje |
|---|---|---|---|---|---|
| 402 × 874, instalada (la del usuario) | 450 | 342 | 383 | −67 (15 %) | Todos |
| 390 × 844, instalada | 435 | – | 371 | −64 (15 %) | Todos |
| 393 × 659, en Safari | 331 | – | 283 | −48 (15 %) | Todos |
| 375 × 667, instalada | 319 | – | 270 | −49 (15 %) | Todos; hoy faltan 100 y 150 |

"Todos" son 300, 250, 200, 170, 150, 100 y 80, con la franja de 80 a 170. El mínimo es 260: en 375 × 667 sobran 10 px. En ese teléfono dentro de Safari, con sus barras a la vista, la pantalla ya se desplaza hoy; con la C nueva, unos 35 px más.

**Cada caso**

| Caso | Qué se ve | Boceto | Gráfico en 402 × 874 |
|---|---|---|---|
| Tres cifras | El número al centro y el renglón debajo. El engranaje queda a la derecha, sin tocarse. | `c2-numero-al-centro`, `c2-alta-claro` | 383 |
| Baja, dos cifras | El mismo tamaño, centrado. Fondo rojo y todo en blanco. | `c2-baja` | 383 |
| Muy alta | Fondo naranja. | `c2-muy-alta` | 383 |
| Lectura vieja | Sin color, número gris, sin flecha: "mg/dL · hace 22 min · puede no ser la actual". | `c2-vieja` | 383 |
| Actualizando | Igual, con "mg/dL · actualizando…". | `c2-actualizando` | 383 |
| No se pudo actualizar | Con color y flecha: "mg/dL · hace 3 min · no se pudo actualizar". | `c2-no-actualiza` | 383 |
| Sin lectura | "Hoy" y el mensaje, a la izquierda, como en las otras pestañas. | `c2-sin-lectura` | 468 |
| Letra agrandada | El número no cambia; crece el renglón. | `c2-letra-grande` | 368 |
| iPhone chico | El número se achica con la pantalla. Sigue siendo casi la mitad más grande que hoy. | `c2-pantalla-chica` | 270 (en 375 × 667) |

Los nombres de los bocetos llevan adelante `rev26-hoy-`.

**Para implementar**

- `src/index.css`: `--text-hero: clamp(88px, min(32vw, 16svh), 140px)`. Da 128,6 px en 402 × 874, 124,8 en 390 × 844, 106,7 en 375 × 667 y 105,4 en 393 × 659. El tope por alto es lo que deja lugar al gráfico en las pantallas bajas.
- `GlucoseNow.tsx`, el número: en un `relative pt-1 text-center`, con `block text-hero leading-[0.8] font-semibold tracking-[-0.03em] tabular-nums`. El borde de arriba de las cifras queda donde está hoy (#141).
- El renglón, único para todos los casos: `mt-3 flex min-h-6 flex-wrap items-center justify-center gap-x-2 text-sm font-medium tabular-nums`. La flecha va a 32 px con `-m-1 size-8` y `strokeWidth={2.5}`, en el color del texto; el resto, en un `span` con el color `soft`.
- Los textos, unidos con " · ": "mg/dL", la hora y el aviso. `glucoseStaleLine` pasa a minúscula en este uso, y "No se pudo actualizar." entra al renglón en minúscula y sin punto, seguido de cuándo vuelve a probar si lo hay. Con ese agregado puede ocupar dos renglones: el gráfico baja 20 px, y en 375 × 667 la pantalla se desplaza unos 10.
- `LatestGlucose.tsx`: `corner` con `absolute -top-1 right-0`. El `<header>` sigue con `pb-3`. La franja mide 62 + 24 + 4 + 102,9 + 12 + 24 + 12 = 240,9 (hoy, 230).
- Cargando: la forma gris centrada, `mx-auto mt-1 h-[calc(var(--text-hero)*0.8)] w-[calc(var(--text-hero)*1.8)]`, y debajo `mt-3 h-6` vacío, para que nada salte al llegar el número.
- UX-261 igual, con `pt-2` en lugar de `pt-3` arriba del selector.
- **Los números del eje**: en `ChartScale.tsx`, la distancia mínima a los números de la franja pasa de 24 a 15 px en el gráfico de Hoy. En el gráfico chico del detalle de una comida (`compact`) sigue en 24. Con la franja de 80 a 170, 100 y 150 quedan a 24,1 px en la pantalla del usuario, a 23,2 en 390 × 844 y a 15,4 en 375 × 667: con 24 desaparecerían en casi todas. Con otra franja, un número que quede a menos de 15 px se sigue ocultando, y su línea queda.
- No cambian los colores de nivel, el fundido ni el texto de VoiceOver.

**Qué recomiendo.** Si al usuario le gusta la C, esta versión es la que hay que hacer: conserva la idea y se leen todos los números del gráfico. Si la prioridad es la curva, la B muestra un gráfico 35 px más alto con un número apenas más chico (121 px contra 129).

**A probar en el iPhone**, además del punto 5: en el eje, que 170 con 150 y 100 con 80 se lean como números separados, sobre todo en una pantalla chica.

**Corrección a los bocetos de la primera vuelta**: en `b-letra-grande` se ve el 100 del eje, pero con la regla actual de 24 px no se vería. Si se elige la B, le conviene el mismo cambio a 15.

## 8. Decisiones del usuario

| Propuesta | Decisión | Fecha |
|---|---|---|
| Ideas A, B o C | "Me gusta la C", con el número un poco más chico y sin perder sinceridad en el gráfico. Elegida la C nueva (punto 7), sin tocar los números del eje. | 2027-01-01 |
| UX-260 · El número, dos tercios más grande (idea B) | Reemplazada por UX-262 | 2027-01-01 |
| UX-261 · El período baja al gráfico (ideas B y C) | Elegida | 2027-01-01 |
| UX-262 · El número al centro, un poco más chico (idea C nueva) | Elegida, con las dos correcciones de abajo | 2027-01-01 |

**Correcciones al punto 7** (decisiones #257):

- La distancia mínima a los números de la franja es **14 px, no 15**: con 15, en un iPhone de 375 × 667 con ejercicio en el período, 100 y 150 quedan a 14,5 px y desaparecerían. La escala no cambia y el 40 no se rotula.
- El gráfico del detalle de una comida **no es `compact`**: también pasa a 14. Los 24 px quedan solo para el ejemplo de "Rango objetivo" de Configuración, que es el único `compact`.
