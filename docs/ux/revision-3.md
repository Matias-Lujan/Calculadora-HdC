# Revisión 3 de UI y UX: toda la app, con el camino "comida y respuesta"

- **Fecha**: 2026-11-28. **Rama**: `mejora-repensar-app`. **Mejora**: M11 (`docs/plan.md`, "M11 — Repensar la app"), paso 1 del "Incluye".
- **Alcance**: toda la app: Inicio (la comida: carga, cuenta y guardado), el gráfico de glucosa, el Historial y el detalle de una comida, Alimentos (lista, detalle, alta a mano y con foto) y Configuración. La base es el camino B, "comida y respuesta" (decisiones #120): la app conecta qué comiste, cuánto te pusiste y cómo te fue, y la glucosa solo muestra lo que ya pasó (regla 7).
- **Capturas**: `scripts/ux-screens/out/revision-3-claro/` y `scripts/ux-screens/out/revision-3-oscuro/` (74 capturas en cada una, ninguna falló). iPhone 15 emulado con WebKit, 393 × 659 px (el alto de Safari con sus barras), con datos inventados de `dev`. Los estados de "sin alerta" (30 y 31) no se sacaron: no cambian para esta revisión.
- **Leído**: `docs/producto/analisis-m11.md`; decisiones #87, #102, #104 a #122; spec §6.5 a §6.10 y §13; `docs/ux/revision-1.md` y `revision-2.md`; y los componentes de `src/components/`, `src/features/meals/`, `src/features/foods/components/FoodFields.tsx` y `src/index.css`.
- **Estado**: propuesta. El usuario elige (sección "Lo que eligió el usuario", al final).

## Cómo leer este informe

- Igual que las revisiones 1 y 2: cada propuesta `UX-xx` se entiende sola (qué se ve hoy, por qué importa, qué cambiaría, cuánto cuesta). La numeración sigue la de la revisión 2, que terminó en UX-52.
- **Prioridad**: **Seguridad** (que la dosis se lea y se cargue sin error), **Uso diario** (menos toques, tiempo o dudas en lo de todos los días), **Identidad** (cara propia) o **Pulido** (detalles).
- **Esfuerzo**: **S** (unas horas), **M** (uno o dos días), **L** (varios días o muchas pantallas).
- Los colores van por su token (`accent`, `ink-soft`…), los de `src/index.css` y la revisión 1, §2.3.
- En las capturas de página completa (`…-full.png`) la barra de abajo aparece en el medio de la imagen. Es un efecto de la captura, no un error de la app.
- Los contrastes los calculé con la fórmula de WCAG sobre los hex reales; conviene volver a medirlos al implementar.

### Lo que ya está bien y conviene no perder

- **El visor de la dosis** es el elemento propio de la app y se lee de lejos: la dosis en 48 px con "unidades" escrito, sin dosis parcial cuando falta un dato (`revision-3-claro/07-inicio-error-cantidad.png`), y el aviso de dosis alta adentro, en su ámbar (`33-inicio-alerta-dosis.png`).
- **La confirmación de las advertencias** con "Revisar" como botón principal (`08-inicio-advertencias.png`) y la del ratio con su efecto en números (`32-configuracion-cambiar-ratio.png`).
- **El historial responde de un vistazo**: la hora a la izquierda y la dosis aplicada grande a la derecha, en columna (`25-historial-hoy-ayer.png`).
- **El gráfico de glucosa** quedó muy cuidado después de la revisión 2: escala de 50 en 50, la hora real al final, la línea que se corta en los huecos, el valor arriba al apoyar el dedo (`43-glucosa.png`, `45-glucosa-toque.png`).
- **El modo oscuro** es coherente: el visor con su borde berenjena se separa del fondo (`revision-3-oscuro/05-inicio-items.png`).

---

## 1. Resumen

Las propuestas que más cambiarían la experiencia:

1. **Una navegación nueva: Hoy · Comida · Historial · Alimentos (UX-53)**, con Configuración en un engranaje arriba de Hoy. La glucosa deja de colgar de Inicio y la comida a medio cargar tiene su pestaña.
2. **La pantalla Hoy (UX-54)**: la glucosa actual con la curva de las últimas 6 horas y las comidas marcadas, el campo para empezar una comida y las comidas de hoy, todo en una pantalla.
3. **"Glucosa antes y después" en el detalle de cada comida (UX-56)**: la curva de 1 h antes a 4 h después (#121), con los mismos colores y escala que el gráfico, y sus estados (comida reciente, huecos, sin lecturas). Es la funcionalidad que define el camino B.
4. **Marcas de comida que se tocan y abren la comida (UX-57)**: un carril arriba del gráfico con marcas de 44 px; dos comidas juntas se agrupan con un número. Sin HC ni dosis en el gráfico.
5. **La glucosa a la vista mientras cargás la comida, en un renglón arriba del título y nunca junto al visor (UX-55)**: cambia #118.
6. **La cuenta en un globo, desde el número, y tarjetas de alimento más cortas (UX-60)**: "Ver la cuenta" deja de empujar la pantalla y cada tarjeta pierde un renglón; con tres alimentos, "Guardar comida" queda unos 130 px más cerca.
7. **Una familia de colores propia para la glucosa (UX-58)**: tokens `glucose-*`, con la franja en verde agua para que no se confunda con el verde de "guardado".
8. **"Me apliqué" sin el chip repetido de la calculada (UX-62)**: hoy el "8,55" aparece como si fuera un valor más de la lapicera, al lado de 8, 8,5 y 9.

**Lo primero que conviene hacer** no es de pantalla: **guardar la glucosa de cada comida (#121) cuanto antes**, porque solo se guarda desde que existe. Cada día de demora es un día de comidas sin "antes y después" (ver "Tandas sugeridas").

---

## 2. Identidad y sistema visual

Un **sistema visual** es el conjunto de reglas (colores, letras, espacios, formas) que hace que todas las pantallas parezcan de la misma app. El de la revisión 1 sigue valiendo; acá se amplía para el camino B.

### 2.1 Personalidad: casera, precisa y serena

- **Casera**: la app vive en la cocina, al lado de la balanza y del plato. Papel crema, berenjena, letra redondeada y voseo.
- **Precisa**: los números mandan, llevan siempre su unidad, están alineados y nunca se animan.
- **Serena** (nueva, reemplaza a "al grano", que sigue implícita en "precisa"): con la glucosa, la app se mira durante el día. Muestra lo que pasó **sin opinar**: nada de caritas, tildes verdes por "buen resultado", rojos que gritan ni frases como "¡Muy bien!". Los colores de la glucosa son suaves y solo el bajo (debajo de 70) tiene un color fuerte.

**La metáfora, ampliada**: "la balanza de la cocina que además te muestra cómo te cayó lo que comiste" (análisis, 5.4). Tiene **dos lenguajes visuales que nunca se mezclan**:

| | El visor | La curva |
|---|---|---|
| Qué es | La dosis y los HC de lo que vas a comer | La glucosa, lo que ya pasó |
| Cómo se ve | Bloque oscuro (`display`), números crema de 48 px, letra redondeada | Línea sobre fondo claro (`surface`), franja suave, números chicos en `ink` |
| Dónde | Solo en Comida (fijo arriba) y en el resumen del detalle de una comida | Hoy, el gráfico, el renglón de Comida y el detalle de una comida |
| Regla | Nunca muestra glucosa | Nunca muestra dosis ni HC |

### 2.2 Referencias (qué tomo de cada una)

- **Salud de Apple** (pestaña "Resumen"): una pantalla de "hoy" con lo último de cada dato y un toque para ver el detalle. Tomo la idea de Hoy como resumen, no su estética.
- **Acciones de Apple**: recorrer el gráfico con el dedo y el valor arriba (ya está, revisión 2).
- **Undermyfork y SNAQ**: la comida con su curva de glucosa al lado. Tomo el par comida-curva; no tomo sus puntajes ni colores de "buena" o "mala" comida.
- **Clima de Apple**: tarjetas con un dato grande y una curva chica, que se abren a una pantalla completa. Para la tarjeta de glucosa de Hoy.
- **Things 3**: un solo color de acción y mucho aire (ya en la revisión 1).

Son inspiración: no las revisé para este informe.

### 2.3 Paleta

Un **token** es un nombre para un color que se define una sola vez en `src/index.css` y se usa en toda la app. El **contraste** mide cuánto se diferencia un color de su fondo (de 1:1 a 21:1); WCAG 2.2 pide 4,5:1 para texto, 3:1 para texto grande y 3:1 para bordes, íconos y partes de un gráfico que hacen falta para entenderlo ([WCAG 2.2](https://www.w3.org/TR/WCAG22/), 1.4.3 y 1.4.11). Apple usa los mismos mínimos ([HIG, Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)).

**Familia de la app** (sin cambios; la tabla completa con sus contrastes está en la revisión 1, §2.3): `paper`, `surface`, `sunken`, `ink`, `ink-soft`, `line`, `line-strong`, `line-raised`, `accent`, `accent-soft`, `on-accent`, `display`, `on-display`, `on-display-soft`, `on-display-warning`, `danger`, `danger-soft`, `on-danger`, `warning`, `warning-soft`, `warning-line`, `success`, `success-soft`.

**Familia de la glucosa** (nueva, UX-58). Reemplaza a `range`, `range-line` y `glucose-low`:

| Token | Claro | Oscuro | Contraste (claro / oscuro) | Dónde se usa |
|---|---|---|---|---|
| `glucose-line` | `#5B2A6E` (= `accent`) | `#D9A8E8` (= `accent`) | 10,5:1 / 8,6:1 sobre `surface`; 8,8:1 / 6,9:1 sobre la franja | La curva, el punto de ahora, el de la más alta y la más baja (si no están debajo de 70) |
| `glucose-range` | `#DDEFEB` | `#18332F` | 1,2:1 / 1,25:1 sobre `surface` (relleno: solo acompaña) | El relleno de la franja de 80 a 170 en todos los gráficos |
| `glucose-range-line` | `#2E7D73` | `#6CC3B4` | 4,9:1 / 8,1:1 sobre `surface`; 4,1:1 / 6,5:1 sobre la franja | Los dos bordes de la franja (lo que la define al sol) |
| `glucose-low` | `#D32F2F` | `#FF6B6B` | 5,0:1 / 6,1:1 sobre `surface`; 4,2:1 / 4,9:1 sobre la franja | La línea y los puntos debajo de 70 mg/dL, y el punto rojo del "Más baja" de UX-56 |

Reglas de la familia:

- **`glucose-line` es hoy el mismo berenjena que `accent`**, pero con su propio nombre: la curva es de la app (identidad), y si algún día hay que separarla, se cambia en un lugar.
- **La franja pasa de verde a verde agua** (`#2E7D73`). El verde de hoy (`#3F7A4C`) y el de "guardado" (`success`, `#1E6B3C`) son casi iguales: 1,3:1 entre sí. El verde agua sigue diciendo "rango", como en las apps del sensor (la franja es igual de suave), pero ya no se confunde con el aviso de "Listo, guardada.".
- **El rojo de la glucosa nunca es texto de un error, y `danger` nunca va en una curva.** `glucose-low` y `danger` (`#B3261E`) se parecen (1,3:1 entre sí): los separa el lugar y la forma (una línea en un gráfico contra un recuadro con ícono y texto), y eso alcanza porque un aviso nunca depende solo del color (WCAG 1.4.1).
- **Sin color para "alto"**: arriba de 170, la línea sigue en `glucose-line`. Lo alto se ve porque la línea sale de la franja; un ámbar chocaría con `warning`, y el bajo es lo único urgente.
- **Lo que se toca es berenjena**: la marca de comida (UX-57) es un control y usa la familia de la app (`accent-soft` de fondo, borde e ícono `accent`), no la de la glucosa.
- **La lectura vieja** (más de 15 min) usa `ink-soft`, como hoy; no hace falta un token nuevo.

### 2.4 Tipografía

Sin fuentes nuevas (0 KB): la letra del sistema para el texto y su variante redondeada (`ui-rounded`) para títulos y números, como en la revisión 1. La escala queda cerrada (UX-72):

| Token | Tamaño | Uso |
|---|---|---|
| `text-2xs` (nuevo) | 11 px | Rótulos de la barra de pestañas; en los gráficos, los bordes de la franja y los números de la más alta y la más baja |
| `text-xs` | 13 px | Rótulos chicos, ejes de los gráficos, el ratio del visor |
| `text-sm` | 15 px | Texto secundario |
| `text-base` | 17 px | Texto |
| `text-lg` | 18 px | HC de cada alimento |
| `text-xl` | 20 px | Títulos de sección, número de un campo de cantidad, dosis de cada fila del historial |
| `text-2xl` | 24 px | HC del visor |
| `text-title` | 28 px | Título de pantalla |
| `text-4xl` (redefinido) | 36 px | Número grande que no es la dosis calculada: la glucosa actual, la dosis aplicada del detalle |
| `text-5xl` | 48 px | Solo la dosis calculada del visor |

Hoy hay tres tamaños sueltos que no son de la escala: `text-4xl` de Tailwind (38,25 px, la glucosa actual en `GlucoseNow.tsx`), `text-3xl` (31,9 px, la dosis aplicada del detalle en `MealDetail.tsx`) y los 12 px de los números de la más alta y la más baja del gráfico.

### 2.5 Espaciado, bordes y formas

- Espacios de la escala de 4 y 8: 4, 8, 12, 16, 24 y 32 px. Margen de página, 16. Entre tarjetas, 12. Dentro de una tarjeta, 16. **Entre secciones distintas de una pantalla, 24** (hoy hay 16 en unas y 20 en otras, UX-72).
- Esquinas: campos y botones, 12; tarjetas, 16; visor, 20; chips, redondeados del todo.
- La tarjeta de glucosa de Hoy y la de "antes y después" son tarjetas (`surface`, 16 px de esquina); el gráfico de 24 h sigue de borde a borde (UX-38).

### 2.6 Íconos

Lucide (`lucide-react`), ya en el proyecto: 20 px en el contenido, 24 en la barra, trazo de 2. Nuevos: `Sun` para la pestaña Hoy (neutro: sirve también sin sensor), `Settings` arriba de Hoy (sale de la barra) y `Utensils` para Comida (el mismo de hoy en Inicio y en las marcas del gráfico).

### 2.7 Profundidad (sombras y capas)

Los tres niveles de la revisión 1 (fondo; tarjetas; lo que flota) no cambian. Lo que flota suma dos cosas: la cuenta en un globo (UX-60, el mismo globo del ⓘ, #111) y la lista de comidas agrupadas del gráfico (UX-57). Y el visor fijo gana una banda de `paper` debajo, para que no asome texto cortado (UX-61).

### 2.8 Movimiento

- 120 ms al tocar; 200 ms para aparecer y desaparecer; 320 ms para el tilde de "guardado" (revisión 1).
- **Nuevo**: al guardar una comida y volver a Hoy (UX-59), su fila entra con el fundido de 200 ms (`animate-enter`) y su marca aparece en el gráfico con un fundido. Ningún dígito se anima.
- Con "Reducir movimiento", sin fundidos ([HIG, Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility): reemplazar los desplazamientos por fundidos y reducir las animaciones automáticas).

### 2.9 Modo oscuro

Sigue al del iPhone, sin un ajuste propio. Los valores oscuros de la familia de la glucosa están en la tabla de 2.3. En oscuro, el relleno verde de hoy se ve como un bloque pesado en la curva chica de Inicio (`revision-3-oscuro/42-inicio-glucosa.png`); el verde agua (`#18332F`) es igual de suave y más frío, y se separa mejor del berenjena de la línea.

### 2.10 Componentes base

| Componente | Cómo se ve |
|---|---|
| **Botón principal** | Uno por pantalla. 52 px, ancho completo, `accent`, texto `on-accent` de 17 px seminegrita. |
| **Secundario** | 48 px, borde de 1,5 px `accent`, texto `accent`. |
| **Destructivo** | Botón de texto en `danger`; dentro de la confirmación, fondo `danger` y texto `on-danger`. **Las confirmaciones, siempre con los dos botones uno debajo del otro, de ancho completo** (UX-70). |
| **Campo** | 48 px, `surface`, borde de 1,5 px `line-strong`, esquinas de 12; la unidad escrita adentro, a la derecha; los números en 20 px seminegrita redondeada (también en Configuración, UX-71). |
| **Tarjeta** | `surface`, esquinas de 16, 16 px de aire, línea `line`, sombra de nivel 1. |
| **Fila de lista** | 56 px como mínimo; título de 17 px, segundo renglón de 15 px `ink-soft`; flecha si lleva a otra pantalla. |
| **Barra de pestañas** | Cuatro pestañas (UX-53), ícono de 24 y rótulo de 11 px; la activa, ícono `accent` sobre una pastilla `accent-soft`; el punto en Comida si hay una comida a medio cargar. |
| **Encabezado de pantalla** | Título de 28 px a la izquierda y, si hace falta, un botón de 44 × 44 a la derecha (el engranaje de Hoy, "Editar" del alimento). Las pantallas que se abren desde otra llevan "‹ {pantalla anterior}" arriba. |
| **Aviso de éxito / advertencia / error** | Como en la revisión 1 (fondo suave, ícono y texto de su color). Los números de un aviso van en su propio renglón, sin cortarse (UX-59). |
| **Renglón de glucosa** (nuevo, UX-55) | Sin fondo ni borde, 44 px: "Glucosa" en 15 px `ink-soft`, el valor en 17 px seminegrita `ink` (letra del sistema, no la redondeada), "mg/dL", la flecha y "hace 3 min"; una flecha › a la derecha. |
| **Tarjeta de glucosa** (Hoy, UX-54) | Tarjeta con "Glucosa" y "24 h ›" arriba, el valor actual (36 px) y la curva de 6 horas con su carril de comidas. |
| **Marca de comida** (UX-57) | Círculo de 28 px, `accent-soft`, borde de 1,5 px `accent`, `Utensils` de 16 px en `accent`; área de toque de 44 × 44. Agrupadas: el mismo círculo con el número ("2") en 13 px seminegrita. |
| **Globo** | El del ⓘ (#111): `surface`, borde `line-raised`, sombra de nivel 2, puntita hacia lo que lo abrió. Lo usan el ⓘ, la cuenta (UX-60) y las comidas agrupadas (UX-57). |

---

## 3. Propuestas

| # | Propuesta | Prioridad | Esfuerzo |
|---|---|---|---|
| UX-53 | Navegación: Hoy · Comida · Historial · Alimentos, con Configuración arriba en Hoy | Uso diario | L |
| UX-54 | La pantalla Hoy | Uso diario | L |
| UX-55 | La glucosa en la comida: un renglón arriba del título, nunca junto al visor | Seguridad | S |
| UX-56 | "Glucosa antes y después" en el detalle de la comida | Uso diario | M |
| UX-57 | Marcas de comida que se tocan y abren la comida | Uso diario | M |
| UX-58 | La familia de colores de la glucosa | Identidad | S |
| UX-59 | Después de guardar, a Hoy, con la comida en la lista | Uso diario | S |
| UX-60 | La cuenta en un globo, desde el número, y tarjetas de alimento más cortas | Uso diario | M |
| UX-61 | El visor: números sobre la misma línea, aire arriba y nada asomando abajo | Pulido | S |
| UX-62 | "Me apliqué" sin el chip repetido de la calculada | Seguridad | S |
| UX-63 | La corrección en un aviso corto y "¿Cuándo?" en un renglón | Uso diario | S |
| UX-64 | Buscador de alimentos: "Cancelar", sin la ayuda y con aire entre los grupos | Pulido | S |
| UX-65 | El arranque de la comida más liviano: chips y sugerencias | Pulido | S |
| UX-66 | Historial y detalle: días con mayúscula, la fecha como título y renglones sin palabras sueltas | Pulido | S |
| UX-67 | Mis alimentos: el buscador y la lista a la vista, sin instrucciones | Uso diario | M |
| UX-68 | Detalle del alimento: "Editar" arriba, los datos en una ficha y los HC por unidad | Uso diario | M |
| UX-69 | Formulario del alimento: cuánto rinde, siempre a la vista si se cocina | Uso diario | S |
| UX-70 | Confirmaciones con los botones uno debajo del otro | Pulido | S |
| UX-71 | Configuración: el ratio en una frase de un renglón y la unidad dentro de los campos | Pulido | S |
| UX-72 | Una escala de tamaños y espacios sin valores sueltos | Pulido | S |
| UX-73 | Los mismos datos se escriben igual en toda la app | Pulido | S |
| UX-74 | Gráfico sin lecturas: sin el selector de período | Pulido | S |

Por prioridad: **2 de Seguridad, 10 de Uso diario, 1 de Identidad y 9 de Pulido** (22 propuestas). Ninguna toca el cálculo de la dosis; UX-68 suma una cuenta de mostrar (los HC de una unidad) que va en `src/domain/dose/` (regla 2). La glucosa sigue sin entrar al cálculo y sin sugerir nada (regla 7).

---

### UX-53 — Navegación: Hoy · Comida · Historial · Alimentos, con Configuración arriba en Hoy

- **Pantallas y capturas**: la barra de abajo de todas. `scripts/ux-screens/out/revision-3-claro/42-inicio-glucosa.png`, `scripts/ux-screens/out/revision-3-claro/05-inicio-items.png`, `scripts/ux-screens/out/revision-3-claro/43-glucosa.png`, `scripts/ux-screens/out/revision-3-claro/29-configuracion-full.png`.
- **Qué se observa**: Inicio hace dos trabajos que chocan: es el formulario de la comida y el lugar de la glucosa, que desaparece con el primer alimento (#118). El gráfico cuelga de Inicio ("‹ Inicio", y la pestaña Inicio marcada en `/glucose`, `43-glucosa.png`). Configuración ocupa una de las cuatro pestañas y se usa muy poco. Las cuatro pestañas de hoy sirven a la comida; la glucosa, que ahora se mira durante todo el día, no tiene un lugar propio.
- **Por qué importa**: Apple pide que la barra de pestañas sea para **navegar entre secciones** ("Use a tab bar to support navigation, not to provide actions"), con pocas pestañas, rótulos de una palabra y siempre a la vista ([HIG, Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)). NN/g, heurística 6 (reconocer antes que recordar): lo que se mira seguido tiene que estar a la vista, no detrás de un toque en Inicio ([NN/g](https://www.nngroup.com/articles/ten-usability-heuristics/)).
- **Evaluación de la propuesta 5.2 del análisis**: la estructura es buena y la tomo, con tres ajustes que importan:
  1. **Hoy tiene que permitir empezar una comida sin pasar por la pestaña Comida.** Si no, la tarea principal suma un toque cada vez (abrir la app, tocar Comida, tocar el buscador). Por eso Hoy lleva el campo "Buscar alimento" con "Con foto" (UX-54): desde Hoy se empieza igual que hoy desde Inicio.
  2. **Comida no es una acción, es un lugar**: la comida que estás cargando. Vacía, muestra el arranque completo (buscador, recientes y "A esta hora comiste"); con alimentos, el formulario con el visor. Eso respeta "navegación, no acciones".
  3. **La quinta pestaña "Glucosa" no** (la alternativa del análisis): deja separadas la comida y la glucosa, que es justo lo que el camino B quiere unir, y cinco pestañas en 393 px dejan rótulos de 11 px apretados.
- **Propuesta**:
  1. **La barra**: cuatro pestañas, en este orden: **Hoy** (`Sun`, ruta `/`), **Comida** (`Utensils`, ruta `/meal`), **Historial** (`History`, `/history`), **Alimentos** (`Apple`, `/foods`). El punto de "comida a medio cargar" (UX-20) pasa a la pestaña Comida, con el mismo texto para VoiceOver (", con una comida sin guardar").
  2. **Al abrir la app**: Hoy.
  3. **Configuración** sale de la barra: un botón de 44 × 44 con el ícono `Settings` (24 px, `ink-soft`), arriba a la derecha de Hoy, alineado con el título; para VoiceOver, "Configuración". Abre `/settings` como pantalla encima de Hoy, con "‹ Hoy" arriba y la pestaña Hoy marcada. Se usa poco: arriba a la derecha está bien (Hoober observa que lo de las esquinas de arriba cuesta más, y por eso conviene para lo que se usa poco, [UXmatters](https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php)).
  4. **El gráfico de 24 h** (`/glucose`) se abre desde la tarjeta de Hoy, con "‹ Hoy" arriba y la pestaña Hoy marcada (adapta UX-40).
  5. **El detalle de una comida** abierto desde Hoy (UX-54) dice "‹ Hoy" y marca Hoy; abierto desde el Historial, como hoy. Se sabe por el estado de navegación, como ya se hace con `fromHistory`.
  6. **Los links que hoy llevan a `/`** para cargar algo en la comida ("Usar en una comida", la vuelta de la foto y de "Agregar a mano", "Repetir esta comida", "Corregir", "Cargar cuánto rinde" desde la comida) pasan a `/meal`. "Ir a Configuración" del aviso de la alerta, a `/settings`.
- **Qué se ve sin desplazar** en cada pestaña (393 × 659, con las barras de Safari; instalada se ven unos 120 px más):
  - **Hoy**: el encabezado, la tarjeta de glucosa entera, el campo para empezar una comida y la primera comida de hoy (UX-54).
  - **Comida vacía**: el renglón de glucosa, "¿Qué vas a comer?", el buscador con "Con foto" y los recientes (como `02-inicio-vacio.png`, con el renglón arriba).
  - **Comida con alimentos**: el renglón de glucosa, el título, el visor y la primera tarjeta entera más el comienzo de la segunda (con UX-60).
  - **Historial** y **Alimentos**: como hoy, y Alimentos con la lista a la vista (UX-67).
- **Prioridad**: Uso diario. **Esfuerzo**: L (rutas, la barra, los links y el spec).
- **Depende de**: UX-54 (sin Hoy, la pestaña no tiene contenido). UX-55 se puede hacer antes, en el Inicio de hoy.
- **Cambia**: spec §6.6 (Inicio pasa a Comida, en `/meal`), §6.8 (dónde está Configuración), §6.9 y §6.10 (de dónde se abre el gráfico); decisiones #104 (el recuadro de Inicio) y #109 (la pestaña marcada); UX-20 y UX-40.

### UX-54 — La pantalla Hoy

- **Pantallas y capturas**: nueva. Hoy no existe; sale de `scripts/ux-screens/out/revision-3-claro/42-inicio-glucosa.png` (el recuadro de glucosa y el arranque de la comida), `scripts/ux-screens/out/revision-3-claro/43-glucosa.png` (el gráfico) y `scripts/ux-screens/out/revision-3-claro/25-historial-hoy-ayer.png` (las comidas de hoy). En oscuro, `scripts/ux-screens/out/revision-3-oscuro/42-inicio-glucosa.png`.
- **Qué se observa**: para saber "¿cómo vengo?" hoy hay un recuadro con una curva de 3 h de 96 × 40 px sin escala; para ver "¿cómo me fue el almuerzo?", un toque al gráfico, otro a "6 h" y arrastrar; para ver qué comiste hoy, la pestaña Historial. Tres lugares para una sola pregunta: "¿cómo viene mi día?".
- **Por qué importa**: Apple: un gráfico chico en un lugar que abre la versión completa es un patrón válido, y lo importante tiene que verse sin tocar nada ("don't require interaction to reveal critical information", [HIG, Charts](https://developer.apple.com/design/human-interface-guidelines/charts)). Ley de la región común: lo que va junto, en un mismo recuadro ([Laws of UX](https://lawsofux.com/law-of-common-region/)).
- **Propuesta** (de arriba abajo; boceto al final):
  1. **Encabezado**: "Hoy" (título, 28 px) a la izquierda y el engranaje de 44 px a la derecha (UX-53), en un renglón; debajo, la fecha en 15 px `ink-soft`: "sábado 28 de noviembre" (Buenos Aires, `Intl.DateTimeFormat`).
  2. **Tarjeta de glucosa** (solo si la glucosa está configurada; si no, no aparece y lo demás sube):
     - Arriba, en un renglón de 44 px: "Glucosa" (15 px `ink-soft`) con su ⓘ ("Es la última lectura de tu sensor, para tenerla a mano. No cambia la dosis.") y, a la derecha, el link "24 h ›" (15 px `accent`, 44 px de alto), que abre `/glucose`.
     - El valor actual, igual que hoy (`GlucoseNow`): número en 36 px (`text-4xl` de la escala nueva, UX-72), "mg/dL", flecha y "hace 3 min"; la lectura vieja, en gris con "puede no ser la actual".
     - **La curva de las últimas 6 horas**, con el mismo componente del gráfico (`GlucoseChart`, que ya recibe todo por props), en 160 px de alto: la franja de 80 a 170 con sus rótulos, guías solo en 100 y 200 con su número (de 100 en 100: en 160 px, las de 50 se amontonan), las horas de 1 en 1 abajo ("12 h", "13 h"… y la hora actual al final, como en el gráfico grande), el punto de ahora y el **carril de comidas** de UX-57 arriba. Se puede recorrer con el dedo como el gráfico grande (arrastrar de costado no desplaza la pantalla; hacia arriba o abajo, sí).
     - Por qué 6 horas: alcanza para "¿cómo vengo?" y para la última comida con sus 4 horas después; 24 horas en 330 px dejan las comidas apretadas. El período no se elige acá: para eso está "24 h ›".
     - Sin lecturas en las 6 h: en el lugar de la curva, "No hay lecturas de las últimas 6 horas." en 15 px `ink-soft`, y la tarjeta conserva su alto. Error de la glucosa: los mensajes de §6.9, como hoy.
     - Reemplaza al recuadro de Inicio y su curva de 3 h (UX-35): se va `GlucoseSparkline` de esta pantalla.
  3. **Empezar una comida**: el título de sección "¿Qué vas a comer?" (20 px seminegrita) y debajo el campo "Buscar alimento" con "Con foto" a su derecha, iguales a los de hoy. Tocar el campo abre el buscador a pantalla completa encima de Hoy; al elegir un alimento, la app pasa a Comida con ese alimento y el foco en su cantidad. "Con foto" lleva al alta por foto, que al guardar vuelve a Comida. Si hay una comida a medio cargar, en lugar del campo: un renglón "Tenés una comida sin guardar · 2 alimentos" con el botón secundario "Seguir", que abre Comida.
  4. **Comidas de hoy**: el título "Comidas de hoy" (20 px seminegrita) y, a su derecha en 15 px `ink-soft`, "3 · 273,1 g de HC"; debajo, las comidas de hoy con la misma fila del historial (`MealListItem`: hora, alimentos, HC y la dosis aplicada a la derecha), cada una abre su detalle con "‹ Hoy". Sin comidas: "Todavía no guardaste comidas hoy." en 15 px `ink-soft`.
  5. Lo que **no** va en Hoy: el visor de la dosis, los recientes (están en el buscador y en Comida), informes, promedios o tiempo en rango (análisis, 5.3).

```
┌─────────────────────────────────────┐
│ Hoy                            [⚙]  │  28 px + botón de 44
│ sábado 28 de noviembre              │  15 px ink-soft
│                                     │  24
│ ┌─────────────────────────────────┐ │
│ │ Glucosa ⓘ                 24 h ›│ │  44
│ │ 135 mg/dL →         hace 3 min  │ │  36 px
│ │    (🍴)              (🍴)        │ │  carril de comidas, 32
│ │ 200 ┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄  │ │
│ │ 170 ▒▒▒▒▒▒╱‾╲▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒  │ │  franja verde agua
│ │ 100 ‾‾╲__╱   ╲____╱‾‾╲____●     │ │
│ │  80 ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒  │ │
│ │     12 h  13 h  14 h  15 h 17:40│ │
│ └─────────────────────────────────┘ │
│                                     │  24
│ ¿Qué vas a comer?                   │  20 px
│ [🔍 Buscar alimento    ] [📷 Con foto]│  48
│                                     │  24
│ Comidas de hoy      3 · 273,1 g de HC│
│ 13:05  Milanesa, puré           7   │
│        80,8 g de HC        unidades │
└─────────────────────────────────────┘
```

- **Prioridad**: Uso diario. **Esfuerzo**: L.
- **Depende de**: UX-53 (la ruta), UX-57 (el carril), UX-58 (los colores); la lectura de las comidas de hoy reusa la del historial (o la de las 30 recientes, `['meals', 'recent']`, que ya trae lo necesario).
- **Cambia**: spec §6.9 (el recuadro de Inicio pasa a la tarjeta de Hoy, sin la curva de 3 h; #107) y una sección nueva del spec para Hoy.

### UX-55 — La glucosa en la comida: un renglón arriba del título, nunca junto al visor

- **Pantallas y capturas**: Comida (hoy Inicio). `scripts/ux-screens/out/revision-3-claro/42-inicio-glucosa.png` (el recuadro, con la comida vacía), `scripts/ux-screens/out/revision-3-claro/05-inicio-items.png` (con alimentos: no hay glucosa), `scripts/ux-screens/out/revision-3-oscuro/05-inicio-items.png`.
- **Qué se observa**: el recuadro ocupa unos 120 px arriba del título y desaparece con el primer alimento (#118). Justo cuando estás decidiendo cuánto ponerte, la glucosa se va de la pantalla. #118 lo resolvió así porque el recuadro ocupaba lugar arriba del campo que se tipea, y quedó "a revisar en el rediseño".
- **Por qué importa**: la glucosa es una referencia que la persona mira al decidir (#87); esconderla obliga a salir de la comida para verla. Pero es lo que más se puede confundir con la dosis si queda al lado: la regla 7 y el análisis (5.3, punto 3) piden que nunca parezca que entra en la cuenta. La guía de factores humanos de la FDA ([FDA, *Applying Human Factors and Usability Engineering to Medical Devices*](https://www.fda.gov/regulatory-information/search-fda-guidance-documents/applying-human-factors-and-usability-engineering-medical-devices)) trata la confusión entre valores parecidos en una misma pantalla como un error de uso que se previene con el diseño, no con una advertencia.
- **Propuesta**:
  1. **Un renglón, no una tarjeta**, arriba de todo en Comida (con y sin alimentos), antes del título: sin fondo ni borde, 44 px de alto (es un link al gráfico), en este orden: "Glucosa" (15 px `ink-soft`), el valor (17 px seminegrita `ink`, letra del sistema y tabular, **no la redondeada de la dosis**), "mg/dL" (15 px `ink-soft`, misma línea base), la flecha (16 px) y "· hace 3 min" (15 px `ink-soft`); a la derecha, `ChevronRight` de 16 px `ink-soft`. Con una lectura vieja: el valor en `ink-soft`, sin flecha, y "· hace 20 min · puede no ser la actual" (puede pasar a dos renglones). Sin lectura: "Glucosa: el sensor no tiene lecturas por ahora."; con error: "Glucosa: no se pudo leer." (los textos largos de §6.9 quedan en Hoy). Sin glucosa configurada, no hay renglón.
  2. **No es fijo**: el visor sí lo es. Al bajar, el renglón se va por arriba y el visor queda solo; nunca están uno al lado del otro.
  3. **Sin curva** en este renglón: la flecha alcanza para la tendencia, y una curva al lado del visor compite con él.
  4. Tocarlo abre `/glucose` ("‹ Comida" para volver; la comida en curso se conserva).
  5. **VoiceOver**: "Glucosa del sensor: 135 mg/dL, estable, hace 3 minutos. No cambia la dosis. Ver el gráfico."
- **Por qué no se confunde con la dosis**: (1) está en otro lugar: arriba del título, separada del visor por "Nueva comida", y se va al desplazar; (2) otra letra y otro tamaño: 17 px de sistema contra 48 px redondeada; (3) otro contenedor: ninguno, contra el bloque oscuro del visor; (4) siempre dice "Glucosa" y "mg/dL"; (5) nunca hay glucosa dentro del visor ni en el renglón de su cuenta.
- **Prioridad**: Seguridad (define cómo convive la glucosa con una dosis sin confundirse). **Esfuerzo**: S.
- **Depende de**: nada; se puede hacer en el Inicio de hoy y queda igual en Comida.
- **Cambia**: decisiones #118 (la glucosa vuelve con alimentos cargados, en otra forma) y spec §6.9.

### UX-56 — "Glucosa antes y después" en el detalle de la comida

- **Pantallas y capturas**: el detalle de una comida, `scripts/ux-screens/out/revision-3-claro/26-comida-detalle-full.png` y `scripts/ux-screens/out/revision-3-oscuro/26-comida-detalle.png`. La sección no existe: lo que sigue es su diseño.
- **Qué se observa**: el detalle dice qué comiste y cuánto te pusiste, pero no qué pasó después. Para saberlo hay que ir al gráfico, que solo guarda 24 h y no marca cuál comida es cuál.
- **Por qué importa**: es la funcionalidad que define el camino B (análisis, 5.3, punto 1). Apple: resumí el mensaje principal de un gráfico y describilo en palabras, sin términos que opinen ("Avoid using subjective terms", [HIG, Charts](https://developer.apple.com/design/human-interface-guidelines/charts)).
- **Propuesta**:
  1. **Dónde**: en el detalle, entre el resumen oscuro y los alimentos, con 24 px de aire arriba. Título de sección "Glucosa antes y después" (20 px seminegrita) con un ⓘ: "Las lecturas de tu sensor desde 1 hora antes hasta 4 horas después de esta comida. Se guardan con la comida." Elijo un título que describe y no evalúa: "Cómo te fue" sirve como nombre de la funcionalidad, pero en pantalla sugiere un juicio (bien o mal) que la app no hace.
  2. **El gráfico**, en una tarjeta, de 200 px de alto, con el mismo componente y las mismas reglas que el de 24 h: la **misma escala** (40 a 300 mg/dL, el techo sube de a 50), para que dos comidas se puedan comparar a ojo; la franja de 80 a 170; rojo debajo de 70; guías de 50 en 50; "mg/dL" arriba de los números; la línea cortada en los huecos de más de 30 minutos. Eje horizontal: **de la hora de la comida − 1 h a + 4 h**, con las horas enteras de Argentina ("12 h", "13 h"…), de 1 en 1. Se recorre con el dedo como el de 24 h, y es el mismo control ajustable para VoiceOver.
  3. **La comida**, una línea vertical continua de 1,5 px en `accent` (no punteada: es *esta* comida) con su marca arriba (UX-57), sin link (ya estás en ella). Otra comida que caiga en la ventana lleva su marca normal, que abre esa comida.
  4. **Debajo del gráfico, un renglón de datos** (15 px, los números en `ink` seminegrita tabular y el resto en `ink-soft`): "Al comer: **112** mg/dL · Más alta: **197** a las 14:20". "Al comer" es la lectura más cercana a la hora de la comida, a 15 minutos o menos; si no hay, no va. Si alguna lectura de la ventana está debajo de 70, se suma un segundo renglón: "● Más baja: **62** a las 16:40", con el punto en `glucose-low`. Nada más: sin promedios, sin "subiste 85", sin colores de bien o mal. Las cuentas (la más cercana, la más alta, la más baja) son de dibujo y van en `glucoseChart.ts`, como las de #105.
  5. **VoiceOver**: la descripción del gráfico, en palabras: "Glucosa de 12:05 a 17:05: 20 lecturas, entre 98 y 197 mg/dL. Al comer, 112.".

**Estados**:

| Estado | Qué se ve |
|---|---|
| **Comida reciente** (no pasaron 4 h) | El eje va igual hasta + 4 h; la línea llega hasta la última lectura, con el punto de ahora; el resto queda con la franja y sin línea. Debajo del renglón de datos: "Se completa a las 17:05." (15 px `ink-soft`). Se actualiza sola cada 5 minutos, como el gráfico. |
| **Datos incompletos** (algún hueco de más de 30 min) | La línea cortada y la punteada fina de los huecos de más de una hora (UX-36). Debajo: "Faltan lecturas entre las 14:10 y las 15:00." (con un solo hueco) o "Faltan lecturas en 3 tramos." (con más). |
| **Sin lecturas** (sensor apagado, o una comida de antes de que se guarde la glucosa) | La tarjeta con su alto y, en el medio, "No hay lecturas guardadas de esta comida." (17 px `ink`). Sin explicación de por qué: no se sabe. |
| **Comida con hora futura** (se permite, §6.6) | "Todavía no llegó la hora de esta comida." en lugar del gráfico. |
| **Cargando** | Una forma gris del alto del gráfico, con "Cargando" para VoiceOver. |
| **Falla la lectura** | Dentro de la tarjeta, "No se pudo cargar la glucosa." y "Reintentar" (secundario). El resto del detalle se ve igual. |
| **Sin glucosa configurada** (otro usuario, #122) | La sección no aparece. |

```
  Hoy, 13:05                                 título (UX-66)
  ┌ resumen oscuro ───────────────────┐
  │ 80,8 g de HC                      │
  │ Te aplicaste 5,5 unidades         │
  │ Calculada: 5,39 unidades          │
  │ Ratio: 1 unidad cada 15 g de HC   │
  └───────────────────────────────────┘
                                              24
  Glucosa antes y después ⓘ                   20 px
  ┌───────────────────────────────────┐
  │ mg/dL          (🍴)               │
  │ 250 ┄┄┄┄┄┄┄┄┄┄┄┃┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄  │
  │ 200 ┄┄┄┄┄┄┄┄┄┄┄┃┄┄┄┄┄197┄┄┄┄┄┄┄┄  │
  │ 170 ▒▒▒▒▒▒▒▒▒▒▒┃▒▒▒▒▒╱●╲▒▒▒▒▒▒▒▒▒  │
  │ 100 ‾‾╲___●____┃__╱     ╲____     │
  │  80 ▒▒▒▒▒▒▒▒▒▒▒┃▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒  │
  │     12 h   13 h   14 h  15 h  16 h 17 h│
  │ Al comer: 112 mg/dL · Más alta: 197 a las 14:20 │
  └───────────────────────────────────┘
                                              24
  Lo que comiste
  ┌ alimentos ┐ …
```

- **Prioridad**: Uso diario. **Esfuerzo**: M (la pantalla; el guardado de #121 es aparte, ver "Tandas").
- **Depende de**: el guardado de #121 (migración, función y `rls-check`); UX-57 para la marca; UX-58 para los colores.
- **Cambia**: spec §6.7 (el detalle) y §6.10 (el gráfico en otra ventana).

### UX-57 — Marcas de comida que se tocan y abren la comida

- **Pantallas y capturas**: el gráfico. `scripts/ux-screens/out/revision-3-claro/43-glucosa.png` (cuatro marcas apretadas a la izquierda), `scripts/ux-screens/out/revision-3-oscuro/45-glucosa-toque.png` y `scripts/ux-screens/out/revision-3-oscuro/43-glucosa.png` (dos marcas pisadas arriba a la derecha).
- **Qué se observa**: cada comida es un círculo de 22 px con los cubiertos, que no se toca (UX-33: decisión de no tener link). Dos comidas cercanas se pisan y se lee un dibujo raro ("ΨΨ"). No hay forma de ir del gráfico a la comida.
- **Por qué importa**: el camino B une la comida con su efecto; desde el gráfico, la pregunta natural es "¿qué comí acá?". Apple: cuando las marcas son chicas para el dedo, se agranda el área de toque ([HIG, Charts](https://developer.apple.com/design/human-interface-guidelines/charts)); 44 × 44 pt es el tamaño por defecto de un control ([HIG, Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)). Ley de Fitts: los blancos chicos y pegados se erran ([Laws of UX](https://lawsofux.com/fittss-law/)).
- **Propuesta**:
  1. **Un carril de comidas** arriba del dibujo, de 32 px de alto, fuera del área que se recorre con el dedo (así tocar una marca nunca se confunde con recorrer la curva). Cada marca: círculo de 28 px (`accent-soft`, borde de 1,5 px `accent`, `Utensils` de 16 px en `accent`; el borde da 10,5:1 sobre `surface`), con un área de toque de 44 × 44. Debajo de cada marca, la línea punteada de 1 px en `line-strong` hasta el piso, como hoy. "mg/dL" va en la columna del eje, a la izquierda del carril.
  2. **Tocar una marca abre esa comida** (`/history/:id`, con "‹ Glucosa" o "‹ Hoy" para volver). VoiceOver: "Comida de las 13:05: Milanesa, puré. Abrir." (la hora y los nombres, sin HC ni dosis).
  3. **Comidas a menos de 32 px entre sí se agrupan** en una sola marca con el número ("2", 13 px seminegrita `accent`), centrada en el promedio de sus horas. Tocarla abre un globo (el de #111) con una fila de 44 px por comida: "13:05 · Milanesa, puré ›". Elegir una abre esa comida.
  4. **Al recorrer con el dedo**, el nombre de la comida cercana sigue como hoy (los cubiertos con su hora, #105).
  5. **Sin HC ni dosis en el gráfico** (se confirma #102, con su porqué): la dosis al lado de una curva de glucosa invita a leerla como "cuánto corregir", que es lo que la app no hace (regla 7, análisis 5.3); y los HC encima de la curva la llenan de números que compiten con la línea. En el gráfico, la comida se nombra; sus números están en la comida, a un toque.
  6. La lectura de las marcas trae, además de `eaten_at`, el `id` y los nombres de los alimentos (para el globo y VoiceOver).
- **Prioridad**: Uso diario. **Esfuerzo**: M.
- **Depende de**: nada para el link; UX-56 le da sentido completo (abrir la comida y ver su curva).
- **Cambia**: UX-33 (la marca pasa a tener link) y decisiones #102 (la consulta trae `id` y nombres) y #108 ("sin link al detalle").

### UX-58 — La familia de colores de la glucosa

- **Pantallas y capturas**: `scripts/ux-screens/out/revision-3-claro/43-glucosa.png`, `scripts/ux-screens/out/revision-3-claro/11-inicio-comida-guardada.png` (el verde de "guardado"), `scripts/ux-screens/out/revision-3-oscuro/42-inicio-glucosa.png` y `scripts/ux-screens/out/revision-3-oscuro/43-glucosa.png`.
- **Qué se observa**: la franja (`range-line`, `#3F7A4C`) y el aviso de "Listo, guardada." (`success`, `#1E6B3C`) son el mismo verde a la vista (1,3:1 entre sí). Los tokens de la glucosa tienen nombres sueltos (`range`, `range-line`, `glucose-low`). En `src/index.css` el comentario de la franja todavía dice "70 to 180" (es 80 a 170 desde #119). En oscuro, el relleno de la curva chica se ve como un bloque verde.
- **Por qué importa**: NN/g, heurística 4 (consistencia): un color tiene que querer decir una sola cosa ([NN/g](https://www.nngroup.com/articles/ten-usability-heuristics/)). El análisis (5.4) pide dos familias separadas.
- **Propuesta**: los cuatro tokens de 2.3 (`glucose-line`, `glucose-range`, `glucose-range-line`, `glucose-low`), con sus valores en claro y oscuro, reemplazando a `range`, `range-line` y `glucose-low`; la franja en verde agua (`#2E7D73` / `#6CC3B4`; relleno `#DDEFEB` / `#18332F`); las reglas de 2.3; el comentario de `index.css` al día. En `CLAUDE.md` ("Estilos"), la excepción pasa a decir "la familia de la glucosa (`glucose-*`), solo en los gráficos". Si el verde de las apps del sensor te importa más que separarlo de "guardado", la alternativa es dejar el verde de hoy y cambiar solo los nombres.
- **Prioridad**: Identidad. **Esfuerzo**: S.
- **Depende de**: nada.
- **Cambia**: decisiones #106 y #119 (el color y el nombre de los tokens, no lo que muestran), `CLAUDE.md` ("Estilos") y la revisión 1, §2.3.

### UX-59 — Después de guardar, a Hoy, con la comida en la lista

- **Pantallas y capturas**: `scripts/ux-screens/out/revision-3-claro/11-inicio-comida-guardada.png`.
- **Qué se observa**: después de guardar, Inicio queda vacía con "Listo, guardada. 128,3 g de HC · te aplicaste 8,55 unidades." en un texto corrido que corta "te / aplicaste" entre dos renglones, y el link "Ver en el historial".
- **Por qué importa**: NN/g, heurística 1 (que se vea lo que pasó): la comida guardada tiene que aparecer donde va a vivir. Cerrar el círculo comida → glucosa es el camino B.
- **Propuesta**:
  1. Al guardar, la app va a **Hoy** (reemplazando la entrada del historial del navegador, así "atrás" no vuelve a la comida vacía). Arriba de "Comidas de hoy", el aviso de éxito con el tilde: "**Listo, guardada.**" en un renglón y, debajo, "128,3 g de HC · te aplicaste **8,55 unidades**" (los números en la letra redondeada tabular, cada grupo con espacios que no se cortan). Si era una corrección, "Listo, corregida.".
  2. La comida nueva entra en "Comidas de hoy" con el fundido de 200 ms y su marca en la curva. Sin "Ver en el historial": la fila está a la vista y abre el detalle.
  3. El aviso se va al salir de Hoy. El de "no se pudo borrar la anterior" (ámbar) queda igual, en Hoy.
  4. Si la comida tiene una fecha que no es de hoy, el aviso dice además "Está en el historial, el {día}." con el link "Ver" (`/history/:id`).
- **Prioridad**: Uso diario. **Esfuerzo**: S.
- **Depende de**: UX-53 y UX-54.
- **Cambia**: spec §6.6 ("Después de guardar").

### UX-60 — La cuenta en un globo, desde el número, y tarjetas de alimento más cortas

- **Pantallas y capturas**: `scripts/ux-screens/out/revision-3-claro/05-inicio-items-full.png`, `scripts/ux-screens/out/revision-3-claro/06-inicio-ver-la-cuenta-full.png`, `scripts/ux-screens/out/revision-3-claro/27-comida-ver-la-cuenta.png`, `scripts/ux-screens/out/revision-3-oscuro/05-inicio-items.png`.
- **Qué se observa**: cada tarjeta tiene un renglón solo para "› Ver la cuenta" (44 px). Con tres alimentos, la pantalla mide 1323 px y "Guardar comida" queda dos pantallas abajo. Al abrir la cuenta, cuatro renglones se insertan y empujan todo (`06-…-full.png`); en el visor, la cuenta lo agranda mientras está fijo y tapa más pantalla. La línea larga de la cuenta deja "100 g" solo en un renglón. Y la flecha es › en los alimentos y ⌄ en el visor.
- **Por qué importa**: la regla de esta revisión: una explicación se abre encima, como un globo, sin correr la pantalla (ya decidido para el ⓘ en #111). Ley de proximidad: el control de la cuenta tiene que estar pegado al número que explica ([Laws of UX](https://lawsofux.com/law-of-proximity/)).
- **Propuesta**:
  1. **Los HC de cada alimento pasan a ser el botón de su cuenta**: "29,0 g de HC" (18 px seminegrita, como hoy) con un `ChevronDown` de 16 px `accent` a la derecha, todo un botón de 44 px de alto; para VoiceOver, "29,0 g de HC. Ver la cuenta de Alfajor de chocolate". Se va el renglón de "Ver la cuenta".
  2. **La cuenta se abre en un globo** (el de #111, hasta 320 px de ancho), con la puntita hacia el número, debajo de él o arriba si no entra; las líneas en 15 px tabular, sin cortar una línea en el medio de un número (`text-balance`). Se cierra igual que el del ⓘ: con el mismo botón, tocando afuera o desplazando.
  3. **El visor**: su ⌄ abre "Dosis = 128,3 ÷ 15 = 8,55 unidades" en el mismo globo, debajo del visor, sin agrandarlo.
  4. **En el detalle de una comida**, lo mismo: los HC de cada alimento abren su cuenta en el globo (se va el renglón "Ver la cuenta").
  5. **La pista de la unidad** ("1 alfajor = 50 g") queda debajo del campo, sola en su renglón (20 px en lugar de 44).
  6. Cuánto se gana: Banana y Arroz pasan de 3 a 2 renglones (unos 52 px cada una); el alfajor, unos 24 px. Con tres alimentos, unos 130 px: el visor, el primer alimento entero y el segundo entran sin desplazar.
- **Prioridad**: Uso diario. **Esfuerzo**: M (el globo ya existe; cambia dónde se abre).
- **Depende de**: nada.
- **Cambia**: decisiones #52 (la cuenta plegada pasa a un globo) y spec §6.6 y §6.7 ("Ver la cuenta").

### UX-61 — El visor: números sobre la misma línea, aire arriba y nada asomando abajo

- **Pantallas y capturas**: `scripts/ux-screens/out/revision-3-claro/05-inicio-items.png`, `scripts/ux-screens/out/revision-3-claro/08-inicio-advertencias.png`, `scripts/ux-screens/out/revision-3-claro/36-inicio-guardar-con-error.png`, `scripts/ux-screens/out/revision-3-oscuro/08-inicio-advertencias.png`.
- **Qué se observa**: (1) "128,3 g" queda 2 a 4 px más arriba que la línea base de "8,55" y "unidades": cada columna se acomoda por su cuenta (`justify-between`), no por la línea base. (2) Con la pantalla desplazada, asoma media letra de "¿Cuándo?" justo debajo del visor (`08-…`, en claro y en oscuro): lo que pasa por debajo se corta en seco en el borde. (3) Con los dos "—", el de los hidratos es más corto y está más abajo que el de la dosis (`36-…`). (4) En las capturas el visor fijo toca el borde de arriba; en el iPhone queda pegado a la barra de estado.
- **Por qué importa**: *Refactoring UI*: el texto grande al lado de uno chico se alinea por la línea base. Un texto cortado al lado de la dosis es ruido justo donde se lee el número más importante.
- **Propuesta**: (1) las dos columnas con `items-baseline` en una grilla, así "128,3 g", "8,55" y "unidades" comparten la línea base; (2) detrás del visor fijo, una banda de `paper` de 8 px arriba y abajo (un `::before` con el fondo de la página, o `box-shadow: 0 -8px 0 8px var(--color-paper)`), así lo que pasa por debajo desaparece antes de llegar al borde; (3) los dos "—" del mismo ancho (1 em) y sobre la misma línea base que los números; (4) `top: calc(env(safe-area-inset-top) + 8px)`.
- **Prioridad**: Pulido. **Esfuerzo**: S.
- **Depende de**: nada.
- **Cambia**: nada del spec.

### UX-62 — "Me apliqué" sin el chip repetido de la calculada

- **Pantallas y capturas**: `scripts/ux-screens/out/revision-3-claro/05-inicio-items-full.png`, `scripts/ux-screens/out/revision-3-claro/10-inicio-dosis-editada.png`.
- **Qué se observa**: debajo de "Me apliqué [8,55 unidades]" van cuatro chips iguales: "8", "8,5", "9" y "8,55". El cuarto es la calculada, pero se ve como un valor más de la lapicera (solo VoiceOver dice "la dosis calculada"). Mientras el campo sigue a la calculada, el chip repite lo que dice el campo.
- **Por qué importa**: la dosis tiene que leerse sin error: tres valores que se pueden marcar y uno que no, iguales a la vista, piden recordar una regla ([NN/g](https://www.nngroup.com/articles/ten-usability-heuristics/), heurísticas 4 y 6). Un número con dos decimales al lado de valores de lapicera invita a elegirlo como si se pudiera aplicar.
- **Propuesta**: los chips son solo los de la lapicera ("8", "8,5", "9"). Cuando el campo **no** sigue a la calculada (tocaste un chip o tipeaste), aparece a la derecha de los chips un botón de texto "Volver a 8,55" (15 px `accent`, 44 px; para VoiceOver, "Volver a la dosis calculada, 8,55 unidades"), que hace lo mismo que el chip de hoy. Mientras el campo sigue a la calculada, no se ve.
- **Prioridad**: Seguridad. **Esfuerzo**: S.
- **Depende de**: nada.
- **Cambia**: spec §6.6 ("Atajos de la lapicera") y decisiones #71 (el chip de la calculada).

### UX-63 — La corrección en un aviso corto y "¿Cuándo?" en un renglón

- **Pantallas y capturas**: `scripts/ux-screens/out/revision-3-claro/41-inicio-corrigiendo.png`, `scripts/ux-screens/out/revision-3-claro/05-inicio-items-full.png`, `scripts/ux-screens/out/revision-3-claro/09-inicio-cambiar-fecha.png`.
- **Qué se observa**: el aviso de la corrección tiene tres frases y un link (190 px) y empuja el visor hasta la mitad de la pantalla. "¿Cuándo?" ocupa dos renglones para decir "Ahora · Cambiar".
- **Por qué importa**: NN/g, heurística 8 (lo que no hace falta compite con lo que sí). Lo que se repite en cada corrección se aprende la primera vez.
- **Propuesta**:
  1. **Corrección**: el aviso neutro en un renglón y un link: "Corrigiendo la comida de hoy 17:39" (15 px) con un ⓘ ("Al guardar, reemplaza a la anterior. Se usan los valores de hoy de cada alimento.") y, a la derecha, "Cancelar" (botón de texto, 44 px). Lo que no se pudo traer sigue debajo, en ámbar, como hoy. Unos 100 px menos.
  2. **¿Cuándo?**: un solo renglón de 44 px: "¿Cuándo?" (15 px `ink-soft`) y "Ahora" (17 px) a la izquierda, "Cambiar" a la derecha. Con "Cambiar", el campo de fecha y hora y "Usar ahora" como hoy.
- **Prioridad**: Uso diario. **Esfuerzo**: S.
- **Depende de**: nada.
- **Cambia**: spec §6.6 ("Corregir una comida", el texto del aviso).

### UX-64 — Buscador de alimentos: "Cancelar", sin la ayuda y con aire entre los grupos

- **Pantallas y capturas**: `scripts/ux-screens/out/revision-3-claro/03-inicio-buscador.png`, `scripts/ux-screens/out/revision-3-claro/04-inicio-falta-rinde.png`, `scripts/ux-screens/out/revision-3-claro/39-inicio-buscador-pantalla-completa.png`.
- **Qué se observa**: arriba a la derecha, dos cruces seguidas: la de borrar del campo (⌫) y la ✕ de cerrar, a 40 px una de otra. "Buscá por nombre o marca" repite lo que el campo ya invita a hacer. El título "Tabla de alimentos" va pegado a la última fila de "Tus alimentos" (la misma distancia que entre dos filas).
- **Por qué importa**: ley de Jakob: en iOS, un buscador a pantalla completa se cierra con "Cancelar" a la derecha del campo ([Laws of UX](https://lawsofux.com/jakobs-law/)). Ley de proximidad: un grupo nuevo necesita más aire antes que entre sus filas.
- **Propuesta**: (1) la ✕ pasa a ser el botón de texto "Cancelar" (17 px `accent`, 44 px), como en iOS; la cruz de borrar del campo queda; (2) sin "Buscá por nombre o marca": el texto del campo pasa a "Buscar por nombre o marca"; (3) 24 px antes de cada título de grupo y 8 después.
- **Prioridad**: Pulido. **Esfuerzo**: S.
- **Depende de**: nada.
- **Cambia**: spec §6.6 ("Agregar alimento": la ✕ "Cerrar" y la ayuda).

### UX-65 — El arranque de la comida más liviano: chips y sugerencias

- **Pantallas y capturas**: `scripts/ux-screens/out/revision-3-claro/02-inicio-vacio.png`, `scripts/ux-screens/out/revision-3-claro/38-inicio-recientes.png`, `scripts/ux-screens/out/revision-3-oscuro/42-inicio-glucosa.png`.
- **Qué se observa**: los seis recientes van en 17 px seminegrita con borde: cuatro renglones de chips que pesan casi como el título y empujan "A esta hora comiste" debajo de la barra. La sugerencia es un texto corrido: "Ayer 18:10 · Yogur bebible de frutilla, Pan lactal integral · 45,5 g de HC" en tres renglones cortados donde caen. El rótulo "Agregar alimento" arriba del campo repite lo que dicen el título y el campo.
- **Por qué importa**: *Refactoring UI*: la jerarquía se hace bajando el peso de lo secundario, no subiendo lo importante. Un texto corrido obliga a leerlo entero para encontrar la hora o los HC.
- **Propuesta**:
  1. **Chips**: 15 px, peso medio, 40 px de alto visible con área de 44 (el `min-h-11` queda); se ven unos dos renglones en lugar de cuatro.
  2. **Sugerencias**, en dos renglones dentro de la tarjeta: arriba, "Ayer 18:10" (15 px seminegrita) y, a la derecha, "45,5 g de HC" (15 px `ink-soft`, tabular); abajo, los alimentos en 15 px `ink`, cortados con "…" en un renglón. "Repetir" a la derecha, centrado en la tarjeta.
  3. Sin el rótulo "Agregar alimento": el campo ya dice "Buscar alimento" (para VoiceOver el botón sigue diciendo "Buscar alimento").
- **Prioridad**: Pulido. **Esfuerzo**: S.
- **Depende de**: nada.
- **Cambia**: spec §6.6 ("Recientes" y "A esta hora comiste", la forma).

### UX-66 — Historial y detalle: días con mayúscula, la fecha como título y renglones sin palabras sueltas

- **Pantallas y capturas**: `scripts/ux-screens/out/revision-3-claro/25-historial-hoy-ayer-full.png`, `scripts/ux-screens/out/revision-3-claro/26-comida-detalle-full.png`, `scripts/ux-screens/out/revision-3-oscuro/26-comida-detalle.png`.
- **Qué se observa**: (1) los días empiezan en minúscula ("jueves 26/11"), al lado de "Hoy" y "Ayer" en mayúscula. (2) El detalle se titula "Comida", que no dice nada, y la fecha va chica debajo. (3) "Calculada: 8,55 unidades · Ratio: 1 unidad cada 15 g de HC" deja "HC" solo en el segundo renglón. (4) En el resumen, "Te aplicaste **8,55 unidades**" lleva "unidades" en el mismo tamaño que el número, cuando en el visor y en la lista va chico. (5) "1 × unidad de 50 g" se lee raro.
- **Por qué importa**: coherencia (el mismo dato, igual en todos lados) y "cada elemento se gana su lugar".
- **Propuesta**: (1) el día, con mayúscula inicial cuando empieza un renglón ("Jueves 26/11"); en una frase sigue en minúscula ("la comida del jueves 26/11"); (2) el título del detalle es la fecha: "Hoy, 17:39" (28 px), sin "Comida"; para VoiceOver, "Comida de hoy, 17:39"; (3) en el resumen, "Calculada: 8,55 unidades" y "Ratio: 1 unidad cada 15 g de HC" en dos renglones; (4) "Te aplicaste" en 17 px, el número en 36 px (`text-4xl` de la escala nueva) y "unidades" en 17 px, sobre la misma línea base; (5) "1 unidad de 50 g" (y "0,5 unidad de 50 g", "2 unidades de 50 g").
- **Prioridad**: Pulido. **Esfuerzo**: S.
- **Depende de**: nada.
- **Cambia**: spec §6.7 (el título del detalle y el texto de la cantidad en unidades).

### UX-67 — Mis alimentos: el buscador y la lista a la vista, sin instrucciones

- **Pantallas y capturas**: `scripts/ux-screens/out/revision-3-claro/12-alimentos.png`, `scripts/ux-screens/out/revision-3-claro/13-alimentos-todos.png`, `scripts/ux-screens/out/revision-3-claro/14-alimentos-busqueda.png`, `scripts/ux-screens/out/revision-3-claro/15-alimentos-sin-resultados.png`.
- **Qué se observa**: la mitad de arriba son dos párrafos de instrucciones ("Los alimentos que guardaste. Buscá uno para…", "Sacale una foto a la tabla nutricional…") y dos botones grandes; la lista, que es la pantalla, está plegada detrás de "Ver todos los alimentos (8)". Sin resultados, no hay ninguna salida (en Inicio sí: "Agregar con una foto", "Agregar a mano").
- **Por qué importa**: Krug, *Don't Make Me Think*: las instrucciones que nadie lee se sacan. NN/g, heurística 9: un "no hay resultados" tiene que ofrecer qué hacer.
- **Propuesta**:
  1. Arriba: el título "Mis alimentos" y debajo, **el buscador** (campo de 48 px con la lupa, "Buscar en mis alimentos").
  2. Debajo, en un renglón: "Con foto" (secundario, con la cámara) y "A mano" (suave, con +), de 48 px y mitad de ancho cada uno. Se van los dos párrafos.
  3. **La lista, a la vista**, en orden alfabético, en una tarjeta con separadores; cada fila: el nombre (17 px) y la marca (15 px `ink-soft`) a la izquierda, y a la derecha **los HC en columna**: "58,0 g" (17 px seminegrita tabular) con "cada 100 g" (13 px `ink-soft`) debajo; en los que se cocinan, "cada 100 g crudo". Se va "Ver todos los alimentos".
  4. **Sin resultados**: "No hay alimentos que coincidan con “milanesa”." y los dos botones de Inicio: "Agregar con una foto" y "Agregar a mano" (con lo buscado como nombre).
- **Prioridad**: Uso diario. **Esfuerzo**: M.
- **Depende de**: nada.
- **Cambia**: spec §6.5 ("La pantalla") y la decisión de la etapa 7 que plegó la lista (#62).

### UX-68 — Detalle del alimento: "Editar" arriba, los datos en una ficha y los HC por unidad

- **Pantallas y capturas**: `scripts/ux-screens/out/revision-3-claro/16-alimento-tabla.png`, `scripts/ux-screens/out/revision-3-claro/17-alimento-cocido.png`, `scripts/ux-screens/out/revision-3-claro/18-alimento-unidad.png`, `scripts/ux-screens/out/revision-3-claro/19-alimento-falta-rinde.png`.
- **Qué se observa**: los datos van como frases sueltas ("Se come tal cual.", "1 alfajor = 50 g."), y "Editar" es un botón grande que compite con "Usar en una comida". Para saber cuántos HC tiene un alfajor hay que hacer la cuenta.
- **Por qué importa**: ley de Jakob: en iOS, "Editar" va arriba a la derecha. Los HC de una unidad son lo que la persona necesita con un producto cerrado.
- **Propuesta**:
  1. Arriba, en un renglón: "‹ Mis alimentos" a la izquierda y "Editar" (botón de texto `accent`, 44 px) a la derecha. Se va el botón grande.
  2. Debajo del nombre y la marca, **una ficha** (tarjeta con filas de 44 px, el rótulo en 15 px `ink-soft` a la izquierda y el dato en 17 px a la derecha, tabular): "Cada 100 g · **58,0 g de HC**" (o "Cada 100 g crudo"), "Al cocinarlo · 100 g rinden 260 g" o "Se cocina · No", "1 alfajor · **50 g = 29,0 g de HC**", "Nota · De la panadería del barrio".
  3. **Los HC de una unidad** son una cuenta nueva (peso de la unidad × HC cada 100 g ÷ 100): va en `src/domain/dose/` (regla 2), con tests, y se muestra con `formatCarbs`.
  4. Debajo de la ficha, "Usar en una comida" (principal) y, al final, "Archivar alimento".
- **Prioridad**: Uso diario. **Esfuerzo**: M (por la cuenta con tests).
- **Depende de**: nada.
- **Cambia**: spec §6.5 ("Detalle del alimento").

### UX-69 — Formulario del alimento: cuánto rinde, siempre a la vista si se cocina

- **Pantallas y capturas**: `scripts/ux-screens/out/revision-3-claro/21-alimento-editar-full.png`, `scripts/ux-screens/out/revision-3-claro/22-alimento-agregar-a-mano-full.png`, `scripts/ux-screens/out/revision-3-claro/34-alimento-rinde-raro.png`.
- **Qué se observa**: "Cuánto rinde al cocinarlo" está dentro de "Más opciones". Al elegir "Sí" se abre solo, pero se puede plegar y esconder un dato sin el que el alimento no se puede usar en una comida.
- **Por qué importa**: NN/g, heurística 5 (prevenir el error): lo que hace falta no se esconde detrás de "opciones".
- **Propuesta**: con "¿Se cocina antes de comer?" en "Sí", la tarjeta "Cuánto rinde al cocinarlo" va justo después de los HC, fuera de "Más opciones". "Más opciones" queda para la marca, la nota y el peso por unidad. Mover la marca al lado del nombre no lo recomiendo: el alta a mano se hace corta (UX-24) y la marca es opcional.
- **Prioridad**: Uso diario. **Esfuerzo**: S.
- **Depende de**: nada.
- **Cambia**: spec §6.3 (el orden del formulario).

### UX-70 — Confirmaciones con los botones uno debajo del otro

- **Pantallas y capturas**: `scripts/ux-screens/out/revision-3-claro/20-alimento-archivar.png` (los botones cortados: "Archivar / alimento", "No / archivar"), `scripts/ux-screens/out/revision-3-claro/28-comida-borrar.png`.
- **Qué se observa**: en "Archivar", los dos botones van uno al lado del otro y el texto se corta en dos renglones. "Borrar" entra de casualidad. Las otras confirmaciones ("Revisá antes de guardar", el ratio) ya van una debajo de la otra.
- **Por qué importa**: coherencia; y un texto partido en un botón destructivo se lee peor.
- **Propuesta**: todas las confirmaciones con los dos botones uno debajo del otro, de ancho completo: primero el destructivo ("Archivar alimento", "Borrar comida", en `danger`) y debajo el que no hace nada ("No archivar", "No borrar", secundario). El foco, como hoy.
- **Prioridad**: Pulido. **Esfuerzo**: S.
- **Depende de**: nada.
- **Cambia**: nada del spec.

### UX-71 — Configuración: el ratio en una frase de un renglón y la unidad dentro de los campos

- **Pantallas y capturas**: `scripts/ux-screens/out/revision-3-claro/29-configuracion-full.png`, `scripts/ux-screens/out/revision-3-oscuro/29-configuracion.png`.
- **Qué se observa**: la frase del ratio se parte en dos renglones ("1 unidad de insulina cada" / campo ancho / "g de HC"), con un campo de 255 px para un número de dos cifras. Los números van en 17 px normal, cuando en la comida van en 20 px seminegrita redondeada. Las alertas llevan la unidad en el rótulo, entre paréntesis ("(unidades)", "(g)"); en la comida va dentro del campo.
- **Por qué importa**: coherencia; el ratio es el número que cambia todas las dosis y tiene que verse como un número de la app.
- **Propuesta**: (1) el ratio en un renglón: "1 unidad cada [ 15 ] g de HC", con un campo de 5,5 rem (unos 94 px) y el número en 20 px seminegrita redondeada; "de insulina" sale (la tarjeta se llama "Tu ratio"); con letra agrandada, la frase pasa a dos renglones; (2) las alertas: "Dosis máxima" con "unidades" dentro del campo y "Gramos por alimento" con "g" dentro, campos de 11 rem como en la comida; (3) la pantalla se abre desde Hoy (UX-53), con "‹ Hoy" arriba.
- **Prioridad**: Pulido. **Esfuerzo**: S.
- **Depende de**: UX-53 para el punto 3.
- **Cambia**: spec §6.8 (rótulos y la frase).

### UX-72 — Una escala de tamaños y espacios sin valores sueltos

- **Pantallas y capturas**: `scripts/ux-screens/out/revision-3-claro/42-inicio-glucosa.png` (la glucosa en 38 px), `scripts/ux-screens/out/revision-3-claro/26-comida-detalle.png` (la dosis aplicada en 32 px), `scripts/ux-screens/out/revision-3-claro/45-glucosa-toque.png` (los 12 px de la más alta y la más baja), `scripts/ux-screens/out/revision-3-claro/02-inicio-vacio.png` (20 px entre el campo y los recientes).
- **Qué se observa**: en el código, `text-4xl` y `text-3xl` (que no están en la escala de `src/index.css` y salen de Tailwind: 38,25 y 31,9 px), `text-[11px]` en la barra, 12 px en el gráfico, y `gap-5` (20 px) en cuatro lugares, entre secciones que en otras pantallas tienen 16.
- **Por qué importa**: *Refactoring UI*: una escala corta y cerrada es lo que hace que todo se vea de la misma app.
- **Propuesta**: la escala de 2.4 (con `text-2xs` de 11 px y `text-4xl` redefinido a 36 px) y la de 2.5; `gap-5` pasa a `gap-6` (24 px) entre secciones; los números chicos del gráfico, a 11 px (como los bordes de la franja).
- **Prioridad**: Pulido. **Esfuerzo**: S.
- **Depende de**: nada.
- **Cambia**: decisiones #114 (12 a 11 px) y la revisión 1, §2.4.

### UX-73 — Los mismos datos se escriben igual en toda la app

- **Pantallas y capturas**: `scripts/ux-screens/out/revision-3-claro/27-comida-ver-la-cuenta.png` ("75,0 g HC" al lado de "75,0 g de HC"; "250 g cocido" y "250 g cocidos"), `scripts/ux-screens/out/revision-3-claro/15-alimentos-sin-resultados.png` (comillas rectas), `scripts/ux-screens/out/revision-3-claro/40-inicio-repetir.png`.
- **Qué se observa**: la última línea de cada cuenta dice "g HC" y todo lo demás "g de HC"; la cantidad dice "250 g cocidos" y la cuenta "250 g cocido"; hay comillas rectas ("milanesa"), angulares («nombre») y dobles en distintos mensajes.
- **Por qué importa**: NN/g, heurística 4: el mismo dato, igual en todos lados.
- **Propuesta**: siempre "g de HC"; "cocidos" en plural cuando son gramos ("250 g cocidos", "100 g crudos rinden 260 g cocidos"); comillas tipográficas “ ” en todos los textos (`src/lib/errors.ts`, `breakdown.ts`, `mealCopy.ts` y las pantallas). El test de palabras (`plainWords.test.ts`) puede vigilar que no queden comillas rectas.
- **Prioridad**: Pulido. **Esfuerzo**: S.
- **Depende de**: nada.
- **Cambia**: textos de spec §6.5 a §6.7 (sin cambiar qué se muestra).

### UX-74 — Gráfico sin lecturas: sin el selector de período

- **Pantallas y capturas**: `scripts/ux-screens/out/revision-3-claro/44-glucosa-sin-lecturas.png`.
- **Qué se observa**: sin ninguna lectura en 24 h, el selector "3 h · 6 h · 12 h · 24 h" sigue a la vista y se puede tocar, pero no cambia nada.
- **Por qué importa**: un control que no hace nada pide un toque inútil (NN/g, heurística 8).
- **Propuesta**: sin lecturas en las 24 h, el selector no se muestra y el mensaje sube. Con lecturas en 24 h pero no en el período elegido, sí (ahí sirve para pasar a uno más largo).
- **Prioridad**: Pulido. **Esfuerzo**: S.
- **Depende de**: nada.
- **Cambia**: spec §6.10 ("Sin lecturas").

### Lo que consideré y no recomiendo

- **Una quinta pestaña "Glucosa"**: más barata, pero separa la comida de su efecto (UX-53).
- **La glucosa fija junto al visor, o adentro**: la pondría al lado del número que más hay que cuidar. El renglón de UX-55 se va al desplazar.
- **Una curva chica en cada fila del historial**: en 333 px corta los nombres de los alimentos y, sin escala, dos curvas no se pueden comparar. La curva vive en el detalle, con su escala.
- **HC o dosis en las marcas del gráfico**: ver UX-57, punto 5.
- **El valor actual en rojo debajo de 70** (#87 dice sin colores en el valor): la curva, al lado, ya se pone roja; un número rojo en Hoy se parece a una alarma, y la app no las da.
- **Un color para "alto"**: ver 2.3.
- **Quitar el visor del resumen del detalle**: el resumen oscuro dice que esos números son la dosis de esa comida; con la curva debajo, el contraste entre los dos lenguajes ayuda.
- **"Guardar comida" fijo abajo**: obligaría a pasar por "Me apliqué" sin verlo. Que el botón esté después de la dosis aplicada es lo que hace que se revise antes de guardar; con UX-60, queda más cerca.

---

## 4. Flujos

Toques sin contar el tipeo; "pantallas" cuenta las vistas distintas por las que pasa (el buscador a pantalla completa cuenta como una).

### 4.1 Cargar una comida con dos alimentos (uno en gramos y uno en unidades) y guardarla

- **Hoy**: abrir (Inicio) → tocar el buscador (1) → tipear → elegir Arroz (2) → 250 → "+ Agregar alimento" (3) → tipear → elegir Alfajor (4) → 1 (ya en Unidades) → desplazar → "Guardar comida" (5). **5 toques, 2 pantallas** (Inicio y el buscador). Con un reciente, 4.
- **Con las propuestas**: abrir (Hoy) → tocar el buscador de Hoy (1) → tipear → elegir Arroz (2) → la app pasa a Comida con el foco en la cantidad → 250 → "+ Agregar alimento" (3) → elegir Alfajor (4) → 1 → "Guardar comida" (5, con menos desplazamiento por UX-60) → vuelve a Hoy con la comida en la lista y su marca en la curva. **5 toques, 3 pantallas**. Si iOS no abre el teclado al pasar de Hoy a Comida, un toque más en la cantidad (a probar en el iPhone).

### 4.2 Agregar un alimento nuevo con la foto de la etiqueta

- **Hoy (desde Alimentos)**: Alimentos (1) → "Agregar con una foto" (2) → la cámara (3) → la foto (4) → revisar → "Guardar" (5). **5 toques.**
- **Con las propuestas**: igual, con "Con foto" arriba de la lista (UX-67). **5 toques.** Desde la comida, igual que hoy ("Con foto" al lado del buscador), y vuelve a Comida.

### 4.3 Encontrar qué comiste ayer a la noche y cuánto te aplicaste

- **Hoy**: Historial (1) → "Ayer" ya abierto: la fila con la hora y la dosis a la derecha. **1 toque.** Ver cómo te fue: Inicio → recuadro → "12 h" o "24 h" → buscar la hora: 3 o 4 toques más, y solo dentro de las 24 h.
- **Con las propuestas**: Historial (1) → la fila. **1 toque.** Cómo te fue: tocar la fila (2) → "Glucosa antes y después", sin límite de días.

### 4.4 Corregir una cantidad mal tipeada

- **Antes de guardar**: tocar el campo (1; todo el número queda seleccionado, UX-15) → tipear. **1 toque**, igual con las propuestas.
- **Ya guardada, de hoy**: hoy, Historial (1) → la fila (2) → "Corregir" (3) → el campo (4) → "Guardar comida" (5). Con las propuestas, desde Hoy: la fila (1) → "Corregir" (2) → el campo (3) → "Guardar comida" (4). **Un toque menos.**

### 4.5 Cambiar el ratio

- **Hoy**: Configuración (1) → el campo (2) → tipear → "Guardar" (3) → "Cambiar el ratio" (4). **4 toques.**
- **Con las propuestas**: Hoy (1, si no estás ahí) → el engranaje (2) → el campo (3) → "Guardar" (4) → "Cambiar el ratio" (5). **Un toque más**, aceptable para algo que se hace pocas veces y conviene que no esté a mano.

---

## 5. A probar en el iPhone

1. **El teclado al pasar de Hoy a Comida** (UX-53, UX-54): al elegir un alimento desde el buscador de Hoy, que el foco caiga en la cantidad y el teclado se abra. iOS solo abre el teclado si el foco se da dentro del mismo toque: el cambio de pantalla tiene que dibujarse de una vez (`flushSync`) antes del `focus()`. Si no se abre, recomiendo dejarlo así (un toque más en el campo) antes que mover el buscador fuera de Hoy.
2. **El renglón de glucosa en Comida** (UX-55): que se vaya por arriba al desplazar y nunca quede pegado al visor; con letra agrandada, que pase a dos renglones sin cortar el número.
3. **El carril de comidas** (UX-57): tocar una marca con el pulgar sin recorrer la curva por error, y que el globo de las agrupadas no lo tape la barra.
4. **Recorrer la curva de Hoy** (UX-54) sin que la pantalla se desplace de costado, y desplazarla hacia arriba con el dedo sobre el gráfico.
5. **"Glucosa antes y después"** (UX-56) con una comida recién guardada: que se complete sola a medida que llegan lecturas.
6. **La cuenta en un globo** (UX-60): que se abra con el primer toque en la app instalada, que no lo tape el teclado mientras se tipea una cantidad y que VoiceOver la lea después del número.
7. **El visor fijo** (UX-61): los 8 px debajo de la barra de estado y la isla, en la app instalada, y que no asome texto cortado.
8. **El verde agua al sol** (UX-58): que los bordes de la franja se distingan de las guías grises en claro.
9. **La barra de cuatro pestañas** con el punto de Comida, y "Hoy" marcado en Configuración, el gráfico y el detalle abierto desde Hoy.
10. **Letra agrandada** en Hoy: la tarjeta de glucosa y "Comidas de hoy" sin pisarse.
11. **Modo oscuro** de toda la pantalla Hoy, con la tarjeta de glucosa sobre `paper`.

---

## 6. Fuentes consultadas

Leídas para esta revisión el 2026-11-28:

- **Apple Human Interface Guidelines**: [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars) (en su versión JSON): "Use a tab bar to support navigation, not to provide actions"; pocas pestañas, rótulos de una palabra, no esconder la barra ni deshabilitar pestañas; los indicadores, solo para lo importante. [Charts](https://developer.apple.com/design/human-interface-guidelines/charts) (JSON): no exigir interacción para lo crítico; agrandar el área de toque de marcas chicas; describir el gráfico sin términos que opinen; no depender solo del color. [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) (JSON): 44 × 44 pt por defecto y 28 × 28 como mínimo; 4,5:1 hasta 17 pt; 17 pt de texto por defecto y 11 como mínimo; "Reducir movimiento".
- **WCAG 2.2** ([W3C](https://www.w3.org/TR/WCAG22/)): 1.4.1, 1.4.3, 1.4.4, 1.4.11, 2.4.11 y 2.5.8 (24 × 24 px como mínimo; 2.5.5, 44 × 44 en el nivel AAA).
- **NN/g**, [10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/).
- **Laws of UX**: [Fitts](https://lawsofux.com/fittss-law/), [proximidad](https://lawsofux.com/law-of-proximity/); citadas sin releer: [región común](https://lawsofux.com/law-of-common-region/), [Jakob](https://lawsofux.com/jakobs-law/).
- **Steven Hoober**, ["How Do Users Really Hold Mobile Devices?"](https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php) (UXmatters): 49 % con una mano, 36 % sostenido con una y tocando con la otra, 15 % con las dos; el autor aclara (2017) que sus dibujos de alcance del pulgar no son confiables y que se toca más el centro que las esquinas.
- **ISMP**, lista de abreviaturas propensas a error: el link redirige a [ECRI](https://home.ecri.org/blogs/ismp-resources/list-of-error-prone-abbreviations), cuya página no muestra la tabla; no pude releerla. La app ya escribe "unidades" (UX-02) y ninguna propuesta lo cambia.
- Citadas como marco, sin releer: FDA, [*Applying Human Factors and Usability Engineering to Medical Devices*](https://www.fda.gov/regulatory-information/search-fda-guidance-documents/applying-human-factors-and-usability-engineering-medical-devices); Adam Wathan y Steve Schoger, *Refactoring UI*; Steve Krug, *Don't Make Me Think*.

---

## Tandas sugeridas

Cada tanda en una sesión nueva, con el ciclo que corresponda (CLAUDE.md, "Ciclo por funcionalidad").

| Tanda | Qué | Propuestas | Ciclo | Depende de |
|---|---|---|---|---|
| **1. Guardar la glucosa de cada comida (#121)** | Migración (con RLS y `rls-check`), función y tarea, **sin pantalla**. Va primero porque la glucosa de cada comida se guarda solo desde que esto existe: cada día de demora son comidas sin "antes y después" para siempre. | — (es el paso 3 de M11, la parte de base) | Planner (cómo se guarda, qué pasa al borrar o corregir la comida), implementer, tester y reviewer; a `prod` antes de mergear | — |
| **2. Coherencia y colores** | Textos, escalas, confirmaciones, el visor, los colores de la glucosa y "Me apliqué" | UX-58, UX-61, UX-62, UX-64, UX-65, UX-66, UX-70, UX-72, UX-73, UX-74 | Implementer (UX-62 toca un atajo de la dosis: reviewer) | — |
| **3. Glucosa antes y después** (la pantalla de #121) | La sección en el detalle y las marcas que abren la comida | UX-56, UX-57 | Implementer y reviewer (lecturas nuevas; sin cálculo) | Tanda 1 (datos) y UX-58 |
| **4. Navegación y Hoy** | Las pestañas, Hoy, el renglón de glucosa en Comida, volver a Hoy al guardar, Configuración desde Hoy, la corrección corta | UX-53, UX-54, UX-55, UX-59, UX-63, UX-71 | Implementer y reviewer; spec y decisiones al día | Tandas 2 y 3 (Hoy usa el carril y los colores) |
| **5. La comida y Alimentos** | La cuenta en un globo, Mis alimentos, el detalle del alimento, el formulario | UX-60, UX-67, UX-68, UX-69 | Implementer, tester (UX-68 suma una cuenta en `src/domain/dose/`) y reviewer | — |

- **"Cómo te fue" (#121) va partido**: la base en la tanda 1, la pantalla en la tanda 3. La tanda 3 puede ir antes que la 4 porque el detalle de la comida existe hoy y no depende de la navegación nueva.
- Si querés algo visible pronto mientras se acumulan datos, UX-55 (el renglón de glucosa en la comida) se puede adelantar a la tanda 2: es chico y funciona igual en el Inicio de hoy.
- Verificación de cada tanda con `--solo` de los estados que cambian; para Hoy y "antes y después" hacen falta estados nuevos en `scripts/ux-screens/` (con lecturas inventadas, como `inicio-glucosa`): `hoy`, `hoy-sin-glucosa`, `comida-glucosa` (reciente, completa, con hueco y sin lecturas) y `glucosa-comidas-juntas`.

---

## Lo que eligió el usuario

2026-11-28: **todas las propuestas, de UX-53 a UX-74.** No descartó ninguna. Se hacen en las tandas sugeridas, en ese orden y cada una en una sesión nueva (ver `docs/plan.md`, M11):

1. Guardar la glucosa de cada comida (#121), sin pantalla.
2. Coherencia y colores: UX-58, UX-61, UX-62, UX-64, UX-65, UX-66, UX-70, UX-72, UX-73 y UX-74.
3. Glucosa antes y después: UX-56 y UX-57.
4. Navegación y Hoy: UX-53, UX-54, UX-55, UX-59, UX-63 y UX-71.
5. La comida y Alimentos: UX-60, UX-67, UX-68 y UX-69.

Para UX-58 quedó el verde agua, no la alternativa de cambiar solo los nombres.

---

## Verificación de la tanda 2

2026-11-28, sobre los cambios sin commitear de `mejora-repensar-app`. Antes: `scripts/ux-screens/out/revision-3-claro/` y `revision-3-oscuro/`. Después: `scripts/ux-screens/out/tanda-m11-2-claro/` y `tanda-m11-2-oscuro/` (todas las capturas, 79 por modo).

| Propuesta | Resultado | Qué se ve |
|---|---|---|
| UX-58 | **Cumplida** | Franja en verde agua y curva en `glucose-line`, en claro y en oscuro (`43-glucosa.png`, `45-glucosa-toque.png`, `42-inicio-glucosa.png`). Contrastes recalculados con los hex de `index.css`: borde de la franja 4,9:1 sobre `surface` y 4,1:1 sobre el relleno (oscuro 8,1:1 y 6,5:1); relleno 1,2:1 (oscuro 1,25:1); curva 8,8:1 sobre el relleno (oscuro 6,9:1); `glucose-low` 4,2:1 sobre el relleno (oscuro 4,9:1). Contra `success` el verde agua sigue cerca en luminosidad (1,3:1), pero el tono se corrió 30° (de 143° a 172°): se separa por el color, no por lo claro. |
| UX-61 | **Parcial** | Lo que pidió está: los dos "—" iguales y sobre la misma línea (`36-inicio-guardar-con-error.png`), 8 px arriba y ya no asoma "¿Cuándo?" (`08-inicio-advertencias.png`). Dos problemas nuevos: (1) **"Hidratos" quedó 16 px más abajo que "Dosis calculada"** (`05-inicio-items.png`, `08-…`, `10-…`, `36-…`, `40-…`, en los dos modos): al sacar `justify-between`, cada rótulo baja hasta su número. (2) En claro, la sombra del visor ahora se dibuja afuera del anillo de 8 px, y el visor se ve dentro de un marco claro con sombra (`40-inicio-repetir.png`, `05-…`); y abajo la banda solo corre el corte 8 px: en `10-inicio-dosis-editada.png` "Banana" sigue cortado. |
| UX-62 | **Cumplida** | Solo "8", "8,5" y "9"; "Volver a 8,55" aparece al elegir un chip, a la derecha y centrado con ellos (`10-inicio-dosis-editada.png`), y no está mientras el campo sigue a la calculada (`05-inicio-items-full.png`). `aria-label` "Volver a 8,55 unidades, la dosis calculada": empieza con el texto visible (WCAG 2.5.3). Contraste de `accent` sobre `paper`: 9,7:1 (oscuro 9,4:1). |
| UX-64 | **Cumplida** | "Cancelar" a la derecha del campo, centrado con él; sin la ayuda; el texto del campo entra entero; 24 px antes de "Tabla de alimentos" (`03-inicio-buscador.png`, `04-inicio-falta-rinde.png`, `39-…`). |
| UX-65 | **Parcial** | Chips en 15 px medio: de cuatro renglones a tres; sin el rótulo "Agregar alimento"; sugerencias en dos renglones con "…" (`02-inicio-vacio.png`). Pero **"Jueves 26/11 21:00" se corta en dos renglones** ("Jueves 26/11" / "21:00") en la tercera tarjeta: la fecha y los HC no entran juntos al lado de "Repetir". |
| UX-66 | **Cumplida** | "Jueves 26/11" con mayúscula (`25-historial-hoy-ayer-full.png`); el título del detalle es "Hoy, 19:27"; "Te aplicaste **8,55** unidades" sobre la misma línea base; la calculada y el ratio en dos renglones; "1 unidad de 50 g" (`26-comida-detalle-full.png`, claro y oscuro). |
| UX-70 | **Cumplida** | "Archivar alimento" / "No archivar" y "Borrar comida" / "No borrar", uno debajo del otro y de ancho completo (`20-alimento-archivar.png`, `28-comida-borrar.png`). |
| UX-72 | **Cumplida** | Glucosa actual en 36 px (`43-glucosa.png`), dosis aplicada del detalle en 36 px, la más alta y la más baja en 11 px (`45-glucosa-toque.png`), la barra con `text-2xs`; no quedan `gap-5`, `text-3xl` ni `text-[11px]` en `src/`. |
| UX-73 | **Cumplida, con un resto** | "g de HC" en todas las líneas de la cuenta, "250 g cocidos", "100 g crudos rinden 260 g cocidos" y comillas “ ” (`27-comida-ver-la-cuenta-full.png`, `15-alimentos-sin-resultados.png`, `17-alimento-cocido.png`). Queda: la cuenta del alfajor dice "1 × unidad de 50 g = 50 g" mientras la cantidad, arriba, dice "1 unidad de 50 g". |
| UX-74 | **Cumplida** | Sin lecturas, no hay selector y el mensaje queda solo (`44-glucosa-sin-lecturas.png`). |

**Lo que hay que corregir** (todo dentro de lo ya elegido; no cambia decisiones):

1. **Rótulos del visor (UX-61)**: los rótulos arriba y alineados entre sí, y los números sobre la misma línea base. En `DoseDisplay.tsx`, la `dl` como grilla de dos filas: los `dt` en la fila 1 y los `dd` en la fila 2 (sin los `div` de cada columna, o con `display: contents`), `grid-cols-[minmax(5.5rem,auto)_1fr] gap-x-6 gap-y-0 items-baseline`. Con la letra más grande, que la dosis baje debajo de los hidratos como hoy (`flex-wrap` dentro de una consulta de tamaño, o la grilla en una columna).
2. **La banda del visor (UX-61)**: que la sombra quede pegada al visor y que lo que pasa por debajo se desvanezca en lugar de cortarse. En lugar de `ring-8 ring-paper`, un contenedor fijo de ancho completo con fondo `paper` y 8 px arriba (`sticky top-[env(safe-area-inset-top)] bg-paper pt-2 -mx-4 px-4`) que envuelva al visor (con su sombra de siempre) y, debajo, un degradé de 12 px de `paper` a transparente (`after:` con `bg-linear-to-b from-paper`), así "Banana" se desvanece en vez de verse cortado.
3. **Sugerencias (UX-65)**: la fecha nunca se corta. La fecha y la hora con `whitespace-nowrap`, y el primer renglón con `flex-wrap`: si la fecha y los HC no entran juntos, los HC bajan a su renglón, enteros.
4. **La cuenta en unidades (UX-73)**: "1 unidad de 50 g = 50 g" (y "0,5 unidad de 45 g", "2 unidades de 50 g"), como la cantidad. Puede ir con UX-60 (tanda 5), que reescribe la cuenta.

No se rompió nada alrededor: el buscador, "Me apliqué", el detalle de la comida y el gráfico se ven bien en los dos modos; en oscuro, la banda del visor no se nota (es `paper` sobre `paper`) y el borde `accent` del visor sigue.

**A probar en el iPhone** (versión de prueba de la rama):

- El visor fijo en la app instalada: los 8 px debajo de la isla y que, al desplazar, no se vea texto cortado ni un marco claro alrededor (con el arreglo 2).
- "Volver a 8,55" con VoiceOver: que lea "Volver a 8,55 unidades, la dosis calculada" y que, al tocarlo, el foco quede en "Valores de la lapicera" sin abrir el teclado ni dibujar un recuadro de foco con el dedo.
- La franja verde agua al sol, en claro: que sus bordes se distingan de las guías grises; y que no se confunda con el aviso verde de "Listo, guardada.".
- Los chips de Recientes con el dedo: 40 px visibles con 4 px entre renglones; que no se toque el de al lado.
- Con letra grande: "Cancelar" y el texto del campo del buscador, y "Te aplicaste 8,55 unidades" en el detalle.

### Segunda vuelta

2026-11-28, sobre los arreglos 1 a 3. Después: `scripts/ux-screens/out/tanda-m11-2b-claro/` y `tanda-m11-2b-oscuro/` (estados 02, 05, 08, 10, 36, 37 y 40), más `tanda-m11-2b-se/` (Playwright "iPhone SE", 320 px de ancho: 02, 05, 08 y 37) y `tanda-m11-2b-mini/` ("iPhone 13 Mini", 375 px, el ancho del iPhone SE actual: 02, 05 y 37). Comparado con `tanda-m11-2-*` y `revision-3-*`.

| Arreglo | Resultado | Qué se ve |
|---|---|---|
| 1. Rótulos del visor (UX-61) | **Cumplido** | "Hidratos" y "Dosis calculada" a la misma altura, y "128,3 g", "8,55" y "unidades" sobre la misma línea base (`05-inicio-items.png`, `10-…`, `37-…`, `40-…`, claro y oscuro); los dos "—" siguen iguales y alineados (`36-inicio-guardar-con-error.png`). A 393 px (iPhone 15) y a 375 px (`tanda-m11-2b-mini/37-…`) quedan dos columnas; a 375 px, con "25,01", "unidades" baja debajo del número, entero. A 320 px (`tanda-m11-2b-se/05-…` y `37-…`) pasa a una columna, que es lo que corresponde: "128,3 g" más "8,55 unidades" no entran en los 254 px del visor. No pasa antes de tiempo. |
| 2. La banda del visor (UX-61) | **Cumplido** | En claro ya no hay marco claro ni sombra corrida: la sombra queda pegada al visor (`05-…`, `40-inicio-repetir.png`, comparar con `tanda-m11-2-claro/40-…`). Al desplazar, "Banana" entra entero debajo del visor, sin verse cortado (`10-inicio-dosis-editada.png`), y en `08-inicio-advertencias.png` "Ahora" aparece limpio. En oscuro la banda no se nota (es `paper` sobre `paper`) y el borde `accent` sigue. El degradé de 12 px no se puede juzgar en una captura quieta: va a "A probar en el iPhone". |
| 3. Sugerencias (UX-65) | **Cumplido** | "Jueves 26/11 21:00" entero en un renglón y "80,8 g de HC" debajo, entero (`02-inicio-vacio.png`, claro y oscuro). Las dos primeras tarjetas siguen en dos renglones. |

**Lo nuevo que encontré** (fuera de los tres arreglos; no cambia decisiones):

1. **HC del alimento partidos en pantallas angostas** (Pulido, S): en la fila de un alimento, el resultado se parte entre la unidad y "HC": "375,2 g de" / "HC" a 375 px (`tanda-m11-2b-mini/37-…`) y "375,2" / "g de" / "HC" a 320 px (`tanda-m11-2b-se/37-…`; también "29,0 g" / "de HC" en `05-…`). Lo mismo pasaría a 393 px con la letra agrandada. Un número separado de su unidad se lee peor y es justo el dato que se suma a la dosis. Propuesta: "g de HC" nunca se parte (espacios duros o `whitespace-nowrap` en todo el resultado) y, si no entra al lado del campo, el resultado baja a su propio renglón, debajo del campo y alineado a la derecha, como la dosis en el visor.
2. **Tarjeta de sugerencia más alta** (Pulido, aceptable): la tercera tarjeta queda de tres renglones y las otras de dos. Es el costo de no cortar la fecha y está bien así; si molesta, la fecha de más de dos días puede ir corta ("Jue 26/11 21:00"), que entra al lado de los HC a 393 px.
3. A 320 px el buscador muestra "Buscar ali…" (`tanda-m11-2b-se/02-…`). Es un ancho que ya casi no existe (iPhone SE de primera generación); no lo cambiaría, pero con letra agrandada en un iPhone actual podría pasar lo mismo: si pasa, el texto del campo puede ser solo "Buscar".

No se rompió nada alrededor en los estados capturados, en claro ni en oscuro.

**A probar en el iPhone**:

- Al desplazar Inicio con la comida cargada, que lo que pasa por debajo del visor se desvanezca (no un corte seco ni una franja visible), en claro y en oscuro, y que debajo de la isla queden los 8 px.
- Con la letra más grande (Ajustes > Pantalla > Tamaño del texto), que el visor pase a una columna y que los HC de cada alimento no queden partidos (punto 1 de arriba).

---

## Verificación de la tanda 3

2026-11-28, sobre los cambios sin commitear de `mejora-repensar-app` (UX-56 y UX-57; spec §6.7 y §6.10, decisiones #127 y #128). Antes: `scripts/ux-screens/out/revision-3-claro/` y `revision-3-oscuro/` (43, 45 y 26) y `tanda-m11-2-claro/43-glucosa.png`. Después: `scripts/ux-screens/out/tanda-m11-3-claro/` y `tanda-m11-3-oscuro/` (26, 43, 45 y de 49 a 53).

**Un problema del script impide ver tres estados.** En `scripts/ux-screens/capture.ts`, línea 1658 (`fakeMealGlucose`), el detalle se lee con `.maybeSingle()`, que en un GET pide un **arreglo** y elige la fila del lado del cliente. El script espera un objeto (`'id' in body`), así que no cambia la hora de la comida ni guarda `mealId`, y las marcas caen a las comidas reales del usuario de demo. Resultado: de 49 a 52 el detalle es la comida real de "Hoy, 19:29", con otra comida real a la misma hora ("2"), y las lecturas inventadas quedan corridas respecto de la ventana. En 50 y 51 no se ven la bajada debajo de 70, la marca de otra comida, la punteada del hueco ni una comida completa: las dos muestran una sola lectura, a las 18:35. Arreglo: tomar `Array.isArray(body) ? body[0] : body`, cambiar `eaten_at` ahí y devolver el arreglo. Después, volver a correr `--solo comida-glucosa-reciente,comida-glucosa-completa,comida-glucosa-hueco,comida-glucosa-sin-lecturas` en los dos modos. 49 (reciente) y 52 (sin lecturas) sirven igual, porque la ventana real coincide con lo que tenían que mostrar.

| Propuesta y estado | Resultado | Qué se ve |
|---|---|---|
| UX-57: carril y marca | **Cumplido** | Carril de 32 px arriba del dibujo, con "mg/dL" en la columna del eje y alineado con "300"; marcas de 28 px, `accent-soft` con borde `accent`, y la línea punteada hasta el piso (`43-glucosa.png`, `45-glucosa-toque.png`, claro y oscuro). Ya no se pisan: antes eran "ΨΨ" y "ΨΨΨ" (`tanda-m11-2-claro/43-glucosa.png`). Contrastes con los hex de `index.css`: el borde da 10,6:1 sobre `surface` (oscuro 8,6:1), el "2" en `accent` sobre `accent-soft` da 8,6:1 (oscuro 7,0:1) y la punteada `line-strong` da 4,1:1 sobre `surface`. Todo pasa el 3:1 de [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). |
| UX-57: agrupadas y globo | **Cumplido** | "2" en lugar de los cubiertos; al tocarla, el globo centrado en la marca con "06:35 · Milanesa, Puré ›" y "06:55 · Flan ›", con filas de unos 44 px (`53-glucosa-comidas-juntas.png`, claro y oscuro). Ver el problema 6. |
| UX-57: el dedo y el carril | **Cumplido** | El valor marcado ("166 mg/dL") va sobre el carril, y la marca "2", que no queda debajo, sigue a la vista (`45-glucosa-toque.png`). |
| UX-57: sin HC ni dosis | **Cumplido** | Ni en las marcas ni en el globo. |
| UX-57: tocar abre la comida, "‹ Glucosa", VoiceOver | **Sin captura** | Las comidas de 53 son inventadas (sus ids no existen) y el script no abre un detalle desde una marca. Va a "A probar en el iPhone". |
| UX-56: lugar, título, ⓘ y aire | **Cumplido** | Entre el resumen oscuro y los alimentos, con unos 24 px arriba y abajo; "Glucosa antes y después" con su ⓘ (`49-comida-glucosa-reciente-full.png`). |
| UX-56: el gráfico (escala, franja, eje de −1 h a +4 h) | **Parcial** | Están la escala de 40 a 300, la franja y las horas "19 h" a "23 h" de 1 en 1, sin la hora actual al final. Pero el dibujo mide 130 px, porque los 200 px incluyen el carril y los márgenes: la escala queda en "300, 250, 170, 80" (200, 150 y 100 pierden el número) y una subida de 106 a 194 ocupa 44 px (`49-…`). Ver el problema 2. |
| UX-56: la comida como línea continua | **Parcial** | En `49-…` su línea se ve **punteada**: la comida real está agrupada con otra a la misma hora, y la punteada gris de la otra se dibuja encima de la continua `accent`. Ver el problema 1. |
| UX-56: renglón de datos | **Cumplido, con un resto** | "Al comer: **148** mg/dL · Más alta: **194** a las 20:10" en 15 px, con los números en `ink` seminegrita (`49-…`). Ver el problema 4. |
| Estado: comida reciente | **Cumplido** | La línea hasta la última lectura con el punto de ahora, el resto con la franja y sin línea, y "Se completa a las 23:29." (`49-…`, claro y oscuro). |
| Estado: datos incompletos | **Sin verificar** (script) | Aparece el texto "Faltan lecturas entre las 18:35 y las 20:35." (`51-comida-glucosa-hueco.png`), pero no el caso pedido (un hueco en medio de una curva). |
| Estado: completa, con "● Más baja" y otra comida | **Sin verificar** (script) | `50-comida-glucosa-completa.png` muestra lo mismo que 51. |
| Estado: sin lecturas | **Cumplido** | La tarjeta de 200 px con "No hay lecturas guardadas de esta comida." centrado, en 17 px `ink`, en claro y en oscuro (`52-…`). |
| Estado: sin glucosa configurada | **Cumplido** | El usuario de demo sin sensor no ve la sección (`26-comida-detalle.png`, igual que antes). |
| Estados: hora futura, cargando, falla | **Sin captura** | El script no tiene estados para ellos. |

**Lo que hay que corregir**, por importancia:

1. **La línea de esta comida tiene que verse continua siempre** (Uso diario, S). Hoy, si otra comida cae muy cerca, su punteada tapa la continua, y la comida del detalle no se distingue de las demás (`49-comida-glucosa-reciente.png`). En `GlucoseChart.tsx`, dibujar primero las punteadas de las otras comidas y al final la línea `accent` de esta comida (o no dibujar una punteada a menos de 3 px de ella). En el globo de las agrupadas, su fila va sin flecha, como ya resolvió #128.
2. **Un gráfico más alto en el detalle** (Uso diario, S; cambia lo resuelto en #127, "mide 200 px con el carril"). En la propuesta, los 200 px eran el dibujo. Con 130 px de dibujo, la escala queda en 300, 250, 170, 80 (intervalos raros) y la curva, que es justo lo que la sección viene a mostrar, queda aplastada. Propuesta: `CHART_HEIGHT = 280` en `MealGlucose.tsx` (dibujo de 248 px y área de la curva de unos 210). Así vuelve el "200" (a 24 px de "170", la distancia mínima que ya usa el gráfico) y la subida de 106 a 194 pasa de 44 a 71 px. La forma de "Cargando" y los mensajes sin lecturas y de error van con el mismo alto.
3. **El gráfico y el texto tienen que decir lo mismo** (Pulido, S). En `49-…` la curva lleva "106" en chico (la más baja de la ventana, que el texto no nombra), mientras que el "194" de la más alta, que el texto sí nombra, no aparece porque está cerca del punto de ahora. Además, el "106" cae sobre el borde de abajo de la franja. Propuesta: en el gráfico de una comida, sin los números de la más alta y la más baja sobre la curva (los dice el texto, en 15 px); solo un punto de 2,5 px en la más alta y, si hay, en la más baja debajo de 70 (rojo). El gráfico de 24 h los conserva.
4. **Un dato por renglón, con su unidad** (Pulido, S). "Al comer: 148 mg/dL · Más alta: 194 a las 20:10" mide unos 312 px: a 375 px de ancho (iPhone SE, mini) o con la letra agrandada, se corta en "a las" / "20:10" y la hora queda separada de su número. Además, solo el primer dato lleva "mg/dL". Propuesta: tres renglones parejos, siempre en el mismo orden, con 4 px entre ellos: "Al comer: **148** mg/dL", "Más alta: **194** mg/dL a las 20:10" y "● Más baja: **62** mg/dL a las 16:40". Así "Más baja" deja de ser la excepción con su propio renglón.
5. **El punto de ahora, solo si la lectura es de ahora** (Pulido, S). En `50-…` y `51-…` (una comida reciente con el sensor sin lecturas desde hace 2 horas, un caso real) el aro grande gris de "ahora" queda a la izquierda, a las 18:35, y se lee como algo raro al principio del gráfico. Propuesta: en el gráfico de una comida, el punto grande solo si la última lectura tiene 15 minutos o menos; si no, un punto común. Y el texto, con el borde de ahora: "Faltan lecturas desde las 18:35." en lugar de "entre las 18:35 y las 20:35" (las 20:35 no es una lectura, es la hora actual).
6. **La marca agrupada, unida a sus líneas** (Pulido, S). En `43-glucosa.png` el "4" queda en el medio de dos punteadas separadas por 23 px, sin tocar ninguna: flota. Propuesta: debajo de una marca agrupada, un trazo horizontal de 1 px `line-strong` al pie del carril, de la primera a la última línea del grupo, con la marca apoyada en él (como un corchete ┬). Si las líneas están a menos de 4 px, no hace falta.
7. **Una sola lectura** (Pulido, S). En `50-…` dice "Más alta: **108** a las 18:35" con una sola lectura en la ventana. Propuesta: con una sola lectura, "Una sola lectura: **108** mg/dL a las 18:35.".

Lo que no se rompió: el gráfico de 24 h y el de 6 h con el dedo se ven como antes, salvo el carril, en claro y en oscuro (`43-…`, `45-…`); el detalle sin glucosa es el mismo (`26-…`). En oscuro, la franja verde agua y las marcas se separan bien de la curva (`tanda-m11-3-oscuro/49-…`, `53-…`).

**A probar en el iPhone** (versión de prueba de la rama, con una comida guardada y la glucosa configurada):

- Tocar una marca del gráfico de 24 h: abre la comida, y "‹ Glucosa" vuelve al gráfico en 24 h. Desde el gráfico de una comida, la marca de otra: "‹ Comida de hoy, 13:05" vuelve a la primera.
- Tocar una marca con el pulgar sin marcar la curva por error, y recorrer la curva sin abrir una comida.
- El globo de las agrupadas: que no lo tape la barra, que se cierre al tocar afuera y al desplazar, y que su puntita apunte al "2".
- En el detalle, desplazar la página con el dedo apoyado sobre el gráfico: que la página baje (el gráfico no tiene que "atrapar" el desplazamiento vertical).
- Una comida recién guardada: que la curva se complete sola cada 5 minutos, con la app abierta y al volver a ella.
- VoiceOver: "Comida de las 13:05: Milanesa, Puré. Abrir.", "2 comidas: 13:05 y 13:25. Elegir una." y la descripción del gráfico de la comida.
- Con la letra más grande: el renglón de datos (problema 4) y las filas del globo.

### Verificación de los arreglos de la tanda 3

2026-11-28. Después: `scripts/ux-screens/out/tanda-m11-3b-claro/` y `tanda-m11-3b-oscuro/` (43, 49 a 53) y `tanda-m11-3b-mini/` ("iPhone 13 Mini", 375 px: 49 y 50). Con el script arreglado, los cuatro estados del detalle muestran lo que tienen que mostrar.

| Arreglo | Resultado | Qué se ve |
|---|---|---|
| Script (`fakeMealGlucose`) | **Cumplido** | La comida pasa a "Hoy, 15:03", con su marca, la de otra comida 2 h 30 min después, la bajada debajo de 70 y el hueco (`50-…`, `51-…`). |
| 1. Línea de esta comida continua | **Cumplido** | Continua y en `accent`; la de la otra comida, punteada y gris (`50-comida-glucosa-completa.png`, claro y oscuro). |
| 2. Gráfico más alto | **Cumplido** | Tarjeta de 280 px con la escala 300, 250, 200, 170, 80; la subida se lee (`49-…`, `50-…`). Sin lecturas, la tarjeta tiene el mismo alto (`52-…`). |
| 3. Gráfico y texto dicen lo mismo | **Cumplido** | Sin números sobre la curva; un punto en la más alta (16:18) y el tramo rojo de la más baja (`50-…`). |
| 4. Un dato por renglón, con su unidad | **Cumplido, con un resto** | "Al comer: **116** mg/dL", "Más alta: **194** mg/dL a las 16:18", "● Más baja: **54** mg/dL a las 18:18", enteros también a 375 px (`tanda-m11-3b-mini/50-…`). El resto: el "●" corre "Más baja" unos 12 px a la derecha de los otros dos renglones (ver abajo). |
| 5. Punto de ahora y "Faltan lecturas desde" | **Sin captura; está en el código** | Ningún estado tiene una comida reciente con el sensor parado. `GlucoseChart.tsx` (líneas 420 a 428) deja el punto grande solo con la lectura al día, y `glucose.ts:179` arma "Faltan lecturas desde las 18:35.". El hueco interior dice bien "Faltan lecturas entre las 16:03 y las 17:18." (`51-…`). |
| 6. Marca agrupada unida a sus líneas | **Cumplido** | El "4" apoyado en un corchete que une sus líneas (`43-glucosa.png`); el "2" de dos comidas pegadas, sin corchete. |
| 7. Una sola lectura | **Sin captura; está en el código** | `MealGlucose.tsx:121`, "Una sola lectura: …". |

**Lo que queda** (Pulido, S): el "●" de "Más baja" desalinea el renglón. Los tres datos tienen que empezar en la misma columna: recomiendo colgar el punto en el margen (posición absoluta, 12 px a la izquierda del texto, dentro de los 16 px de relleno de la tarjeta), así el texto de los tres renglones queda alineado y el punto sigue marcando el renglón del bajo.

Nada más empeoró: el gráfico de 24 h y el globo de las agrupadas se ven como en la primera vuelta, en claro y en oscuro (`43-…`, `53-…`).

**A probar en el iPhone**: lo de la lista de arriba, más una comida reciente con el sensor apagado un rato (el punto chico y "Faltan lecturas desde las…").

---

## Verificación de la tanda 4

2026-11-29, sobre los cambios sin commitear de `mejora-repensar-app` (UX-53, UX-54, UX-55, UX-59, UX-63 y UX-71; spec §6.6, §6.8 a §6.11 y decisiones #129 a #133). Antes: `scripts/ux-screens/out/revision-3-claro/` y `revision-3-oscuro/`. Después: `scripts/ux-screens/out/tanda-m11-4-claro/` y `tanda-m11-4-oscuro/` (02, 05, 09, 11, 29, 41, 42, 46, 54 y 55). La corrida en claro guarda una comida (11), así que en oscuro Hoy tiene una comida más.

**Dos cosas de las capturas, antes de leerlas**:

- `54-hoy.png` y `46-hoy-glucosa-info.png` salen **desplazadas 136 px** (el título "Hoy" no se ve), aunque el estado no desplaza nada. Lo más probable es la posición guardada de `ScrollRestoration`: en una carga nueva la ubicación siempre tiene la clave `default`, y se restaura la posición que dejó un estado anterior en la misma sesión del navegador. Para lo que se ve sin desplazar usé `54-hoy-full.png`, cortada a la altura de la pantalla. Ver el arreglo 9.
- El usuario de demo no tiene sensor: `05-inicio-items.png` es Comida con alimentos **sin** el renglón de la glucosa, y `11-hoy-comida-guardada.png` es Hoy **sin** la tarjeta. Los dos casos que más importan (el renglón junto a una comida cargada y el aviso de guardado con la tarjeta arriba) no tienen captura; los juzgué por el código y por las medidas de las otras capturas.

| Propuesta | Resultado | Qué se ve |
|---|---|---|
| UX-53, la barra | **Cumplida** | Cuatro pestañas, Hoy · Comida · Historial · Alimentos, con `Sun`, `Utensils`, `History` y `Apple`; la marcada con la pastilla `accent-soft` y el ícono `accent` (8,5:1 en claro), las otras en `ink-soft` sobre `surface` (7,2:1 en claro, 7,8:1 en oscuro). Cada pestaña ocupa un cuarto del ancho y 64 px de alto. Configuración ya no está (`54-hoy-full.png`, `42-inicio-glucosa.png`, claro y oscuro). El punto de la comida a medio cargar no tiene captura. |
| UX-53, Configuración desde Hoy | **Cumplida** | El engranaje de 44 px arriba a la derecha, centrado con "Hoy" (`55-hoy-sin-glucosa.png`); Configuración con "‹ Hoy" y la pestaña Hoy marcada (`29-configuracion-full.png`). |
| UX-53, lo que se ve sin desplazar | **Parcial** | **Hoy**: el encabezado, la tarjeta entera, el campo y el título "Comidas de hoy" justo encima de la barra; **la primera comida no entra** en Safari (`54-hoy-full.png`: la fila empieza en y ≈ 610 y la barra en 595). Instalada (unos 100 px más de alto en un iPhone 15) entraría justa. Ver el arreglo 3. **Comida vacía**: el renglón, el título, el buscador, los recientes y la primera sugerencia (`42-inicio-glucosa.png`), bien. **Comida con alimentos**: el título, el visor, el primer alimento entero y el comienzo del segundo (`05-…`); con el renglón de glucosa arriba bajaría todo unos 60 px y el segundo alimento quedaría apenas asomando: aceptable hasta UX-60 (tanda 5). **Configuración**: el ratio y las alertas, bien. |
| UX-54, encabezado y tarjeta | **Parcial** | Están "Hoy" con la fecha, "Glucosa ⓘ" y "24 h ›" en un renglón, el valor en 36 px y la curva de 6 h con el carril, las horas de 1 en 1 y la hora actual al final (`54-hoy-full.png`, claro y oscuro). Los bordes se alinean bien: "Glucosa", "135", "mg/dL" y "300" en la misma columna a la izquierda; "24 h ›", "hace 3 min" y "00:17" a la derecha. Faltan: el 100 y el 200 sin número (arreglo 1), el "114" de la más baja pisando la línea del 80 (arreglo 1), y el "3" de la derecha con su corchete, que se lee como un recuadro punteado (arreglo 8). La fecha empieza con minúscula (arreglo 5). |
| UX-54, empezar una comida y "Comidas de hoy" | **Cumplida, con restos** | El campo con "Con foto" y la lista con la misma fila del historial (`54-…`, `55-…`). Restos: el título "¿Qué vas a comer?" no se gana su lugar en Hoy (arreglo 3) y "3 · 273,1 g de HC" tiene un número suelto (arreglo 4). "Tenés una comida sin guardar · Seguir" no tiene captura. |
| UX-55 | **Cumplida** (vacía con captura; con alimentos, por el código) | Un renglón de 44 px sin fondo, arriba del título: "Glucosa **135** mg/dL → · hace 3 min ›" en letra del sistema, el número en 17 px seminegrita (`42-inicio-glucosa.png`, claro y oscuro). **Regla 7**: en `MealForm.tsx` el orden es renglón, título, (aviso de la corrección) y visor; el renglón no es fijo y el visor sí (`DoseDisplay.tsx`, `sticky`), así que al desplazar el renglón sale por arriba antes de que el visor se pegue: entre los dos hay siempre el título y nunca quedan uno al lado del otro. Falta verlo en una captura (arreglo 9). |
| UX-59 | **Parcial** | Vuelve a Hoy con el aviso arriba de "Comidas de hoy" y la comida nueva primera en la lista (`11-hoy-comida-guardada.png`, claro y oscuro); sin "Ver en el historial". Dos problemas: (1) **con la glucosa configurada el aviso queda debajo de la tarjeta y del campo**, a unos 540 px del borde de arriba: en Safari apenas asoma encima de la barra, y la persona que acaba de guardar ve primero "¿Qué vas a comer?". (2) El texto se parte en "128,3 g de HC ·" / "te aplicaste 8,55 unidades", con el "·" colgando al final del renglón. Ver el arreglo 2. Contraste del aviso: `success` sobre `success-soft` 5,7:1 en claro y 9,2:1 en oscuro. |
| UX-63, la corrección | **Parcial** | De 190 px y tres frases a un recuadro de unos 56 px con "Cancelar" (`41-inicio-corrigiendo.png`, comparar con `revision-3-claro/41-…`): el visor sube 135 px. Pero el texto no entra en un renglón y **el ⓘ queda solo en el segundo**, debajo de "Corrigiendo". Además, el ⓘ está dentro de un `<p>` y su globo es un `<div>`: la consola de la corrida marca "&lt;p&gt; cannot contain a nested &lt;div&gt;". Ver el arreglo 6. |
| UX-63, "¿Cuándo?" | **Cumplida** | "¿Cuándo?" (15 px `ink-soft`), "Ahora" (17 px) y "Cambiar" a la derecha, en un renglón y sobre la misma línea base (`05-inicio-items-full.png`); con "Cambiar", el campo y "Usar ahora" (`09-inicio-cambiar-fecha.png`). |
| UX-71 | **Cumplida, con un resto** | "1 unidad cada [ 15 ] g de HC" en un renglón, el número en 20 px seminegrita redondeada; "Dosis máxima" y "Gramos por alimento" con "unidades" y "g" dentro del campo; "‹ Hoy" (`29-configuracion-full.png`, claro y oscuro). El resto: el campo tiene 8 px a la izquierda y 16 a la derecha (arreglo 7). |

### La escala de la curva de Hoy (lo que pidió la sesión)

Con el carril, el dibujo de la curva mide 122 px para 40 a 300 mg/dL: 0,47 px por mg/dL. El 100 queda a 9 px del 80 y el 200 a 14 px del 170; la regla de 24 px (UX-44) les saca el número y deja dos líneas grises sin rótulo, una dentro de la franja y otra pegada a su borde. Las tres salidas:

- **Más alto**: para que el 200 lleve número hace falta un dibujo de unos 210 px (un gráfico de 280), y para el 100, más de 300 px. Empuja "Comidas de hoy" fuera de la pantalla, que es lo contrario de lo que pide UX-53. No.
- **Otra regla de distancia** (por ejemplo, 14 px): el 200 pasaría justo y el 100 seguiría sin número. Dos números apretados contra el 170 se leen como uno ("170200"). No.
- **Sacar el 80 y el 170**: son los únicos números que dicen algo en una mirada (dónde está el rango); el 100 y el 200 son solo escala. No.

**Recomiendo la cuarta**: en la curva de Hoy, **una guía que no puede llevar su número no se dibuja**. La escala queda en 300 (arriba), 170 y 80, sin líneas sin rótulo. Es lo que hacen los gráficos chicos de Salud o Acciones: pocos números y nada que no se pueda leer. La escala de 40 a 300 se mantiene (la forma de la curva es la misma que en el gráfico de 24 h, que se abre con "24 h ›"). Va en el arreglo 1.

### Lo que hay que corregir

**El usuario eligió los nueve arreglos (2026-11-29).**

1. **La curva de Hoy, más limpia** (Uso diario, S; cierra lo que #130 dejó "a revisar con capturas"). En `GlucoseChart.tsx`, para el gráfico de Hoy (el que recibe `guideStep={100}`; conviene una prop con nombre, por ejemplo `compact`):
   - una guía que no cumple la regla de 24 px no se dibuja, ni la línea ni el número (en el de 24 h y en el de la comida queda como está: la línea sin número);
   - sin los números de la más alta y la más baja sobre la curva, como en el gráfico de la comida (#127): el "114" de `54-hoy-full.png` cae sobre la línea del 80, y el valor actual ya está en 36 px arriba; para ver un número, se recorre la curva con el dedo;
   - sin "mg/dL" arriba del eje: la misma unidad está 40 px más arriba, al lado del 135.
2. **El aviso de guardado, arriba y en renglones enteros** (Uso diario, S; cambia UX-59 punto 1 y #132 en dónde va). Va **debajo de la fecha y antes de la tarjeta de la glucosa**, así es lo primero que se ve al llegar con o sin sensor. El texto, en tres renglones, sin "·": "**Listo, guardada.**" / "Te aplicaste **8,55 unidades**" / "128,3 g de HC" (15 px; los números en la redondeada tabular, como hoy; "Listo, corregida." si era una corrección). La dosis primero porque es lo que se aplicó y lo que la persona quiere confirmar. "Está en el historial, el lunes 09/11." y "Ver" siguen debajo, como ahora.
3. **Hoy sin el título "¿Qué vas a comer?"** (Uso diario, S; cambia UX-54 punto 3). En Hoy el campo con la lupa y "Con foto" se explican solos, entre la tarjeta y "Comidas de hoy"; el título ya es el de Comida vacía. Se ganan 40 px (28 del renglón y 12 de separación) y la primera comida de hoy entra sin desplazar también en Safari. La pregunta sigue en Comida, donde es el título de la pantalla. El renglón "Tenés una comida sin guardar · Seguir" va en el mismo lugar que el campo.
4. **El total del día sin número suelto** (Pulido, S; cambia UX-54 punto 4). "3 · 273,1 g de HC" obliga a adivinar qué es el 3. A la derecha de "Comidas de hoy", solo "273,1 g de HC" (15 px `ink-soft`, tabular): las comidas se cuentan en la lista. Cuando no se puede saber el total (la página siguiente puede tener más, #130), no se muestra, como ahora.
5. **La fecha con mayúscula** (Pulido, S). "domingo 29 de noviembre" empieza un renglón, y desde UX-66 los días que empiezan un renglón van con mayúscula ("Jueves 26/11" en el historial). Pasa a "Domingo 29 de noviembre". Mi boceto de UX-54 la tenía en minúscula: el error era del boceto.
6. **La corrección en un renglón, con el ⓘ pegado** (Uso diario, S; cambia el texto de #133). El título ya dice "Corregir comida", así que el aviso puede decir solo la consecuencia: "**Reemplaza a la de hoy 00:17** ⓘ" con "Cancelar" a la derecha (unos 210 px más el ⓘ: entra en un renglón). El ⓘ: "Al guardar, la comida anterior se borra y queda esta. Se usan los valores de hoy de cada alimento.". Si la fecha es larga ("Reemplaza a la del jueves 26/11 21:00"), la última palabra y el ⓘ van juntos en un `whitespace-nowrap`, así el ⓘ nunca queda solo en un renglón. El `<p>` que envuelve el texto y el ⓘ pasa a `<div>` (el globo es un `<div>`); conviene revisar los otros `InfoTip` que estén dentro de un `<p>`.
7. **El campo del ratio, con el mismo aire a los dos lados** (Pulido, S). En `29-configuracion-full.png`, "cada" queda a 8 px del campo y "g de HC" a 16. Los dos a 8 px (`gap-x-2`): buscar qué suma los otros 8 a la derecha del campo (el contenedor de `NumberInput` más ancho que su caja de 5,5 rem, o un margen propio).
8. **Una marca agrupada más angosta que su círculo, sin corchete** (Pulido, S; ajusta #128). En `54-hoy-full.png` el "3" de la derecha agrupa comidas a 13 px de distancia, y el corchete con las dos punteadas dibuja un recuadro punteado alrededor del punto de ahora. Regla: el corchete se dibuja solo si sus líneas están más separadas que el círculo de la marca (28 px); si no, solo las líneas, con la marca centrada arriba. En el de 24 h, el "4" de `tanda-m11-3b-claro/43-…` sigue con corchete, como corresponde.
9. **El script de capturas** (no es la app): (a) en `hoy` y `hoy-glucosa-info`, Hoy arriba de todo antes de la captura (`window.scrollTo(0, 0)` después de esperar la curva, o borrar las posiciones guardadas de `ScrollRestoration` en `sessionStorage`), para que la captura muestre lo que se ve al abrir; (b) tres estados nuevos con la glucosa inventada: **`comida-glucosa-items`**, Comida con alimentos y el renglón arriba, una captura sin desplazar y otra desplazada con el visor fijo (es la prueba de la regla 7 en pantalla); **`hoy-guardada-glucosa`**, el aviso de guardado con la tarjeta (arreglo 2); y **`hoy-sin-guardar`**, Hoy con una comida a medio cargar ("Seguir" y el punto en la pestaña Comida).

Lo que no empeoró: Comida vacía, con alimentos, con "Cambiar" la fecha y en corrección se ven igual que en las tandas 2 y 3 salvo lo de esta tanda, en claro y en oscuro; el visor, su banda y "Me apliqué" no cambiaron (`05-…`, `09-…`). En oscuro, la tarjeta de Hoy sobre `paper` se separa bien por su borde y la franja verde agua no se confunde con el aviso de guardado (`tanda-m11-4-oscuro/54-hoy-full.png`, `11-…`). El globo del ⓘ de la glucosa se abre encima, sin mover nada (`46-hoy-glucosa-info.png`); tapa el valor mientras está abierto, que está bien para un globo que se cierra con un toque.

**A probar en el iPhone** (versión de prueba de la rama, instalada en la pantalla de inicio y con la glucosa configurada):

1. **Hoy al abrir la app**: que arranque arriba de todo, con el título "Hoy" a la vista, también después de usarla un rato y volver (si a veces arranca desplazada, es la restauración de la posición del punto 9: hay que cambiar la clave de `ScrollRestoration` en la app, no solo en el script).
2. **Lo que entra sin desplazar en Hoy**: si la primera comida de hoy se ve entera encima de la barra. Si no, el arreglo 3 es obligatorio; si se ve, igual lo recomiendo por Safari y por la letra agrandada.
3. **Guardar una comida con el sensor andando**: que "Listo, guardada." se vea sin desplazar (hoy no debería; con el arreglo 2, sí).
4. **Comida con alimentos y la glucosa**: desplazar despacio y confirmar que el renglón de la glucosa se va por arriba antes de que el visor se pegue, y que nunca se ven los dos pegados.
5. **Del buscador de Hoy a Comida**: elegir un alimento y que el teclado se abra en su cantidad (si no se abre, dejarlo con un toque más, como dice §5 punto 1).
6. **La barra**: el punto de Comida con una comida a medio cargar, "Seguir" desde Hoy, y "Hoy" marcada en Configuración, en el gráfico abierto desde Hoy y en una comida abierta desde "Comidas de hoy" ("‹ Hoy"); "Comida" marcada en el gráfico abierto desde el renglón ("‹ Comida").
7. **La curva de Hoy con el dedo**: recorrerla sin desplazar la pantalla de costado, desplazar la página hacia arriba con el dedo sobre ella y tocar una marca sin recorrer la curva.
8. **Letra agrandada**: el renglón de la glucosa en Comida pasa a dos renglones sin separar el número de "mg/dL"; el ratio pasa a dos renglones; el aviso de la corrección no deja el ⓘ solo (con el arreglo 6).

### Verificación de los arreglos de la tanda 4

2026-11-29. Después: `scripts/ux-screens/out/tanda-m11-4b-claro/` y `tanda-m11-4b-oscuro/` (11, 29, 46, 53 a 59), comparadas con `tanda-m11-4-*`. `41-inicio-corrigiendo` **falló en los dos modos**: el script espera el texto viejo ("Corrigiendo la comida…"); el arreglo 6 lo verifiqué en el código.

| Arreglo | Resultado | Qué se ve |
|---|---|---|
| 1. La curva de Hoy | **Cumplido** | La escala es 300, 170 y 80, sin líneas sin número; sin números de la más alta y la más baja; sin "mg/dL" en el eje (`54-hoy.png`, `58-…`, claro y oscuro). El gráfico de 24 h no cambió: sigue con 100, 150, 200 y 250, y con la línea sin número donde corresponde (`53-glucosa-comidas-juntas.png`). |
| 2. El aviso de guardado | **Cumplido** | Debajo de la fecha y antes de la tarjeta, en tres renglones enteros: "Listo, guardada." / "Te aplicaste **8,55 unidades**" / "128,3 g de HC" (`58-hoy-guardada-glucosa.png`, con la tarjeta; `11-…`, sin ella; claro y oscuro). Se ve entero sin desplazar. |
| 3. Hoy sin "¿Qué vas a comer?" | **Cumplido** | Sin el título; con la tarjeta, "Comidas de hoy" y el comienzo de la primera comida quedan encima de la barra (`54-hoy.png`). La primera fila entra recortada porque en esta corrida hay una comida a medio cargar, que ocupa dos renglones (ver lo que queda, 1); instalada, entra entera. |
| 4. El total del día | **Cumplido** | "529,7 g de HC", sin número suelto (`55-…`, `11-…`). |
| 5. La fecha | **Cumplido** | "Domingo 29 de noviembre". |
| 6. La corrección | **Sin captura; está en el código** | `MealForm.tsx` (líneas 816 a 833): un `<div>` en seminegrita, la última palabra y el ⓘ en un `whitespace-nowrap` y el texto nuevo del ⓘ. La consola de esta corrida ya no marca el `<div>` dentro de un `<p>`. |
| 7. El ratio | **Cumplido** | 8 px a los dos lados del campo: "cada [ 15 ] g de HC" (`29-configuracion-full.png`). |
| 8. Agrupadas sin corchete | **Cumplido** | El "5" de Hoy (`46-hoy-glucosa-info.png`) y el "2" del gráfico de 24 h (`53-…`) llevan solo sus punteadas, sin recuadro. |
| 9. El script | **Cumplido, con un resto** | Hoy se captura arriba de todo (`54-…`, `46-…`). La regla 7 ahora tiene capturas: en `56-comida-glucosa-items.png`, el renglón de la glucosa va arriba de "Nueva comida" y el visor queda debajo del título; en `57-…-desplazada.png`, el visor está fijo arriba y el renglón ya no está. Nunca se ven juntos, en claro ni en oscuro. Está "Seguir" con el punto en la pestaña Comida (`59-hoy-sin-guardar.png`). El resto: ver lo que queda, 2. |

**Lo que queda**:

1. **El renglón de la comida a medio cargar se parte mal** (Pulido, S). "Tenés una comida sin guardar · 3" / "alimentos" deja el número en un renglón y su palabra en otro (`59-…`, `54-…`, `55-…`, claro y oscuro). Propuesta: dos renglones fijos y sin "·", a la izquierda de "Seguir": "Tenés una comida sin guardar" (17 px `ink`) y debajo "3 alimentos" (15 px `ink-soft`, con un espacio que no se corta entre el número y la palabra).
2. **El script** (no es la app):
   - en `inicio-corrigiendo`, esperar el texto nuevo (`/^Reemplaza a la /`) en lugar de `/^Corrigiendo la comida /` (`capture.ts`, línea 1450), y volver a correr ese estado en los dos modos;
   - `hoy` y `hoy-sin-glucosa` tienen que borrar la comida a medio cargar antes de entrar (como `emptyMeal`). Hoy heredan la que dejan `comida-glucosa-items` y `-desplazada`, así que muestran "Seguir" en lugar del campo, y el estado `hoy` deja de mostrar lo que describe.

Nada más empeoró: Comida con alimentos, el visor y el gráfico de 24 h se ven como en la primera vuelta, en claro y en oscuro.

**A probar en el iPhone**: la lista de arriba sigue igual, menos el punto 3 (el aviso de guardado ya se ve entero en la captura con la tarjeta) y la mitad del punto 4 (el renglón y el visor ya tienen captura; falta solo desplazar con el dedo, despacio).

**Retoques finales (sesión principal, 2026-11-29)**: los dos puntos de arriba están hechos. "Tenés una comida sin guardar" y, debajo, "1 alimento" (15 px `ink-soft`, sin cortar entre el número y la palabra) en dos renglones fijos; en el script, `inicio-corrigiendo` espera "Reemplaza a la " y `hoy` y `hoy-sin-glucosa` borran antes la comida a medio cargar. Comprobado con capturas en `out/tanda-m11-4c-claro/` (`41-inicio-corrigiendo`, `54-hoy`, `55-hoy-sin-glucosa` y `59-hoy-sin-guardar`).

## Verificación de la tanda 5

2026-11-29, sobre los cambios sin commitear de `mejora-repensar-app` (UX-60, UX-67, UX-68, UX-69 y dos restos de la tanda 2). Antes: `scripts/ux-screens/out/revision-3-*` y `tanda-m11-4-*`. Después: `scripts/ux-screens/out/tanda-m11-5-claro/` y `tanda-m11-5-oscuro/` (05, 06, 07, 13 a 19, 21, 22, 26, 27, 34 y 56) y `tanda-m11-5-mini/` ("iPhone 13 Mini", 375 px: 05, 06, 07, 37 y 56).

| Propuesta | Resultado | Qué se ve |
|---|---|---|
| UX-60 | **Cumplida, con un resto** | Sin el renglón "Ver la cuenta": "29,0 g de HC ⌄" es el botón, con el ⌄ `accent` de 16 px; la cuenta se abre en el globo, debajo del número y encima de la tarjeta siguiente, sin correr nada (`06-inicio-ver-la-cuenta.png`, claro y oscuro). El ⌄ del visor abre "Dosis = 128,3 ÷ 15 = 8,55 unidades" en el globo, sin agrandar el visor (`07-inicio-cuenta-visor.png`). En el detalle, lo mismo (`27-comida-ver-la-cuenta.png`). "1 alfajor = 50 g" queda solo debajo del campo. A 393 px el visor, el alfajor entero y el arroz con su campo entran sin desplazar (`05-inicio-items.png`; antes asomaba solo el título del arroz). El resto: a 375 px los HC bajan de renglón **en todas las tarjetas** (ver lo que hay que corregir, 1). |
| UX-67 | **Cumplida, con un resto** | Título, buscador de 48 px, "Con foto" y "A mano" en un renglón, y la lista a la vista con los HC en columna ("58,0 g" / "cada 100 g", "cada 100 g crudo"), tabulares y alineados a la derecha (`13-alimentos.png`, `14-alimentos-busqueda.png`, claro y oscuro). El resto: sin resultados hay **cuatro** botones para dos acciones (corregir, 2). |
| UX-68 | **Cumplida** | "‹ Mis alimentos" y "Editar" en un renglón; la ficha con "Cada 100 g · **58,0 g de HC**", "Se cocina · No" o "Al cocinarlo · 100 g rinden 260 g" y "1 alfajor · **50 g = 29,0 g de HC**"; "Usar en una comida" y, al final, "Archivar alimento" (`16-…` a `18-…`, claro y oscuro). Con el rinde faltante, la marca y la frase quedan afuera de la ficha (`19-alimento-falta-rinde.png`): se entiende, ver corregir 4 (opcional). |
| UX-69 | **Cumplida** | Con "Sí", "Cuánto rinde al cocinarlo" va justo después de los HC y fuera de "Más opciones" (`21-alimento-editar-full.png`, `34-alimento-rinde-raro-full.png`); con nada elegido, no aparece (`22-…`). |
| Tanda 2, punto 4 (la cuenta en unidades) | **Cumplida** | "1 unidad de 50 g = 50 g", igual que la cantidad de arriba (`27-comida-ver-la-cuenta.png`). |
| Segunda vuelta, nuevo 1 (HC sin partir) | **Cumplida** | El botón es `whitespace-nowrap`: "375,2 g de HC" nunca se parte y, si no entra, baja entero a su renglón, a la derecha (`tanda-m11-5-mini/37-inicio-cantidad-larga.png`). |

**Lo que hay que corregir**:

1. **A 375 px los HC bajan siempre** (Uso diario, S). El campo mide 176 px fijos (`w-44` en `MealItemCard.tsx`) y el resultado unos 125 a 135 px: con 12 de separación no entran en los 309 px de la tarjeta, así que en un iPhone SE o mini **cada** tarjeta suma un renglón de 48 px (`tanda-m11-5-mini/05-inicio-items-full.png`) y se pierde lo que ganó UX-60. El campo a 160 px (`w-40`): "1.250," con "g cocidos" sigue entrando (ocupa unos 150), y "29,0 g de HC" y "375,2 g de HC" entran al lado a 375 px; baja de renglón solo con la letra agrandada.
2. **Sin resultados, sin botones repetidos** (Pulido, S; corrige mi punto 4 de UX-67). Con "Con foto" y "A mano" ya arriba, "Agregar con una foto" y "Agregar a mano" repiten las mismas acciones (`15-alimentos-sin-resultados.png`). Queda solo el mensaje "No hay alimentos que coincidan con “milanesa”.", y "A mano" de arriba abre el alta con lo buscado como nombre. El error era de mi propuesta: copié la salida de Inicio, que no tiene esos botones arriba.
3. **"Crudo" escrito de tres formas** (Pulido, S; UX-73). En el globo, "78,0 g de HC cada 100 g en crudo" y, debajo, "100 g crudos rinden 260 g cocidos"; en la lista y la ficha, "cada 100 g crudo". Una sola: "cada 100 g crudos", como el renglón del rinde. En el mismo globo, "= 30,0 g de HC cada 100 g" empieza un renglón con "=": que la línea sea "Cocido: 78,0 × 100 ÷ 260 = 30,0 g de HC cada 100 g" y, si no entra, se parta antes del "=" con el resultado entero (ya pasa con `text-balance` si va en un solo `<p>`).
4. **El rinde que falta, dentro de la ficha** (Pulido, S, opcional). En `19-…`, un renglón "Al cocinarlo" con la marca "Falta cuánto rinde" a la derecha, en lugar de la marca suelta debajo de la ficha; la frase "Cargá cuánto rinde…" y el botón quedan como están.

No empeoró nada alrededor: el visor, su banda, "Me apliqué" y el renglón de la glucosa con la comida cargada (`56-comida-glucosa-items.png`) se ven como en la tanda 4, en claro y en oscuro. Contrastes sin cambios de tokens: `accent` del ⌄ y de "Editar" sobre `surface`/`paper` como en las tandas anteriores (más de 8:1); `ink-soft` de "cada 100 g" (13 px) 7,2:1 en claro.

**A probar en el iPhone**:

- Tocar "29,0 g de HC" con el dedo: que abra el globo al primer toque, que se cierre al desplazar o tocar afuera, y que con el visor fijo el globo de una tarjeta no quede tapado por el visor.
- VoiceOver en un alimento: que lea "29,0 g de HC. Ver la cuenta de Alfajor de chocolate" y después las líneas del globo.
- Con la letra agrandada: que los HC bajen enteros a su renglón y que la ficha del alimento no corte "50 g = 29,0 g de HC" (si no entra, que el dato baje debajo del rótulo).

### Arreglos de la verificación de la tanda 5

2026-11-29: el usuario eligió los cuatro. Hechos: (1) el campo de la cantidad de Comida en 160 px, con la reserva del sufijo medida en `NumberInput` (antes, una estimación que dejaba unos 30 px de más), comprobado con capturas en `out/tanda-m11-5c-claro/` y `tanda-m11-5c-mini/`; (2) sin coincidencias en Mis alimentos, solo el mensaje, y "A mano" lleva lo buscado como nombre; (3) "crudos" en todos los textos de HC cada 100 g, y en el globo el "=" pegado a los dos lados; (4) "Falta cuánto rinde" dentro de la ficha, en la fila "Al cocinarlo".

**A probar en el iPhone**: que "1.250," con "g cocidos" entre entero en el campo de 160 px, también con la letra agrandada (si no, se vuelve a 176 px).

---

## Hoy: aprovechar el espacio de arriba (UX-75 a UX-78)

2026-11-29, rama `mejora-repensar-app`. Pedido del usuario, con una captura de la app instalada en su iPhone: "Aprovechá el espacio que hay arriba." Alcance: solo Hoy (`/`, decisiones #139), y de rebote `/glucose`, que es la misma página.

Capturas de hoy: `scripts/ux-screens/out/hoy-arriba-antes/43-glucosa.png`, `56-hoy-guardada-glucosa.png` y `45-glucosa-sin-lecturas.png` (WebKit, 393 × 659, **sin zona segura**: es Safari, no la app instalada), y la del usuario (402 × 874 pt, app instalada, con la zona segura real).

### De dónde sale el espacio

Medido en la captura del usuario (1206 × 2622 px, a 3 px por punto) y confirmado con el código (`AppLayout.tsx`, `GlucoseChartPage.tsx`, `GlucoseNow.tsx`, `styles.ts`). Las capturas de WebKit dan los mismos 192 px de encabezado, empezando en 0 en lugar de en 62.

| Tramo | Alto | De dónde sale |
|---|---|---|
| Zona segura de arriba | 62 | La barra de estado y la isla del iPhone (`env(safe-area-inset-top)`). Los íconos de la barra terminan a unos 42 pt: los últimos ~20 pt de la zona segura ya son aire. |
| Relleno de `<main>` | 24 | `pt-[calc(24px+env(safe-area-inset-top))]`, igual en todas las pantallas. |
| Renglón del título | 44 | `min-h-11`: "Glucosa" (17 px) con su ⓘ y el engranaje. El texto ocupa ~24 px; los otros 20 son aire repartido arriba y abajo. |
| Separación | 12 | `gap-3` de la `<section>`. |
| Valor actual | 36 | `text-4xl leading-none` (36 px). |
| Separación | 12 | |
| Selector de período | 52 | `segmented.group`: 44 de los botones + 4 + 4 de la bandeja. |
| Separación | 12 | Hasta el borde del bloque del gráfico (a 254 pt; en la captura, 255). |
| **Total arriba del gráfico** | **254** | **29 % de la pantalla.** Sin la zona segura, 192. |

El hueco que se ve en la captura, entre el fin de los íconos de la barra de estado y el comienzo de la palabra "Glucosa", es de **~57 pt sin nada**: ~20 de la zona segura, los 24 del relleno y ~10 del renglón del título. Es lo que el ojo lee como "espacio desperdiciado".

Lo que queda para el gráfico (iPhone de 402 × 874): el bloque va de 254 a 776 (donde empieza la barra de pestañas), 522 pt; menos su relleno (12 + 8) y el carril de las comidas (32), el dibujo mide **470**, y la zona de la línea (sin los 12 de arriba y los 26 de las horas), **432**.

**Un tope que se come lo que se gane.** El área del dibujo tiene `max-h-[488px]` (`GlucoseChart.tsx`, de UX-37: "que en un iPad no se vuelva un afiche"). En el iPhone del usuario sobran solo 18 px hasta el tope: **cualquier opción que gane más de 18 queda como un hueco abajo del gráfico**, no como gráfico. Y en un iPhone Pro Max (440 × 956) ya pasa hoy: el bloque mide 604, el dibujo se queda en 488 y quedan **~64 px vacíos** entre las horas y la barra de pestañas. Por eso UX-77 va con cualquiera de las otras.

### UX-75 — El encabezado pegado a la zona segura

- **Pantallas y capturas**: la del usuario; `scripts/ux-screens/out/hoy-arriba-antes/43-glucosa.png`.
- **Qué se observa**: el renglón del título arranca 24 px por debajo de la zona segura, que a su vez ya deja ~20 pt de aire debajo de los íconos de la barra de estado. Son dos márgenes sumados para el mismo fin.
- **Por qué importa**: la zona segura existe justamente para que el contenido no choque con la barra de estado y la isla; respetarla alcanza ("Respecting the safe area is essential to make sure system UI and hardware features like the Dynamic Island don't obstruct content and controls", [HIG, Layout](https://developer.apple.com/design/human-interface-guidelines/layout)). En las apps de Apple (Salud, Clima, Ajustes) la barra de navegación empieza justo donde termina la zona segura, sin relleno extra. *Refactoring UI*: el espacio en blanco separa grupos; entre la barra del sistema y el primer renglón no hay nada que separar.
- **Propuesta**: solo en esta página (Hoy y `/glucose`), el relleno de arriba pasa de `24px + zona segura` a **`max(8px, zona segura)`**: en la app instalada en un iPhone con isla, 62 (el renglón arranca justo debajo de la zona segura); en Safari o donde la zona segura es 0, 8 px, para que el engranaje no toque el borde. Las otras pantallas no cambian (tienen títulos grandes que sí piden aire). Se hace en la página, por ejemplo con un margen negativo de 24 px y su relleno propio, o con una clase en `<main>` según la ruta: lo decide el implementer; el `min-h` de la `<section>` se recalcula con el mismo número (hoy resta 88 = 24 + 64).
- **Cuánto gana**: **24 pt** en la app instalada (dibujo de 470 a 494); 16 px en Safari.
- **Prioridad**: Uso diario. **Esfuerzo**: S.
- **Depende de**: UX-77 (sin ella, de los 24 se aprovechan 18).
- **Cambia**: nada del spec.

### UX-76 — El valor en el renglón de arriba, sin el título "Glucosa"

- **Pantallas y capturas**: la del usuario; `scripts/ux-screens/out/hoy-arriba-antes/43-glucosa.png`, `45-glucosa-sin-lecturas.png`.
- **Qué se observa**: "Glucosa" ocupa un renglón entero de 44 + 12 para decir algo que el número ya dice: "127 mg/dL" con su flecha no puede ser otra cosa, y la pestaña de abajo dice "Hoy". El título es una etiqueta encima de otra.
- **Por qué importa**: cada renglón tiene que ganarse su lugar (*Refactoring UI*, "Labels are a last resort"); el título repite lo que la pantalla ya muestra. Las apps de sensores bien resueltas (Dexcom G7, LibreLink) y Acciones de Apple abren con el número grande arriba de todo, sin rótulo. Es una cuestión de jerarquía: lo primero que se lee tiene que ser lo más importante, y así el dato que la persona vino a ver queda más arriba y el gráfico, más grande.
- **Propuesta**:
  1. **Un solo renglón arriba** (`min-h-11`, alineado al centro): a la izquierda, el valor como hoy (`GlucoseNow`: el número en 36 px, "mg/dL", la flecha); a la derecha, en este orden, "hace 3 min" (15 px `ink-soft`, como hoy), el ⓘ de la glucosa y el engranaje de 44 px (con su `-mr-2`). El ⓘ queda pegado al dato que explica ("Es solo una referencia: no cambia la dosis").
  2. **El título sigue para VoiceOver**: `<h1>Glucosa</h1>` con `sr-only` cuando hay valor.
  3. **Sin valor** (cargando, sin lecturas, glucosa sin configurar o con error): en el lugar del valor se ve el título "Glucosa" (17 px seminegrita, alineado a la izquierda, ya no centrado), con el ⓘ y el engranaje a la derecha; el renglón mide lo mismo (44), así que al llegar el valor nada salta. Los mensajes de error y "No se pudo actualizar." siguen debajo del renglón, como hoy.
  4. **Letra agrandada**: el grupo de la izquierda es `flex-wrap` (valor y hora) y el ⓘ y el engranaje quedan fijos a la derecha; si no entra, "hace 3 min" baja debajo del número. La lectura vieja ("puede no ser la actual") sigue debajo, como hoy.
  5. **El aviso de "Listo, guardada."** va debajo de este renglón (antes del selector), así el valor y el engranaje no se mueven nunca de lugar.
  6. **`/glucose`** (abierto desde Comida) conserva el renglón actual con "‹ Comida", "Glucosa" y el ⓘ: es una pantalla que se abre encima y necesita su "volver". Solo cambia Hoy.
  - Ancho, en el iPhone más angosto con barra de pestañas (375, 343 de contenido): valor ~146 + "hace 12 min" ~80 + ⓘ 44 + engranaje 44 + separaciones 12 = ~326. Entra.
- **Cuánto gana**: **48 pt** (se van 44 + 12 del título; el renglón del valor pasa de 36 a 44). Sola, dibujo de 470 a 518; con UX-75, **72 pt**: dibujo de **470 a 542** (+15 %) y zona de la línea de 432 a 504 (+17 %).
- **Prioridad**: Uso diario. **Esfuerzo**: S.
- **Depende de**: UX-77.
- **Cambia**: spec §6.10 y §6.11 (el encabezado de Hoy: sin el título visible) y el renglón de UX-39 en Hoy.

### UX-77 — El gráfico de Hoy sin el tope de 488

- **Pantallas y capturas**: no se ve en las capturas de 659 px de alto; sale de la cuenta de arriba y del código (`GlucoseChart.tsx`, `max-h-[488px]`).
- **Qué se observa**: el tope deja hoy ~64 px vacíos en un Pro Max y se comería lo que ganen UX-75 y UX-76 en cualquier iPhone grande.
- **Por qué importa**: un hueco abajo del gráfico se ve como un error de armado, y es justo el espacio que se quiso ganar. El motivo del tope (un iPad) sigue valiendo, pero con un número que no toque a los teléfonos.
- **Propuesta**: el tope pasa de 488 a **640 px**. Con UX-75 y UX-76, el dibujo mide 542 en el iPhone del usuario y 624 en un Pro Max: los dos debajo del tope. El mínimo (228) no cambia.
- **Cuánto gana**: nada por sí sola en el iPhone del usuario; ~64 px en un Pro Max; y es lo que hace que las otras se vean.
- **Prioridad**: Pulido. **Esfuerzo**: S.
- **Depende de**: nada. **Cambia**: el punto 5 de UX-37 (revisión 2).

### UX-78 — "Listo, guardada." con ✕ para cerrarlo

- **Pantallas y capturas**: `scripts/ux-screens/out/hoy-arriba-antes/56-hoy-guardada-glucosa.png`.
- **Qué se observa**: después de guardar, el aviso ocupa 102 + 12 px y el gráfico se achica hasta casi su mínimo (en la captura, la zona de la línea queda en ~150 px). Una vez leído, no hay forma de sacarlo sin irse de la pantalla.
- **Por qué importa**: control y libertad del usuario (NN/g, heurística 3). El aviso muestra la dosis aplicada, así que **no se achica ni se va solo** (ISMP: la dosis se lee entera, con "unidades" escrito completo): se va cuando la persona decide.
- **Propuesta**: un botón ✕ de 44 × 44 en la esquina de arriba a la derecha del aviso, en el renglón de "Listo, guardada." (no agrega alto), ícono `X` de lucide de 20 px en `success` (el mismo color del texto del aviso), `aria-label="Cerrar aviso"`. Al tocarlo, el aviso se va con el mismo fundido corto de la app y el gráfico vuelve a crecer. El foco pasa al renglón del valor. El aviso ámbar de la corrección (con "Ir a la comida anterior") lleva el mismo ✕.
- **Cuánto gana**: los **114 px** del aviso, cuando la persona quiere.
- **Prioridad**: Pulido. **Esfuerzo**: S.
- **Depende de**: nada. **Cambia**: UX-59 (agrega el ✕).

### Bocetos

Al ancho de 393 (1 carácter ≈ 10 px), en el iPhone del usuario; los números de la derecha son pt.

**Hoy (medido):**

```
┌───────────────────────────────────────┐
│ 15:39                       5G  [44]  │  zona segura          62
│                                       │  relleno de <main>    24
│              Glucosa ⓘ           [⚙]  │  renglón del título   44
│                                       │                       12
│ 127 mg/dL →                    ahora  │  valor                36
│                                       │                       12
│ [ 6 h ][ 12 h ][▌24 h▐][ Día ]        │  selector             52
│                                       │                       12
├───────────────────────────────────────┤  ← 254
│ mg/dL                                 │
│ 350 ─────────────────────────────     │
│  …                                    │  dibujo 470
│ 18 h     00 h     06 h       15:39    │
├───────────────────────────────────────┤  ← 776, barra de pestañas
```

**UX-75 sola** (el título sube 24):

```
┌───────────────────────────────────────┐
│ 15:39                       5G  [44]  │  zona segura          62
│              Glucosa ⓘ           [⚙]  │  renglón del título   44
│                                       │                       12
│ 127 mg/dL →                    ahora  │  valor                36
│                                       │                       12
│ [ 6 h ][ 12 h ][▌24 h▐][ Día ]        │  selector             52
│                                       │                       12
├───────────────────────────────────────┤  ← 230
│  …                                    │  dibujo 494 (+24)
```

**UX-75 + UX-76 + UX-77 (recomendado):**

```
┌───────────────────────────────────────┐
│ 15:39                       5G  [44]  │  zona segura          62
│ 127 mg/dL →          ahora   ⓘ   [⚙]  │  valor, ⓘ y engranaje 44
│                                       │                       12
│ [ 6 h ][ 12 h ][▌24 h▐][ Día ]        │  selector             52
│                                       │                       12
├───────────────────────────────────────┤  ← 182
│ mg/dL                                 │
│ 350 ─────────────────────────────     │
│  …                                    │  dibujo 542 (+72)
│ 18 h     00 h     06 h       15:39    │
├───────────────────────────────────────┤  ← 776
```

**Recomendado, sin lecturas o sin glucosa configurada** (el renglón mide lo mismo; el selector ya no está, UX-74):

```
┌───────────────────────────────────────┐
│ 15:39                       5G  [44]  │
│ Glucosa                      ⓘ   [⚙]  │  44, título a la izquierda
│                                       │  12
├───────────────────────────────────────┤
│                                       │
│   Todavía no hay lecturas guardadas.  │
│  Se guardan solas, aunque la app esté │
│     cerrada. Volvé en un rato.        │
```

**Recomendado, recién guardada** (UX-78):

```
┌───────────────────────────────────────┐
│ 15:39                       5G  [44]  │
│ 127 mg/dL →          ahora   ⓘ   [⚙]  │  44
│ ┌───────────────────────────────────┐ │
│ │ ✓ Listo, guardada.            [✕] │ │  el ✕ en el renglón del título
│ │   Te aplicaste 8,55 unidades      │ │  del aviso: no agrega alto
│ │   128,3 g de HC                   │ │
│ └───────────────────────────────────┘ │
│ [ 6 h ][ 12 h ][▌24 h▐][ Día ]        │
├───────────────────────────────────────┤
│  …  (al tocar ✕, el gráfico recupera 114)
```

### Recomendación

**UX-75 + UX-76 + UX-77 juntas** (las tres son S y tocan dos archivos: `GlucoseChartPage.tsx` y `GlucoseChart.tsx`, más el `min-h` de la página): el gráfico gana **72 pt** en el iPhone del usuario (de 470 a 542, +15 %), el número que se vino a mirar queda pegado a la barra de estado, y en un Pro Max desaparece el hueco de abajo. UX-78 es aparte y chica: la sumaría en la misma tanda.

### Lo que consideré y no recomiendo

- **Un selector de período más bajo** (la bandeja de 52 a 44, con la pastilla elegida dibujada más chica adentro de un toque de 44): gana 8 px y deja una pastilla de 36 que se ve apretada al lado del número de 36. No vale el cambio.
- **El selector abajo del gráfico**, en la zona del pulgar: no gana alto, y quedaría a 0 px de la barra de pestañas, con dos filas de botones pegadas que se confunden con el dedo.
- **El selector en el mismo renglón que el valor**: no entra en 343 px junto con el número, la hora, el ⓘ y el engranaje.
- **Sacar el ⓘ**: es el que dice que la glucosa no cambia la dosis (regla 7); se queda, al lado del valor.
- **Que "Listo, guardada." se vaya solo a los pocos segundos**: muestra la dosis aplicada; si se va solo, alguien que miró para otro lado no la lee.
- **Achicar el número de 36 a 28** para ahorrar alto: con UX-76 el renglón ya mide 44 por el engranaje; achicar el número no gana nada y le quita jerarquía al dato principal.

### A probar en el iPhone

1. Con UX-75: que el renglón de arriba quede justo debajo de la isla sin verse apretado (el número arranca ~18 pt debajo del borde de la isla). Si se ve pegado, el relleno pasa a `zona segura + 4`.
2. Que la zona segura de arriba en la app instalada siga siendo 62 (con `apple-mobile-web-app-status-bar-style` en `default`); en un iPhone con botón de inicio, 20, y el renglón no toque la hora.
3. Con letra agrandada (Ajustes › Pantalla y brillo › Tamaño del texto): que "hace 3 min" baje debajo del número y el ⓘ y el engranaje no se corran.
4. En un Pro Max, si hay a mano: que no quede hueco entre las horas del gráfico y la barra de pestañas.
5. Que VoiceOver siga leyendo "Glucosa" como título de la pantalla.

### Lo que eligió el usuario

2026-11-29: el usuario eligió las cuatro (UX-75, UX-76, UX-77 y UX-78). UX-78 va sin el fundido de salida: el aviso se va al instante.

### Verificación de UX-75 a UX-78

Capturas de antes en `scripts/ux-screens/out/hoy-arriba-antes/`, de después en `scripts/ux-screens/out/hoy-arriba-despues/` (WebKit, 393 × 659, sin zona segura). `/glucose` abierto desde Comida no tiene captura: se revisó en el código.

**Cuánto ganó el gráfico.** En las capturas, el bloque del gráfico empezaba a 193 px y ahora empieza a 129: **+64 px** (16 de UX-75, porque sin zona segura el relleno pasa de 24 a 8, y 48 de UX-76). En la app instalada en el iPhone del usuario son **+72 pt** (dibujo de 470 a 542, por la cuenta de arriba), debajo del tope nuevo de 640. Con el aviso de "Listo, guardada.", la escala de 80 a 300 pasa de 168 a 223 px (`56-hoy-guardada-glucosa.png`).

| Propuesta | Resultado | Captura |
|---|---|---|
| UX-75 | **Cumplida.** El renglón de arriba arranca a 8 px del borde sin zona segura; con zona segura, el margen negativo lo deja justo debajo. El `min-h` usa el mismo tope. Aplica también a `/glucose`. | `43-glucosa.png` |
| UX-76 | **Parcial.** Un solo renglón de 44 con el valor, "hace 3 min", el ⓘ y el engranaje; sin valor, "Glucosa" a la izquierda; `<h1>` `sr-only` con valor; errores y el aviso debajo del renglón; `/glucose` desde Comida conserva "‹ Comida". Falta el espaciado del ⓘ (abajo, arreglo 1). | `43-glucosa.png`, `44-glucosa-dia.png`, `45-glucosa-sin-lecturas.png` |
| UX-77 | **Cumplida.** `max-h-[640px]`; el mínimo de 228 no cambió. | código (`GlucoseChart.tsx`) |
| UX-78 | **Cumplida**, con un detalle de tamaño (arreglo 2). La ✕ de 44 queda en la esquina, centrada con el ✓ y "Listo, guardada." sin agregar alto; el texto deja lugar con `pr-8`; el aviso ámbar lleva la misma ✕; el foco va al renglón del valor. | `56-hoy-guardada-glucosa.png` |

**Pasada de detalle.**

- **El ⓘ pegado a "hace 3 min"** (`43-glucosa.png`): entre "min" y el ⓘ hay ~5 px, y entre el ⓘ y el engranaje, ~22. Además la hora está alineada por la línea base del número (más abajo) y el ⓘ, al centro del renglón (más arriba): pegados, el desnivel se nota y el ⓘ parece un superíndice de "min". Con aire entre los dos, se leen como grupos distintos y el desnivel deja de verse.
- **La ✕ de 24 al lado del ✓ de 20**: el ícono de cerrar se ve más pesado que el del aviso; la propuesta decía 20.
- Lo demás está bien: márgenes de 16 iguales a los dos lados, el número de 36 sigue siendo lo primero que se lee, los colores van por token (la ✕ hereda `success` o `warning` del contenedor), todo toque mide 44 (el ⓘ con su área ampliada de 44, la ✕ y el engranaje), y sin valor "Glucosa" en 16 seminegrita queda en el mismo renglón de 44, así que al llegar el valor nada salta. No se perdió nada: el ⓘ que dice que no cambia la dosis sigue a la vista.

**Arreglos.**

1. `src/features/meals/pages/GlucoseChartPage.tsx`, renglón de Hoy: envolver el `<InfoTip>` en una caja de 44 centrada (`<span className="flex size-11 shrink-0 items-center justify-center">`). Así quedan 12 px de aire entre la hora y el ⓘ, y el ⓘ y el engranaje quedan con los centros a 44 px, parejos.
2. `src/features/meals/components/SavedMealNotice.tsx`: la ✕ con `className="size-5"`, del mismo tamaño que el ✓ del aviso.

**A probar en el iPhone.**

1. En la app instalada: que el número quede justo debajo de la isla sin verse apretado (si se ve pegado, el relleno pasa a `zona segura + 4`).
2. `/glucose` desde Comida: que "‹ Comida" no quede pegado a la barra de estado (le aplica el mismo tope).
3. Con letra agrandada: que "hace 3 min" baje debajo del número y el ⓘ y el engranaje queden a la derecha.
4. Con VoiceOver: que lea "Glucosa" como título y que, al cerrar el aviso, el foco caiga en el valor.

## Hoy: el encabezado, rediseño (UX-79 a UX-84)

2026-11-29, rama `mejora-repensar-app`. Pedido del usuario, con una captura de la app instalada en su iPhone: que el encabezado aproveche el espacio de verdad, como otras apps de glucosa: **el número en grande, con un fondo de color según el nivel y "mg/dL" chico debajo de la flecha**. Sintió que UX-75 a UX-78 fueron simétricas y tímidas, y tiene razón: corrieron márgenes, pero el número siguió en 36 px, el 9 % del ancho de la pantalla. Alcance: Hoy (`/`) y, de rebote, `/glucose` (es la misma página, spec §6.10 y §6.11; decisiones #139 a #141).

Capturas de hoy: `scripts/ux-screens/out/hoy-rediseno-antes/43-glucosa.png`, `56-hoy-guardada-glucosa.png` y `45-glucosa-sin-lecturas.png` (WebKit, 393 × 659, sin zona segura), y la del usuario (402 × 874 pt, app instalada).

Bocetos (se abren en el navegador; cada teléfono mide 402 × 874 y usa los tokens de `src/index.css`):

- `docs/ux/bocetos/hoy-a-franja.html`: concepto A, el recomendado, con todos los estados (11 teléfonos, claro y oscuro).
- `docs/ux/bocetos/hoy-b-cielo.html`: concepto B.
- `docs/ux/bocetos/hoy-c-numero-y-hoja.html`: concepto C.
- `docs/ux/bocetos/hoy-base.js`: lo que comparten (tokens, barra de estado y de pestañas de mentira, el gráfico).

### Lo que se ve hoy (captura del usuario)

- **El número no manda.** 36 px en una pantalla de 402: entre el número, "mg/dL", la flecha, "hace 1 min", el ⓘ y el engranaje hay seis cosas en el mismo renglón y casi del mismo peso. "mg/dL" va a 17 px, el tamaño del texto común: le compite al número en vez de acompañarlo.
- **Tres alineaciones en un renglón.** El número y "mg/dL" van por la línea base, la flecha va al centro y "hace 1 min" va por la línea base pero del otro lado, a ~50 pt de la flecha: se lee como parte del ⓘ y no del valor.
- **El nivel no se ve.** 184 está arriba de la franja, pero el encabezado es igual con 68, 124 o 303. Para saber si está bien hay que bajar la vista al gráfico y buscar el punto. Dexcom y Libre lo resuelven con color en el lugar del número.
- **Dos fondos y una línea para separar cosas que van juntas.** El encabezado y el selector van en papel, el gráfico en blanco, con una línea entre los dos. El selector, en su bandeja hundida y con el borde berenjena de 2 px en la opción elegida, es lo que más pesa visualmente de todo el encabezado después del número, y es un control secundario.
- **Arriba, ~38 pt de papel difuminado sin nada**, entre los íconos de la barra de estado y el número: lo que el usuario leyó como espacio perdido. No se puede poner texto ahí (#141), pero sí color.

### Referencias

| App | Qué hace | Qué tomo |
|---|---|---|
| **FreeStyle Libre 3** (Abbott) | La lectura actual va en una franja arriba de la pantalla cuyo **fondo cambia de color según la glucosa** (verde, amarillo, naranja o rojo; naranja arriba de 250 mg/dL), con la flecha y el gráfico de 12 h abajo. | La franja de color de borde a borde, arriba de todo, y los cuatro niveles, con el corte de 250. El usuario ya conoce ese código (ley de Jakob: la gente espera que una app funcione como las que ya usa). |
| **Dexcom G7** | El número va dentro de un círculo **gris en el objetivo, amarillo arriba de la alerta alta y rojo debajo de la baja**, y la flecha va pegada al borde derecho del círculo. | La flecha pegada al número, como parte del mismo bloque; el rojo reservado para la baja. |
| **Gluroo** | Los valores van siempre coloreados por nivel (rojo bajo, verde en rango, naranja o amarillo alto); en 2025 colorearon también las flechas. | Que el color del encabezado sea **el mismo** que el de la zona del gráfico: el verde agua del número es el de la franja de 80 a 170. |
| **Sugarmate** | Un modo "mesa de luz": el número enorme, para leerlo de lejos y volver a dormir. | El número como tipografía protagonista (concepto C). |
| **Clima de Apple** | El fondo de toda la pantalla es el estado (cielo, lluvia, noche) y el número es el protagonista, sin tarjetas. | El fondo como dato (concepto B) y el cambio de color con un fundido lento. |
| **Acciones y Mapas de Apple** | Precio grande y gráfico abajo; en Mapas, una hoja que se sube con el dedo y tiene alturas fijas. | El selector de período pegado al dato, sin bandeja; la hoja con alturas (concepto C). |

### Tres conceptos

**A · La franja de color** (el seguro, mejorado) — `docs/ux/bocetos/hoy-a-franja.html`. Una franja de color baja desde arriba de todo (detrás de la barra de estado) hasta debajo del selector, con las esquinas de abajo redondeadas (20 px). Adentro: el número a 72 px a la izquierda; al lado, una columna con la flecha arriba y "mg/dL" chico abajo; a la derecha, el ⓘ y el engranaje arriba y "hace 1 min" abajo, sobre la línea base del número. El selector, sin bandeja, adentro de la franja. El gráfico, igual que hoy.
- Gana: el nivel se lee en el primer vistazo, sin mirar el gráfico; el número es el doble; el color usa el espacio de arriba que el texto no puede usar; es el patrón que el usuario ya conoce de Libre.
- Arriesga: el gráfico pierde 36 pt (el bloque empieza en 242 en vez de 206); el amarillo de "fuera de la franja" se parece al ámbar de las advertencias.

**B · Toda la pantalla teñida** (el audaz) — `docs/ux/bocetos/hoy-b-cielo.html`. El color del nivel tiñe toda la pantalla, lleno arriba y fundido hacia el papel abajo, como el cielo de Clima. Número a 104 px, sin paneles: el gráfico se dibuja directo sobre el color, con la franja en blanco translúcido. Los períodos, en píldoras alineadas a la izquierda.
- Gana: la pantalla más propia y más linda de las tres; nada parece "una app de salud".
- Arriesga: la curva, la franja y las marcas de comida cambian de contraste según el fondo (cuatro fondos por dos modos: ocho combinaciones que hay que medir y mantener); con una baja, media pantalla roja mientras dure, que cansa y se vuelve ruido; la franja verde agua del gráfico pierde su color (pasa a blanco) y con eso su coherencia con el resto de la app.

**C · El número primero, el gráfico en una hoja** (el que rompe la forma) — `docs/ux/bocetos/hoy-c-numero-y-hoja.html`. Hoy abre en el número, a 136 px sobre el color del nivel, con una línea fina de las últimas 3 h. El gráfico es una hoja que asoma abajo con los períodos y se sube con el dedo; arriba, el número se achica a un renglón de color.
- Gana: el número se lee con el teléfono apoyado en la mesa; la pantalla tiene un solo protagonista.
- Arriesga: deshace #139 (Hoy era el gráfico entero, y el usuario lo eligió hace un día); al abrir, el gráfico mide 240 en vez de 534; una hoja arrastrable en una web instalada es trabajo de L y pelea con el desplazamiento de iOS.

### Recomendación: A, con el fundido de B

**A**, porque es la que pidió el usuario llevada a fondo y la que mejor cumple lo que no se negocia: el color dice el nivel sin que haya que interpretar nada, pero el número sigue siendo el dato (el color nunca va solo, WCAG 1.4.1), y el gráfico sigue a pantalla completa, como decidió #139. De B tomo el cambio de color con un fundido de 600 ms y la idea de que el color se pinte también detrás de la barra de estado. De C no tomo nada para esta tanda: si en el uso el gráfico de 24 h se mira poco, C es el siguiente paso natural.

Lo que hace A distinta de un encabezado de Libre, y propia de la app: el verde agua del número es exactamente la familia de la franja del gráfico (el encabezado dice "estás adentro de la franja de abajo"), la baja es el único fondo lleno (lo que más urge es lo que más se ve; el resto son tintes cálidos sobre el papel de la app), los números van en la letra redondeada de la app y las esquinas de 20 px son las del cuadro de la dosis.

Lo que cuesta: 36 pt de gráfico (de 570 a 534 de bloque, −6 %) a cambio de un número del doble y del nivel a la vista. Lo vale.

### UX-79 — El encabezado de Hoy: la franja de color

- **Pantallas**: Hoy y `/glucose`. Capturas: `scripts/ux-screens/out/hoy-rediseno-antes/43-glucosa.png` y la del usuario. Boceto: `hoy-a-franja.html`, teléfonos 1 a 4.
- **Qué se observa**: lo de "Lo que se ve hoy".
- **Por qué importa**: jerarquía (Refactoring UI: lo importante se distingue por tamaño, peso y color, y lo secundario baja); ley de proximidad (lo que va junto, junto: la flecha y "mg/dL" con el número, el ⓘ y el engranaje entre ellos); visibilidad del estado del sistema (heurística 1 de Nielsen).
- **La propuesta** (medidas en el iPhone del usuario; zona segura de arriba, 62):
  - **La franja**: un `<header>` que se sale del relleno de `<main>` (`-mx-4` y `-mt-[calc(24px+env(safe-area-inset-top))]`) y lo devuelve adentro (`px-4`, `pt-[calc(24px+env(safe-area-inset-top))]`, `pb-3`), con `rounded-b-display` (20 px) y el fondo del nivel (UX-80). El color llega hasta arriba de todo; el texto empieza 24 px debajo de la zona segura, como pide #141. Alto: 62 + 24 + 72 + 16 + 44 + 12 = **230**.
  - **El renglón del valor**, de 72 de alto, en tres columnas (`grid-cols-[auto_auto_1fr]`, `gap-x-2.5`):
    1. **El número**: `font-display font-bold tabular-nums leading-none tracking-tight`, a **72 px** (token nuevo `--text-hero: 72px`, fijo como `2xs`: con la letra más grande, tres cifras a 94 px no entran con la columna; 72 ya es más de cuatro veces la letra del cuerpo).
    2. **La columna de la unidad**: la flecha arriba, de 32 px con trazo de 2,5, con su punta a la altura de la parte de arriba de las cifras (`pt-[5px]`); "mg/dL" abajo, a **13 px** (`text-xs`, peso 500, `text-ink-soft`), sobre la línea base del número (`pb-[7px]`). Sin flecha (sensor sin tendencia), queda solo "mg/dL", en el mismo lugar.
    3. **A la derecha**: arriba, el ⓘ y el engranaje, en cajas de 44 (el engranaje con `-mr-2.5`, para que su dibujo quede en el margen de 16); abajo, "hace 1 min" (`text-sm`, `text-ink-soft`, `tabular-nums`), a la derecha, sobre la línea base del número.
  - **El selector**, 16 px debajo, sin bandeja: cuatro opciones de 44 de alto en una grilla de 4 con 4 px entre ellas; las no elegidas, solo texto (`text-ink-soft`, peso 500); la elegida, como hoy (`bg-surface`, `text-ink`, seminegrita, borde de 2 px `accent`) más `shadow-level-1`. El borde berenjena sigue siendo lo que dice cuál está elegida, con 3:1 o más sobre cualquier fondo de la franja.
  - **El gráfico**, 12 px debajo de la franja, igual que hoy (su panel sigue en `surface`, de borde a borde).
  - **En `/glucose` abierto desde Comida**: la misma franja, con un renglón de 44 arriba del valor: "‹ Comida" a la izquierda y el ⓘ a la derecha (sin engranaje); el título "Glucosa" pasa a solo VoiceOver, como en Hoy.
  - **Con la letra agrandada**: el número no crece; si "hace 1 min" no entra a la derecha, baja a un renglón debajo del número (como hoy).
  - **Movimiento**: el fondo cambia de color con `transition-colors duration-[600ms] ease-out`, solo con `motion-safe:`. Las cifras nunca se animan (como en la dosis).
- **Prioridad**: Identidad (y Uso diario). **Esfuerzo**: M (`GlucoseChartPage.tsx`, `GlucoseNow.tsx` con una variante grande, `styles.ts` para el selector sobre color, `index.css`). **Depende de**: UX-80. **Cambia**: #140 (UX-76: el renglón de 44 pasa a una franja de 230) y spec §6.10 (el renglón de arriba) y §6.11 ("Arriba"). #141 sigue: el texto queda a 24 de la zona segura; lo que sube es solo el fondo.

### UX-80 — La familia de colores del nivel

- **Pantallas**: el encabezado de Hoy y de `/glucose`, y **solo ahí**. Boceto: `hoy-a-franja.html`, teléfonos 1 a 4, 8 y 9.
- **Qué se observa**: el valor actual no dice nada de su nivel; la familia `glucose-*` hoy se usa solo dentro de los gráficos (#125).
- **Por qué importa**: ley de Jakob (las apps de los sensores ya enseñaron el código: rojo bajo, amarillo y naranja alto); WCAG 1.4.1 (el color no puede ser la única forma de dar la información: acá el número la da igual, y el color la refuerza); 1.4.3 (contraste del texto: 4,5:1, o 3:1 para el texto grande, desde 18 pt o 14 pt en negrita).
- **La propuesta**:
  - **Los niveles** (una función nueva, `glucoseLevel(mgdl)`, junto a `isStaleReading` en `src/features/meals/glucose.ts`, con tests de los bordes 69, 70, 79, 80, 170, 171, 250 y 251; no es una cuenta de HC ni de dosis, así que no va en `src/domain/`):

    | Nivel | Rango | Token del fondo | Claro | Oscuro | Para VoiceOver |
    |---|---|---|---|---|---|
    | Baja | menos de 70 | `glucose-level-low` | `#c62f2a` | `#c62f2a` | "debajo de 70" |
    | Fuera de la franja | 70 a 79 y 171 a 250 | `glucose-level-out` | `#fbe3a6` | `#4a3500` | "debajo de 80" o "arriba de 170" |
    | En la franja | 80 a 170 | `glucose-level-in` | `#d7ece6` | `#183a34` | "entre 80 y 170" |
    | Muy alta | más de 250 | `glucose-level-very-high` | `#f8c79a` | `#5a2a10` | "arriba de 250" |
    | Vieja o sin dato | más de 15 min, cargando, sin lecturas | `sunken` (ya existe) | `#f1ebe0` | `#120e11` | — |

    Los cortes de 70, 80 y 170 son los del gráfico (#119 y la línea roja de UX-58). El de 250 es nuevo: es el naranja de Libre 3, y separa un alto de uno muy alto, que en la franja actual se ven igual. La baja es el **único fondo lleno**, con el texto en blanco (`on-glucose-level-low: #ffffff`); los demás son tintes claros con el texto en `ink`, así se leen bien al sol y la barra de estado (letras negras con `default`) se lee arriba de todos.
  - **Contrastes** (calculados con la fórmula de WCAG sobre los hex de arriba):

    | Fondo | Número | "mg/dL" y la hora | Íconos (ⓘ, engranaje) |
    |---|---|---|---|
    | `level-in` claro | `ink` 13,7:1 | `ink-soft` 5,8:1 | 5,8:1 |
    | `level-out` claro | `ink` 13,4:1 | `ink-soft` 5,7:1 | 5,7:1 |
    | `level-very-high` claro | `ink` 10,9:1 | `ink-soft` 4,6:1 | 4,6:1 |
    | `level-low` (los dos modos) | blanco 5,5:1 | blanco 5,5:1 | 5,5:1; la barra de estado negra, 3,8:1 |
    | `sunken` claro (vieja) | `ink-soft` 6,0:1 | `ink-soft` 6,0:1 | 6,0:1 |
    | `level-in` oscuro | `ink` 10,7:1 | `ink-soft` 5,7:1 | 5,7:1 |
    | `level-out` oscuro | `ink` 10,0:1 | `ink-soft` 5,4:1 | 5,4:1 |
    | `level-very-high` oscuro | `ink` 10,2:1 | `ink-soft` 5,5:1 | 5,5:1 |
    | `sunken` oscuro (vieja) | `ink-soft` 8,8:1 | `ink-soft` 8,8:1 | 8,8:1 |

  - **VoiceOver**: el renglón se lee entero, con el nivel en palabras de datos, no de indicación: "Glucosa del sensor: 212 mg/dL, subiendo, hace 1 minuto, arriba de 170. No cambia la dosis."
  - **Nunca en Comida** (ni en el renglón de la glucosa de Comida ni cerca de la dosis): ahí un fondo rojo o amarillo junto al número de la dosis puede leerse como "corregí la dosis", y la glucosa no entra al cálculo (regla 7).
- **Prioridad**: Seguridad (el nivel a la vista, el dato viejo sin color) e Identidad. **Esfuerzo**: S (tokens en `index.css`, la función y sus tests). **Depende de**: nada. **Cambia**: **#125 y la convención de estilos de `CLAUDE.md`**: la familia de la glucosa se usa en los gráficos **y en el fondo del encabezado de Hoy y de `/glucose`** (`glucose-level-*`), nunca en Comida; también la escala cerrada de letras de #125 (UX-72) suma el tamaño `hero` de 72 px. **Decisión nueva**: los cuatro niveles y el corte de 250.

### UX-81 — Los estados del encabezado

- **Pantallas**: Hoy y `/glucose`. Capturas: `45-glucosa-sin-lecturas.png`. Boceto: `hoy-a-franja.html`, teléfonos 5, 7, 10 y 11.
- **Por qué importa**: un color seguro sobre un dato viejo engaña (prevención de errores, heurística 5 de Nielsen; IEC 62366-1: que el estado de la información se vea).
- **La propuesta**:
  - **Lectura reciente con flecha**: UX-79.
  - **Lectura vieja (más de 15 min)**: fondo `sunken`, número en `ink-soft`, sin flecha (queda "mg/dL" solo en su lugar), sin la hora a la derecha, y un renglón debajo del número: **"Hace 22 min · puede no ser la actual"** (`text-sm`, `ink-soft`, 8 px arriba). La franja crece 28. Tres señales a la vez (gris, sin flecha, el texto) para el caso en que el color podría mentir.
  - **El sensor no responde, con lectura**: el valor sigue con su nivel y su color mientras la lectura tenga 15 min o menos, y debajo del número, en el mismo lugar que el renglón de la vieja: **"No se pudo actualizar."** (y, si corresponde, el texto de cuándo vuelve a probar, en el mismo renglón separado por " · "). Pasados los 15 min, es una lectura vieja con este renglón.
  - **Sin lecturas, o error sin ninguna lectura**: franja `sunken`, baja (62 + 24 + 44 + 12 = 142), con **"Glucosa"** a 24 px (`font-display`, seminegrita) a la izquierda y el ⓘ y el engranaje a la derecha; sin selector (UX-74). El mensaje del error (el de `glucoseErrorMessage`) va en un renglón debajo de "Glucosa", en `text-sm`.
  - **Sin sensor configurado**: como sin lecturas, con el texto de UX-84 en el panel.
  - **Cargando**: franja `sunken` con una forma de carga de 136 × 56 en el lugar del número (la de `LoadingShapes`), el ⓘ, el engranaje y el selector; cuando llega el dato, el color entra con el fundido de UX-79. Si react-query ya tiene la última lectura, se muestra enseguida con su color (y su hora dice cuán vieja es).
- **Prioridad**: Seguridad. **Esfuerzo**: M (con UX-79, en `GlucoseChartPage.tsx` y `LatestGlucose.tsx`). **Depende de**: UX-79 y UX-80. **Cambia**: spec §6.11 (dónde van los mensajes del sensor).

### UX-82 — "Listo, guardada." flota abajo, sin correr el gráfico

- **Pantallas**: Hoy después de guardar. Captura: `56-hoy-guardada-glucosa.png`. Boceto: `hoy-a-franja.html`, teléfono 6.
- **Qué se observa**: el aviso se mete entre el renglón del valor y el selector y achica el gráfico 72 px; al cerrarlo, todo salta para arriba. Su ✕ queda arriba a la derecha, la zona más lejana del pulgar. Con la franja de UX-79 quedaría además partida en dos (el aviso adentro o afuera del color).
- **Por qué importa**: nada empuja la pantalla (lo que aparece se apoya encima, no corre el contenido); la zona del pulgar (Hoober): lo que se toca, abajo.
- **La propuesta**: el mismo aviso (los mismos textos, el ✓, la ✕ de 44 y el ámbar de la corrección), como una tarjeta que flota **12 px arriba de la barra de pestañas**, con 16 px a los lados, `rounded-card`, `shadow-level-2` y un borde de 1 px del color del aviso al 25 %. Entra subiendo 8 px con un fundido de 200 ms (`motion-safe:`) y se va al tocar la ✕, al instante. Tapa las horas del gráfico mientras está, y nada más se mueve. Sigue sin irse solo (UX-78), y el foco va al renglón del valor al cerrarlo.
- **Prioridad**: Uso diario. **Esfuerzo**: S (`SavedMealNotice.tsx` y dónde se monta). **Depende de**: nada (va mejor con UX-79). **Cambia**: UX-59 y UX-78 en el lugar del aviso; spec §6.11 ("El aviso de una comida recién guardada").

### UX-83 — La barra de estado: queda `default`, y el color va detrás

- **Qué se observa**: `index.html` tiene `apple-mobile-web-app-status-bar-style` en `default`; con `viewport-fit=cover` la página ya se dibuja detrás de la barra (por eso se ve el papel difuminado en la captura).
- **Por qué importa**: en iOS 26, `theme-color` no cambia la barra (lo reportan los foros de Apple y WebKit: el color sale del fondo de la página), y `black-translucent` es la forma de pantalla completa, pero con letras blancas siempre.
- **La propuesta**: **dejar `default`** y no agregar `theme-color` para esto. Con `black-translucent` las letras de la barra serían blancas en todas las pantallas, invisibles sobre el papel claro de las otras diez; con `default` son negras en claro, y se leen sobre los tres tintes y sobre el rojo de la baja (3,8:1, más que el 3:1 de los elementos que no son texto). El color llega arriba porque la franja de UX-79 se dibuja hasta el borde de la pantalla; iOS 26 lo difumina, y un color plano difuminado se ve igual.
- **Prioridad**: Pulido. **Esfuerzo**: S (nada que cambiar en `index.html`; es parte de UX-79). **Depende de**: UX-79. **Cambia**: nada.

### UX-84 — Sin sensor configurado: decirlo y llevar a Configuración

- **Qué se observa**: sin la glucosa configurada, Hoy muestra "Todavía no hay lecturas guardadas. Se guardan solas, aunque la app esté cerrada. Volvé en un rato." (spec §6.11): es falso, porque no van a llegar nunca, y no dice qué hacer.
- **Por qué importa**: heurística 9 de Nielsen (decir qué pasa y cómo salir), y que la primera pantalla de la app no mienta.
- **La propuesta**: en el panel, **"Todavía no conectaste tu sensor."** y debajo un botón secundario **"Conectarlo en Configuración"** que abre `/settings`. La franja, como sin lecturas (UX-81).
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: nada. **Cambia**: spec §6.11 ("Sin la glucosa configurada, el gráfico muestra su estado sin lecturas").

### Flujos

| Tarea | Hoy | Con UX-79 a UX-82 |
|---|---|---|
| Abrir la app y saber cómo estoy | 0 toques; el número a 36 px y el nivel hay que buscarlo en el gráfico | 0 toques; el número a 72 px y el nivel en el color de la franja |
| Guardar una comida y cerrar el aviso | La ✕ arriba a la derecha, fuera de la zona del pulgar; al cerrarla, el gráfico salta | La ✕ abajo a la derecha, en la zona del pulgar; nada salta |
| Cambiar el período | 1 toque, igual | 1 toque, igual |

### Lo que consideré y no recomiendo

- **`black-translucent`**: letras blancas en todas las pantallas; obligaría a que todas tengan un fondo oscuro arriba.
- **Una palabra visible del nivel** ("Alta", "Baja") al lado del número: el número ya lo dice, y la palabra suena a indicación; queda para VoiceOver.
- **El número pegado a la curva** (una burbuja que sigue al punto de ahora): cambia de lugar con cada lectura y se pisa con los picos; un dato que se mira de reojo tiene que estar siempre en el mismo lugar.
- **El color en el renglón de la glucosa de Comida**: ver UX-80.
- **Widgets o actividades en vivo en la pantalla de bloqueo**: una web instalada en iOS no puede tenerlos.

### A probar en el iPhone

1. **El color detrás de la barra de estado** con el difuminado de iOS 26: que se vea como un color parejo hasta arriba. Si iOS pinta su propia franja encima, agregar el mismo color de fondo al `html` mientras se ve Hoy.
2. **La barra de estado en modo oscuro** con `default`: que las letras sean blancas. Si salen negras, sobre los fondos oscuros no se leen: ahí la recomendación cambia a dejar la franja `sunken` hasta la zona segura en modo oscuro y el color solo desde el texto para abajo.
3. **Al sol**: que el miel (`level-out`) y el naranja (`level-very-high`) se distingan. Si no, oscurecer el naranja a `#f4b483` (`ink` 9,4:1; ahí "mg/dL" y la hora pasan a `ink`, porque `ink-soft` queda en 4,0:1).
4. **El aviso flotante** con el indicador de inicio y la barra de pestañas: que no se confunda con la barra ni tape la última hora del gráfico más de lo necesario.
5. **Con letra agrandada**: que "hace 1 min" baje debajo del número y el número no cambie.
6. **VoiceOver**: que lea el nivel ("arriba de 170") y "No cambia la dosis".

### Fuentes

- Libre 3, el fondo de arriba según la glucosa: https://www.freestyle.abbott/en-us/libre-living/understanding-glucose-levels.html y https://www.freestyle.abbott/uk-en/products/connected-care/freestyle-libre-3-app.html
- Dexcom G7, los colores del círculo y la flecha: https://www.dexcom.com/en-ie/g7-support
- Gluroo, valores y flechas por color: https://gluroo.com/blog/releases/gluroo-april-2025-new-release-bye-bye-status-tabs-menu-changes-insights-and-trends-cgm-arrow-colors-and-more/
- Sugarmate: https://apps.apple.com/us/app/sugarmate/id1111093108
- `apple-mobile-web-app-status-bar-style` y `theme-color` en iOS: https://firt.dev/notes/pwa-ios/ y https://developer.apple.com/forums/thread/801239
- WCAG 2.2 (1.4.1, 1.4.3, 1.4.11 y la definición de texto grande): https://www.w3.org/TR/WCAG22/
- Heurísticas de Nielsen: https://www.nngroup.com/articles/ten-usability-heuristics/
- Ley de Jakob: https://lawsofux.com/jakobs-law/

### Lo que eligió el usuario (rediseño del encabezado)

El usuario eligió el **concepto A, la franja de color** (2026-11-29), con las propuestas que lo forman: UX-79 a UX-84. Se implementan en una tanda nueva, en su propia sesión. Sobre la presentación, pidió que las próximas hablen como a un gerente o CEO (lo que gana el usuario y el producto), sin px, colores en hex ni tokens en lo que él lee; eso quedó en la definición del `ux-designer`.

### Verificación de UX-79 a UX-84

2026-11-29, sin commitear en `mejora-repensar-app`. Antes: `scripts/ux-screens/out/hoy-rediseno-antes/`. Después: `scripts/ux-screens/out/franja-despues/` (43, 44, 45, 46, 54 y 56) y `scripts/ux-screens/out/franja-despues-oscuro/` (43 y 56). WebKit, 393 × 659, sin zona segura. Comparado con `docs/ux/bocetos/hoy-a-franja.html`.

| Propuesta | Resultado | Dónde se ve |
|---|---|---|
| UX-79, la franja de color | **Cumplida** | `43-glucosa.png`, `44-glucosa-dia.png`, `46-glucosa-toque.png` y la oscura `43`. El número es el protagonista (el doble que antes), la flecha va pegada arriba y "mg/dL" abajo, el ⓘ y el engranaje arriba a la derecha y "hace 3 min" abajo, con el dibujo del engranaje y el final de la hora sobre el mismo margen. El selector sin bandeja, adentro del color, con la opción elegida en blanco y su borde. Esquinas redondeadas abajo y el gráfico 12 px debajo, como el boceto. Falta verlo abierto desde Comida (no hay estado en el script). |
| UX-80, los colores del nivel | **Parcial (por falta de capturas)** | Los tokens y la función están como en la propuesta, con los tests de los bordes, y CLAUDE.md y #142 lo registran. Solo se ve el verde agua (135), en claro y en oscuro; la baja, el miel y el naranja no se pueden ver porque las lecturas inventadas quedan siempre en la franja. |
| UX-81, los estados | **Parcial (por falta de capturas)** | Sin lecturas/sin sensor: `45-glucosa-sin-lecturas.png`, franja neutra baja con "Glucosa", el ⓘ y el engranaje, sin selector. La lectura vieja, el sensor que no responde y la carga están en el código como se propuso, pero no tienen captura. |
| UX-82, el aviso que flota | **Cumplida** | `56-hoy-guardada-glucosa.png` (claro y oscuro): flota 12 px sobre la barra de pestañas, con sombra y borde, y el gráfico no se mueve (el encabezado y el gráfico son iguales a `43`). Entra con la animación de la app (decidido). |
| UX-83, la barra de estado | **Cumplida** | `index.html` sin cambios, como se propuso; el color va detrás porque la franja sube hasta el borde. Se confirma solo en el iPhone. |
| UX-84, sin sensor | **Cumplida** (sin el botón, decidido) | `45-glucosa-sin-lecturas.png`: "Todavía no conectaste tu sensor." en el panel; ya no dice que las lecturas van a llegar. |

**Comida no tiene nada del color del nivel**: `54-comida-glucosa-items.png` muestra el renglón de la glucosa igual que antes, en papel, y el color del nivel se usa solo en el encabezado de Hoy.

**Pasada de detalle**:

- **El aviso tapa la parte de abajo del gráfico, que es donde están las bajas.** Con el aviso abierto quedan tapadas la línea de 80, la baja de 71 y las horas (`56-hoy-guardada-glucosa.png`); en este alto tapa unos 100 px de los ~360 del gráfico. La propuesta decía "tapa las horas", y en la práctica tapa bastante más, y el aviso no se va solo. No hay riesgo para la dosis (el valor actual sigue arriba, con su color), pero es lo que más se mira después de comer. Recomiendo achicarlo a dos renglones: "Listo, guardada." con la ✕, y debajo "Te aplicaste **8,55 unidades** · 128,3 g de HC". Así tapa unos 30 px menos. Si no entra en un renglón con letra agrandada, que pase a dos. Es pulido, no bloquea la tanda.
- Por el borde derecho del aviso asoma un pedacito de la marca de comida y de la hora "18:23" (x ≈ 375, a la altura de las horas, en claro y en oscuro). Es menor y se arregla solo si el aviso se achica o si el gráfico deja de dibujar hasta el último píxel.
- **Borde de la opción elegida sobre la baja**: el borde berenjena sobre el rojo da ~1,9:1 (la propuesta decía 3:1 o más sobre todos los fondos, y no se cumple en la baja). No es un problema, porque la opción elegida también se distingue por el relleno blanco (5,5:1 contra el rojo), pero conviene confirmarlo cuando exista la captura de la baja.
- En oscuro, la sombra del aviso no se ve y lo separa solo el borde verde al 25 %, que apenas se distingue del fondo del gráfico. Se lee igual porque el relleno del aviso es distinto del panel; a revisar en el iPhone.
- Hay ~14 px de papel entre la franja y el panel del gráfico, más la línea del panel: tres separaciones seguidas. Es lo que pedía el boceto y se ve bien; lo dejo.
- Con la letra agrandada, la hora de abajo a la derecha puede pisar unos píxeles el ⓘ y el engranaje, que van fijos arriba (44 + el alto de la hora agrandada es más que los 72 del renglón). A probar en el iPhone; si pasa, la hora tiene que bajar a su propio renglón antes.
- Las descripciones del script de capturas quedaron viejas: `43-glucosa` dice "la franja verde de 70 a 180" (es de 80 a 170) y `56-hoy-guardada-glucosa` dice "el aviso debajo del título, arriba del valor y del gráfico".

**Estados que faltan en el script** (sin ellos, UX-80 y UX-81 no se pueden verificar con capturas): una lectura actual de **62 bajando** (la franja roja con letras blancas y el selector encima), de **212 subiendo** (el miel), de **280** (el naranja) y una de **74** (el miel por debajo); una **lectura de hace 22 min** (franja neutra, sin flecha, "Hace 22 min · puede no ser la actual"); el **sensor que no responde con una lectura reciente** ("No se pudo actualizar." debajo); la **carga**; y **`/glucose` abierto desde Comida** ("‹ Comida" arriba). Las de la baja y la vieja van también en oscuro.

**A probar en el iPhone**: el color detrás de la barra de estado, en claro y en oscuro (que en oscuro las letras sean blancas); la baja al sol y en oscuro; el miel contra el naranja al sol; el aviso flotante con el indicador de inicio; la hora con letra agrandada; y VoiceOver leyendo el renglón entero ("…arriba de 170. No cambia la dosis.").
