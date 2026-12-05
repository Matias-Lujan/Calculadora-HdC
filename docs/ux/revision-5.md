# Revisión 5 de UX: la identidad (que se vea confiable)

El pedido, textual: "Hoy la app se ve caricatunesca. Quiero que se vea robusta, confiable. No vieja, sino segura y confiable. Un poco amigable también. Analizá la UX y UI de la app y decime si hay algo que cambiar o no."

Respuesta corta: **sí hay que cambiar, pero la piel, no el esqueleto.** El orden de las pantallas, los textos y la forma de usar la app están bien. Lo que la hace ver de juguete es una combinación de cuatro cosas (la letra redondeada en negrita, el lila, los contornos gruesos y las burbujas), y casi todo se cambia desde la paleta y las piezas compartidas, sin rehacer pantallas.

Capturas: `scripts/ux-screens/out/rev5-claro/` y `scripts/ux-screens/out/rev5-oscuro/` (WebKit, iPhone 15). **Ojo**: las capturas se sacan en Windows, donde no existe la letra redondeada del iPhone; en el teléfono la app se ve *más* redondeada que en las capturas. Por eso el diagnóstico de la letra sale del código y de cómo se ve esa letra en el iPhone, no de las capturas.

Bocetos, en `docs/ux/bocetos/` (abrilos en el navegador; en un Mac o en el iPhone se ve la letra real, en Windows se ve otra parecida):

| Boceto | Qué muestra |
|---|---|
| [identidad-comparar.html](bocetos/identidad-comparar.html) | **Para abrir en el iPhone.** Hoy, A, B, C y D en un solo archivo autocontenido, con botones arriba para pasar de uno a otro (arranca en D) |
| [identidad-d.html](bocetos/identidad-d.html) | D · Azul tinta (segunda vuelta, **recomendada**; autocontenido, con modo oscuro) |
| [identidad-iconos.html](bocetos/identidad-iconos.html) | Tres íconos, en grande y en la pantalla de inicio (autocontenido) |
| [identidad-actual.html](bocetos/identidad-actual.html), [identidad-a.html](bocetos/identidad-a.html), [identidad-b.html](bocetos/identidad-b.html), [identidad-c.html](bocetos/identidad-c.html) | Los de la primera vuelta, uno por concepto. Usan `identidad-base.css` e `identidad-base.js`, así que solo se ven en la compu, con la carpeta entera |

Cada boceto muestra Hoy, la hoja Anotar y las piezas sueltas (ícono, botones, atajos, campo, aviso y el visor de la dosis). No pude abrirlos en un navegador desde acá: si algo se ve corrido, es del boceto, no de la idea.

## 1. Resumen

1. **UX-126 · La letra común del iPhone en títulos y números**: sin la variante redondeada, que es la principal causa del aire de juguete. Los números se ven más precisos y la coma de la dosis se distingue mejor.
2. **UX-128 · Azul tinta en lugar de violeta (concepto D)**: un color propio, profundo y sereno, el de una lapicera o un banco, en los botones, los links, la curva y el ícono; el violeta desaparece. El fondo sigue cálido y la dosis sigue en crema.
3. **UX-127 · Bordes finos y esquinas más contenidas**: los campos y botones dejan de parecer calcomanías.
4. **UX-129 · "Anotar", el botón firme de Hoy**: lleno y oscuro, en lugar de una pastilla lila. Se encuentra al instante y transmite "acá se hace lo importante".
5. **UX-132 y UX-134 · La hoja Anotar y el gráfico, más sobrios**: títulos de sección chicos, los alimentos en una lista agrupada como Configuración del iPhone, la curva más fina y las marcas sin burbujas.
6. **UX-135 · Un ícono nuevo**: el plato medido, un plato visto desde arriba con la porción contada, que dice comida y cuenta en una sola forma (la gota de la primera vuelta quedó descartada: decía insulina, no comida).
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

#### Primera recomendación (reemplazada): B, Instrumento

Al repensarla en una segunda vuelta, B no me cierra por dos motivos. Primero, es incoherente con el color: dice "sin color propio" pero esconde la berenjena en tres lugares (un dejo en la tinta, la curva y el punto del ícono), y así no queda claro cuál es el color de la app. Segundo, "casi todo negro" resuelve "robusta" y "confiable", pero deja afuera "un poco amigable", que también está en el pedido. Ver D.

#### D · Azul tinta (segunda vuelta, 2026-12-05, recomendada) — [boceto](bocetos/identidad-d.html)

B con un color propio de verdad: un **azul tinta profundo**, el de una lapicera o un banco, no el celeste de un hospital. Ese azul va en los botones, los links, lo elegido, la curva de la glucosa y el ícono. **El violeta desaparece del todo.** El fondo sigue blanco cálido y los números de la dosis siguen en crema, sobre un visor azul noche. Todo lo demás de B queda igual (letra común, bordes finos, listas agrupadas, títulos de sección chicos).

