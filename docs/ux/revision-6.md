# Revisión 6 de UX: Configuración (M19, tanda 1)

Fecha: 2026-12-07. Rama `mejora-configuracion`. Capturas de hoy: `scripts/ux-screens/out/rev6/` (iPhone 15, WebKit). Bocetos:

- [bocetos/config-pantalla.html](bocetos/config-pantalla.html): cómo se ordena la pantalla (tres formas).
- [bocetos/config-insulinas.html](bocetos/config-insulinas.html): cómo se elige el nombre de cada insulina y cómo se ve después en la app.
- [bocetos/config-grafico.html](bocetos/config-grafico.html): el período con el que abre el gráfico, el máximo y el mínimo, y tu rango.

Pedido del usuario: "Crea la pantalla de configuración. Incluí poder elegir el periodo por defecto del gráfico, mostrar puntas (máximo y mínimo), nombre de las insulinas (fíjate si, en lugar de dejar un texto libre, es mejor dar un listado de insulinas rápidas y lentas)". Más el rango de glucosa (M12) y la lista de marcas con "Otra", ya decididos.

## 1. Resumen

1. **Configuración en dos zonas** (UX-138): arriba, en el bloque oscuro de la dosis, lo único que la cambia (tu ratio y las alertas, con "Guardar"); abajo, en listas claras, lo que es a tu gusto (insulinas, gráfico, cuenta). Se ve de un vistazo qué es serio y qué no.
2. **Las explicaciones de las alertas dicen lo que hoy no es cierto** (UX-139): el ⓘ promete que la app "te pide que confirmes antes de guardar", y desde hace unos días ya no pide nada. Se corrige, y las alertas pasan a una frase que se entiende sin abrir el ⓘ.
3. **La marca de cada insulina se elige de una lista, en una hoja** (UX-140): la lista de rápidas solo tiene rápidas y la de lentas solo lentas; "Otra" para escribirla.
4. **La marca se suma, no reemplaza "rápida" o "lenta"** (UX-141): "Insulina rápida (Fiasp)". Hay pares de marcas que se confunden mucho (Humalog, rápida, y Humulin N, lenta); el tipo nunca se pierde de vista.
5. **El gráfico abre como lo elijas** (UX-142): el mismo control de cuatro opciones que tiene arriba el gráfico, en Configuración, y se guarda al tocarlo.
6. **Máximo y mínimo, con un interruptor** (UX-143), como los del iPhone.
7. **Tu rango, en una hoja con un gráfico de muestra** (UX-144): dos frases con los números en el medio ("Franja verde de 80 a 170 mg/dL", "Línea roja debajo de 70 mg/dL") y un dibujo que cambia mientras escribís. El color de arriba de Hoy sigue a tu rango.
8. **Lo de "a tu gusto" se guarda solo, con un "Guardado" chico** (UX-145), como en Ajustes del iPhone.

Preguntas para vos (sección 3, al final): cinco, marcadas **Pregunta** en cada propuesta.

## 2. Identidad y sistema visual

La identidad es la de la revisión 5 (concepto D, "Azul tinta"; `docs/ux/revision-5.md` §2): **precisa, serena, cercana**. Esta revisión no cambia la paleta, la letra ni las formas; suma tres piezas que la app no tenía y fija cómo se usan.

- **Lista agrupada** (la de Ajustes del iPhone): renglones de al menos 52 de alto dentro de una tarjeta blanca, separados por una línea fina, con el rótulo a la izquierda, el valor en gris y "›" a la derecha cuando abre algo. Arriba de cada grupo, un título chico en mayúsculas grises ("TUS INSULINAS"); debajo, si hace falta, una nota chica en gris.
- **Interruptor**: el del iPhone, en el azul de la app cuando está prendido. Apagado, con un borde gris visible (no solo un gris claro), para que se distinga sin depender del color.
- **Control de opciones** ("6 h · 12 h · 24 h · Día"): el mismo de arriba del gráfico, con la opción elegida llena de azul (UX-131).
- **El bloque de la dosis**: el fondo oscuro que ya usan los números de la dosis en el detalle de una comida, ahora también para "Para la dosis" en Configuración. Regla nueva: **ese fondo marca lo que cambia o vigila la dosis**, y nada más.
- **Movimiento**: el "✓ Guardado" de un grupo aparece con un fundido corto y se va solo a los 2 segundos; sin él, con "Reducir movimiento".
- **Modo oscuro**: las listas van sobre `surface` oscuro; el bloque de la dosis, en `display` oscuro con borde `line-raised` para que no se funda con el fondo.

### Para implementar (sistema)

| Pieza | Tokens | Contraste |
|---|---|---|
| Título de grupo (13 px, 600, mayúsculas, +0,04 em) | `text-ink-soft` sobre `paper` | 6,5:1 |
| Valor de un renglón | `text-ink-soft` sobre `surface` | 7,1:1 |
| Nota del bloque de la dosis | `on-display-soft` sobre `display` | 9,6:1 |
| Interruptor prendido | `accent` sobre `surface` | 11:1 (mínimo para un control, 3:1) |
| Interruptor apagado | fondo `sunken`, borde 1,5 px `line-strong` | borde 3,6:1 sobre `surface` |
| "✓ Guardado" (13 px) | `text-success` sobre `paper` | 5,9:1 |

Renglón: `min-h-13 px-4 py-2.5`, separador `border-t border-line`; grupo: `rounded-card border border-line bg-surface overflow-hidden`. Las clases nuevas (grupo, renglón, título de grupo) van en `src/components/styles.ts`. Interruptor: `<button role="switch" aria-checked>` de 51 × 31 dentro de un renglón que entero es el área de toque (44 px o más). Bloque de la dosis: `bg-display text-on-display rounded-display p-4`, los campos adentro siguen blancos (`bg-surface text-ink`).

## 3. Propuestas

### UX-138 — Configuración en dos zonas: la dosis y lo demás

