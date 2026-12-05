# Revisión 5 de UX: la identidad (que se vea confiable)

El pedido, textual: "Hoy la app se ve caricatunesca. Quiero que se vea robusta, confiable. No vieja, sino segura y confiable. Un poco amigable también. Analizá la UX y UI de la app y decime si hay algo que cambiar o no."

Respuesta corta: **sí hay que cambiar, pero la piel, no el esqueleto.** El orden de las pantallas, los textos y la forma de usar la app están bien. Lo que la hace ver de juguete es una combinación de cuatro cosas (la letra redondeada en negrita, el lila, los contornos gruesos y las burbujas), y casi todo se cambia desde la paleta y las piezas compartidas, sin rehacer pantallas.

Capturas: `scripts/ux-screens/out/rev5-claro/` y `scripts/ux-screens/out/rev5-oscuro/` (WebKit, iPhone 15). **Ojo**: las capturas se sacan en Windows, donde no existe la letra redondeada del iPhone; en el teléfono la app se ve *más* redondeada que en las capturas. Por eso el diagnóstico de la letra sale del código y de cómo se ve esa letra en el iPhone, no de las capturas.

Bocetos, en `docs/ux/bocetos/` (abrilos en el navegador; en un Mac o en el iPhone se ve la letra real, en Windows se ve otra parecida):

| Boceto | Qué muestra |
|---|---|
| [identidad-actual.html](bocetos/identidad-actual.html) | Cómo se ve hoy, redibujado igual que los conceptos, para comparar |
| [identidad-a.html](bocetos/identidad-a.html) | A · Serena (la segura) |
| [identidad-b.html](bocetos/identidad-b.html) | B · Instrumento (la audaz, **recomendada**) |
| [identidad-c.html](bocetos/identidad-c.html) | C · Cuaderno (la que rompe) |

Cada boceto muestra Hoy, la hoja Anotar y las piezas sueltas (ícono, botones, atajos, campo, aviso y el visor de la dosis). Usan `identidad-base.css` e `identidad-base.js`. No pude abrirlos en un navegador desde acá: si algo se ve corrido, es del boceto, no de la idea.

## 1. Resumen

1. **UX-126 · La letra común del iPhone en títulos y números**: sin la variante redondeada, que es la principal causa del aire de juguete. Los números se ven más precisos y la coma de la dosis se distingue mejor.
2. **UX-128 · Tinta en lugar de lila (concepto B)**: los botones y lo que se toca pasan a un casi negro con un dejo de berenjena; el color queda solo para lo que significa algo (la glucosa y los avisos). Es el lenguaje de las apps de bancos y pagos serias.
3. **UX-127 · Bordes finos y esquinas más contenidas**: los campos y botones dejan de parecer calcomanías.
4. **UX-129 · "Anotar", el botón firme de Hoy**: lleno y oscuro, en lugar de una pastilla lila. Se encuentra al instante y transmite "acá se hace lo importante".
5. **UX-132 y UX-134 · La hoja Anotar y el gráfico, más sobrios**: títulos de sección chicos, los alimentos en una lista agrupada como Configuración del iPhone, la curva más fina y las marcas sin burbujas.
6. **UX-135 · Un ícono nuevo**: la gota con una raya de nivel, como una probeta: medir, no adivinar.
7. **UX-128 (oscuro) · Un modo oscuro sin rosa**: hoy el lila claro de la curva, los bordes y los botones es lo más "caramelo" de toda la app.

Lo que **no** hay que tocar: los textos (voseo claro, sin exclamaciones ni emojis), el orden de cada pantalla, los avisos con ícono y texto, el visor oscuro de la dosis con sus números crema y los colores de la glucosa en su lugar.

## 2. Identidad y sistema visual

### 2.1 Diagnóstico: qué la hace ver caricaturesca

Ordenado de lo que más pesa a lo que menos.