- **Por qué azul tinta y no otro color**: rojo, ámbar y verde ya significan error, advertencia y guardado; el verde agua es la franja de la glucosa, y el petróleo que proponía la revisión 1 se confundiría con ella. El violeta es justo lo que se quiere dejar. Queda el azul, y la diferencia la hace el tono: el celeste con blanco frío es "hospital"; el azul muy oscuro con blanco cálido y crema es "banco, lapicera, documento firmado". Es el color con el que la gente ya asocia la confianza en el dinero, y en el iPhone el azul ya significa "esto se toca", así que los links se reconocen sin depender del subrayado.
- **De dónde sale**: los bancos de siempre y las apps de pagos (azul oscuro como color de marca); Wise y Monzo muestran que un color propio y fuerte, usado con poco, da identidad sin restar seriedad (fuentes en §6). Del visor de la dosis, la crema sobre oscuro.
- **Gana**: responde punto por punto al pedido: robusta (oscuro, firme), confiable (el azul de la confianza), no vieja (la letra común, bordes finos, mucho aire) y un poco amigable (blanco cálido, crema, el voseo). Tiene color propio sin violeta y el usuario ve claramente qué cambió. Se implementa igual que B: cambiando los valores de los colores que ya existen.
- **Arriesga**: el azul es el color más usado por las apps de salud. Lo que la separa es la profundidad del tono, el blanco cálido en lugar del blanco frío y la crema de los números; si se aclarara el azul, se perdería. Otro riesgo: la curva azul cerca de los bordes verde agua de la franja; en el boceto se distinguen por el grosor y el tono, y conviene mirarlo en el teléfono.

#### Recomendación: D, Azul tinta

Mantiene todo lo que hacía buena a B (la estructura no se toca y la glucosa sigue siendo lo único de color fuerte arriba) y le suma un color propio, claro y sin violeta. A deja el violeta y C se va a lo cálido; B se quedaba sin color. Donde las propuestas de §3 dicen "tinta" para botones, links, lo elegido, las marcas y el ícono, con D vale el azul tinta (el token `accent`); el texto sigue en `ink`.

**Lo que eligió el usuario (2026-12-05)**: el concepto **D, Azul tinta**, y el ícono del **plato medido** (UX-135, opción 1). A, B y C quedan como antecedente.

### 2.3 Personalidad: precisa, serena, cercana

- **Precisa**: los números mandan, con trazo limpio y su unidad escrita; nada redondeado de más.
- **Serena**: poco color, y el que hay significa algo. Nada grita salvo una baja.
- **Cercana**: el voseo de siempre, el blanco cálido en lugar del blanco frío de hospital, la crema de la dosis.

Cambia la personalidad de la revisión 1 (*casera, precisa, al grano*): lo "casero" sale, lo "al grano" sigue.

### 2.4 Paleta (concepto D, recomendado)

Los nombres de los colores no cambian, cambian los valores. Los avisos (`danger`, `warning`, `success`) y los fondos de nivel de la glucosa (`glucose-level-*`) y la franja (`glucose-range*`, `glucose-low`) quedan igual. `glucose-line` sigue al color de la app, como hasta ahora (antes era la berenjena de `accent`).

**Modo claro**

| Token | Hoy | D | Contraste |
|---|---|---|---|
| `paper` | `#faf6ef` | `#f5f4f1` | — |
| `surface` | `#ffffff` | `#ffffff` | — |
| `sunken` | `#f1ebe0` | `#eae9e5` | — |
| `ink` | `#221b1f` | `#161a20` | 16,9:1 sobre `paper` |
| `ink-soft` | `#5f555a` | `#535862` | 6,5:1 sobre `paper`; 7,1:1 sobre `surface` |
| `line` / `line-raised` | `#e4dccf` | `#e2e1dc` | decorativa |
| `line-strong` | `#857a80` | `#82868e` | 3,7:1 sobre `surface`; 3,3:1 sobre `paper` |
| `scrim` | `rgb(20 12 18 / .38)` | `rgb(12 18 28 / .4)` | — |
| `accent` | `#5b2a6e` | `#1d3d6e` (azul tinta) | 9,8:1 sobre `paper`; blanco encima, 10,8:1; 8,8:1 sobre el verde agua de nivel |
| `accent-soft` | `#efe4f2` | `#e7edf6` | `accent` encima, 9,1:1 |
| `display` | `#2b1b33` | `#14233a` (azul noche) | — |
| `on-display` | `#fff6e0` | `#fff8ec` | 15:1 sobre `display` |
| `on-display-soft` | `#cdbfd3` | `#c3cad6` | 9,6:1 sobre `display` |
| `glucose-line` | `#5b2a6e` | `#1d3d6e` | 10,8:1 sobre `surface` |

**Modo oscuro**

| Token | Hoy | D | Contraste |
|---|---|---|---|
| `paper` | `#171216` | `#101317` | — |
| `surface` | `#221b21` | `#1a1e24` | — |
| `sunken` | `#120e11` | `#0b0d10` | — |
| `ink` | `#f4ede4` | `#eef1f5` | 16:1 sobre `paper` |
| `ink-soft` | `#b9adb3` | `#aab1bb` | 8,6:1 sobre `paper` |
| `line` | `#3a3037` | `#2f343b` | decorativa |
| `line-strong` | `#8c8087` | `#858c96` | 5:1 sobre `surface` |
| `line-raised` | `#6b6066` | `#646b75` | 3,1:1 sobre `surface` |
| `accent` | `#d9a8e8` | `#9dbbeb` | 9,5:1 sobre `paper` |
| `accent-soft` | `#3a2542` | `#1e2c42` | — |
| `on-accent` | `#221b1f` | `#0f1a2b` | 8,7:1 sobre `accent` |
| `display` | `#2f2038` | `#17243a` | `on-display` encima, 14:1 |
| `glucose-line` | `#d9a8e8` | `#9dbbeb` | 8,6:1 sobre `surface` |

### 2.4 bis Paleta del concepto B (primera vuelta, reemplazada por D)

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

### 2.9 Componentes base (concepto B; con D, donde dice "tinta" en botones, links, chips y lo elegido, va el azul tinta de `accent`, y en oscuro, el azul claro)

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

#### UX-128 — Azul tinta en lugar de violeta (claro y oscuro)