- **Pantallas**: `scripts/ux-screens/out/rev6/32-configuracion.png`, `32-configuracion-full.png`. Boceto: [config-pantalla.html](bocetos/config-pantalla.html).
- **Qué se observa**: hoy son tres tarjetas iguales ("Tu ratio", "Alertas", "Cuenta"). El ratio, que cambia cada dosis, tiene el mismo peso visual que "Cerrar sesión". "Guardar" queda justo en el borde de la pantalla al abrirla, medio tapado por la barra de abajo. Si se suman cuatro tarjetas más con el mismo formato, la pantalla llega a tres de largo, y "Guardar" queda en el medio sin que se sepa si guarda también lo de abajo.
- **Por qué importa**: la pantalla mezcla dos cosas de riesgo muy distinto: una que cambia cuántas unidades te ponés y otras que solo cambian cómo se ve algo. Separar por riesgo es lo que pide la guía de factores humanos de la FDA (que lo crítico se distinga de lo demás). Apple pide pocos ajustes y bien agrupados ([HIG, Settings](https://developer.apple.com/design/human-interface-guidelines/settings)); la ley de la región común ([Laws of UX](https://lawsofux.com/law-of-common-region/)) dice que lo que está dentro de un mismo recuadro se lee como una unidad.
- **Tres formas** (boceto):
  - **A · Una tarjeta más por tema**: como hoy, con tres tarjetas nuevas. Gana: nada cambia. Arriesga: pantalla larga y un "Guardar" ambiguo.
  - **B · Un índice, como Ajustes del iPhone**: renglones con su valor ("Tu ratio — 1 u cada 15 g ›") que abren cada uno su pantalla. Gana: entra todo en una pantalla y se parece a Ajustes. Arriesga: el ratio pierde protagonismo y queda a un toque más.
  - **C · Dos zonas** (recomendada): arriba, "Para la dosis", en el bloque oscuro de los números de la dosis: el ratio en su frase y las dos alertas, con "Guardar" adentro. Debajo, en listas claras: "Tus insulinas", "Gráfico" y "Cuenta". Lo de abajo no tiene botón: se guarda al tocarlo (UX-145).
- **Recomendación: C.** Lo serio se ve serio, y lo que entra al abrir la pantalla es justo eso. "Guardar" deja de quedar en el borde, y queda claro qué guarda. El precio son dos formas de guardar en una misma pantalla; se resuelve con la ubicación (el botón vive dentro del bloque) y con el "✓ Guardado" que aparece en cada grupo de abajo.
- **Orden final**: "‹ Hoy" · Configuración · **Para la dosis** (ratio, alertas, Guardar) · **Tus insulinas** (Rápida, Lenta) · **Gráfico** (Abre en, Máximo y mínimo, Tu rango) · **Cuenta** (Cerrar sesión, como renglón de lista en azul) · pie (USDA y "No es un dispositivo médico.").
- **Prioridad**: Uso diario. **Esfuerzo**: M. **Depende de**: nada (UX-139 a UX-145 viven dentro). **Cambia**: spec §6.8 (las tres tarjetas de M1, UX-25, #81) y UX-71 en la ubicación del ratio.

#### Para implementar

- `SettingsPage.tsx`: la sección "Para la dosis" envuelve `SettingsForm` (ratio y alertas, con su `Confirmation` del ratio, que no cambia). Título del bloque: `h2` visible, "Para la dosis" (13 px, mayúsculas, `on-display-soft`). El ratio sigue en su frase con el campo de 5,5 rem; la nota del ejemplo pasa a `on-display-soft`. Separador entre ratio y alertas: 1 px `rgb(255 255 255 / .14)`.
- "Guardar" dentro del bloque: botón claro (`bg-on-display text-display`, 52 px de alto, ancho completo). El recuadro ámbar de confirmar el ratio va también dentro del bloque, en el lugar del botón (con `on-display-warning` para el texto destacado, como en el detalle).
- Debajo, tres grupos (`section` con `h2` cada uno) con 24 px entre grupos y 8 px entre el título y su lista.
- "Cerrar sesión" pasa de botón secundario a renglón de lista (texto `accent`, 52 px). La carga (`LoadingShapes`) cambia a una forma del alto del bloque oscuro y una por grupo.
- El aviso "Para empezar, completá la alerta de dosis máxima…" (umbral sin valor) queda arriba del bloque, como hoy.

### UX-139 — Las alertas, en una frase y con su explicación al día

- **Pantallas**: `52-configuracion-info.png`.
- **Qué se observa**: el ⓘ de "Dosis máxima" dice "Si la dosis **calculada** da más que esto, la app te avisa en el momento **y te pide que confirmes antes de guardar** la comida". Desde M18 (#164) avisa la rápida que escribís, no la calculada, y desde #169 no se pide confirmación. El de "Gramos por alimento" también promete una confirmación que ya no existe. Además, "Dosis máxima" no dice que es solo para la rápida (la lenta no avisa, §8.5).
- **Por qué importa**: una explicación que describe una red de seguridad que ya no está es peor que no tener explicación: la persona confía en que la app la va a frenar, y la app solo muestra un aviso. Nielsen, heurística 2, "coincidencia entre el sistema y el mundo real", y 1, "visibilidad del estado" ([NN/g](https://www.nngroup.com/articles/ten-usability-heuristics/)).
- **Propuesta**: las dos alertas, en un renglón con una frase que se lee de corrido: "Avisar si la rápida pasa de [ 15 unidades ] o un alimento de [ 500 g ]". Si el ancho no alcanza (letra agrandada), cada mitad baja a su renglón. Los ⓘ nuevos:
  - Rápida: "Si escribís más unidades de rápida que esto, la app te lo marca en el momento, debajo del campo. No te frena: es para que lo mires dos veces. La lenta no avisa."
  - Gramos: "Si cargás más gramos que esto de un solo alimento, la app te lo marca en el momento. Sirve para detectar un error de tipeo."
- **Prioridad**: **Seguridad**. **Esfuerzo**: S. **Depende de**: nada (si no se hace UX-138, igual se corrigen los dos ⓘ). **Cambia**: spec §6.8 (rótulos de #52 y UX-71, y textos de #67).

#### Para implementar

- `src/features/settings/fields.ts`: `DOSE_WARNING_INFO`, `GRAMS_WARNING_INFO` con los textos de arriba; rótulos visibles "Avisar si la rápida pasa de" y "o un alimento de"; nombres para VoiceOver completos: "Avisar si la rápida pasa de cuántas unidades" y "Avisar si un alimento pasa de cuántos gramos".
- Dos columnas (`grid grid-cols-2 gap-3`) a 393 px; con el campo de 11 rem no entran, así que el ancho de cada campo pasa a `w-full` dentro de su columna (el número en 20 px seminegrita y la unidad adentro, como hoy). Con letra agrandada (`text-base` mayor a 20 px), una columna.
- El error de cada campo debajo de su campo, como hoy.

### UX-140 — La marca de cada insulina, de una lista en una hoja

- **Pantallas**: no existe hoy. Boceto: [config-insulinas.html](bocetos/config-insulinas.html), arriba.
- **Qué se observa**: lo decidido es una lista de rápidas, otra de lentas y "Otra". Falta cómo se elige.
- **Por qué importa**: Apple recomienda, para una lista corta de opciones excluyentes, una lista o un menú en contexto, ordenada de forma predecible (alfabética) ([HIG, Pickers](https://developer.apple.com/design/human-interface-guidelines/pickers)). Salud del iPhone, al agregar un medicamento, primero lo busca en una lista y deja el nombre propio para después ([Apple](https://support.apple.com/en-us/105064)). La lista ya separa rápidas y lentas: así no se puede elegir una lenta en el lugar de la rápida, que con texto libre sí se podría.
- **Tres formas** (boceto):
  - **A · Una hoja con la lista** (recomendada): en Configuración, "Rápida — Fiasp ›"; al tocarla sube una hoja con "Sin nombre" primero, las marcas en orden alfabético con el nombre genérico chico debajo ("lispro"), y "Otra" al final. Tocar una la elige, guarda y cierra la hoja. "Otra" abre un campo ahí mismo, con "Listo".
  - **B · Las marcas a la vista, como botones**: dos nubes de botones redondeados en la misma pantalla. Gana: nada que abrir. Arriesga: la pantalla se alarga mucho, y con letra grande cada nube ocupa media pantalla, para algo que se elige una vez.
  - **C · Escribir y que sugiera**: un campo con sugerencias. Gana: cualquier marca. Arriesga: tipear, nombres mal escritos y, sobre todo, nada impide escribir "Humulin N" en el lugar de la rápida.
- **Recomendación: A.** Es lo más conocido (la lista con un redondel de Ajustes), cada lista solo tiene su tipo y no alarga la pantalla. El nombre genérico ayuda a quien conoce su insulina por la droga o la tiene de otra marca.
- **La lista propuesta** (orden alfabético; **Pregunta 1**):
  - Rápida: Apidra (glulisina), Fiasp (aspártica), Humalog (lispro), Lyumjev (lispro), NovoRapid (aspártica), Regular (humana, "corriente"), Otra.
  - Lenta: Basaglar (glargina), Lantus (glargina), Levemir (detemir), NPH (humana, "intermedia"), Toujeo (glargina), Tresiba (degludec), Otra.
- **"Otra"**: campo de texto, hasta 24 caracteres, con "Escribí el nombre" de ejemplo; "Listo" guarda (vacío, vuelve a "Sin nombre"). Al volver a abrir la hoja, "Otra" aparece elegida con su nombre debajo.
- **Prioridad**: Uso diario. **Esfuerzo**: M. **Depende de**: UX-138 (el lugar), UX-145 (cómo se guarda). **Cambia**: spec §6.8 (nuevo) y §7.1 (`user_settings`).

#### Para implementar

- Columnas `rapid_insulin_name text null` y `basal_insulin_name text null` (sin nombre = `null`), con CHECK de largo 1 a 24 tras recortar espacios; permisos por columna como el resto de `user_settings`. Se guarda el **texto** de la marca, no un código: la lista puede cambiar sin migración, y un nombre que salga de la lista se sigue mostrando.
- Las dos listas en `src/lib/insulins.ts` (las usan Configuración y meals): `{ name, generic }[]` por tipo.
- La hoja reusa el componente de hoja de "Anotar" (arrastre para cerrar, ✕ de 44 px). Renglones de 56 px, `role="radiogroup"` con `role="radio"`, nombre para VoiceOver "Fiasp, aspártica". Al elegir: guarda; si falla, la hoja queda abierta con el aviso de error genérico y la elección anterior marcada.
- Recortar espacios al guardar "Otra"; si coincide (sin importar mayúsculas) con una de la lista, se guarda con la forma de la lista.

### UX-141 — "Rápida" o "lenta" siempre a la vista, con la marca al lado

- **Pantallas**: `11-anotar.png`, `12-insulina-lenta.png`, `26-historial-hoy-ayer.png`, `28-insulina-detalle.png`, `27-comida-detalle-full.png` ("Anotada con esta comida"), `58-hoy-guardada-glucosa.png` (aviso al guardar) y el globo de las marcas del gráfico. Boceto: [config-insulinas.html](bocetos/config-insulinas.html), abajo.
- **Qué se observa**: hoy todos esos lugares dicen "Insulina rápida" o "Insulina lenta" (o "Rápida"/"Lenta" en la hoja), y salen de un único lugar del código, así que el cambio es parejo en toda la app.
- **Por qué importa**: lo peligroso no es un nombre largo, es **confundir la rápida con la lenta** (la lenta va en dosis varias veces más grandes). Los nombres de marca de insulina están entre los que más se confunden en farmacias y hospitales: Humalog y Humulin, NovoLog y Novolin ([ISMP, nombres que se confunden](https://online.ecri.org/hubfs/ISMP/Resources/ISMP_ConfusedDrugNames.pdf); [Pennsylvania Patient Safety Authority](https://patientsafety.pa.gov/ADVISORIES/Pages/200506_30.aspx)). Una persona puede usar justo Humalog de rápida y Humulin N de lenta: si la app mostrara solo la marca, las dos palabras que tiene que distinguir con hambre y apurada se parecen.
- **Tres formas** (boceto):
  - **1 · Primero qué es, después la marca** (recomendada): en la hoja Anotar, "**Rápida** Fiasp" (la marca en gris, al lado); en el resto, "Insulina rápida (Fiasp)".
  - **2 · Primero la marca, el tipo de apellido**: "**Fiasp** rápida". Se parece a la lapicera, pero lo que se lee primero es lo que se confunde.
  - **3 · Solo la marca**, con la jeringa hueca o rellena como única diferencia. No la recomiendo: con Humalog y Humulin N es exactamente el error que la app tiene que impedir.
- **Recomendación: 1**, en todos lados, con el mismo formato. **Pregunta 2**: lo acordado decía "Sin nombre, quedan 'Insulina rápida' e 'Insulina lenta'", lo que puede leerse como que la marca los reemplaza; mi recomendación es sumarla, no reemplazar.
- **Cómo queda cada lugar** (sin marca elegida, todo igual que hoy):
  - Hoja Anotar: "Rápida" en seminegrita y "Fiasp" en gris, en el mismo renglón; "Última:" de la lenta sin cambios.
  - Historial: "Insulina lenta (Tresiba)", con "(Tresiba)" en gris.
  - Detalle: "Insulina rápida (Fiasp)" arriba de la dosis; "Borrar insulina" sin cambio.
  - "Anotada con esta comida: Insulina rápida (Fiasp) · 7 unidades ›".
  - Aviso al guardar: "Insulina rápida (Fiasp) **4** unidades".
  - Globo del gráfico: "22:00 · Insulina lenta (Tresiba), 18 unidades ›". VoiceOver de la marca: "Insulina lenta, Tresiba, 18 unidades".
- **Un registro guarda la marca que tenía** (**Pregunta 3**): si mañana cambiás de Fiasp a Lyumjev, ¿las insulinas viejas dicen "Fiasp" o "Lyumjev"? Lo más simple es mostrar siempre la marca de hoy (no hay que guardar nada en cada registro), pero entonces el historial dice una marca que no usaste. Recomiendo **la marca de hoy, sin guardarla en cada registro**: es una ayuda para reconocerla, no un registro clínico, y cambiar de marca es raro. Si el usuario prefiere el dato exacto, va una columna más en `meals`.
- **Prioridad**: **Seguridad**. **Esfuerzo**: M. **Depende de**: UX-140. **Cambia**: #155, #156 y #163 en los textos; spec §6.6, §6.7 y §6.10.

#### Para implementar

- `insulinName(type)` en `src/features/meals/history.ts` pasa a recibir la marca (`insulinName(type, brand)`), y lo usan `MealDetail.tsx`, `savedNotice.ts`, `glucoseChart.ts` (`mealMarkName`) y la descripción para VoiceOver del historial. El formato de texto, en un solo lugar: `brand === null ? 'Insulina rápida' : 'Insulina rápida (Fiasp)'`. En los lugares visuales, la marca va en un `span` `text-ink-soft`.
- `InsulinRows.tsx`: el rótulo del renglón sigue siendo "Rápida"/"Lenta" (`font-semibold`), y la marca en un `span` `text-ink-soft font-normal` a 8 px; con una marca larga, se corta con "…" (`truncate`, `min-w-0`) antes que empujar el campo de unidades. Nombre para VoiceOver del campo: "Rápida, Fiasp, unidades".
- Las marcas salen de `useSettings()`; mientras cargan, se muestra sin marca (no se espera).

### UX-142 — El gráfico abre en el período que elijas

- **Pantallas**: `43-glucosa.png` (abre en 24 h), `48-glucosa-dia.png`. Boceto: [config-grafico.html](bocetos/config-grafico.html), arriba.
- **Qué se observa**: el gráfico abre siempre en 24 h y no recuerda el último elegido (§6.10). En `48-glucosa-dia.png`, "Día" a la 1:47 muestra menos de dos horas: si alguien lo elige para abrir, temprano a la mañana va a ver muy poco.
- **Por qué importa**: buenos valores por defecto y pocos ajustes ([HIG, Settings](https://developer.apple.com/design/human-interface-guidelines/settings)); usar el mismo control que ya se conoce (ley de Jakob, [Laws of UX](https://lawsofux.com/jakobs-law/)).
- **Tres formas**:
  - **A · El mismo control, en Configuración** (recomendada): "Abre en" con "6 h · 12 h · 24 h · Día", igual al de arriba del gráfico; se guarda al tocarlo. Con "Día" elegido, debajo: "Desde las 0 h de hoy. Temprano a la mañana se ve poco.".
  - **B · Desde el gráfico mismo**: mantener apretado un período abre "Abrir siempre en 12 h". Gana: se decide donde se usa (Apple lo sugiere para opciones de una tarea). Arriesga: es un gesto escondido que casi nadie descubre.
  - **C · Que recuerde el último**: sin ajuste. Arriesga: la app decide por la persona (abre distinto según lo último que tocó, y no siempre se acuerda), justo lo que no queremos.
- **Recomendación: A.** Es lo que se pidió, se encuentra donde se busca y no adivina. El valor por defecto sigue siendo 24 h.
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: UX-145. **Cambia**: spec §6.10 ("Arranca siempre en 24 h").

#### Para implementar

- Columna `chart_default_period text not null default '24'` con CHECK en (`'6'`, `'12'`, `'24'`, `'day'`) (o el tipo que elija el planner; el valor de la app es `ChartPeriod`).
- `GlucoseChartPage.tsx`: `useState<ChartPeriod>(24)` toma el de la configuración; si la configuración todavía no llegó, 24 h, y **no** salta cuando llega si la persona ya tocó otro período. Cambiar el período en el gráfico no cambia el ajuste.
- En Configuración, el control reusa el del encabezado del gráfico (mismas clases), sobre `surface`; `role="radiogroup"`, nombre "Abre en".

### UX-143 — Máximo y mínimo, con un interruptor

- **Pantallas**: `43-glucosa.png` (197 y 71). Boceto: [config-grafico.html](bocetos/config-grafico.html).
- **Qué se observa**: los dos números chicos de la más alta y la más baja están siempre (UX-32).
- **Por qué importa**: un sí o no se elige con un interruptor dentro de un renglón de lista ([HIG, Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles)), que hace efecto en el momento, sin "Guardar" ([NN/g](https://www.nngroup.com/articles/toggle-switch-guidelines/)).
- **Propuesta**: renglón "Máximo y mínimo" con la nota "El número de la más alta y la más baja" debajo, en gris, y el interruptor a la derecha (prendido por defecto). Apagado: el gráfico no muestra esos dos puntos ni sus números, en Hoy, en `/glucose` y en "Glucosa antes y después" del detalle. La lectura que se toca con el dedo y el punto de la última no cambian.
- Consideré ponerlo como un "mini gráfico" de muestra al lado del interruptor: no hace falta, la nota alcanza y la pantalla queda más corta. Va solo en el boceto, como referencia.
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: UX-145. **Cambia**: spec §6.10 ("Puntos marcados").

#### Para implementar

- Columna `chart_show_extremes boolean not null default true`.
- `chartExtremes` no cambia: la página no lo dibuja si el ajuste está apagado. La descripción para VoiceOver del gráfico ("entre 65 y 210 mg/dL") se mantiene (es útil y no se ve).
- Renglón entero tocable; `button role="switch" aria-checked`, nombre "Máximo y mínimo".

### UX-144 — Tu rango, en una hoja con un gráfico de muestra

- **Pantallas**: `43-glucosa.png`, `44-glucosa-baja.png`, `45-glucosa-alta.png`. Boceto: [config-grafico.html](bocetos/config-grafico.html), "Tu rango".
- **Qué se observa**: la franja (80 a 170) y la línea roja (debajo de 70) son fijas. El color de arriba de Hoy usa esos mismos números (baja debajo de 70, en la franja de 80 a 170).
- **Por qué importa**: son números exactos, y para un número exacto no sirve un control que se arrastra ([NN/g, sliders](https://www.nngroup.com/articles/gui-slider-controls/)); Apple sugiere un campo cuando el valor varía mucho ([HIG, Steppers](https://developer.apple.com/design/human-interface-guidelines/steppers)). Los fabricantes de sensores parten de 70 a 180 y dejan cambiarlo, aclarando que se hable con el médico ([Abbott](https://www.freestyleprovider.abbott/content/dam/adc/freestyleprovider/countries/us-en/documents/Brochure_FreeStyleLibre3_Getting_Started_Guide.pdf), [Dexcom](https://www.dexcom.com/en-us/all-access/dexcom-cgm-explained/new-g7-app-features)).
- **Tres formas** (boceto):
  - **A · Dos frases y un gráfico de muestra** (recomendada): en Configuración, el renglón "Tu rango — Franja de 80 a 170 · roja debajo de 70 ›" abre una hoja con un gráfico de ejemplo arriba (que cambia mientras escribís) y dos frases, como la del ratio: "Franja verde de [80] a [170] mg/dL" y "Línea roja debajo de [70] mg/dL". Debajo, "Es solo cómo se ve el gráfico y el color de arriba de Hoy. No cambia la dosis.", "Guardar rango" y el link "Volver a 80 a 170 y 70".
  - **B · Mover los bordes con el dedo**: el gráfico de muestra grande con tres manijas, más botones − y + de a 5. Muy visual, pero impreciso, y las manijas del 70 y del 80 se pisan.
  - **C · Elegir de unas pocas, o a medida**: "70 a 180", "70 a 140" y "A medida". Un toque, pero una lista de rangos parece una indicación médica.
- **Recomendación: A.** Tipear tres números exactos es lo más claro, y el gráfico de muestra da la confirmación visual que da B sin su imprecisión. Es la misma forma que el ratio: una frase con el número en el medio.
- **Validación** (errores al salir del campo, como en toda la app): números enteros entre 40 y 300 ("Tiene que estar entre 40 y 300."; con coma: "Poné un número sin coma."); el primero de la franja menor que el segundo ("El primer número tiene que ser menor que el segundo."); la línea roja igual o más abajo que el comienzo de la franja ("Tiene que ser igual o menor que 80.", con el número de la franja). Mientras hay un error, el gráfico de muestra queda como estaba.
- **El color de arriba de Hoy sigue a tu rango** (**Pregunta 4**): baja, debajo de tu línea roja; en la franja, dentro de tu franja; fuera, el resto hasta 250; muy alta, más de 250 (fijo). VoiceOver: "arriba de 170" pasa a decir tu número. Lo recomiendo: si no, el gráfico y el color dirían cosas distintas.
- **Valor inicial para una cuenta nueva** (**Pregunta 5**): hoy, 80 a 170 y 70, que fue tu elección. Para alguien nuevo, recomiendo 70 a 180 y 70, que es con lo que arrancan los sensores; vos lo cambiás a 80 a 170 una vez desde la hoja.
- **Prioridad**: Uso diario. **Esfuerzo**: M. **Depende de**: UX-138. **Cambia**: decisiones #119 (el 70 fijo), #125 y #142 (los niveles del encabezado); spec §6.10 y §6.9; la regla de colores de `CLAUDE.md` no cambia (los colores son los mismos, solo los límites).

#### Para implementar

- Columnas `range_low_mgdl`, `range_high_mgdl`, `low_line_mgdl` (`integer not null` con default), con CHECK: entre 40 y 300, `low < high`, `low_line <= low`. La validación en la app con un parser de enteros (lo de "Tiene que estar entre…" va en `src/lib/errors.ts`).
- `glucoseChart.ts`: `BAND_LOW_MGDL`, `BAND_HIGH_MGDL` y `LOW_MGDL` dejan de ser constantes y pasan como parámetro del gráfico (que ya recibe todo por parámetro, §6.10); lo mismo para el nivel del encabezado. `VERY_HIGH_MGDL` queda fijo.
- Los rótulos de la franja en el eje usan los números del usuario; la regla de "un número a menos de 24 px de un rótulo de la franja no se escribe" sigue igual con los números nuevos.
- Hoja: la del UX-140; gráfico de muestra de 180 px con una curva de ejemplo fija que cruza la franja y baja de la línea roja (dibujada con el mismo componente del gráfico y datos inventados), rotulado "Ejemplo". Campos de 5,5 rem como el del ratio. "Guardar rango" principal; "Volver a…" link de 44 px que solo llena los campos (no guarda).

### UX-145 — Lo de "a tu gusto" se guarda al tocarlo

- **Pantallas**: boceto [config-pantalla.html](bocetos/config-pantalla.html), "C, desplazando".
- **Qué se observa**: hoy todo se guarda con un botón. Para un interruptor o una lista, un "Guardar" aparte es un paso que se olvida (se toca el interruptor, se vuelve atrás y no quedó).
- **Por qué importa**: [NN/g](https://www.nngroup.com/articles/toggle-switch-guidelines/): un interruptor hace efecto en el momento. Así funciona Ajustes del iPhone, que es lo que la persona ya conoce.
- **Propuesta**: el período, el interruptor y la marca de cada insulina se guardan al tocarlos. Junto al título del grupo aparece "✓ Guardado" (13 px, verde de guardado), que se va a los 2 segundos. Mientras guarda, el control queda como se tocó; si falla, vuelve a lo anterior y debajo del grupo dice "No se pudo guardar. Revisá la conexión y reintentá.". El rango, que se tipea, se guarda con su botón ("Guardar rango"), y el ratio y las alertas con "Guardar" del bloque de la dosis, como hoy. Debajo del grupo "Gráfico", una nota: "Es solo cómo se ve el gráfico: no cambia la dosis.".
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: UX-138. **Cambia**: spec §6.8 (una sola forma de guardar). No choca con "sin actualizaciones optimistas", que es para comidas y alimentos; igual, "Guardado" aparece solo cuando el servidor confirma.

#### Para implementar

- Una `useMutation` por cambio (la misma de `useUpdateSettings`, con solo la columna que cambia); al terminar, la fila vuelve a la caché como hoy (`afterSettingsSaved`). Un segundo toque mientras guarda espera al primero (o se deshabilita el control mientras tanto, lo más simple).
- "✓ Guardado" con `role="status"`; el error con `role="alert"`.

### UX-146 — Detalles de la pasada

- **"Guardar" medio tapado al abrir** (`32-configuracion.png`): queda en el borde, debajo de la barra. Con UX-138 sube dentro del bloque y se ve entero; si no se hace UX-138, que el formulario deje un margen de abajo del alto de la barra. Pulido, S.
- **"Cerrar sesión" con el mismo peso que "Guardar"**: pasa a un renglón de lista (UX-138). Pulido, S.
- **El pie de USDA**: queda, pero con el mismo margen izquierdo que los títulos de grupo (16 px desde el borde de la tarjeta). Pulido, S.
- **Sin el título "Tu ratio"**: dentro de "Para la dosis", la frase ya dice qué es; el título repetía. Si se prefiere conservarlo, chico, como título de grupo. Pulido, S.

### Lo que vi de paso (no es de Configuración)

- **El mismo dato, dos palabras** (`26-historial-hoy-ayer.png`): en una comida, "la cuenta daba 8,55"; en la de abajo, "calculada 6,62". Es el mismo dato (lo que daba la cuenta); la segunda es de una comida de antes de M18. Propongo "la cuenta daba" en las dos.
- **La captura `57-glucosa-comidas-juntas` falló** (dos marcas agrupadas con el mismo nombre para VoiceOver): con dos grupos de "2 comidas" en el mismo gráfico, el script no sabe cuál tocar. Es del script de capturas, no de la app, pero muestra que dos marcas pueden tener el mismo nombre para VoiceOver; sumarles la hora ("2 comidas: 13:05 y 13:25") ya lo resuelve si las horas difieren.

### Preguntas para vos

1. **La lista de marcas** (UX-140): ¿está bien esta? Rápida: Apidra, Fiasp, Humalog, Lyumjev, NovoRapid, Regular. Lenta: Basaglar, Lantus, Levemir, NPH, Toujeo, Tresiba. ¿Falta alguna que se use en Argentina, o sobra alguna? (No encontré un listado oficial vigente; esta sale de las marcas más conocidas y de guías de la región.)
2. **La marca se suma o reemplaza** (UX-141): recomiendo "Insulina rápida (Fiasp)", no solo "Fiasp".
3. **Cambiar de marca** (UX-141): ¿las insulinas ya anotadas muestran la marca de hoy (recomendado, más simple) o la que tenían al anotarlas?
4. **El color de arriba de Hoy sigue a tu rango** (UX-144): recomendado sí.
5. **El rango inicial para una cuenta nueva** (UX-144): 70 a 180 (recomendado) o 80 a 170 como hoy.

## 4. Flujos

- **Cargar una comida con dos alimentos y guardarla**: no cambia. Con una marca elegida, el renglón de insulina dice "Rápida Fiasp": la persona reconoce su lapicera sin perder la palabra "Rápida".
- **Agregar un alimento con la foto de la etiqueta**: no cambia.
- **Encontrar qué comiste ayer a la noche y cuánto te aplicaste**: hoy, "Insulina lenta 18". Con UX-141, "Insulina lenta (Tresiba) 18": la marca confirma de un vistazo cuál fue.
- **Corregir una cantidad mal tipeada**: no cambia.
- **Cambiar el ratio**: hoy, la tarjeta "Tu ratio" arriba, "Guardar" medio tapado al abrir, y el recuadro "¿Cambiar el ratio de 15 a 12?". Con UX-138, el ratio está en el bloque oscuro "Para la dosis", con "Guardar" a la vista y la misma confirmación adentro del bloque. La persona ve que está tocando algo serio.
- **Nuevo: elegir la marca de la rápida**: Hoy › engranaje › "Rápida — Sin nombre ›" › hoja › "Fiasp" (se guarda y se cierra; "✓ Guardado" en el grupo). Tres toques, sin teclado.
- **Nuevo: que el gráfico abra en 12 h**: Configuración › "Abre en" › "12 h" ("✓ Guardado"). Al volver a Hoy, el gráfico abre en 12 h.
- **Nuevo: cambiar el rango a 70-180**: Configuración › "Tu rango ›" › tipear 70 y 180 (el gráfico de muestra cambia) › "Guardar rango". Al volver, la franja y el color de arriba de Hoy son los nuevos.

## 5. A probar en el iPhone

- Que la hoja de marcas se cierre bien arrastrándola, y que "Otra" con el teclado abierto deje ver el campo y "Listo".
- El interruptor: que el renglón entero responda al toque, y que con "Reducir movimiento" el "✓ Guardado" aparezca sin animación.
- El bloque oscuro "Para la dosis" al sol: que los campos blancos y "Guardar" se lean bien.
- Con letra agrandada: las dos alertas bajan a dos renglones; una marca larga ("Otra" de 24 letras) se corta con "…" en la hoja Anotar sin empujar el campo de unidades.
- VoiceOver en la hoja Anotar: que lea "Rápida, Fiasp, unidades".
- El gráfico abriendo en "Día" a primera hora de la mañana: si se ve demasiado vacío, sumar la nota también en el gráfico.

## 6. Fuentes consultadas

- Apple, Human Interface Guidelines: [Settings](https://developer.apple.com/design/human-interface-guidelines/settings), [Pickers](https://developer.apple.com/design/human-interface-guidelines/pickers), [Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles), [Steppers](https://developer.apple.com/design/human-interface-guidelines/steppers).
- Apple, [Agregar y registrar medicamentos en Salud](https://support.apple.com/en-us/105064).
- Nielsen Norman Group: [10 heurísticas](https://www.nngroup.com/articles/ten-usability-heuristics/), [Toggle-Switch Guidelines](https://www.nngroup.com/articles/toggle-switch-guidelines/), [Slider Design](https://www.nngroup.com/articles/gui-slider-controls/).
- Laws of UX: [Región común](https://lawsofux.com/law-of-common-region/), [Ley de Jakob](https://lawsofux.com/jakobs-law/).
- WCAG 2.2: [1.4.11 Contraste de lo que no es texto](https://www.w3.org/TR/WCAG22/#non-text-contrast).
- ISMP: [List of Confused Drug Names](https://online.ecri.org/hubfs/ISMP/Resources/ISMP_ConfusedDrugNames.pdf); Pennsylvania Patient Safety Authority: [Mix-ups between similar names of insulin products](https://patientsafety.pa.gov/ADVISORIES/Pages/200506_30.aspx); Pharmacy Times: [Select high-alert medications require caution](https://www.pharmacytimes.com/publications/issue/2020/december2020/select-high-alert-medications-require-caution).
- Abbott: [FreeStyle Libre 3, guía de inicio](https://www.freestyleprovider.abbott/content/dam/adc/freestyleprovider/countries/us-en/documents/Brochure_FreeStyleLibre3_Getting_Started_Guide.pdf), [rango propio para los informes](https://www.freestyle.abbott/en-us/support/faq/apps/setting-up-a-custom-target-range-for-reports-in-the-libre-app.html).
- Dexcom: [funciones nuevas de la app G7 (rango propio)](https://www.dexcom.com/en-us/all-access/dexcom-cgm-explained/new-g7-app-features).
- Insulinas en la región: [Hospital Garrahan, tabla de insulinas](https://www.garrahan.gov.ar/PDFS/medicamentos/tablas/Insulina_v3.pdf); [ALAD, guía 2015](https://redemc.net/campus/wp-content/uploads/2015/11/DM2_A10_2015.pdf).

## 7. Lo que decidió el usuario (2026-12-07)

- **Se hacen**: UX-138, UX-139, UX-140, UX-142, UX-143, UX-144, UX-145 y UX-146.
- **No se hace UX-141**: la marca **reemplaza** a "Insulina rápida" o "Insulina lenta" (Pregunta 2); sin marca elegida, quedan esos nombres.
- **Pregunta 1**: la lista propuesta va como está.
- **Pregunta 3**: las insulinas ya anotadas muestran la marca de hoy; no se guarda en cada registro.
- **Pregunta 4**: el color de arriba de Hoy y de `/glucose` sigue al rango elegido.
- **Pregunta 5**: una cuenta nueva arranca con 70 a 180 y la línea roja en 70.

## 8. Verificación de la tanda 3 (2026-12-07)

Capturas de antes: `scripts/ux-screens/out/rev6/` (en la carpeta principal del repo). Capturas de después: `scripts/ux-screens/out/m19-t3/` (en esta carpeta).

### Cómo quedó cada propuesta

| Propuesta | Resultado | Dónde se ve |
|---|---|---|
| UX-138 · Dos zonas | **Cumplida** | `32-configuracion.png` y `-full.png`: arriba, el bloque oscuro "Para la dosis" con el ratio, las alertas y "Guardar"; debajo, "Tus insulinas", "Gráfico" y "Cuenta". |
| UX-139 · Alertas en una frase | **Parcial** | `52-configuracion-info.png`: las explicaciones nuevas están bien. Pero la frase no se lee de corrido (ver el arreglo 1). |
| UX-140 · Marca en una hoja | **Cumplida** | `62-configuracion-insulinas.png`: la lista en orden, con el nombre de la droga debajo, y "Otra" con su campo y "Listo". |
| La marca en el historial, el detalle, el aviso y el gráfico (#174, #180) | **Cumplida en el código; no se puede ver** | El usuario de prueba no tiene marca elegida, así que `26-historial-hoy-ayer.png`, `28-insulina-detalle.png`, `58-hoy-guardada-glucosa.png` y `43-glucosa.png` muestran "Insulina rápida", como antes (que es lo correcto sin marca). Revisé que todos esos lugares toman el nombre de un solo lugar. |
| UX-142 · "Abre en" | **Cumplida** (vista en `32-configuracion-full.png`) | El mismo control de arriba del gráfico, con 24 h elegido. La nota de "Día" y el "✓ Guardado" no se pudieron capturar (ver abajo). |
| UX-143 · Máximo y mínimo | **Cumplida** (prendido) | `32-configuracion-full.png`. El estado apagado no se pudo capturar. |
| UX-144 · Tu rango | **Parcial** | `60-configuracion-rango.png` y `61-configuracion-rango-error.png`: la hoja, el gráfico de ejemplo y los campos están; la primera frase se corta mal (arreglo 2). |
| UX-145 · Se guarda al tocar | **Cumplida en el código** | No se ve en las capturas (la del grupo "Gráfico" falló). |
| UX-146 · Detalles | **Cumplida** | "Guardar" ya no queda tapado por la barra; "Cerrar sesión" es un renglón azul; el pie empieza en el mismo margen que los títulos; no hay más título "Tu ratio". |

Nada empeoró en otras pantallas: el gráfico de Hoy, el historial, el detalle y el aviso al guardar se ven igual que antes, y la confirmación de cambiar el ratio (`35-configuracion-cambiar-ratio.png`) quedó bien dentro del bloque oscuro.

### Arreglos obligatorios

1. **Las alertas, partidas en tres renglones** (`32-configuracion.png`). "Avisar si la rápida pasa" queda en un renglón, "de" solo en el siguiente y el ⓘ en un tercero, mientras que a la derecha "o un alimento de ⓘ" ocupa uno solo: los dos campos quedan con rótulos de distinto alto y la frase no se lee de corrido. Es lo primero que se ve después del ratio, en el bloque de la dosis. Propuesta: un renglón que introduce y dos rótulos cortos, uno sobre cada campo:
   - arriba, a todo el ancho: "Avisar si pasa de"
   - columna izquierda: "La rápida ⓘ" y el campo "15 unidades"
   - columna derecha: "Un alimento ⓘ" y el campo "500 g"
   Así los dos rótulos entran en un renglón cada uno, a la misma altura. Para VoiceOver quedan los nombres completos de hoy.
2. **"Franja verde de 80 a / 170 mg/dL"** (`60-configuracion-rango.png`): el segundo campo baja solo al renglón de abajo. Propuesta: "Franja de [80] a [170] mg/dL" (el gráfico de arriba ya muestra que es la verde) y los campos un poco más angostos, porque son números de tres cifras. Así entra en un renglón, igual que "Línea roja debajo de [70] mg/dL".

### Arreglos opcionales (recomendados)

3. **El gráfico de ejemplo parece de verdad** (`60-configuracion-rango.png`): tiene las horas reales de hoy ("15 h … 20:42") y el punto de "ahora", y la palabra "Ejemplo" queda chica y suelta debajo. Alguien puede pensar que es su glucosa de esta tarde, con una baja a las 19 h. Recomiendo sacarle las horas y el punto final, y poner "Ejemplo" dentro del gráfico, arriba a la derecha.
4. **El error del rango queda fuera de la vista** (`61-configuracion-rango-error.png`): el campo en rojo se ve, pero el mensaje queda debajo del borde. Con el gráfico de ejemplo un poco más bajo (o el error de la línea roja pegado a su campo, que ya lo está, más arriba en la hoja), se vería sin desplazar.
5. **"Listo" y el campo de "Otra"** (`62-configuracion-insulinas.png`): el botón es un poco más alto que el campo; que tengan la misma altura.

### Para el script de capturas (no es de la app)

- El estado `configuracion-grafico` falla: toca el botón de "Día" por su parte invisible (la opción está oculta a la vista y se elige por su rótulo). Hay que tocar el rótulo, o marcar la opción sin esperar a que se vea. Sin ese estado no se pudieron ver la nota de "Día", el interruptor apagado ni el "✓ Guardado".
- Para ver la marca en el historial, el detalle, el aviso y el gráfico, el script necesita un estado que devuelva una configuración con marca (como hace `fakeSettingsSave`), por ejemplo "Fiasp" y "Tresiba".

### A probar en el iPhone

- Elegir "Fiasp" y "Tresiba", y mirar el historial, el detalle, el aviso al guardar y el globo de una marca del gráfico: que se lean bien y que ninguna marca larga ("Otra" con 24 letras) corte el renglón.
- Tocar "Día" y apagar "Máximo y mínimo": que aparezca "✓ Guardado" y que el gráfico de Hoy abra en "Día" la próxima vez.
- En la hoja "Tu rango", con el teclado abierto: que se vean el campo y su error, y que "Guardar rango" se alcance sin cerrar el teclado.
- En la hoja de "Otra": que el campo no quede tapado por el teclado.