1. **La letra redondeada en negrita, en todos los títulos y números.** Los títulos de pantalla ("Hoy", "Anotar", "Mis alimentos", "Configuración"), los de tarjeta, el número grande de la glucosa, la dosis, los atajos de cantidad y los números de los campos usan la variante redondeada de la letra del iPhone, y casi siempre en negrita (19 lugares). Esa letra es la de Fitness y la de los juegos: en un título grande y grueso, el extremo redondo de cada trazo se lee como "amigable para chicos". Apple la ofrece para "coordinar el texto con elementos suaves o redondeados" o dar "otra voz" ([HIG, Typography](https://developer.apple.com/design/human-interface-guidelines/typography)), no como letra de una app que tiene que inspirar confianza. Es la causa número uno, y la que menos se ve en las capturas (en Windows no existe).
2. **El lila por todos lados.** El botón Anotar es una pastilla lila (`10-hoy-comida-guardada.png`, `43-glucosa.png`); la pestaña elegida tiene otra pastilla lila; "A mano" en Alimentos es lila (`14-alimentos.png`); las marcas del gráfico son burbujas lila con un número; Rápida y Lenta tienen círculos lila con una jeringa (`11-anotar.png`). Una berenjena saturada más su versión lavanda en cinco lugares por pantalla arma una paleta de golosina. En modo oscuro es peor: la curva, los bordes del selector, el borde del visor de la dosis y los botones son rosa lila claro (`rev5-oscuro/43-glucosa.png`, `rev5-oscuro/27-comida-detalle.png`).
3. **Contornos gruesos.** Cada campo y cada botón secundario tiene un borde gris oscuro o berenjena de un grosor y medio, con esquinas bien redondas, más una sombra. Junto con el fondo crema, parece una calcomanía recortada (`05-inicio-items.png`, `14-alimentos.png`, `27-comida-detalle-full.png`: "Corregir"). El "24 h" elegido es una pastilla blanca con contorno berenjena sobre el verde agua: el detalle más "sticker" de Hoy (`43-glucosa.png`).
4. **Burbujas.** Círculos con números en el gráfico, círculos con jeringas en la hoja, la pastilla de la barra, la cruz de cerrar en un círculo. Cada una sola está bien; juntas, todo es redondo y nada se siente firme.
5. **La curva gruesa.** El trazo de la glucosa es grueso y, con los datos que suben y bajan, parece dibujado con fibrón (`43-glucosa.png`). Las apps de datos serias (Acciones de Apple, las de inversión) usan un trazo fino y dejan que el número grande mande.
6. **El ícono.** Una gota crema, ancha y redonda, sobre berenjena. A la distancia de la pantalla de inicio se lee como el emoji de una gota; no dice "precisión".
7. **El fondo crema.** Elegido en la revisión 1 para que la app fuera "casera". Sumado a lo anterior, empuja hacia lo tierno. Solo, no sería un problema.

**Lo que ya está bien y no hay que tocar:**

- **El tono de los textos.** "Qué comiste", "Insulina que te pusiste", "No sé cuántos hidratos tiene", "Pesás, cargás y listo." Son claros, en voseo, sin exclamaciones ni emojis: son lo amigable de la app, y es justo lo que el usuario quiere conservar.
- **La estructura.** Un protagonista por pantalla (el número de la glucosa en Hoy, la lista en Alimentos), el espaciado parejo, los avisos con ícono y texto, los errores al lado del campo.
- **El visor oscuro de la dosis** (`27-comida-detalle.png`): oscuro, con números crema, firme. Es lo más "instrumento" que tiene la app hoy, y el concepto recomendado extiende ese lenguaje al resto.
- **Los números con cifras del mismo ancho**, que no bailan.
- **Los íconos de línea** (el set que ya usa la app): están bien; solo conviene afinarles un poco el trazo.
- **Los colores de la glucosa** arriba en Hoy: se quedan como están, en su lugar.

Conclusión: **no es un rediseño**. Es cambiar la letra, la paleta y el grosor de las formas; la estructura y los textos quedan.

### 2.2 Tres direcciones

Las tres conservan todo lo que no se negocia: la dosis en números grandes con su unidad escrita, los colores de la glucosa solo arriba en Hoy y en los gráficos, nunca cerca de la dosis, rojo, ámbar y verde solo para error, advertencia y guardado, y los toques cómodos para el dedo.

#### A · Serena (la segura) — [boceto](bocetos/identidad-a.html)

La misma app sin lo que la hace infantil. Letra común del iPhone, la berenjena un poco más profunda y menos saturada, fondos neutros en lugar de lila, bordes finos y esquinas apenas más chicas. "Anotar" pasa a ser un botón lleno.

- **De dónde sale**: las apps propias de Apple (Recordatorios, Configuración), que usan la letra del sistema, un solo color de acción y bordes finos.
- **Gana**: la sigue reconociendo cualquiera que la usa hoy; riesgo casi nulo; se hace casi toda desde los colores y las piezas compartidas.
- **Arriesga**: queda "más prolija", pero la berenjena sigue siendo el color de cada botón y cada link. Puede que al usuario le siga pareciendo blanda.

#### B · Instrumento (la audaz, recomendada) — [boceto](bocetos/identidad-b.html)

La app como un instrumento de precisión. Casi todo en tinta oscura (un casi negro con un dejo de berenjena) sobre un blanco cálido; los botones principales, oscuros y firmes. El color queda reservado a lo que significa algo: la glucosa arriba (su fondo según el nivel) y su curva (que sigue en berenjena, el último rastro del color de la app), y los avisos. Números grandes de trazo limpio y peso medio, como Acciones o Clima de Apple. La comida en una lista agrupada, como Configuración del iPhone, con títulos de sección chicos y sin íconos de colores. Lo amigable queda en los textos, en el blanco cálido y en la crema de los números de la dosis.

- **De dónde sale**: las apps de bancos y pagos que generan confianza sin parecer viejas. Wise dejó el azul porque se había vuelto la convención de la industria y armó su identidad con un verde oscuro casi negro y mucho blanco ([Tearsheet](https://tearsheet.co/marketing/from-safe-blue-to-citrus-green-how-wise-rebranded-to-an-identity-that-is-exciting-and-good-for-its-bottom-line/), [Wise](https://wise.com/ie/blog/a-brand-for-everywhere-wise-unveils-bold-new-look)); las guías de diseño de finanzas coinciden en que la confianza sale de la jerarquía clara, el color contenido y la coherencia ([Eleken](https://www.eleken.co/blog-posts/trusted-fintech-ui-examples), [Telerik](https://www.telerik.com/blogs/font-strategies-fintech-websites-apps)). De Acciones de Apple: el número enorme y fino arriba, y un gráfico de trazo fino. De Apple Wallet: el botón oscuro como acción principal. De la propia app: el visor de la dosis, que ya era así.
- **En qué se apoya**: el efecto estético-usabilidad (la gente percibe como más confiable y fácil lo que se ve cuidado, [Laws of UX](https://lawsofux.com/aesthetic-usability-effect/)); Refactoring UI (el color es más fuerte cuanto menos se usa; la jerarquía sale del peso y del tamaño, no de pintar todo).
- **Gana**: es la que más responde al pedido ("robusta, confiable, no vieja"). La glucosa, que es el único color fuerte, se vuelve todavía más protagonista: un encabezado verde agua o rojo en una app casi monocromática se ve de un vistazo. Se hace casi entera desde la paleta (cambiar los valores de los colores ya existentes), sin tocar cada pantalla.
- **Arriesga**: perder el color propio (la berenjena queda en el ícono, la curva y el dejo de la tinta). Mitigación: el ícono y la curva la mantienen, y el visor de la dosis sigue con su crema. Un link ya no se distingue solo por el color: los botones de texto conservan el subrayado (UX-136).

#### C · Cuaderno (la que rompe) — [boceto](bocetos/identidad-c.html)

Un cuaderno de cocina bien hecho, como un libro de recetas cuidado. Títulos con la letra con serifa del iPhone (New York, sin descargar nada), sin tarjetas ni cajas alrededor de cada cosa: renglones y líneas finas sobre papel. Los números siguen en la letra común. El ícono, en negativo: gota berenjena sobre papel.

- **De dónde sale**: Apple Libros y Noticias, las revistas de cocina, el papel de las apps de notas cuidadas.
- **Gana**: la más cálida y la más distinta de cualquier app de salud; muy "propia".
- **Arriesga**: la serifa puede leerse como "vieja", justo lo que el usuario no quiere. Sin tarjetas, en pantallas largas cuesta más ver dónde termina cada cosa. Y en Windows y Android se vería con otra letra (no es problema hoy: la app es de iPhone).

#### Recomendación: B, Instrumento

Es la única que cambia la sensación de raíz sin tocar la estructura. A arregla los síntomas pero deja el lila como identidad; C cambia la personalidad hacia algo cálido, no hacia algo confiable. B suma una ventaja de seguridad: con todo lo demás en tinta, la glucosa y los avisos son lo único de color, y por eso se ven antes. Si después de probarla el usuario la siente fría, el paso intermedio es B con la berenjena profunda de A como color de los botones (un solo valor de diferencia en la paleta).

### 2.3 Personalidad: precisa, serena, cercana

- **Precisa**: los números mandan, con trazo limpio y su unidad escrita; nada redondeado de más.
- **Serena**: poco color, y el que hay significa algo. Nada grita salvo una baja.
- **Cercana**: el voseo de siempre, el blanco cálido en lugar del blanco frío de hospital, la crema de la dosis.

Cambia la personalidad de la revisión 1 (*casera, precisa, al grano*): lo "casero" sale, lo "al grano" sigue.

### 2.4 Paleta (concepto B)

Los nombres de los colores no cambian: cambian sus valores en `src/index.css`. La familia de la glucosa (`glucose-*`) y los avisos (`danger`, `warning`, `success`) quedan igual en modo claro. Contrastes calculados con la fórmula de WCAG 2.2 (texto, 4,5:1 como mínimo; bordes y estados de los controles, 3:1; [WCAG 2.2](https://www.w3.org/TR/WCAG22/), 1.4.3 y 1.4.11). Conviene volver a medirlos al implementar.

**Modo claro**

| Token | Hoy | Propuesta | Contraste |
|---|---|---|---|
| `paper` | `#faf6ef` | `#f4f3f1` | — |
| `surface` | `#ffffff` | `#ffffff` | — |
| `sunken` | `#f1ebe0` | `#e9e8e5` | — |
| `ink` | `#221b1f` | `#18151a` | 16,8:1 sobre `paper` |
| `ink-soft` | `#5f555a` | `#57535a` | 6,8:1 sobre `paper`; 7,5:1 sobre `surface` |
| `line` | `#e4dccf` | `#e3e1dd` | decorativa |
| `line-strong` | `#857a80` | `#86818a` | 3,8:1 sobre `surface`; 3,4:1 sobre `paper` |
| `line-raised` | `#e4dccf` | `#e3e1dd` | decorativa |
| `scrim` | `rgb(20 12 18 / .38)` | `rgb(16 13 18 / .4)` | — |
| `accent` | `#5b2a6e` | `#221c26` (tinta) | 15,0:1 sobre `paper`; blanco encima, 16,6:1 |
| `accent-soft` | `#efe4f2` | `#ebe9ec` | `accent` encima, 13,9:1 |
| `on-accent` | `#ffffff` | `#ffffff` | — |
| `display` | `#2b1b33` | `#1c1720` | — |
| `on-display` | `#fff6e0` | `#fff8ec` | 16,7:1 sobre `display` |
| `on-display-soft` | `#cdbfd3` | `#c7c0ca` | 9,9:1 sobre `display` |
| `glucose-line` | `#5b2a6e` | `#5b2a6e` (sin cambio: la berenjena vive en la curva) | 9,5:1 sobre `surface` |

**Modo oscuro**

| Token | Hoy | Propuesta | Contraste |
|---|---|---|---|
| `paper` | `#171216` | `#121013` | — |
| `surface` | `#221b21` | `#1c191e` | — |
| `sunken` | `#120e11` | `#0d0b0e` | — |
| `ink` | `#f4ede4` | `#f2eff3` | 16,3:1 sobre `paper` |
| `ink-soft` | `#b9adb3` | `#b3adb6` | 8,6:1 sobre `paper` |
| `line` | `#3a3037` | `#34303a` | decorativa |
| `line-strong` | `#8c8087` | `#8a8590` | 4,9:1 sobre `surface` |
| `line-raised` | `#6b6066` | `#67626c` | 3:1 sobre `surface` |
| `accent` | `#d9a8e8` (lila) | `#efebf1` (casi blanco) | 16:1 sobre `paper`; `on-accent` encima, 15:1 |
| `accent-soft` | `#3a2542` | `#2e2a32` | — |
| `on-accent` | `#221b1f` | `#18151a` | — |
| `display` | `#2f2038` | `#241f28` | `on-display` encima, 14,5:1 |
| `glucose-line` | `#d9a8e8` | `#c6a3d3` (menos rosa) | 7,7:1 sobre `surface` |

### 2.5 Tipografía

- **Una sola familia**: la letra del iPhone (San Francisco), sin la variante redondeada. 0 KB. Safari elige sola la versión para tamaños grandes, que se ve más ajustada.
- La escala de tamaños de la revisión 3 (§2.4) no cambia. Cambian los pesos: títulos de pantalla en negrita con el espaciado apenas cerrado; títulos de tarjeta en seminegrita; **los números grandes (glucosa y dosis) en seminegrita**, no negrita: a ese tamaño se leen igual y se ven más finos y precisos, como en Acciones o Clima. Nada más fino que "medio" (Apple pide evitar los pesos finos, [HIG, Typography](https://developer.apple.com/design/human-interface-guidelines/typography)).
- Títulos de sección dentro de la hoja ("Qué comiste", "Insulina que te pusiste"): chicos, en mayúsculas y gris, como los encabezados de Configuración del iPhone.

### 2.6 Espaciado, bordes y formas

- Espaciado: el de siempre (escala de 4 y 8).
- Esquinas: campos y botones, 10; tarjetas, 12; visor y hoja, 14. Chips: 10 (dejan de ser píldoras).
- Bordes: **un solo grosor fino** para campos, botones secundarios y chips. El estado elegido de un control se marca con relleno de tinta, no con contorno.
- Sombras: solo para lo que flota (la hoja, el globo del ⓘ, el aviso de deshacer). Las tarjetas y los campos, sin sombra: el borde fino ya los separa.

### 2.7 Íconos

El mismo set, con el trazo un poco más fino (1,75 en lugar de 2). Sin íconos de color en los títulos de sección. Las marcas del gráfico y las de Rápida y Lenta, en cuadraditos de esquinas suaves con borde fino (lleno para la lenta), no en burbujas.

### 2.8 Movimiento

Sin cambios: las reglas de la revisión 1 (§2.8) ya son sobrias. Los dígitos de la dosis nunca se animan.

### 2.9 Componentes base (concepto B)

| Componente | Cómo se ve |
|---|---|
| Botón principal | Lleno de tinta, letra blanca seminegrita, esquinas de 10. En oscuro, casi blanco con letra tinta. |
| Botón secundario | Borde fino gris, letra tinta. |
| Botón suave ("agregar") | Fondo gris muy claro, letra tinta. |
| Botón de texto | Letra tinta con subrayado fino y separado. |
| Destructivo | Igual, en rojo; dentro de la confirmación, lleno de rojo. |
| Campo | Blanco, borde fino gris, sin sombra; al escribir, borde y contorno de tinta. Con error, borde rojo doble. |
| Atajo (chip) | Esquinas de 10, borde fino; elegido, lleno de tinta. |
| Dos opciones | La pastilla hundida de hoy; la elegida, blanca con borde fino y letra seminegrita. |
| Tarjeta / lista agrupada | Blanca, borde fino, esquinas de 12, sin sombra. |
| Barra de abajo | Blanca; la pestaña elegida en tinta y seminegrita, sin pastilla. |
| Avisos | Igual que hoy (ícono y texto, sus colores). |
| Visor de la dosis | Casi negro, números crema; en oscuro, sin borde lila. |

## 3. Propuestas

Agrupadas en cuatro tandas chicas. La tanda 1 sola ya cambia la sensación de toda la app; las demás la terminan.

### Tanda 1 · La piel (letra, formas y color)

#### UX-126 — La letra común del iPhone en títulos y números

- **Pantallas**: todas. En el teléfono se nota más que en las capturas (en Windows no hay letra redondeada).
- **Qué se observa**: títulos, números grandes, atajos y números de los campos en la variante redondeada y negrita.
- **Por qué importa**: es lo que más contribuye al aire de juguete (§2.1, punto 1). Además, en la letra común la coma tiene una cola más marcada, y la coma de la dosis ("8,55") se distingue un poco mejor (ver ISMP, [lista de formas de escribir dosis que llevan a errores](https://www.ismp.org/recommendations/error-prone-abbreviations-list), sobre los decimales).
- **Propuesta**: títulos en la letra común, negrita y espaciado apenas cerrado; números grandes en seminegrita; el número de la insulina en la hoja, en el tamaño de la escala (hoy usa uno suelto) y en seminegrita.
- **Prioridad**: Identidad. **Esfuerzo**: S. **Depende de**: nada. **Cambia**: la revisión 1, §2.4 (la variante redondeada para títulos y números).

##### Para implementar

- `src/index.css`: `--font-display: system-ui, -apple-system, sans-serif;` (se deja el nombre del token para no tocar los 19 usos).
- `src/components/styles.ts`: `pageTitle` → `font-display text-title font-bold tracking-tight`; `cardTitle` sin cambio; `chip`: `font-semibold` → `font-medium`.
- `GlucoseNow.tsx`: el número → `font-semibold tracking-[-0.03em]` (en lugar de `font-bold tracking-tight`).
- `MealDetail.tsx` y donde esté la dosis en `text-5xl`: `font-bold` → `font-semibold`.
- `InsulinRows.tsx`: `font-display text-[26px]! font-extrabold` → `font-display text-2xl! font-semibold` (24, de la escala).

#### UX-127 — Bordes finos, esquinas contenidas y sin sombras de más

- **Pantallas**: todas con campos y botones; por ejemplo, `05-inicio-items.png`, `14-alimentos.png`, `32-configuracion-full.png`, `27-comida-detalle-full.png`.
- **Qué se observa**: bordes gruesos y redondos en cada campo y botón secundario, más una sombra; las tarjetas tienen borde y sombra a la vez.
- **Por qué importa**: el contorno grueso es el efecto calcomanía (§2.1, punto 3). Refactoring UI: menos bordes y menos sombras; la sombra se guarda para lo que está encima.
- **Propuesta**: un borde fino para todo; esquinas de 10, 12 y 14; sin sombra en campos y tarjetas; chips con esquinas de 10 en lugar de píldoras.
- **Prioridad**: Identidad. **Esfuerzo**: S. **Depende de**: nada. **Cambia**: la revisión 1, §2.5 y §2.7.

##### Para implementar

- `src/index.css`: `--radius-control: 10px; --radius-card: 12px; --radius-display: 14px;`.
- `styles.ts`: en `button.secondary`, `field` y `chip`, `border-[1.5px]` → `border`; `field` sin `shadow-level-1`; `card` sin `shadow-level-1`; `chip`: `rounded-full` → `rounded-control`; `button.secondary`: `border-accent text-accent` → `border-line-strong text-ink`. `markCircle` y `basalCircle`: `rounded-full border-[1.5px]` → `rounded-md border`.
- `segmented.pressed` y `segmented.checked`: el elegido, `aria-pressed:border-line-strong` en lugar de `border-accent` (borde de 3,8:1 sobre blanco, alcanza los 3:1 de un estado).
- Hoja (`MealSheet.tsx`): `rounded-t-[20px]` → `rounded-t-[14px]`.
- Contraste a cuidar: el borde de un campo es lo que lo hace reconocible (1.4.11): `line-strong` nuevo da 3,8:1 sobre `surface`. Con un borde más fino conviene mirarlo al sol (sección 5).

#### UX-128 — Tinta en lugar de lila (claro y oscuro)

- **Pantallas**: todas. Más visible en `43-glucosa.png` (Anotar y la barra), `14-alimentos.png` ("A mano"), `rev5-oscuro/43-glucosa.png` y `rev5-oscuro/27-comida-detalle.png`.
- **Qué se observa**: berenjena saturada y lavanda en cinco lugares por pantalla; en oscuro, rosa lila claro en la curva, los bordes y los botones.
- **Por qué importa**: §2.1, puntos 2 y 7. El color usado en todas partes no significa nada; usado poco, señala.
- **Propuesta**: la paleta de §2.4, claro y oscuro. La berenjena se queda en la curva de la glucosa y en el ícono.
- **Prioridad**: Identidad. **Esfuerzo**: S (solo valores de colores). **Depende de**: nada. **Cambia**: la paleta de la revisión 1, §2.3 (UX-18 y UX-21), y la alternativa "petróleo" que proponía esa revisión queda descartada. No cambia la regla de los colores de la glucosa ni la de rojo, ámbar y verde.

##### Para implementar

- `src/index.css`: los valores de las tablas de §2.4 en `@theme` y en el bloque oscuro. `glucose-line` claro sin cambio; `glucose-line` oscuro → `#c6a3d3`.
- `--shadow-level-1` y `--shadow-level-2`: el color de la sombra pasa a `rgb(24 21 26 / …)` con los mismos porcentajes.
- `index.html` y `manifest`: `theme-color` y `background_color`, si usan la crema o la berenjena, a `#f4f3f1` (y `#121013` en oscuro, si hay `media`).
- Revisar que nada quede ilegible con `accent` casi negro: el indicador de foco (`outline` de `accent`) sigue con 15:1. Los links que hoy se distinguen solo por el color pasan a depender del subrayado (UX-136).

### Tanda 2 · Hoy y la barra

#### UX-129 — "Anotar", el botón firme de Hoy

- **Pantallas**: `43-glucosa.png`, `10-hoy-comida-guardada.png`.
- **Qué se observa**: la acción principal de la app es una pastilla lavanda, el botón suave que en el resto de la app se usa para "agregar".
- **Por qué importa**: es la única acción de la pantalla; un botón lleno se encuentra sin buscarlo (un solo botón principal por pantalla, revisión 1, §2.10). Oscuro y lleno transmite "acá se hace lo importante".
- **Propuesta**: botón principal (lleno de tinta, letra blanca). El lápiz y su punto de "sin guardar" se mantienen (UX-110, decisiones #159); el punto pasa a blanco con borde tinta.
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: UX-128. **Cambia**: nada registrado.

##### Para implementar

- `GlucoseChartPage.tsx`: `button.soft` → `button.primary`; el punto: `border-accent-soft bg-accent` → `border-accent bg-on-accent`.

#### UX-130 — La barra de abajo sin pastilla

- **Pantallas**: todas con la barra.
- **Qué se observa**: la pestaña elegida tiene una pastilla lila detrás del ícono.
- **Por qué importa**: es otra burbuja de color. Las barras del iPhone marcan la elegida con el color y el peso, sin fondo.
- **Propuesta**: la elegida en tinta y seminegrita (ícono y texto); las otras, en gris.
- **Prioridad**: Pulido. **Esfuerzo**: S. **Depende de**: UX-128.

##### Para implementar

- `AppLayout.tsx`: sacar `bg-accent-soft` de la pastilla; elegida `text-ink font-semibold`, ícono `text-ink`; las otras `text-ink-soft`. Se puede dejar el `span` de 32 × 56 sin fondo, para no mover nada.

#### UX-131 — El período elegido, lleno

- **Pantallas**: `43-glucosa.png` a `46-glucosa-muy-alta.png`.
- **Qué se observa**: "24 h" elegido es una pastilla blanca con contorno berenjena sobre el verde agua: parece una calcomanía.
- **Propuesta**: el elegido, lleno de tinta con letra blanca (14,7:1 sobre el verde agua); sobre el rojo de una baja, lleno de blanco con letra tinta. Es como marcan el período Acciones de Apple y las apps de inversión.
- **Prioridad**: Identidad. **Esfuerzo**: S. **Depende de**: UX-128.

##### Para implementar

- `styles.ts`, nuevo `segmented.filled`: `aria-pressed:bg-ink aria-pressed:text-paper aria-pressed:font-semibold` (sin borde ni sombra); `LatestGlucose.tsx` lo usa en lugar de `segmented.pressed`, y en la baja `aria-pressed:bg-on-glucose-level-low aria-pressed:text-glucose-level-low`. En oscuro, `bg-ink` es casi blanco y `text-paper` casi negro: sigue funcionando sobre los fondos oscuros de nivel.

### Tanda 3 · La hoja Anotar y el gráfico

#### UX-132 — La hoja Anotar: secciones chicas y alimentos agrupados

- **Pantallas**: `05-inicio-items.png`, `11-anotar.png`, `13-hidratos-desconocidos.png`.
- **Qué se observa**: cada sección tiene un ícono berenjena y un título del tamaño del texto; los alimentos están sueltos sobre el fondo, y la insulina en una tarjeta: dos formas distintas para lo mismo.
- **Propuesta**: títulos de sección chicos, en mayúsculas y gris ("QUÉ COMISTE", "INSULINA QUE TE PUSISTE"), sin ícono; los alimentos, en una lista agrupada blanca igual a la de la insulina. "Agregar alimento" con borde de trazos, para que se lea como un lugar para sumar. Es el patrón de Configuración del iPhone.
- **Prioridad**: Identidad. **Esfuerzo**: M. **Depende de**: UX-127.

##### Para implementar

- `MealForm.tsx`: `groupTitle` → `text-xs font-semibold uppercase tracking-wide text-ink-soft` (además saca el `text-[17px]` suelto, que no crecía con el tamaño de texto del iPhone); quitar el ícono (`groupMark`) de los títulos.
- `MealItemList.tsx`: envolver la lista en `card` con `p-0 px-4` y separadores `border-line`.
- `AddFoodSection.tsx`: `border-dashed`.

#### UX-133 — Los campos de la insulina, como los demás

- **Pantallas**: `11-anotar.png`, `09-inicio-rapida.png`.
- **Qué se observa**: los campos de Rápida y Lenta tienen el fondo crema dentro de una tarjeta blanca (se ven "huecos") y el número en un tamaño y un peso que no usa nadie más.
- **Propuesta**: fondo blanco como cualquier campo, número en la escala (UX-126).
- **Prioridad**: Pulido. **Esfuerzo**: S. **Depende de**: UX-126.

##### Para implementar

- `InsulinRows.tsx`: quitar `bg-paper!` y `focus:bg-surface!` (si el motivo de UX-103 era distinguir el campo vacío dentro de la tarjeta, el borde de `line-strong` ya lo hace).

#### UX-134 — El gráfico: curva fina y marcas sin burbujas

- **Pantallas**: `43-glucosa.png`, `48-glucosa-dia.png`, `50-glucosa-toque.png`.
- **Qué se observa**: la curva es gruesa; las marcas de las comidas y la insulina son burbujas lila con un número.
- **Propuesta**: curva más fina; las marcas, cuadraditos blancos de esquinas suaves con borde fino tinta y el número en tinta (las de la lenta, llenos). Las líneas punteadas de cada marca, un poco más claras.
- **Prioridad**: Identidad. **Esfuerzo**: S. **Depende de**: UX-127 (`markCircle`).

##### Para implementar

- `GlucoseLine.tsx`: `strokeWidth={3}` → `2.25`. `ChartDots.tsx`: el punto de la última lectura con `strokeWidth={2}`.
- `LaneMark.tsx`: usa `markCircle`/`basalCircle` (cambian en UX-127); `bg-accent-soft` → `bg-surface`. `MealLines.tsx`: el color de las líneas, `line-strong` al 60 %.

### Tanda 4 · Ícono, botones de texto y detalles

#### UX-135 — Un ícono nuevo, y la entrada

- **Pantallas**: `public/icon.svg`, `01-login.png`.
- **Qué se observa**: una gota crema ancha y redonda sobre berenjena; a la distancia de la pantalla de inicio se lee como un emoji.
- **Propuesta**: fondo casi negro, una gota más fina y alta, cortada por una raya horizontal (una marca de nivel, como una probeta): medir, no adivinar. Un punto berenjena arriba a la derecha guarda el color de la app (si no convence, va sin punto). Boceto en [identidad-b.html](bocetos/identidad-b.html), "Piezas". En la entrada, el ícono sin sombra.
- **Prioridad**: Identidad. **Esfuerzo**: S. **Depende de**: nada.

##### Para implementar

- `public/icon.svg`: `rect` `#1C1720`; gota `M256 100C256 100 158 224 158 306a98 98 0 0 0 196 0C354 224 256 100 256 100Z` `#FFF8EC`; raya `rect x=150 y=300 w=212 h=16` `#1C1720`; punto `circle cx=388 cy=124 r=22` `#B98AD0`. Después, `node scripts/pwa/generate-icons.ts`.
- `LoginPage.tsx`: el `img` sin `shadow-level-1`.

#### UX-136 — Botones de texto más finos

- **Pantallas**: `17-alimento-tabla.png` ("Archivar alimento"), `27-comida-detalle-full.png` ("Borrar comida").
- **Qué se observa**: subrayado grueso y pegado al texto, en rojo: se ve como un link de una página web vieja.
- **Propuesta**: subrayado fino y separado del texto, en un tono más suave que la letra. Se mantiene el subrayado: con la tinta como color de acción, es lo que dice "esto se toca".
- **Prioridad**: Pulido. **Esfuerzo**: S. **Depende de**: UX-128.

##### Para implementar

- `styles.ts`: `button.text` → `underline decoration-1 underline-offset-4 decoration-line-strong`; `button.dangerText` → `underline decoration-1 underline-offset-4 decoration-danger/50`.

#### UX-137 — Detalles de la pasada

- **Pantallas**: varias.
- **Propuesta**:
  1. Visor de la dosis en oscuro sin el borde lila (`MealDetail.tsx`: `dark:border-accent` → `dark:border-line`).
  2. Cruces de cerrar sin círculo de fondo (`MealSheet.tsx`, `SavedMealNotice.tsx`): solo el ícono, con su área de toque.
  3. Íconos con trazo 1,75 en toda la app.
  4. Los fondos de la tarjeta "Guardado" y de los avisos no cambian.
- **Prioridad**: Pulido. **Esfuerzo**: S. **Depende de**: UX-128.

##### Para implementar

- Trazo global: en `src/index.css`, dentro de `@layer base`, `svg.lucide { stroke-width: 1.75; }` (las que fijan `strokeWidth` por prop, como la flecha de la glucosa, lo siguen pisando).

### Lo que vi de paso (no es de identidad)

- **Detalle de una comida** (`27-comida-detalle.png`): en el visor, "128,3 g de HC" es más grande que "8,55" unidades. Para un registro guardado está bien que mande el total, pero conviene revisarlo junto con lo que se aplicó en la próxima revisión del detalle.
- **Historial** (`25-historial.png`): la primera comida de hoy no muestra unidades a la derecha y las otras sí (no se anotó lo aplicado). Correcto, pero la columna queda despareja; está bien así mientras sea el dato real.

## 4. Flujos

La identidad no cambia ningún recorrido. Lo que cambia en cada tarea:

- **Cargar una comida con dos alimentos y guardarla**: "Anotar" se encuentra antes (lleno, UX-129); en la hoja, los dos alimentos quedan agrupados en una lista y los títulos de sección dejan de competir con los nombres (UX-132); "Guardar" es el único botón oscuro abajo.
- **Agregar un alimento con la foto**: igual; botones con bordes finos.
- **Ver qué comí ayer a la noche y cuánto me apliqué**: igual; el número de unidades del historial, en la letra común, se lee más firme.
- **Corregir una cantidad**: igual; el campo con error resalta más, porque el rojo es de los pocos colores en pantalla.
- **Cambiar el ratio**: igual; "Guardar" oscuro y campos finos.

## 5. A probar en el iPhone

1. **La letra**: comparar un título y la dosis en la letra común contra la redondeada de hoy. Si los números grandes en seminegrita se ven débiles, subirlos a negrita (no volver a la redondeada).
2. **Los bordes finos al sol**: que los campos vacíos se sigan viendo como campos. Si no, volver al borde de un grosor y medio solo en los campos (no en los botones).
3. **La tinta en modo oscuro**: que los botones casi blancos no encandilen de noche. Si encandilan, bajarlos a un gris claro (`#d9d5dc`).
4. **El ícono en la pantalla de inicio**, entre otras apps, y con el fondo de pantalla del usuario.
5. **El encabezado de la glucosa** en una app casi sin color: que el verde agua y el amarillo se sigan viendo como "información" y no como un adorno.
6. **La coma de la dosis**: leer "8,55" y "0,5" con el brazo estirado.

## 6. Fuentes consultadas

- Apple, [Human Interface Guidelines: Typography](https://developer.apple.com/design/human-interface-guidelines/typography) (variantes redondeadas; evitar pesos finos; 17 y 11 puntos).
- W3C, [WCAG 2.2](https://www.w3.org/TR/WCAG22/), 1.4.3 y 1.4.11.
- [Laws of UX: Aesthetic-Usability Effect](https://lawsofux.com/aesthetic-usability-effect/).
- Wise: [A brand for everywhere](https://wise.com/ie/blog/a-brand-for-everywhere-wise-unveils-bold-new-look); [Tearsheet, From safe blue to citrus green](https://tearsheet.co/marketing/from-safe-blue-to-citrus-green-how-wise-rebranded-to-an-identity-that-is-exciting-and-good-for-its-bottom-line/); [Going everywhere: the new Wise design system](https://medium.com/transferwise-design/going-everywhere-meet-the-new-wise-design-system-863731563f71).
- Monzo: [We've had a little makeover](https://monzo.com/blog/weve-had-a-little-makeover); [It's Nice That, Ragged Edge y Monzo](https://www.itsnicethat.com/news/ragged-edge-monzo-graphic-design-021122) (una letra cálida y expresiva puede convivir con la confianza; lo tomé como límite: lo expresivo, en la marca, no en los números).
- [Telerik, Font strategies for fintech](https://www.telerik.com/blogs/font-strategies-fintech-websites-apps); [Eleken, Trusted fintech UI examples](https://www.eleken.co/blog-posts/trusted-fintech-ui-examples).
- ISMP, [List of Error-Prone Abbreviations, Symbols, and Dose Designations](https://www.ismp.org/recommendations/error-prone-abbreviations-list).
- Adam Wathan y Steve Schoger, *Refactoring UI* (color con intención, menos bordes y sombras).