- **Pantallas**: todas. Más visible en `43-glucosa.png` (Anotar y la barra), `14-alimentos.png` ("A mano"), `rev5-oscuro/43-glucosa.png` y `rev5-oscuro/27-comida-detalle.png`.
- **Qué se observa**: berenjena saturada y lavanda en cinco lugares por pantalla; en oscuro, rosa lila claro en la curva, los bordes y los botones.
- **Por qué importa**: §2.1, puntos 2 y 7. El color usado en todas partes no significa nada; usado poco, señala.
- **Propuesta**: la paleta del concepto D (§2.4), clara y oscura. El violeta desaparece del todo: botones, links, lo elegido, la curva de la glucosa, el visor y el ícono pasan al azul tinta (el visor, a azul noche).
- **Prioridad**: Identidad. **Esfuerzo**: S (solo valores de colores). **Depende de**: nada. **Cambia**: la paleta de la revisión 1, §2.3 (UX-18 y UX-21); la alternativa "petróleo" de esa revisión queda descartada, porque se confunde con la franja verde agua. No cambia la regla de los colores de la glucosa ni la de rojo, ámbar y verde: `glucose-line` sigue siendo el color de la app, como hoy.

##### Para implementar

- `src/index.css`: los valores de las tablas de §2.4 (concepto D) en `@theme` y en el bloque oscuro, `glucose-line` incluido. Actualizar el comentario de `glucose-line` ("the same aubergine as accent" → "the same ink blue as accent").
- `--shadow-level-1` y `--shadow-level-2`: el color de la sombra pasa a `rgb(22 26 32 / …)` con los mismos porcentajes.
- `index.html` y el manifest: `theme-color` y `background_color`, si usan la crema o la berenjena, a `#f5f4f1` (y `#101317` en oscuro, si hay `media`).
- La curva (`#1d3d6e`) junto a los bordes de la franja (`#2e7d73`): se distinguen por grosor y tono; confirmarlo en el iPhone (sección 5).

### Tanda 2 · Hoy y la barra

#### UX-129 — "Anotar", el botón firme de Hoy

