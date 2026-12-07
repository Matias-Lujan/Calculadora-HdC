# Revisión 6 de UX: el ejercicio en el gráfico (M22, tanda 3)

El pedido (plan, M22, punto 3): "el `ux-designer` propone cómo se ve el ejercicio en el gráfico de Hoy (en cualquier día), el usuario elige y se implementa". Los entrenamientos ya llegan solos desde el Apple Watch (tanda 2) y son solo para ver: no entran al cálculo ni cambian la dosis (decisiones #171).

Respuesta corta: **el ejercicio tiene que aparecer en el mismo lugar que la glucosa que lo acompañó.** La pregunta que la persona se hace es "¿por qué bajé a las 19?", y la respuesta tiene que estar a la vista, detrás de la curva, sin tocar nada. Recomiendo el concepto B: mientras duró el entrenamiento, el fondo del gráfico se tiñe de un violeta suave, y una cinta en el piso lo marca y se toca para ver el detalle.

Capturas de hoy: `scripts/ux-screens/out/m22-t3/` (WebKit, iPhone 15; el gráfico en 6 h, 24 h y "Día", al arrastrar, con la glucosa baja y el detalle de una comida). La captura de las comidas agrupadas (`glucosa-comidas-juntas`) falló por un error del script, no de la app: el usuario de demo tiene dos marcas "2" y el script espera una sola.

Bocetos, en `docs/ux/bocetos/` (abrilos en el navegador, con la carpeta entera; usan `m22-base.js`). No pude abrirlos en un navegador desde acá: si algo se ve corrido, es del boceto, no de la idea.

| Boceto | Qué muestra |
|---|---|
| [m22-comparar.html](bocetos/m22-comparar.html) | **Empezá por acá.** El mismo día (6 h, una corrida y una baja después) dibujado hoy y con los tres conceptos, uno al lado del otro |
| [m22-b-telon.html](bocetos/m22-b-telon.html) | B · Telón y cinta (**recomendado**): 6 h, 24 h, el globo, al arrastrar, el detalle de una comida, la alternativa en gris y el modo oscuro |
| [m22-a-carril.html](bocetos/m22-a-carril.html) | A · En el carril de las comidas: 6 h, 24 h y el globo |
| [m22-c-segundo-piso.html](bocetos/m22-c-segundo-piso.html) | C · Un segundo piso para el movimiento: 6 h y 24 h |

**Lo que eligió el usuario (2026-12-07)**: el concepto **B, telón y cinta**, en **violeta**, con UX-139, UX-140, UX-141 y UX-142. UX-143 va con ellas: es la regla que deja el ejercicio solo en los gráficos. A y C quedan como antecedente.

## 1. Resumen

1. **UX-138 · El ejercicio, detrás de la curva**: mientras duró, el fondo del gráfico se tiñe de violeta suave de arriba abajo y una cinta lo marca en el piso. Se ve de un vistazo qué hizo la glucosa durante y después, en cualquier período (también el de ayer a la noche en "24 h").
2. **UX-139 · Tocar la cinta dice qué fue**: un globo encima del gráfico, sin correr nada, con "Correr", de qué hora a qué hora, cuánto duró, las calorías y la distancia. Los nombres, en castellano ("Correr", "Fuerza", "Caminar").
3. **UX-140 · Al arrastrar, "· Correr"**: si la lectura marcada cae durante un entrenamiento, se dice, como hoy se dicen las comidas. VoiceOver lo lee igual.
4. **UX-141 · El ejercicio en "Glucosa antes y después"**: el mismo telón en el detalle de cualquier comida, de cualquier día, y un renglón en el resumen ("Ejercicio: Caminar de 22:30 a 23:15"). Explica una baja de la madrugada sin salir de la comida.
5. **UX-143 · El ejercicio nunca cerca de la dosis**: ni en la hoja Anotar ni al lado de los números de la comida; las calorías solo en el globo del gráfico, para que nunca se mezclen con los hidratos.
6. **UX-142 · La medianoche, marcada**: en "24 h", la línea de las 00 un poco más firme, para saber qué fue ayer y qué hoy aunque su rótulo no entre.

## 2. Identidad y sistema visual: lo que se suma

La personalidad no cambia (revisión 5: **precisa, serena y cercana**). Lo nuevo es un color y un ícono para el movimiento.

- **Un color propio para el ejercicio: violeta ciruela, apagado.** Es el único tono que queda libre en el gráfico: el azul tinta es la curva y las comidas, el verde agua es la franja, el rojo es la baja, el miel y el naranja son los niveles del encabezado y los avisos, y el verde es "guardado". La revisión 5 sacó el violeta como color *de la marca* porque, repetido en botones, bordes y la curva, hacía ver la app de juguete; acá vuelve en un solo uso, finito y apagado, para un dato. Si al usuario no le gusta, la alternativa es gris (está en el boceto B): más sobria, pero en "24 h" la cinta gris se confunde con el piso y las líneas de las horas.
- **El ícono: la zapatilla**, del mismo juego de íconos que ya usa la app (sin nada nuevo que descargar). Uno solo para todo tipo de ejercicio, como los cubiertos son todas las comidas: el nombre ("Correr", "Fuerza") va en el globo.
- **Movimiento**: el telón aparece con el mismo fundido corto que el gráfico al cambiar de período, y sin fundido con "Reducir movimiento".
- **Modo oscuro**: el violeta se aclara, como ya pasa con la curva.
- **El globo del ejercicio**: el mismo globo de las comidas agrupadas, con la zapatilla violeta y el nombre en seminegrita arriba, y dos renglones debajo.

### Para implementar

| Token | Claro | Oscuro | Uso | Contraste |
|---|---|---|---|---|
| `activity` | `#5e4a8c` | `#b7a8de` | La cinta, la zapatilla, el punto del resumen | 7,4:1 sobre `surface` claro; 7,7:1 sobre `surface` oscuro (mínimo para gráficos: 3:1, WCAG 2.2 1.4.11) |
| `activity-soft` | `#ebe7f2` | `#2a2638` | El telón, detrás de la curva | 1,2:1 sobre `surface` (relleno, no lleva información sola: la cinta sí) |

Sobre el telón, la curva sigue leyéndose: `glucose-line` 8,9:1 y `glucose-low` 4,1:1 en claro; 7,5:1 y 5,3:1 en oscuro. Ícono: `SportShoe` de `lucide-react` (ya instalado).

## 3. Propuestas

### UX-138 — Cómo se ve el ejercicio en el gráfico

- **Pantallas**: `scripts/ux-screens/out/m22-t3/43-glucosa.png` (24 h), `50-glucosa-toque.png` (6 h, arrastrando), `48-glucosa-dia.png` ("Día").
- **Qué se observa**: hoy el gráfico tiene un protagonista (la curva) y un renglón arriba con las comidas, que en "24 h" ya está lleno: cinco marcas, dos agrupadas en "2" y una en "4" (captura 43). Cuando llegue el ejercicio, una bajada como la de las 18 de la captura no tiene explicación en la pantalla.
- **Por qué importa**: el ejercicio es útil acá solo si se ve *junto a lo que hizo la glucosa*. Lo que comparte una misma región se lee como una sola cosa ([ley de la región común](https://lawsofux.com/law-of-common-region/)); y en un gráfico, el color se suma a otra señal, no la reemplaza ([WWDC22, "Design an effective chart"](https://developer.apple.com/videos/play/wwdc2022/110340/)).

Tres conceptos, del más seguro al que rompe la forma (los tres en [m22-comparar.html](bocetos/m22-comparar.html)):

#### A (seguro) · En el carril de arriba, junto a las comidas

Cada entrenamiento es una píldora violeta con la zapatilla, en el renglón de las comidas, tan ancha como lo que duró. Se toca y abre el mismo globo que las comidas. Boceto: [m22-a-carril.html](bocetos/m22-a-carril.html).

- **De dónde sale**: Dexcom G7, que pone los eventos como íconos sobre el gráfico ([Dexcom, registro de eventos](https://www.dexcom.com/en-us/all-access/dexcom-cgm-explained/g7-event-logging-connecting-lifestyle-to-your-glucose-monitoring-logs)); la vista de día de un calendario, donde un evento ocupa lo que dura. Principio: consistencia (heurística 4 de [Nielsen](https://www.nngroup.com/articles/ten-usability-heuristics/)): reusa lo que la persona ya sabe tocar.
- **Gana**: casi nada nuevo que aprender ni que construir.
- **Arriesga**: el ejercicio queda lejos de la curva: para ver qué hizo la glucosa hay que bajar la vista sin nada que guíe. Y el renglón de arriba, que en "24 h" ya está lleno, se llena más: una corrida de 40 minutos mide menos que la píldora y se pisa con la merienda y la cena (boceto, 24 h).

#### B (audaz, recomendado) · Un telón detrás de la curva y una cinta en el piso

Mientras duró el entrenamiento, el fondo del gráfico se tiñe de violeta suave, de arriba abajo, detrás de la curva. Debajo del piso, una cinta violeta finita marca el mismo tramo, con la zapatilla al principio del renglón (en la columna de los números, como "mg/dL" arriba): es lo que se toca para ver el detalle. El renglón de las comidas no cambia. Boceto: [m22-b-telon.html](bocetos/m22-b-telon.html).

- **De dónde sale**: los gráficos económicos que sombrean los períodos de recesión detrás de la línea ([FRED](https://fred.stlouisfed.org/)); las marcas de rango de los gráficos de Apple, que pintan un tramo de tiempo de fondo ([RectangleMark](https://developer.apple.com/documentation/charts/rectanglemark)); y las barras de actividad debajo del gráfico de estrés de los relojes Garmin ([manual de Garmin, Body Battery](https://www8.garmin.com/manuals-apac/webhelp/forerunner165series/EN-SG/GUID-4CC69588-C506-4A49-8F34-662B56ADD18A-6341.html)). Principio: región común, y "reconocer antes que recordar" (heurística 6 de Nielsen): se ve sin tocar.
- **Gana**: el ejercicio y la glucosa en el mismo lugar; la bajada se explica sola. No compite con las comidas. Funciona igual en 6 h (un tramo ancho) y en 24 h (una franja finita, que se ve igual). De las apps de glucosa, la única que encontré documentada (Dexcom) muestra el ejercicio solo con el teléfono apaisado o en el historial.
- **Arriesga**: un segundo fondo en el gráfico, además de la franja de 80 a 170. Por eso el violeta es muy suave, los bordes de la franja quedan arriba del telón y la curva (también la roja de la baja) se lee igual encima. El gráfico pierde un poquito de alto para la cinta.

#### C (rompe la forma) · Un segundo piso para el movimiento

El gráfico pasa a tener dos pisos, como en los relojes deportivos: arriba la glucosa, abajo el movimiento. Cada entrenamiento es un bloque tan ancho como lo que duró y tan alto como lo fuerte que fue (calorías por minuto), con "Correr · 42 min" escrito al lado. Boceto: [m22-c-segundo-piso.html](bocetos/m22-c-segundo-piso.html).

- **De dónde sale**: los gráficos apilados de Garmin y de las apps de entrenamiento (frecuencia cardíaca arriba, ritmo abajo). Principio: reconocer antes que recordar.
- **Gana**: se lee todo sin tocar, y se ve qué entrenamiento fue más intenso.
- **Arriesga**: le saca bastante alto a la glucosa, que es la protagonista; el alto del bloque necesita explicarse ("¿qué mide?"); con tres entrenamientos en 24 h los nombres se pisan (boceto); y un entrenamiento sin calorías (de otra app) no tiene alto.

**Recomendación: B.** Es el único que pone el ejercicio donde importa, sin tocar lo que ya funciona (las comidas arriba) y sin quitarle lugar a la curva. A es más fácil, pero no contesta la pregunta; C contesta más, pero le cobra a la glucosa. Color: el violeta ciruela (§2); el gris, solo si el violeta no te convence en el teléfono.

- **Prioridad**: Uso diario. **Esfuerzo**: M. **Depende de**: nada (UX-139 a UX-141 se apoyan en esta). **Cambia**: spec §6.10 (un punto nuevo, "El ejercicio") y la convención de colores de `CLAUDE.md` (se suma la familia del ejercicio, ver UX-143).

##### Para implementar

- **Datos**: los `workouts` del usuario que se cruzan con el período (`ended_at > desde` y `started_at < hasta`), leídos junto con las comidas y las lecturas, con la misma relectura (cada 5 minutos y al volver a la pantalla). Un entrenamiento que llega tarde (el atajo corre al abrir WhatsApp, #173) aparece en la relectura siguiente, con el fundido. Fetch y keys en el feature de comidas (o en `lib/` si los usa otro feature); el gráfico los recibe por props, como las comidas (§6.10: "no depende de la pantalla").
- **El telón**: un `rect` por entrenamiento, de `x(max(inicio, desde))` a `x(min(fin, hasta))`, desde 4 px arriba del techo del dibujo hasta el piso, `fill-activity-soft`. Orden de dibujo: guías → relleno de la franja → **telón** → bordes de la franja (y sus números) → líneas de las horas y de las comidas → curva y puntos. Ancho mínimo 3 px. Sin bordes propios (no se confunde con las líneas punteadas de las comidas).
- **La cinta**: debajo del piso, a 4 px, 6 px de alto, esquinas de 3, `fill-activity`, mismo tramo (mínimo 6 px de ancho, centrado). La zapatilla de 14 px en la columna del eje (`AXIS_X`), centrada en la altura de la cinta, `text-activity`, trazo 1,75; solo si hay al menos un entrenamiento en el período. `BOTTOM` pasa de 26 a 38 **solo** cuando hay ejercicio en el período, para que quien no tiene reloj no pierda alto.
- **Tocar**: un botón por cinta, de 44 de alto y `max(ancho, 44)` de ancho, centrado en la cinta, encima del área que se arrastra (como las marcas del carril, que ya están fuera de ella). Dos cintas a menos de 44 px se agrupan en un solo botón (como las comidas a menos de 32 px), y su globo tiene un renglón por entrenamiento.
- **Recortes**: un entrenamiento que empezó antes del período se dibuja desde el borde; dos que se pisan se dibujan uno encima del otro (el telón no se oscurece: mismo relleno). Sin lecturas en el período o sin glucosa configurada, no se dibuja (el panel muestra su mensaje, como hoy).
- **Capturas**: sumar a `scripts/ux-screens/` uno o dos estados con entrenamientos inventados en el navegador (por ejemplo, `glucosa-ejercicio` en 6 h con el globo abierto, y en 24 h), para la verificación. De paso, arreglar `glucosa-comidas-juntas`, que hoy falla porque encuentra dos botones "2 comidas".

### UX-139 — Tocar la cinta dice qué fue

- **Pantallas**: boceto [m22-b-telon.html](bocetos/m22-b-telon.html), "Tocar la cinta".
- **Qué se observa**: lo que manda el reloj trae el tipo en el idioma del atajo (puede llegar en inglés, como "Running" o "Traditional Strength Training") y muchos datos más.
- **Por qué importa**: la regla 4 (sin términos técnicos ni palabras sueltas en otro idioma en la pantalla); y "detalle a pedido": lo que no hace falta siempre va en un globo, sin correr nada ([WWDC22, "Design an effective chart"](https://developer.apple.com/videos/play/wwdc2022/110340/)).
- **Propuesta**: al tocar la cinta, el globo de siempre (el de las comidas agrupadas), encima del gráfico:
  - arriba, la zapatilla violeta y el nombre: **"Correr"**;
  - "De 18:10 a 18:52 · 42 min";
  - en gris, "380 calorías · 5,2 km" (cada dato solo si llegó; sin ninguno, el renglón no va).
  - No abre otra pantalla: no hay nada más que ver. Se cierra tocando afuera, como los otros globos.
  - Los nombres, en castellano y cortos: Correr, Caminar, Bicicleta, Natación, Fuerza, Intervalos, Yoga, Pilates, Elíptico, Remo, Baile, Fútbol, Tenis, Caminata de montaña. Uno que no esté en la lista, tal como llegó, con mayúscula inicial; uno vacío, "Ejercicio".
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: UX-138.

##### Para implementar

- La traducción del tipo, en una función pura en `lib/` (no es una cuenta de HC ni de dosis, así que no va en `domain/`), por ejemplo `workoutName(type)`, que acepte los nombres en inglés de HealthKit (`Running`, `Walking`, `Cycling`, `Swimming`, `TraditionalStrengthTraining` / `Traditional Strength Training`, `FunctionalStrengthTraining`, `HighIntensityIntervalTraining`, `Yoga`, `Pilates`, `Elliptical`, `Rowing`, `Dance`/`SocialDance`, `Soccer`, `Tennis`, `Hiking`) y sus versiones en castellano si el atajo ya las manda así, sin distinguir mayúsculas ni espacios. Con test chico.
- Duración: minutos redondeados del `ended_at − started_at`; desde 60, "1 h 5 min". Calorías: `active_kcal` redondeadas, "380 calorías". Distancia: si `details` la trae (en km), con una decimal y coma ("5,2 km"); si viene en otra unidad o no se entiende, no se muestra. Horas en `America/Argentina/Buenos_Aires`, como "18:10".
- VoiceOver, el botón de la cinta: "Correr, de 18:10 a 18:52, 42 minutos. Ver detalle." (agrupadas: "2 ejercicios: 07:10 y 08:00. Ver detalle.").

### UX-140 — Al arrastrar y con VoiceOver: "durante Correr"

- **Pantallas**: `50-glucosa-toque.png`; boceto B, "Arrastrar el dedo".
- **Qué se observa**: al arrastrar, arriba se ve el valor y, si hay una comida cerca, los cubiertos con su hora. El ejercicio no aparece.
- **Propuesta**: si la lectura marcada cae entre el inicio y el fin de un entrenamiento, arriba se suma "· [zapatilla] Correr", en el color del texto y la zapatilla en violeta. Si también hay una comida cerca, primero la comida (es la que se toca y se abre), después el ejercicio; si no entran los dos, queda la comida. Para VoiceOver: "18:30, 128 mg/dL, durante Correr", y la descripción del gráfico suma "1 ejercicio" ("…, 2 comidas guardadas, 1 ejercicio.").
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: UX-138.

### UX-141 — El ejercicio en "Glucosa antes y después", de cualquier día

- **Pantallas**: `54-comida-glucosa-completa-full.png` (la cena de ayer, con una baja a la madrugada); boceto B, "En el detalle de una comida".
- **Qué se observa**: el detalle de una comida tiene su propio gráfico y un resumen ("Al comer", "Más alta", "Más baja", con el punto rojo). Es justo el lugar donde se pregunta "¿por qué bajé?", y es el único donde se ven días anteriores: "en cualquier día" se cumple acá.
- **Propuesta**: el mismo telón y la misma cinta en ese gráfico (es el mismo componente) y, en el resumen, un renglón más, con un punto violeta como el rojo de la baja: **"Ejercicio: Caminar de 22:30 a 23:15"**. Si hay dos, "Ejercicio: Caminar de 22:30 a 23:15 y Fuerza de 23:40 a 00:20"; con tres o más, "Ejercicio: 3, de 22:30 a 01:10". Sin calorías ni distancia en el renglón (ver UX-143): el detalle está a un toque en la cinta.
- **Prioridad**: Uso diario. **Esfuerzo**: S (si UX-138 ya está). **Depende de**: UX-138 y UX-139. **Cambia**: spec §6.7.

##### Para implementar

- Mismo rango que las lecturas del detalle (desde una hora antes hasta cuatro después, o hasta ahora). El renglón va último en el resumen, con el punto `bg-activity` de 8 px colgado a la izquierda como el de la baja.

### UX-142 — La medianoche, marcada

- **Pantallas**: `43-glucosa.png` (24 h a las 03:04).
- **Qué se observa**: en "24 h", cerca de la medianoche, "00 h" no se escribe porque choca con la hora actual ("03:04"), así que no se sabe dónde termina ayer. Con el ejercicio de ayer a la noche en el gráfico, importa más.
- **Propuesta**: la línea vertical de las 00 un poco más firme que las otras horas (el gris del piso en lugar del gris de las guías), en todos los períodos que la cruzan. Así el cambio de día se ve aunque su rótulo no entre.
- **Prioridad**: Pulido. **Esfuerzo**: S. **Depende de**: nada. **Cambia**: spec §6.10 (las horas).

##### Para implementar

- En `ChartHours.tsx`, la línea de la hora 0 con `stroke-line-strong` y opacidad 0,5 (en lugar de `stroke-line`); el resto igual.

### UX-143 — El ejercicio nunca cerca de la dosis

- **Pantallas**: la hoja Anotar y el detalle de una comida (`54-comida-glucosa-completa-full.png`).
- **Qué se observa**: el detalle de una comida tiene arriba los hidratos y las unidades, y debajo el gráfico. Un "380 calorías" cerca de "128,3 g de HC" es un número más para confundir, y un entrenamiento cerca de la dosis puede leerse como "ponete menos".
- **Por qué importa**: lo único que no se negocia es que la dosis se lea sin error; el ejercicio es solo para ver (#171) y la app no sugiere qué hacer (regla 7, la misma razón que dejó la glucosa fuera de Comida, UX-80).
- **Propuesta**: el ejercicio aparece **solo en los gráficos** (Hoy, `/glucose` y "Glucosa antes y después"); nunca en la hoja Anotar, en el visor de la dosis ni en el resumen de la comida. Las calorías y la distancia, solo dentro del globo de la cinta. Ningún texto relaciona el ejercicio con la insulina.
- **Prioridad**: Seguridad. **Esfuerzo**: S (es una regla, no una pantalla). **Depende de**: UX-138. **Cambia**: la convención de colores de `CLAUDE.md` (la familia `activity-*` se usa solo en los gráficos de la glucosa, como la familia `glucose-*`) y `docs/ux/revision-1.md` §2 (los tokens).

### Lo que descarté

- **Pintar la curva de violeta mientras dura el ejercicio** (como un tramo marcado en un mapa de Strava): la parte de la curva debajo de 70 ya es roja, y una baja durante el ejercicio, que es justo el caso común, quedaría con dos colores peleando. La baja tiene que ser imposible de pasar por alto.
- **El ejercicio en el encabezado** ("Hoy: 42 min de ejercicio"): el encabezado es de la glucosa; un segundo número ahí compite con el principal.
- **Una lista de entrenamientos en el Historial**: repite lo que ya muestra la app Fitness; acá lo que suma es verlo contra la glucosa, y eso ya lo hacen los gráficos.
- **La intensidad** (el alto del bloque de C): pide explicar qué mide y no cambia lo que la persona hace con la información.

## 4. Flujos

Las tareas de todos los días (cargar una comida con dos alimentos, agregar un alimento con la foto, encontrar la comida de ayer a la noche, corregir una cantidad, cambiar el ratio) no cambian con esta revisión: el ejercicio no entra en la hoja Anotar (UX-143). Cambian estas dos:

- **"¿Por qué bajé después de las 18?"** Hoy: abre la app, ve la bajada en el gráfico y tiene que acordarse de que corrió (o abrir la app Fitness). Con las propuestas: la bajada está sobre un tramo violeta; toca la cinta y lee "Correr · De 18:10 a 18:52 · 42 min"; o arrastra el dedo por la bajada y ve "128 mg/dL · Correr" mientras pasa por el tramo violeta.
- **"¿Qué comí ayer a la noche y cómo me fue?"** Hoy: Historial → la cena → "Glucosa antes y después" muestra la baja de la madrugada, sin explicación. Con las propuestas: el mismo gráfico tiene la caminata detrás de la curva y el resumen dice "Ejercicio: Caminar de 22:30 a 23:15", sin calorías al lado de los hidratos.

## 5. A probar en el iPhone

- **Qué nombre llega**: el texto del tipo de un entrenamiento real (en inglés o en castellano, con espacios o sin ellos), para completar la lista de UX-139. Si llega algo raro, se agrega a la lista.
- **La cinta con el pulgar**: que se toque sin abrir el gráfico arrastrando y sin tocar "Anotar", que está debajo. Si cuesta, recomiendo subir el alto del área de toque hacia el gráfico, no hacia "Anotar".
- **El violeta al sol** y en modo oscuro: que el telón se distinga de la franja verde agua sin gritar. Si no se ve al sol, subir un poco el violeta del telón antes de cambiar de color.
- **Un entrenamiento que llega tarde** (con el iPhone bloqueado, el atajo lo manda al abrir WhatsApp): que aparezca solo en la relectura, sin saltos raros.
- **VoiceOver**: que se lea "durante Correr" al recorrer las lecturas y el botón de la cinta.

## 6. Fuentes consultadas

- [Dexcom, "G7 event logging"](https://www.dexcom.com/en-us/all-access/dexcom-cgm-explained/g7-event-logging-connecting-lifestyle-to-your-glucose-monitoring-logs): el ejercicio de Apple Salud se ve en la vista apaisada del gráfico y en el historial.
- [Apple, WWDC22 "Design an effective chart"](https://developer.apple.com/videos/play/wwdc2022/110340/): pocos datos clave, el color como agregado a otra señal, detalle a pedido y toques grandes.
- [Apple, Swift Charts, RectangleMark](https://developer.apple.com/documentation/charts/rectanglemark): un tramo de tiempo pintado de fondo.
- [FRED, gráficos de la Reserva Federal de St. Louis](https://fred.stlouisfed.org/): los períodos de recesión sombreados detrás de la línea.
- [Garmin, manual del Forerunner 165, Body Battery](https://www8.garmin.com/manuals-apac/webhelp/forerunner165series/EN-SG/GUID-4CC69588-C506-4A49-8F34-662B56ADD18A-6341.html): las barras de actividad debajo del gráfico de estrés.
- [W3C, WCAG 2.2, "Understanding Non-text Contrast" (1.4.11)](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html): 3:1 para las partes de un gráfico que hacen falta para entenderlo.
- [Laws of UX, ley de la región común](https://lawsofux.com/law-of-common-region/).
- [Nielsen Norman Group, las 10 heurísticas](https://www.nngroup.com/articles/ten-usability-heuristics/): consistencia (4) y reconocer antes que recordar (6).

## 7. Verificación de la tanda 3 (2026-12-07)

Capturas de antes: `scripts/ux-screens/out/m22-t3/`. Después: `scripts/ux-screens/out/m22-t3p3-prueba/` (claro) y `scripts/ux-screens/out/m22-t3-despues-oscuro/` (oscuro).

| Propuesta | Resultado | Dónde se ve |
|---|---|---|
| UX-138, telón y cinta | **Cumplida** | `59-glucosa-ejercicio.png` (6 h: telón de arriba abajo, detrás de la franja y de la curva; cinta debajo del piso; zapatilla en la columna de los números). `60-glucosa-ejercicio-24h.png` (24 h: uno que empezó antes del período, dibujado desde el borde; dos seguidos al final, con su cinta cada uno). El piso baja solo con ejercicio: `57-glucosa-comidas-juntas.png` conserva el alto de siempre. En oscuro, el violeta se aclara. |
| UX-139, el globo | **Cumplida** | `59`: "Correr", "De 10:22 a 11:04 · 42 min" y, en gris, "380 calorías · 5,2 km", encima del gráfico, sin correr nada. VoiceOver de la cinta y del grupo, como dice la propuesta (en el código). |
| UX-140, al arrastrar | **Cumplida** | `61-glucosa-ejercicio-toque.png`: "168 mg/dL · Correr", con la zapatilla violeta y la hora debajo de la cinta. "durante Correr" y ", 1 ejercicio" en la descripción para VoiceOver (en el código). |
| UX-141, en "Glucosa antes y después" | **Cumplida** | `62-comida-glucosa-ejercicio-full.png`: el mismo telón y la misma cinta, y el renglón "Ejercicio: Caminar de 09:22 a 10:07" al final del resumen, con el punto violeta colgado como el rojo de la baja. Sin calorías. |
| UX-142, la medianoche | **Cumplida** | `60` y `57`: la línea de las 00 se ve más firme que las otras horas. En 24 h ahora entra "00 h". |
| UX-143, lejos de la dosis | **Cumplida** | Nada del ejercicio en la hoja Anotar ni en el cuadro de los hidratos y la dosis; las calorías, solo dentro del globo. `glucosa-comidas-juntas` volvió a funcionar (`57`). |

Nada empeoró en las pantallas comparadas (`54-comida-glucosa-completa` y `57` quedan iguales a antes, salvo la línea de las 00).

**Para corregir (todo Pulido, ninguno bloquea).** Los dos, **hechos** (2026-12-07), vistos en `scripts/ux-screens/out/m22-t3-pulido/62-comida-glucosa-ejercicio-full.png`:

1. **El renglón del ejercicio, con el mismo peso que los otros.** En el resumen, "Al comer" y "Más alta" ponen el dato en negrita y "Ejercicio" no, así que el renglón se lee como una nota al pie. Propuesta: "Ejercicio: **Caminar** de 09:22 a 10:07" (solo el nombre en negrita; con tres o más, el "3"). *Para implementar*: `font-semibold` en el nombre, en `MealGlucose.tsx` (el texto sale de `glucose.ts`, que tendría que devolver las partes en vez de un solo string).
2. **El punto colgado, demasiado cerca del borde de la tarjeta.** El violeta (y el rojo de la baja, que ya estaba así) queda a unos 4 px del borde: se ve pegado. Propuesta: que quede a mitad de camino entre el borde y el texto. *Para implementar*: `-left-2.5` en vez de `-left-3` en los dos puntos, o sumar 4 px al relleno izquierdo del resumen.

**A probar en el iPhone:**

- El telón en **modo oscuro**: en la captura es muy tenue (`m22-t3-despues-oscuro/59`). Es a propósito (la que informa es la cinta), pero si al sol o con el brillo bajo no se ve, subirlo un punto (`activity-soft` oscuro más claro).
- Tocar la cinta en **24 h**, donde mide pocos píxeles: que el toque la encuentre al primer intento y que dos entrenamientos seguidos abran un solo globo con los dos.
- Con un **entrenamiento real** del atajo: el nombre que llega (UX-139) y que aparezca con la relectura al volver a la app.