- **Pantallas**: `43-glucosa.png`, `10-hoy-comida-guardada.png`.
- **Qué se observa**: la acción principal de la app es una pastilla lavanda, el botón suave que en el resto de la app se usa para "agregar".
- **Por qué importa**: es la única acción de la pantalla; un botón lleno se encuentra sin buscarlo (un solo botón principal por pantalla, revisión 1, §2.10). Oscuro y lleno transmite "acá se hace lo importante".
- **Propuesta**: botón principal (lleno de azul tinta, letra blanca). El lápiz y su punto de "sin guardar" se mantienen (UX-110, decisiones #159); el punto pasa a blanco con borde azul.
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: UX-128. **Cambia**: nada registrado.

##### Para implementar

- `GlucoseChartPage.tsx`: `button.soft` → `button.primary`; el punto: `border-accent-soft bg-accent` → `border-accent bg-on-accent`.

#### UX-130 — La barra de abajo sin pastilla

- **Pantallas**: todas con la barra.
- **Qué se observa**: la pestaña elegida tiene una pastilla lila detrás del ícono.
- **Por qué importa**: es otra burbuja de color. Las barras del iPhone marcan la elegida con el color y el peso, sin fondo.
- **Propuesta**: la elegida en azul tinta y seminegrita (ícono y texto); las otras, en gris.
- **Prioridad**: Pulido. **Esfuerzo**: S. **Depende de**: UX-128.

##### Para implementar

- `AppLayout.tsx`: sacar `bg-accent-soft` de la pastilla; elegida `text-accent font-semibold`, ícono `text-accent`; las otras `text-ink-soft`. Se puede dejar el `span` de 32 × 56 sin fondo, para no mover nada.

#### UX-131 — El período elegido, lleno

- **Pantallas**: `43-glucosa.png` a `46-glucosa-muy-alta.png`.
- **Qué se observa**: "24 h" elegido es una pastilla blanca con contorno berenjena sobre el verde agua: parece una calcomanía.
- **Propuesta**: el elegido, lleno de azul tinta con letra blanca (el azul, 8,8:1 sobre el verde agua); sobre el rojo de una baja, lleno de blanco con letra roja. Es como marcan el período Acciones de Apple y las apps de inversión.
- **Prioridad**: Identidad. **Esfuerzo**: S. **Depende de**: UX-128.

##### Para implementar

- `styles.ts`, nuevo `segmented.filled`: `aria-pressed:bg-accent aria-pressed:text-on-accent aria-pressed:font-semibold` (sin borde ni sombra); `LatestGlucose.tsx` lo usa en lugar de `segmented.pressed`, y en la baja `aria-pressed:bg-on-glucose-level-low aria-pressed:text-glucose-level-low`. En oscuro, `accent` es azul claro con letra oscura: funciona sobre los fondos oscuros de nivel.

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
- **Propuesta**: curva más fina; las marcas, cuadraditos blancos de esquinas suaves con borde fino azul y el número en azul (las de la lenta, llenos). Las líneas punteadas de cada marca, un poco más claras.
- **Prioridad**: Identidad. **Esfuerzo**: S. **Depende de**: UX-127 (`markCircle`).

##### Para implementar

- `GlucoseLine.tsx`: `strokeWidth={3}` → `2.25`. `ChartDots.tsx`: el punto de la última lectura con `strokeWidth={2}`.
- `LaneMark.tsx`: usa `markCircle`/`basalCircle` (cambian en UX-127); `bg-accent-soft` → `bg-surface`. `MealLines.tsx`: el color de las líneas, `line-strong` al 60 %.

### Tanda 4 · Ícono, botones de texto y detalles

#### UX-135 — Un ícono nuevo, y la entrada

- **Pantallas**: `public/icon.svg`, `01-login.png`.
- **Qué se observa**: una gota crema ancha y redonda sobre berenjena; a la distancia de la pantalla de inicio se lee como un emoji.
- **Por qué cambia**: una gota (la de hoy o la de la primera vuelta) dice insulina o glucosa. Lo que la persona hace todos los días con la app es otra cosa: mirar el plato, pesar y contar. El ícono tiene que decir eso.
- **Propuesta** (boceto en [identidad-iconos.html](bocetos/identidad-iconos.html), con cada ícono en grande, en el tamaño real de la pantalla de inicio y entre íconos genéricos, en fondo claro y oscuro):
  1. **El plato medido (recomendado)**: un plato visto desde arriba con una porción marcada, crema sobre azul tinta. Comida y cuenta en una sola forma; también se lee como un indicador. Geométrico: se reconoce en chico y no parece un emoji.
  2. **La balanza**: la balanza de cocina con su visor, la idea original de la app. Se entiende al instante; tiene más detalle, que se pierde en chico, y puede confundirse con una app de pesarse.
  3. **La espiga con regla**: una espiga (los hidratos) junto a las marcas de una regla. La más "de comida"; puede leerse como agro o panadería.
  La insulina no aparece: la app se reconoce por lo que se hace todos los días.
- En la entrada, el ícono sin sombra.
- **Prioridad**: Identidad. **Esfuerzo**: S. **Depende de**: UX-128 (el azul).

##### Para implementar

- `public/icon.svg` (plato medido): `<rect width="512" height="512" fill="#1D3D6E"/>`, `<circle cx="256" cy="256" r="150" fill="none" stroke="#FFF8EC" stroke-width="26"/>`, `<path d="M256 256 L256 150 A106 106 0 0 1 356.8 288.8 Z" fill="#FFF8EC"/>`. Después, `node scripts/pwa/generate-icons.ts`.
- `LoginPage.tsx`: el `img` sin `shadow-level-1`.

#### UX-136 — Botones de texto más finos

- **Pantallas**: `17-alimento-tabla.png` ("Archivar alimento"), `27-comida-detalle-full.png` ("Borrar comida").
- **Qué se observa**: subrayado grueso y pegado al texto, en rojo: se ve como un link de una página web vieja.
- **Propuesta**: subrayado fino y separado del texto, en un tono más suave que la letra. Con el azul ya se reconoce que se toca, pero el subrayado fino se mantiene: no cuesta nada y ayuda a quien no distingue bien los colores.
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
7. **Concepto D**: abrir `identidad-d.html` en el iPhone, en claro y en oscuro. Que la curva azul se distinga de los bordes verde agua de la franja; si no, subirle un poco el grosor a la curva. Que el azul no se sienta "de hospital"; si se siente, oscurecerlo hacia `#17325a`, sin aclararlo nunca.
8. **Los íconos**: abrir `identidad-iconos.html` en el iPhone y elegir mirando el tamaño chico, entre las otras apps.

## 6. Fuentes consultadas

- Apple, [Human Interface Guidelines: Typography](https://developer.apple.com/design/human-interface-guidelines/typography) (variantes redondeadas; evitar pesos finos; 17 y 11 puntos).
- W3C, [WCAG 2.2](https://www.w3.org/TR/WCAG22/), 1.4.3 y 1.4.11.
- [Laws of UX: Aesthetic-Usability Effect](https://lawsofux.com/aesthetic-usability-effect/).
- Wise: [A brand for everywhere](https://wise.com/ie/blog/a-brand-for-everywhere-wise-unveils-bold-new-look); [Tearsheet, From safe blue to citrus green](https://tearsheet.co/marketing/from-safe-blue-to-citrus-green-how-wise-rebranded-to-an-identity-that-is-exciting-and-good-for-its-bottom-line/); [Going everywhere: the new Wise design system](https://medium.com/transferwise-design/going-everywhere-meet-the-new-wise-design-system-863731563f71).
- Monzo: [We've had a little makeover](https://monzo.com/blog/weve-had-a-little-makeover); [It's Nice That, Ragged Edge y Monzo](https://www.itsnicethat.com/news/ragged-edge-monzo-graphic-design-021122) (una letra cálida y expresiva puede convivir con la confianza; lo tomé como límite: lo expresivo, en la marca, no en los números).
- [Telerik, Font strategies for fintech](https://www.telerik.com/blogs/font-strategies-fintech-websites-apps); [Eleken, Trusted fintech UI examples](https://www.eleken.co/blog-posts/trusted-fintech-ui-examples).
- ISMP, [List of Error-Prone Abbreviations, Symbols, and Dose Designations](https://www.ismp.org/recommendations/error-prone-abbreviations-list).
- Adam Wathan y Steve Schoger, *Refactoring UI* (color con intención, menos bordes y sombras).

## Verificación de la tanda 1 (2026-12-05)

Capturas de antes: `scripts/ux-screens/out/rev5-claro/` y `rev5-oscuro/`. De después: `scripts/ux-screens/out/m21-t1-claro/` y `m21-t1-oscuro/` (71 estados en cada modo; fallaron `04-inicio-falta-rinde` y `36-inicio-alerta-dosis`, que tampoco están en las de antes, así que no son de esta tanda).

### Cómo quedó cada propuesta

| Propuesta | Resultado | Dónde se ve |
|---|---|---|
| UX-126 · La letra | **Cumplida, con un detalle** (arreglo 2). Títulos en la letra común, negrita y apenas cerrados; el número de la glucosa y la dosis en seminegrita; el número de la insulina en la hoja, del tamaño de la escala. En Windows la diferencia con la redondeada no se ve: se confirma en el iPhone. | `43-glucosa.png`, `27-comida-detalle-full.png`, `12-insulina-lenta.png` |
| UX-127 · Bordes y esquinas | **Cumplida, con un detalle** (arreglo 1). Campos, botones secundarios y atajos con borde fino; esquinas más contenidas; tarjetas y listas sin sombra; lo elegido de Unidades/Gramos, blanco con borde gris; las marcas del gráfico y las de Rápida y Lenta, en cuadraditos. | `05-inicio-items.png`, `14-alimentos.png`, `32-configuracion-full.png`, `12-insulina-lenta.png`, `43-glucosa.png` |
| UX-128 · Azul tinta | **Cumplida, con dos detalles** (arreglos 1 y 3). El violeta desapareció de botones, links, lo elegido, la curva y el visor, en claro y en oscuro. La curva azul se distingue bien de los bordes verde agua de la franja en las dos versiones. | `43-glucosa.png` y `27-comida-detalle.png` en los dos modos, `01-login.png`, `17-alimento-tabla.png` |

Lo que quedó bien, mirado como lo vería la persona: la app dejó de verse "de juguete". Los números grandes se leen igual de firmes y más prolijos; la pantalla de Alimentos y la de Configuración se ven ordenadas, sin el contorno grueso que las hacía parecer calcomanías; en oscuro, el azul claro de los botones y la curva es sereno y no encandila. Los avisos (error en rojo, alerta de gramos en ámbar, "Guardado" en verde) siguen intactos y se distinguen sin esfuerzo (`07-inicio-error-cantidad.png`, `08-inicio-advertencias.png`, `58-hoy-guardada-glucosa.png`).

### Arreglos (solo de esta tanda)

1. **El visor de la comida guardada, en oscuro, tiene un borde azul claro, y en claro, una sombra.** El borde azul lo hace parecer un campo elegido o con el foco, y §2.9 pedía el visor sin borde de color; la sombra contradice §2.6 (sombra solo para lo que flota). Pero en oscuro el visor (azul noche) casi no se separa del fondo sin borde, así que el borde se queda, en gris.
   - *Para implementar*: `src/features/meals/components/MealDetail.tsx`, línea del visor (`rounded-display … bg-display`): `dark:border-accent` → `dark:border-line-raised`, y sacar `shadow-level-2`. Se ve en `m21-t1-oscuro/27-comida-detalle.png` y `m21-t1-claro/27-comida-detalle-full.png`.
2. **Un número en negrita que quedó afuera.** La hora o el total de la fila de una comida sigue en negrita en la letra de los números; el resto de los números grandes ya va en seminegrita.
   - *Para implementar*: `src/features/meals/components/MealListItem.tsx`, el `span` con `font-display text-xl leading-6 font-bold tabular-nums` → `font-semibold`.
3. **Un color viejo en el modo oscuro.** El texto sobre el botón rojo (el de confirmar un borrado) usa todavía la tinta de antes, con tinte berenjena. No se nota a simple vista, pero es el último resto de la paleta anterior.
   - *Para implementar*: `src/index.css`, bloque oscuro: `--color-on-danger: #221b1f` → `#0f1a2b` (el mismo de `on-accent`; sobre `#ffb3a8` da más de 10:1).

### No es de esta tanda, pero se nota más ahora

- **El ícono de la app sigue violeta** (`01-login.png` y la pantalla de inicio del iPhone): es lo único violeta que queda, y al lado del botón azul de "Entrar" se nota. Se resuelve en la tanda 4 (UX-135); conviene no publicar la tanda 1 sola por mucho tiempo.
- La pastilla de la pestaña elegida y el botón "Anotar" suave siguen como antes: son de la tanda 2.

### Contrastes de lo nuevo (fórmula de WCAG 2.2)

- Borde de los campos y del botón secundario (`line-strong` `#82868e`): 3,7:1 sobre blanco y 3,3:1 sobre el fondo; alcanza los 3:1 de un control. En oscuro (`#858c96` sobre `#1a1e24`), 5:1.
- Lo elegido de Unidades/Gramos: borde gris de 3,7:1 sobre blanco, más el cambio de fondo y la seminegrita.
- Botón principal: blanco sobre `#1d3d6e`, 10,8:1; en oscuro, `#0f1a2b` sobre `#9dbbeb`, 8,7:1.
- Toques: no cambió ningún tamaño; los atajos siguen en 44 como mínimo.

### A probar en el iPhone (tanda 1)

1. La letra común en títulos y en la dosis ("8,55" con el brazo estirado). Si la seminegrita se ve débil, subir solo la dosis a negrita.
2. Los campos vacíos al sol, con el borde fino: que se sigan viendo como campos. Si no, volver al borde de un grosor y medio solo en los campos.
3. La curva azul contra los bordes verde agua de la franja, de día y de noche.
4. El visor de la comida en oscuro, después del arreglo 1: que el borde gris alcance para separarlo del fondo.

**Arreglos hechos** (2026-12-05): los tres (el visor sin sombra y con borde `line-raised` en oscuro, el número del historial en seminegrita y `on-danger` oscuro en `#0f1a2b`).

## Verificación de la tanda 2 (2026-12-05)

Capturas de antes: `scripts/ux-screens/out/m21-t1-claro/` y `m21-t1-oscuro/`. De después: `scripts/ux-screens/out/m21-t2-claro/` y `m21-t2-oscuro/` (todos los estados en los dos modos; fallaron otra vez `04-inicio-falta-rinde` y `36-inicio-alerta-dosis`, los mismos de la tanda 1, que no son de esta tanda). Las capturas de Hoy ya traen una comida a medio cargar, así que el punto del lápiz se ve en `43` a `46`; en `58-hoy-guardada-glucosa.png`, recién guardada, no está.

### Cómo quedó cada propuesta

| Propuesta | Resultado | Dónde se ve |
|---|---|---|
| UX-129 · "Anotar", el botón firme | **Cumplida.** Es lo primero que se encuentra debajo del gráfico, en claro (azul tinta, letra blanca) y en oscuro (azul claro, letra oscura). El punto de "a medio cargar" se ve nítido en los dos modos: blanco sobre el azul en claro, oscuro sobre el azul claro en oscuro. El aviso "Guardado" flota encima sin pisarlo. | `43-glucosa.png` y `58-hoy-guardada-glucosa.png`, en los dos modos |
| UX-130 · La barra sin pastilla | **Cumplida, con un punto a probar** (iPhone, punto 2). La elegida va en azul y seminegrita, ícono y texto; las otras, en gris. La barra se ve más liviana y más del iPhone. Pero el azul de la elegida y el gris de las otras tienen casi la misma claridad, en los dos modos: se distinguen por el tono y el peso, no por lo claro u oscuro. En las capturas se nota; con el sol, puede costar más. | `25-historial.png` (claro), `14-alimentos.png` (oscuro), `43-glucosa.png` |
| UX-131 · El período elegido, lleno | **Cumplida.** "24 h" lleno de azul con letra blanca sobre el verde agua y sobre el naranja de una muy alta; en oscuro, azul claro con letra oscura sobre el verde y el marrón. Con la baja, lleno de blanco con letra roja: se lee como la opción elegida y no compite con el número. Ya no parece una calcomanía. | `43` a `46` en los dos modos |

Lo que quedó bien, mirado como lo vería la persona: Hoy tiene ahora un orden claro (el número arriba, el gráfico en el medio y una sola acción firme abajo), y con una baja el rojo del encabezado sigue siendo lo que manda, sin que el período elegido ni el botón le compitan. Hay dos cosas llenas de azul en la pantalla (el período y "Anotar"), pero una es chica y está dentro del encabezado, y la otra es ancha y está al pie: se leen como cosas distintas, como en Acciones de Apple.

### Arreglos (solo de esta tanda)

Ninguno obligatorio. El único detalle es el de la barra (UX-130), que depende de cómo se vea en el teléfono: queda en "A probar", con lo que recomiendo si no alcanza.

### Contrastes de lo nuevo (fórmula de WCAG 2.2)

- Período elegido, claro: blanco sobre `accent` `#1d3d6e`, 10,8:1; la pastilla sobre `glucose-level-in` `#d7ece6`, 8,8:1, y sobre `glucose-level-very-high` `#f8c79a`, 7,1:1. Oscuro: `#0f1a2b` sobre `#9dbbeb`, 8,7:1; la pastilla sobre `#183a34`, 6,1:1, y sobre `#5a2a10`, 5,9:1.
- Período elegido con la baja: `#c62f2a` sobre blanco, 5,5:1 (texto y pastilla contra el rojo, lo mismo).
- "Anotar": los del botón principal de la tanda 1 (10,8:1 y 8,7:1). El punto: blanco sobre `#1d3d6e`, 10,8:1; `#0f1a2b` sobre `#9dbbeb`, 8,7:1.
- Barra: la elegida, `accent` sobre blanco, 10,8:1 (oscuro, `#9dbbeb` sobre `#1a1e24`, 8,6:1); las otras, `ink-soft`, 7:1. Entre la elegida y las otras, solo 1,5:1 en claro y cerca de 1,1:1 en oscuro: la diferencia la hacen el tono y la seminegrita (WCAG 1.4.1 se cumple porque no depende solo del color, y VoiceOver la anuncia con `aria-current`).
- Toques: no cambió ningún tamaño (pestañas de 64 de alto, períodos de 44, "Anotar" igual que antes).

### A probar en el iPhone (tanda 2)

1. "Anotar" con una mano y la comida a medio cargar: que el punto del lápiz se vea de un vistazo.
2. La barra, al sol y de noche: que en dos segundos se sepa en qué pestaña se está. Si cuesta, recomiendo el ícono de la elegida relleno (como las barras del iPhone, que pasan del contorno al relleno), en lugar de volver a la pastilla. *Para implementar*: en `AppLayout.tsx`, al ícono elegido `fill-current` con `fill-opacity` bajo (por ejemplo, `[&_path]:fill-accent/20`), o los íconos con relleno si se suma un set que los tenga.
3. Con una baja de noche (modo oscuro): que el período elegido en blanco no encandile al lado del rojo.

## Verificación de la tanda 3 (2026-12-05)

Capturas de antes: `scripts/ux-screens/out/m21-t2-claro/` y `m21-t2-oscuro/`. De después: `scripts/ux-screens/out/m21-t3-claro/` y `m21-t3-oscuro/` (todos los estados en los dos modos; fallaron otra vez `04-inicio-falta-rinde` y `36-inicio-alerta-dosis`, que no son de esta tanda). Las lecturas de demo cambian con la hora de la captura, así que en el gráfico se comparan la forma de la curva y de las marcas, no los datos.

### Cómo quedó cada propuesta

| Propuesta | Resultado | Dónde se ve |
|---|---|---|
| UX-132 · Secciones chicas y alimentos agrupados | **Cumplida.** "QUÉ COMISTE" e "INSULINA QUE TE PUSISTE" quedaron chicos, en mayúsculas y gris, sin ícono: ahora el título de la hoja ("Anotar") es lo único grande y los alimentos se leen primero. Los alimentos van en una tarjeta blanca igual a la de la insulina, con una línea entre uno y otro y sin línea debajo del último: las dos secciones tienen la misma forma. "Agregar alimento" con borde de trazos se lee como un lugar para sumar, distinto de un campo para escribir. Con la hoja vacía, "Buscar alimento" sigue como campo (borde lleno), que es lo correcto. | `05-inicio-items.png`, `07-inicio-error-cantidad.png`, `11-anotar.png`, `13-hidratos-desconocidos.png`, `38-inicio-deshacer.png`, en los dos modos |
| UX-133 · Los campos de la insulina | **Cumplida.** Rápida y Lenta tienen el fondo blanco como cualquier campo y ya no se ven huecos dentro de la tarjeta; el borde alcanza para ver dónde se escribe (también vacíos). El error de la rápida (`09`) sigue con su borde rojo y su mensaje debajo, sin cambios. | `11-anotar.png`, `09-inicio-rapida.png`, en los dos modos |
| UX-134 · Curva fina y marcas sin burbujas | **Cumplida.** La curva es más fina y el gráfico se ve más liviano, sin perder lectura (en oscuro también). Las marcas son cuadraditos blancos con borde y número azules; las de la lenta siguen llenas, así que se distinguen de un vistazo. Las líneas punteadas quedaron más claras y dejan de competir con la curva. El punto de la última lectura, con el borde un poco más fino, sigue siendo lo que más se ve del gráfico. El cuadradito de "Rápida" en la hoja cambió con el mismo estilo, y queda bien al lado del de "Lenta", lleno. | `43-glucosa.png`, `48-glucosa-dia.png`, `50-glucosa-toque.png`, `57-glucosa-comidas-juntas.png`, en los dos modos |

Lo que quedó bien, mirado como lo vería la persona: la hoja Anotar ahora se parece a Configuración del iPhone (rótulos chicos arriba y la información agrupada en tarjetas blancas), y eso le da orden sin agregar nada: dos bloques iguales, comida e insulina, y entre ellos el lugar para sumar otro alimento. En el gráfico, lo que manda es la curva y el número; las marcas acompañan.

### Arreglos (solo de esta tanda)

Ninguno obligatorio. Dos detalles opcionales:

1. **Los nombres largos ocupan un renglón más.** Dentro de la tarjeta, la columna del nombre quedó más angosta y "Arroz largo fino" ahora se parte en dos renglones (`05`, `07`, `40`): cada alimento es un poco más alto y entra uno menos en la pantalla. No se pierde nada, pero con tres o cuatro alimentos se nota. Recomiendo dejarlo y mirarlo en el iPhone (punto 1 de abajo); si molesta, achicar el campo de la cantidad en lugar del nombre. *Para implementar*: en `MealItemCard.tsx` (línea 132), el ancho de la columna de la cantidad un poco menor (de `w-39` a `w-36`), cuidando que "g cocidos" y un número de 5 cifras sigan entrando.
2. **El aviso "Quitaste Banana." es una caja dentro de la tarjeta** (`38`): fondo gris con borde de trazos adentro de la tarjeta blanca, una caja dentro de otra. Se entiende, pero se vería más limpio como un renglón más de la lista. *Para implementar*: en `MealItemList.tsx`, el `li` del aviso sin `my-2`, `rounded-card`, `border` ni `border-dashed`; con `border-b border-line`, `min-h-11` y el mismo relleno que una fila (`py-1`), y el texto en `text-ink-soft`.

### No es de esta tanda, pero se nota más ahora

- **La cantidad larga se corta en el campo** (`40-inicio-cantidad-larga.png`, también antes): "1.250,5" pierde la última cifra contra "g cocidos". Es la cantidad que da los HC, así que conviene arreglarlo en la tanda 4 o aparte: que el sufijo se achique o pase debajo cuando el número no entra, o que el campo crezca. Pasaba igual antes de esta tanda.
- **Varias comidas juntas en el gráfico** forman una franja gris de líneas punteadas encimadas (`48`, `57`). Con las líneas más claras se nota menos, pero sigue. Si se agrupan en una marca (como "13"), alcanzaría con dibujar una sola línea por grupo.
- Con "No sé cuántos hidratos tiene" (`13`), el campo "Qué comiste (opcional)" queda justo debajo del rótulo "QUÉ COMISTE": se repite. Podría decir "Descripción (opcional)" o "Ej.: empanadas".

### Contrastes de lo nuevo (fórmula de WCAG 2.2)

- Rótulos de sección, `ink-soft` `#535862` sobre `paper` `#f5f4f1`: 6,5:1 (texto chico, pide 4,5:1). Oscuro: `#aab1bb` sobre `#101317`, 8,6:1.
- Borde de trazos de "Agregar alimento", `line-strong` `#82868e` sobre `paper`: 3,3:1 (pide 3:1 para el borde de un control). Oscuro: `#858c96` sobre `#101317`, 5,5:1. Los trazos dejan huecos, pero el ícono "+" y el texto ya dicen qué es.
- Campos de la insulina, borde `line-strong` sobre blanco: 3,7:1; oscuro, sobre `#1a1e24`, 4,9:1.
- Tarjeta de los alimentos: borde `line` sobre `paper`, 1,2:1; se distingue por el fondo blanco, igual que la de la insulina (decorativo, no necesita 3:1).
- Marcas del gráfico: `accent` `#1d3d6e` sobre blanco, 10,8:1 (número y borde); oscuro, `#9dbbeb` sobre `#1a1e24`, 8,6:1. La curva, igual.
- Líneas punteadas al 60 %: 2,0:1 en claro y 2,6:1 en oscuro. Son guías decorativas (lo que dice la marca está en el cuadradito y en el toque), así que no necesitan 3:1.
- Toques: no cambió ningún tamaño (marcas de 28 con su área de toque, campos de 48 de alto, "Agregar alimento" igual).

### A probar en el iPhone (tanda 3)

1. Anotar una comida con tres alimentos de nombre largo: que se vean los gramos y los HC sin tener que bajar demasiado. Si cuesta, el arreglo opcional 1.
2. "Agregar alimento" al sol: que el borde de trazos se vea como un botón y no como un hueco vacío.
3. El gráfico con la curva más fina, al sol y con brillo bajo de noche: que se siga leyendo de un vistazo. Si se pierde, volver a un trazo intermedio (2,5) antes que al grueso.

## Verificación de la tanda 4 (2026-12-05)

Capturas de antes: `scripts/ux-screens/out/m21-t3-claro/` y `m21-t3-oscuro/`. De después: `scripts/ux-screens/out/m21-t4-claro/` y `m21-t4-oscuro/`. Fallaron `04-inicio-falta-rinde` y `36-inicio-alerta-dosis` (como en las tandas anteriores) y `57-glucosa-comidas-juntas` (arma comidas a una hora que todavía no había pasado al sacar la captura); ninguna es de esta tanda.

### Cómo quedó cada propuesta

| Propuesta | Resultado | Dónde se ve |
|---|---|---|
| UX-135 · Ícono nuevo y la entrada | **Cumplida, con un punto a probar** (iPhone, punto 1). El plato medido, crema sobre azul tinta, exacto como se pidió; los tres tamaños regenerados. En la entrada ya no tiene sombra y combina con "Entrar": el violeta desapareció de toda la app. En oscuro, el ícono azul sobre el fondo casi negro se recorta menos, pero el aro crema lo hace visible igual. | `01-login.png` en los dos modos, `public/apple-touch-icon.png` |
| UX-136 · Botones de texto más finos | **Cumplida.** "Archivar alimento" y "Borrar comida" tienen el subrayado fino y separado, en un rojo más suave que la letra; ya no parecen un link de página vieja, y se siguen reconociendo como algo que se toca. En oscuro, el rosado suave del subrayado acompaña sin brillar. | `17-alimento-tabla.png`, `27-comida-detalle-full.png`, en los dos modos |
| UX-137 · Detalles | **Cumplida.** 1) El visor de la comida en oscuro tiene borde gris, no lila (ya venía del arreglo de la tanda 1). 2) La cruz de la hoja Anotar quedó sin círculo. 3) Los íconos de la barra, de los botones y de las filas, con un trazo un poco más fino: se ven más del iPhone, sin perder lectura. 4) Los avisos no cambiaron. | `05-inicio-items.png`, `27-comida-detalle.png` (oscuro), `17`, `25` y `43` |
| Cantidad larga | **Cumplida.** "1.250,5" entra entera al lado de "g cocidos", con la letra un poco más chica; antes perdía el último 5. Las cantidades comunes (hasta seis caracteres, como "250" o "1.250") siguen en la letra de siempre. La letra nunca baja del tamaño en el que el iPhone se pone a hacer zoom al tocar el campo. | `40-inicio-cantidad-larga.png`, antes y después |

Lo que quedó bien, mirado como lo vería la persona: la app ya es toda de la misma familia, del ícono de la pantalla de inicio al último botón. La cantidad que da los HC se lee completa, que era lo único de esta tanda que tocaba la cuenta.

### Arreglos (solo de esta tanda)

Ninguno obligatorio. Un detalle opcional:

1. **Dos cruces casi una debajo de la otra.** Sin el círculo, la cruz de cerrar la hoja y la de quitar el primer alimento quedan casi en la misma columna, pero corridas: la de la hoja un poco más a la derecha y más grande (`05-inicio-items.png`). Se ve como un desalineado, y las dos dicen "x" para cosas distintas (cerrar todo o quitar uno). Recomiendo alinearlas al mismo borde derecho: la diferencia de tamaño ya separa una de otra. *Para implementar*: en `MealSheet.tsx`, la cruz de `right-2` a la posición que deje su centro sobre el de la cruz del ítem (medir en el teléfono; si no coincide, que quede claramente separada, no "casi").

### Contrastes de lo nuevo (fórmula de WCAG 2.2)

- Ícono: crema `#FFF8EC` sobre `#1D3D6E`, 10,4:1.
- Subrayado de `button.text` (`line-strong` `#82868e` sobre `paper`), 3,3:1; el de `dangerText` (rojo al 50 %), cerca de 2,3:1. Los dos son decorativos: el texto del botón conserva su contraste (azul 10,8:1, rojo 5,5:1) y el subrayado es un refuerzo para quien no distingue colores, no la única señal.
- Cantidad larga: la letra más chica es la de cuerpo (16), en seminegrita, con el mismo color; no cambia el contraste.
- Toques: la cruz de la hoja sigue con su área de 44; los botones de texto, 44 de alto.

### A probar en el iPhone (tanda 4)

1. **El ícono en la pantalla de inicio**, entre otras apps y con el fondo de pantalla. En las capturas chicas, la porción que arranca en las 12 y el aro separado se leen un poco como un reloj o un temporizador. Si en el teléfono se ve así, recomiendo agrandar la porción hasta casi tocar el aro (radio 124 en lugar de 106), para que se lea como un plato con una porción y no como agujas.
2. **Tipear una cantidad larga** ("1250,5" y después "12500"): que la letra que se achica al pasar de seis caracteres no moleste al escribir, y que con ocho caracteres todo entre junto a "g cocidos".
3. **Los íconos más finos al sol**: la barra de abajo y el ícono de la jeringa. Si se pierden, volver al trazo de antes solo en la barra.
