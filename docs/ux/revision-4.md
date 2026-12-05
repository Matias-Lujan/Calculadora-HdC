# Revisión 4 de UX: cargar todo fácil y rápido (M17)

Revisión del recorrido de carga para la mejora M17 (`docs/plan.md`), en la rama `mejora-carga-facil`. El pedido: que anotar sea rápido y sin dolor en tres casos:

1. **Una comida contada**: los alimentos, sus cantidades y lo que se aplicó (lo de hoy, más rápido).
2. **Insulina sola**: las unidades y la hora, sin comer (por ejemplo, una corrección).
3. **Comí sin contar**: comida comprada, sin pesar ni etiqueta. Alcanza con anotar que comió y, si quiere, cuánto se aplicó; qué comió y una foto son opcionales. La app no calcula dosis ni estima HC.

Ya acordado: la app nunca adivina HC; la glucosa nunca entra al cálculo (regla 7) y los colores de la glucosa nunca van en Comida ni cerca de una dosis. La regla de "al menos un alimento por comida" va a cambiar, así que no se tomó como límite.

Capturas: `scripts/ux-screens/out/rev4/` (WebKit, iPhone 15). Bocetos, en `docs/ux/bocetos/`: abrilos en el navegador de la compu.

| Boceto | Qué muestra |
|---|---|
| [carga-a-atajos.html](bocetos/carga-a-atajos.html) | Concepto A: Comida con dos atajos |
| [carga-b-anotar.html](bocetos/carga-b-anotar.html) | Concepto B: el botón Anotar (recomendado) |
| [carga-c-un-registro.html](bocetos/carga-c-un-registro.html) | Concepto C: un solo registro, sin elegir |
| [carga-historial.html](bocetos/carga-historial.html) | Historial y detalle de los registros nuevos (iguales en los tres) |
| [carga-sueltas.html](bocetos/carga-sueltas.html) | Las mejoras sueltas de la comida contada, hoy y propuesta |

Los bocetos usan `hoy-base.js` y `carga-base.js` (de esta carpeta). No pude abrirlos en un navegador desde acá: si algo se ve corrido, es del boceto, no de la idea.

## 1. Resumen

1. **UX-85 · El botón Anotar (concepto B, recomendado)**: la pestaña Comida pasa a ser "Anotar", un botón redondo y lleno, y un toque abre una hoja con las tres formas de anotar a la altura del pulgar. Insulina sola y comí sin contar: 3 toques desde cualquier pantalla.
2. **UX-86 · Insulina sola**: un número grande, la hora y Guardar. Sin dosis calculada, sin valores sugeridos y sin glucosa al lado.
3. **UX-87 · Comí sin contar**: todo opcional (qué fue, foto, cuánto te aplicaste), y una frase clara: "Sin los HC, la app no calcula la dosis."
4. **UX-88 y UX-89 · Historial y detalle**: los registros nuevos se reconocen por un ícono y una frase, el total del día avisa cuántas comidas no se contaron y una comida sin contar se puede "contar después".
5. **UX-91 · Guardar siempre a mano**: un panel fijo abajo con los valores de la lapicera y un botón que dice lo que se guarda ("Guardar comida · 7 unidades"). Se termina la comida sin desplazar la pantalla.
6. **UX-92 y UX-93 · Menos tipeo**: la cantidad de la última vez a un toque (nunca precargada) y los recientes a mano también con la comida empezada.
7. **UX-94 · Unidades o gramos dentro del campo**: un renglón menos por alimento, y la unidad pegada al número que la usa.
8. **UX-95 · ¿Cuándo?, con atajos**: "Ahora", "Hace 15 min", "Hace 30 min" y "Otra hora", para anotar lo que pasó hace un rato sin pelear con el selector de fecha.

## 2. Identidad y sistema visual

El sistema de la revisión 1 (§2) y la 3 (§2.3, §2.4) sigue: no hay colores, letras ni tamaños nuevos. Lo que suma esta revisión:

- **Personalidad**: *cómplice, rápida, honesta*. Cómplice, porque acepta la vida real (a veces se come sin pesar, y eso también se anota sin culpa); rápida, porque lo frecuente se hace en pocos toques y con el pulgar; honesta, porque cuando no hay cuenta lo dice una vez, claro, y nunca rellena el hueco con una estimación.
- **Íconos nuevos** (del mismo set que ya usa la app, sin dependencias nuevas): la **jeringa** para la insulina sola y la **bolsa** para la comida sin contar. Se usan siempre con su texto al lado, nunca solos.
- **Componentes nuevos**:
  - **La hoja** (un panel que sube desde abajo y tapa la pantalla de atrás con una sombra): con la manija arriba, el título centrado y "Cancelar" o "‹ Anotar" a la izquierda. Media altura para elegir, altura completa cuando hay teclado o una dosis.
  - **El botón Anotar**: un círculo lleno del color de la app, un poco más grande que los íconos de la barra y apenas levantado, con "Anotar" debajo. Es lo único de la barra con fondo lleno: el protagonista.
  - **El panel de guardar** (UX-91): fijo sobre la barra, fondo blanco, una línea arriba y una sombra suave hacia arriba.
  - **El número de la insulina sola**: el campo grande, con la cifra al doble del tamaño de un campo común, en la letra redondeada de la dosis.
- **Movimiento**: la hoja sube en 250 ms con la curva de iOS y baja al deslizarla; con "reducir movimiento" activado, aparece con un fundido. El botón de guardar cambia su texto sin animar el número (un número que se mueve se lee mal).
- **Modo oscuro**: lo mismo con los tokens oscuros de siempre; la hoja usa `paper` y la sombra fuerte.

### Para implementar

| Uso | Token | Hex claro | Contraste |
|---|---|---|---|
| Botón Anotar | `bg-accent` y `text-on-accent` | `#5b2a6e` / `#ffffff` | 10,5:1 |
| Rótulo "Anotar" | `text-accent` sobre `paper` | `#5b2a6e` / `#faf6ef` | 9,8:1 |
| Botones suaves de la hoja | `text-accent` sobre `accent-soft` | `#5b2a6e` / `#efe4f2` | 8,5:1 |
| Textos grises ("si querés", notas) | `text-ink-soft` sobre `paper` / `sunken` | `#5f555a` | 6,6:1 / 6,0:1 |
| Resumen oscuro del detalle | `on-display` / `on-display-soft` sobre `display` | `#fff6e0` / `#cdbfd3` sobre `#2b1b33` | 15,0:1 / 9,2:1 |

- Hoja: `rounded-t-[20px]`, manija de 36 × 5, `shadow` de la escala 2, fondo `bg-paper`, sombra de atrás `rgb(20 12 18 / .38)`; `role="dialog"`, `aria-modal`, el resto inerte (como el buscador de §6.6); "atrás" la cierra con su propia entrada en el historial del navegador, como el buscador.
- Botón Anotar: 52 × 52 dentro del área de la pestaña, `-mt-3.5`, `shadow` con el acento al 35 %; rótulo `text-2xs` seminegrita.
- Campo grande de la insulina: 88 de alto, número `text-5xl` (48) `font-display` tabular, "unidades" `text-xl` `text-ink-soft`, sobre la misma línea base.
- Íconos: `Syringe` y `ShoppingBag` de `lucide-react` (ya instalado; cada ícono suma menos de 1 kB).

## 3. Propuestas

### UX-85 — Dónde se arranca a anotar: tres conceptos

**Pantallas**: Comida vacía (`out/rev4/02-inicio-vacio.png`), Comida con alimentos (`05-inicio-items.png`, `05-inicio-items-full.png`), Hoy (`43-glucosa.png`, `12-hoy-comida-guardada.png`).

**Qué se observa**: hoy la app sabe hacer una sola cosa, la comida contada. No hay forma de anotar una insulina sola ni una comida sin contar: la persona tiene que inventarse un alimento o no anotar nada, y el historial queda incompleto justo en los días más difíciles. Y la comida contada, que es la que más se usa, obliga a bajar dos pantallas para llegar a "Me apliqué" y "Guardar comida" (`05-inicio-items-full.png`).

**Por qué importa**: lo que no se puede anotar en dos toques no se anota (Nielsen, heurística 7, "flexibilidad y eficiencia de uso"). Y la persona tiene que *reconocer* las opciones, no recordarlas (heurística 6). Apps del rubro como Gluroo resuelven lo mismo con un botón "+" fijo que abre un menú guiado de insulina, comida y otras cosas; Strava pone el botón de grabar como protagonista de su barra.

Los tres conceptos comparten lo de UX-86 a UX-90 (las pantallas de insulina sola y comida sin contar, el historial y el detalle). Lo que cambia es **dónde se arranca y si hay que elegir**.

#### Concepto A · Comida con dos atajos (el seguro)

Boceto: [carga-a-atajos.html](bocetos/carga-a-atajos.html).

Nada se mueve. Comida, vacía, suma dos botones debajo del buscador, **Insulina sola** y **Comí sin contar**, que abren cada uno su hoja.

- **Gana**: el cambio más chico; la persona ya sabe dónde está Comida. Se puede hacer rápido.
- **Pierde**: la pestaña se sigue llamando "Comida" aunque anote insulina; los dos atajos solo están con la comida vacía (con una comida a medio cargar, para anotar una corrección hay que vaciarla o guardarla); quedan arriba, lejos del pulgar.
- **Toques** desde cualquier pantalla: contada, como hoy (7 y dos desplazamientos; 5 con las mejoras sueltas); insulina sola, 3 y el número; comí sin contar, 3.

#### Concepto B · El botón Anotar (el audaz, recomendado)

Boceto: [carga-b-anotar.html](bocetos/carga-b-anotar.html).

La pestaña Comida pasa a ser **Anotar**: un círculo lleno, el protagonista de la barra. Un toque, desde cualquier pantalla, abre una hoja a media altura con todo a la vista:

- arriba, lo de siempre para la comida contada: el buscador con "Con foto", los recientes y "Repetir" la comida de esta hora;
- abajo, en la zona del pulgar, dos botones grandes: **Insulina sola** y **Comí sin contar**.

Elegir un alimento cierra la hoja y abre la pantalla de la comida de siempre, con el alimento cargado. Los otros dos se completan en la misma hoja, que sube hasta arriba si hace falta el teclado. **Con una comida a medio cargar**, el botón lleva un punto y abre directo esa comida (como hoy la pestaña); desde ahí, la hoja sigue a un toque con "Anotar otra cosa" al pie de la comida.

- **Gana**: un solo lugar para todo, siempre a un toque y donde cae el pulgar; las tres formas se ven juntas, así nadie tiene que saber que existen; la persona que está mirando su gráfico en Hoy anota sin perder el lugar (la hoja se cierra y vuelve a Hoy); la barra gana identidad (el botón lleno es lo primero que se ve, como el de grabar de Strava). La comida contada no suma ningún toque: tocar un reciente en la hoja equivale a tocarlo hoy en Comida.
- **Pierde**: cambia la barra que la persona ya aprendió (una semana de costumbre); la pantalla vacía de Comida deja de existir como pantalla (su contenido pasa a la hoja), y hay que cuidar que la hoja no se sienta como un paso de más.
- **Toques**: contada, 5 con las mejoras sueltas (6 si elige un valor de la lapicera), sin desplazar; insulina sola, 3 y el número; comí sin contar, 3.

#### Concepto C · Un solo registro, sin elegir (el que rompe)

Boceto: [carga-c-un-registro.html](bocetos/carga-c-un-registro.html).

No hay tipos. "Anotar" es una sola pantalla: arriba, qué comiste (alimentos contados o el botón "No sé los HC"); abajo, fijo y en la zona del pulgar, el panel de la dosis: los HC y la dosis calculada si hay alimentos, "Me apliqué" y un botón que dice exactamente qué va a guardar ("Guardar insulina sola", "Guardar comida", "Guardar comida sin contar"; sin nada, "Anotá qué comiste o cuánto te aplicaste").

- **Gana**: cero decisiones; la persona hace lo que tiene en la cabeza y la app se acomoda. La comida contada se termina sin desplazar nunca, con la dosis y el botón juntos.
- **Pierde**: es el cambio más grande (la pantalla entera y el visor de la dosis, que pasa de arriba a abajo; cambia #66). Una persona que tipea la insulina antes de cargar los alimentos ve "Guardar insulina sola" y podría guardarla sin querer: el texto del botón lo previene, pero depende de que se lea. En el iPhone, un panel fijo abajo convive mal con el teclado (queda tapado o salta), y el visor arriba hoy funciona bien.
- **Toques**: contada, 5 sin desplazar; insulina sola, 3 y el número; comí sin contar, 3.

#### Recomendación: B

B da lo mismo que C en toques, pero con una elección explícita que se ve (nadie guarda una "insulina sola" por accidente) y sin mover el visor de la dosis, que hoy funciona y es lo que no se negocia. Le gana a A porque el punto de partida está siempre, en cualquier pantalla y con una comida a medio cargar, y a la altura del pulgar. Lo mejor de C (guardar sin desplazar) lo trae UX-91 a la comida contada, con cualquier concepto.

**Prioridad**: Uso diario. **Esfuerzo**: M (B; A es S y C es L). **Depende de**: UX-86 a UX-90 y del cambio de datos (abajo). **Cambia**: #129 y UX-53 (la barra: Comida pasa a Anotar), el spec §6.6 y §6.11; con C, también #66.

##### Para implementar (B)

- `src/lib/appTabs.ts`: la pestaña `meal` pasa a llamarse "Anotar", con `Plus` de lucide; `/meal` sigue siendo la ruta de la comida. Con comida en curso (el punto de hoy), el toque navega a `/meal`; sin ella, abre la hoja (sin navegar), con su propia entrada en el historial del navegador, como el buscador de §6.6.
- La hoja reúne lo que hoy es la Comida vacía: el campo-botón "Buscar alimento" (abre el buscador a pantalla completa de §6.6), "Con foto", hasta 4 recientes, una sola fila "Repetir: ayer 13:05 · Arroz, Banana ›" (la primera de `recentMeals.ts`) y dos botones de 96 de alto en grilla de 2 columnas, con borde `line-strong`, el ícono en `accent` y el texto seminegrita 17. Elegir un reciente navega a `/meal` con el alimento (el mismo traspaso que el buscador de Hoy de #130, por el estado de navegación).
- Con la comida en curso, al pie de Comida (debajo de "Guardar comida"), el botón de texto "Anotar otra cosa" abre la hoja, sin vaciar la comida.
- VoiceOver: el botón dice "Anotar" (con comida en curso, "Anotar, con una comida sin guardar"); la hoja se anuncia como diálogo "Anotar".

### UX-86 — Insulina sola

**Boceto**: frame 2 de [carga-a-atajos.html](bocetos/carga-a-atajos.html) y frame 3 de [carga-b-anotar.html](bocetos/carga-b-anotar.html).

**Qué se propone**: una hoja a altura completa con el título **"Insulina sola"**, el campo de las unidades grande con el teclado numérico ya abierto, **"¿Cuándo?"** con los atajos de UX-95 y el botón **"Guardar insulina"**, que queda arriba del teclado. Debajo del número, en gris: "Lo que te aplicaste, sin comer." (solo en A; en B lo dice el botón que la abrió).

**Lo que no tiene, a propósito**: ni dosis calculada, ni ratio, ni los valores de la lapicera, ni "las últimas veces te aplicaste…", ni la glucosa. Cualquier número de más se leería como una sugerencia de cuánto aplicarse, y la app no sugiere dosis.

**Errores y avisos**:
- Vacío o 0, al guardar: "Poné cuántas unidades te aplicaste." (no se guarda una insulina sola de 0).
- Un número incompleto: el error de §8.7, al salir del campo.
- **Si supera la alerta de dosis de Configuración**: el mismo recuadro de "Revisá antes de guardar", con "Anotaste **18 unidades**. Tu alerta es de 15 unidades." y "Revisar" / "Guardar igual". Acá la alerta es sobre lo aplicado, porque no hay otro número (hoy la alerta es solo sobre la calculada, §8.5).

**Al guardar**: a Hoy (o a donde estaba, en B) con el aviso "Listo, anotada." e "Insulina sola: **2 unidades**".

**Por qué importa**: la lista de ISMP de errores con dosis pide escribir siempre "unidades" y nunca "U" (se confunde con 0 o 4); la app ya lo hace y esta pantalla lo sigue. Sin números de más, se previene el error en vez de explicarlo (heurística 5).

**Prioridad**: Seguridad. **Esfuerzo**: M. **Depende de**: el cambio de datos. **Cambia**: §6.6, §8.5 (la alerta también sobre lo aplicado sin cálculo), #58 (al menos un ítem).

#### Para implementar

- Campo: el input numérico de §8.7 (`parsePositiveUserNumber` o equivalente en `src/domain/dose/`, que rechaza 0), `inputMode="decimal"`, rótulo para VoiceOver "Unidades que te aplicaste". El foco va al campo dentro del toque que abre la hoja (`flushSync` y `focus()`, como el buscador), para que iOS abra el teclado.
- La comparación con `max_dose_warning_units` va en `src/domain/dose/` (regla 2); la de hoy compara la calculada.
- La glucosa de la ventana (#121) se guarda igual que con una comida: sirve para ver cómo le fue a la corrección (UX-89).

### UX-87 — Comí sin contar

**Boceto**: frame 3 de [carga-a-atajos.html](bocetos/carga-a-atajos.html) y frame 4 de [carga-b-anotar.html](bocetos/carga-b-anotar.html).

**Qué se propone**: una hoja con el título **"Comí sin contar"** y, en este orden:

1. "Sin los HC, la app no calcula la dosis." (gris, una vez, arriba).
2. **"¿Qué comiste? (si querés)"**: un campo de texto de un renglón, con el ejemplo "Por ejemplo, empanadas de la esquina". Hasta 80 caracteres.
3. **"Foto"** (si querés): abre la cámara; al sacarla, queda una miniatura con una ✕ para quitarla.
4. **"Me apliqué (si querés)"**: el campo de unidades de siempre, vacío. Acepta 0. Con la alerta de UX-86 si la supera.
5. **"¿Cuándo?"**, con los atajos de UX-95.
6. **"Guardar comida"**.

Nada es obligatorio: tocar Guardar sin completar nada anota "Comida sin contar" a esa hora. Eso es lo que pidió el usuario: que anotar no tenga costo.

**Por qué importa**: lo que más vale de este registro es que exista (para ver la glucosa de después y para que el día no tenga huecos). Pedir datos que la persona no tiene la hace abandonar (GOV.UK, "pedí solo lo que necesitás"). La frase de arriba evita la idea de que la app "sabe" algo de esa comida.

**Prioridad**: Uso diario. **Esfuerzo**: M (L con la foto). **Depende de**: el cambio de datos. **Cambia**: §6.6, §7.1, §7.4 (fotos de comidas), #58.

#### Para implementar

- La foto se guarda en Storage, en una carpeta por usuario, con RLS en el mismo cambio (regla 1) y sus casos en `scripts/rls-check/`; comprimirla antes de subir, como la de la etiqueta. Si la foto se deja para después, el resto de la propuesta funciona sin ella.
- El texto no es un alimento: no entra al catálogo ni a los recientes.

### UX-88 — Historial con los registros nuevos

**Boceto**: frame 1 de [carga-historial.html](bocetos/carga-historial.html). **Captura de hoy**: `out/rev4/24-historial.png`.

**Qué se propone**: la fila no cambia de forma (hora, qué fue, lo aplicado grande a la derecha). Cambia el contenido del medio:

- **Insulina sola**: la jeringa y "Insulina sola", sin renglón gris.
- **Comí sin contar**: lo que se anotó ("Empanadas de la esquina") o "Comida sin contar", y en gris la bolsa y "Sin contar los HC".
- A la derecha, lo aplicado ("6 unidades") o "—" si no se anotó.

**El total del día nunca parece completo cuando no lo es**: "4 comidas, 2 sin contar · 149,5 g de HC" y, debajo, "1 insulina sola" (solo si hay). La insulina sola no cuenta como comida.

**Por qué importa**: la ley de la región común (Laws of UX) y la coherencia (heurística 4): misma forma de fila, la diferencia en el contenido. Sin colores nuevos: el rojo, el ámbar y el verde siguen siendo solo para error, advertencia y guardado.

**Prioridad**: Uso diario. **Esfuerzo**: S. **Cambia**: §6.7.

#### Para implementar

- La lista deja de filtrar con `meal_items!inner`: trae las comidas contadas con ítems y las de los dos tipos nuevos (las comidas viejas sin ítems de `dev` siguen afuera, ver el cambio de datos).
- La suma del día sigue en el dominio (`sumCarbs`), solo con las contadas. VoiceOver: "22:40. Insulina sola. Te aplicaste 2 unidades."; "20:15. Empanadas de la esquina, sin contar los HC. Te aplicaste 6 unidades."
- "Recientes" y "A esta hora comiste" ignoran los tipos nuevos (no tienen alimentos para repetir).

### UX-89 — El detalle de los registros nuevos, y contar después

**Boceto**: frames 2 y 3 de [carga-historial.html](bocetos/carga-historial.html). **Captura de hoy**: `out/rev4/26-comida-detalle-full.png`.

**Qué se propone**:

- **Insulina sola**: el mismo resumen oscuro, con la jeringa y "Insulina sola, sin comida" arriba y "Te aplicaste **2** unidades" en grande. Sin calculada ni ratio. Debajo, "Glucosa antes y después", igual que en una comida. Acciones: "Corregir" y "Borrar" (sin "Repetir").
- **Comí sin contar**: el resumen con la bolsa y "Comida sin contar los HC", "Te aplicaste **6** unidades" (o "No anotaste cuánto te aplicaste.") y "La app no calculó una dosis para esta comida.". Después, la foto en miniatura (se agranda al tocarla) con el texto. Un botón **"Contar los HC ahora"** abre la comida para cargarle alimentos, como "Corregir": al guardarla, reemplaza a la sin contar. Después, la glucosa y "Borrar".

**Por qué importa**: contar después convierte una anotación rápida en una comida completa cuando la persona averiguó qué tenía, sin perder la hora ni la glucosa (heurística 3, "control y libertad").

**Prioridad**: Uso diario. **Esfuerzo**: M. **Depende de**: UX-86 a UX-88. **Cambia**: §6.7 y "Corregir una comida" de §6.6 (puede partir de una sin contar).

#### Para implementar

- "Contar los HC ahora" reusa "Corregir" (#76): carga la fecha y la dosis aplicada, sin ítems, con el aviso "Reemplaza a la de hoy 20:15 ⓘ". Al guardar, crea la contada y borra la sin contar (el mismo par de pedidos).

### UX-90 — Hoy: las marcas y el aviso de los registros nuevos

**Captura de hoy**: `out/rev4/60-hoy-guardada-glucosa.png`.

- En el carril de marcas del gráfico, la insulina sola lleva la jeringa en lugar de los cubiertos, y la sin contar, la bolsa. Las dos abren su detalle, como las de comida.
- El aviso de guardado: "Listo, anotada." con "Insulina sola: **2 unidades**", o "Listo, guardada." con "Comida sin contar · te aplicaste **6 unidades**".

**Prioridad**: Pulido. **Esfuerzo**: S. **Cambia**: §6.10 (marcas) y §6.6 ("Después de guardar").

### El cambio de datos (para el planner)

No es una propuesta de diseño, pero todo lo anterior lo necesita. Lo más simple que veo, compatible con la versión publicada:

- En `meals`, una columna `kind` (`counted`, `uncounted`, `insulin`) con default `counted`, y las columnas nuevas `note` (texto corto) y `photo_path`, que aceptan `null`.
- `total_carbs_g`, `calculated_dose_units` y `carb_ratio_g_per_unit` aceptan `null` solo si `kind` no es `counted` (CHECK). `applied_dose_units` es obligatoria y mayor que 0 en `insulin`; opcional en `uncounted`.
- `create_meal` acepta cero ítems solo en los dos tipos nuevos, y en esos rechaza ítems.
- Hace falta el tipo explícito: sin él, una "insulina sola" y una "comí sin contar" sin texto ni foto serían iguales en la base.

Cambia #58 y spec §7.1 y §7.2. Es para el planner, con migración, RLS de Storage y `rls-check`.

### Mejoras sueltas de la comida contada

Sirven con cualquier concepto. Boceto: [carga-sueltas.html](bocetos/carga-sueltas.html).

### UX-91 — Guardar siempre a mano

**Captura**: `out/rev4/05-inicio-items-full.png`: con dos alimentos, "Me apliqué" y "Guardar comida" quedan dos pantallas más abajo.

**Qué se propone**: con al menos un alimento, un panel fijo sobre la barra con "Me apliqué", los tres valores de la lapicera y "Otro" (que baja al campo para tipear), y debajo el botón **"Guardar comida · 6,93 unidades"**, que dice siempre lo que se va a guardar como aplicado ("· 7 unidades" al tocar el 7). El campo "Me apliqué" sale del cuerpo de la pantalla y queda solo "Otro"; "¿Cuándo?" sigue al final de la lista.

**Por qué importa**: la ley de Fitts (Laws of UX): el botón que se toca en cada comida, grande y donde cae el pulgar (Hoober, "How Do Users Really Hold Mobile Devices?"). Y repetir el número aplicado en el botón hace que se lea justo antes de guardar: un error de lapicera se ve antes de que quede en el historial.

**Prioridad**: Uso diario. **Esfuerzo**: M. **Cambia**: §6.6 ("El orden" y "Guardar").

#### Para implementar

- Panel `fixed` arriba de la barra (y de la zona segura), `bg-surface`, `border-t border-line`, sombra hacia arriba; padding 12/16. El botón principal de 52, el texto con `formatDoseCompact` para lo tipeado o la calculada. Los chips siguen siendo `appliedDoseShortcuts`.
- Con la letra agrandada, el panel no puede pasar de un tercio de la pantalla: los chips bajan a su renglón y, si no entra, el panel queda solo con el botón.
- Al abrir el teclado iOS el panel queda tapado: está bien, se usa después de "Listo". Probar en el iPhone que no salte por encima del teclado.
- Todo lo que recibe foco se desplaza dejando lugar al panel abajo (WCAG 2.4.11), como hoy con el visor arriba.

### UX-92 — La cantidad de la última vez, a un toque

**Qué se propone**: al agregar un alimento que ya se comió, debajo de su campo vacío aparece "La última vez:" y un botón con la cantidad y su modo ("250 g cocidos", "2 unidades"). Tocarlo la pone en el campo como si se tipeara. **Nunca se precarga**: si la app llenara el campo sola, una cantidad vieja podría guardarse sin que nadie la mire, y cambia la dosis. Se va apenas se tipea algo.

**Por qué importa**: la mayoría de las personas come porciones parecidas de lo mismo; reconocer es más fácil que recordar (heurística 6). Ahorra el tipeo, que con una mano es lo más lento.

**Prioridad**: Uso diario. **Esfuerzo**: S. **Cambia**: §6.6 ("Cada ítem").

#### Para implementar

- Sale de la misma lectura de las últimas 30 comidas de "Recientes" (`['meals', 'recent']`), por `food_id`: la cantidad y el modo del ítem más reciente. Si hoy el modo no se puede usar (por ejemplo, ya no tiene peso por unidad), no aparece.

### UX-93 — Recientes a mano, también con la comida empezada

**Qué se propone**: debajo de "+ Agregar alimento", una fila de hasta 3 recientes que todavía no están en la comida. El segundo alimento pasa de dos toques (Agregar y elegir) a uno.

**Prioridad**: Uso diario. **Esfuerzo**: S. **Cambia**: §6.6 ("Recientes").

### UX-94 — Unidades o gramos, dentro del campo

**Captura**: `out/rev4/05-inicio-items.png`: el control "Unidades / Gramos" ocupa un renglón entero en cada alimento que se puede contar por unidad.

**Qué se propone**: el texto de la unidad dentro del campo ("unidades ⌄") pasa a ser el botón que cambia de modo: un toque alterna entre "unidades" y "g", vaciando el campo como hoy. Sale el renglón del control. La unidad queda pegada al número que mide, que es donde se lee.

**Por qué importa**: un renglón menos por alimento (con tres alimentos, casi media pantalla menos para desplazar), y la unidad junto al número hace más difícil confundir "1" unidad con "1" gramo.

**Prioridad**: Uso diario. **Esfuerzo**: S. **Cambia**: §6.6 ("Cada ítem").

#### Para implementar

- El sufijo es un `button` de 44 de alto dentro del campo (el campo de 176 ya reserva su ancho), `text-accent` seminegrita 15 con una ⌄ de 16; nombre para VoiceOver "Cambiar a gramos" / "Cambiar a unidades", con el modo actual en el rótulo del campo. El campo numérico mantiene su área a la izquierda.

### UX-95 — ¿Cuándo?, con atajos

**Captura**: `out/rev4/10-inicio-cambiar-fecha-full.png`.

**Qué se propone**: en lugar de "Ahora · Cambiar", cuatro botones: **Ahora**, **Hace 15 min**, **Hace 30 min** y **Otra hora** (este abre el selector de fecha y hora de hoy). Con uno que no sea "Ahora", debajo, en gris: "Se guarda a las 12:40." Vale en los tres casos, y sobre todo en la insulina sola, que muchas veces se anota un rato después.

**Por qué importa**: el selector de fecha y hora de iOS lleva cuatro o cinco toques y es fácil errarle al día; los atajos cubren casi todo lo que pasa en la vida real. Mostrar la hora resultante evita dudas (heurística 1, "visibilidad del estado").

**Prioridad**: Uso diario. **Esfuerzo**: S. **Cambia**: §6.6 ("¿Cuándo?").

#### Para implementar

- Las horas se calculan al tocar Guardar ("Hace 15 min" = el instante de guardar menos 15 minutos), en hora de Buenos Aires (`eatenAt.ts`). Un grupo de botones que se marcan (`aria-pressed`), 40 de alto visible dentro de 44.

### UX-96 — Detalles de la pasada

- **"A esta hora comiste" repite comidas iguales** (`02-inicio-vacio.png`: "Ayer 19:29" y "Ayer 19:27" con los mismos alimentos y los mismos HC). Propuesta: si dos comidas tienen los mismos alimentos y cantidades, mostrar solo la más reciente. Pulido, S.
- **El aviso de guardado está en un renglón con "·"** (`12-hoy-comida-guardada.png`: "Te aplicaste 8,55 unidades · 128,3 g de HC"), cuando la decisión fue tres renglones sin "·" (§6.6). Con letra grande se parte en cualquier lugar. Volver a los tres renglones. Pulido, S.
- **El total del día sin separador de miles** (`24-historial.png`: "2454,0 g de HC"), cuando los campos escriben "1.250,5". Que los totales usen el punto de miles. Pulido, S (va en `src/domain/dose/`).
- **El título de Comida con alimentos** ("Nueva comida") ocupa el primer renglón y repite lo que dice la pestaña. Con B, pasa a "Comida" corto con "Vaciar" a la derecha (frame 5 del boceto B); sin B, se puede sacar y dejar el visor arriba de todo. Pulido, S.
- **"Cambiar" y "Volver a 8,55" subrayados**, y "Cancelar" del buscador sin subrayar: los botones de texto de la app tienen que verse iguales. Propuesta: sin subrayado, en el color de la app, como en iOS. Pulido, S.

## 4. Flujos

Contados desde cualquier pestaña, con los dos alimentos en "Recientes". "Listo" es la tecla que cierra el teclado de iOS.

| Tarea | Hoy | A | B (recomendado) | C |
|---|---|---|---|---|
| **1. Comida contada** (alfajor en unidades y arroz en gramos), con un valor de la lapicera | 7 toques, 2 números y 2 desplazamientos: Comida, Alfajor, "1", Agregar alimento, Arroz, "250", Listo, bajar, 8,5, bajar, Guardar comida | Con las sueltas: 6 toques, 2 números, sin desplazar: Comida, Alfajor, "1", Arroz (UX-93), "250" o "La última vez" (UX-92), Listo, 7, Guardar | Igual que A: 6 toques (Anotar, Alfajor, Arroz, Listo, 7, Guardar) | 6 toques, igual |
| 1b. Igual, guardando la calculada | 6 toques y 2 desplazamientos | 5, sin desplazar | 5 | 5 |
| **2. Insulina sola** | No se puede | 3 toques y el número: Comida, Insulina sola, Guardar insulina | 3: Anotar, Insulina sola, Guardar | 3: Anotar, Me apliqué, Guardar insulina sola |
| 2b. La de hace media hora | No se puede | 4 (más "Hace 30 min") | 4 | 4 |
| **3. Comí sin contar**, sin nada más | No se puede | 3: Comida, Comí sin contar, Guardar | 3: Anotar, Comí sin contar, Guardar | 3: Anotar, No sé los HC, Guardar |
| 3b. Con lo que se aplicó | No se puede | 4 y el número | 4 y el número | 4 y el número |
| Encontrar qué comiste ayer a la noche y cuánto te aplicaste | 2 toques y desplazar (Historial, la comida) | Igual; las filas nuevas se reconocen por el ícono | Igual | Igual |
| Corregir una cantidad mal tipeada (antes de guardar) | Tocar el campo, borrar, tipear: 1 toque | Igual; con UX-94 el modo está en el mismo campo | Igual | Igual |
| Corregir una comida ya guardada | Historial, la comida, Corregir, cambiar, Guardar: 5 | 4 con UX-91 (sin bajar) | 4 | 4 |
| Cambiar el ratio | Hoy, engranaje, el campo, Guardar: 4 | Igual (Hoy sigue con el engranaje) | Igual | Igual |
| Agregar un alimento con la foto de la etiqueta | Comida, Con foto, cámara, foto, revisar, Guardar: 6 | Igual | 7 (Anotar abre la hoja y ahí "Con foto") | Igual |

## 5. A probar en el iPhone

- **La hoja de Anotar con el teclado** (B): que el teclado se abra al tocar "Insulina sola" y que "Guardar insulina" quede a la vista arriba del teclado. Si iOS no lo abre solo, que el número esté a un toque y bien grande.
- **El panel de guardar fijo abajo** (UX-91): que no salte por encima del teclado ni deje un hueco al cerrarlo, en la app instalada en la pantalla de inicio. Si salta, recomiendo ocultarlo mientras el teclado está abierto.
- **El botón Anotar** a la altura del pulgar con una mano, en un iPhone grande: que no se toque sin querer al volver a la barra de inicio (la línea de abajo de iOS).
- **"Hace 15 min"** guardado a la hora correcta en el historial.
- **La foto de la comida** (UX-87): que la cámara abra directo y que la miniatura se vea bien al sol.
- **VoiceOver** en la hoja: que anuncie "Anotar", que lea los dos botones con su texto y que "atrás" la cierre.

## 6. Fuentes consultadas

- Nielsen Norman Group, las 10 heurísticas de usabilidad: https://www.nngroup.com/articles/ten-usability-heuristics/
- Apple, Human Interface Guidelines, hojas (sheets): https://developer.apple.com/design/human-interface-guidelines/sheets
- W3C, WCAG 2.2, 2.5.8 Tamaño de los toques (mínimo 24 × 24, nivel AA; la app usa 44): https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- ISMP (hoy en ECRI), lista de abreviaturas que llevan a errores ("U" por unidades): https://home.ecri.org/blogs/ismp-resources/list-of-error-prone-abbreviations
- Gluroo, manual de uso (el botón "+" con el menú guiado de insulina y comida): https://gluroo.com/user-manual/ y https://gluroo.com/support/what-texts-gluroo-understands/
- Laws of UX (Fitts, región común): https://lawsofux.com/
- Steven Hoober, "How Do Users Really Hold Mobile Devices?", UXmatters.
- GOV.UK Design System (pedir solo lo necesario): https://design-system.service.gov.uk/

## Segunda vuelta (más simple)

**El pedido del usuario**, al ver los tres conceptos: "tiene que ser más simple. Basta de miles de botones, controles, más simple. Y dejá de hacerlo tan personalizado que parezca más una aplicación. Más serio. Más simple."

**Lo que no eligió**: los conceptos A, B y C (UX-85) y las mejoras sueltas UX-91 a UX-95 (el panel fijo de guardar, la cantidad de la última vez, los recientes con la comida empezada, el cambio de unidades dentro del campo y los atajos de hora). Quedan arriba como antecedente. De UX-86 a UX-90 se conserva la idea (qué lleva y qué no lleva cada registro nuevo), pero con la forma de esta sección.

**El criterio nuevo**: una app común y sobria de iPhone. Formularios y listas como los de las apps del sistema (la referencia es "Agregar datos" de Salud: un título, "Guardar" arriba a la derecha y renglones blancos sobre el fondo). Cada pantalla muestra lo mínimo para su caso, sin botones destacados, paneles flotantes, chips ni atajos.

Bocetos: [carga-simple.html](bocetos/carga-simple.html) (Comida en sus tres opciones, el buscador y la alerta) y [carga-simple-historial.html](bocetos/carga-simple-historial.html) (Historial y los dos detalles nuevos).

### UX-97 — Comida, un formulario con tres opciones (recomendado)

La barra de abajo no cambia. La pestaña **Comida** es un formulario común con, arriba, un control de tres opciones como los de iPhone: **Comida**, **Sin contar** e **Insulina**. Arranca en Comida. "Guardar" va siempre arriba a la derecha, en gris mientras no haya nada para guardar.

- **Comida** (la contada): vacía, solo dos renglones, "Agregar alimento" y "Agregar con una foto". El buscador es el de hoy, con los recientes como una lista común. Con alimentos, arriba quedan los hidratos y la **dosis calculada, en grande**, que siguen a la vista al desplazar, como hoy. Debajo, un renglón por alimento (el nombre, sus HC en gris y la cantidad a la derecha) y, al final, "Me apliqué" (arranca con la calculada; para cambiarla se tipea) y "Hora" ("Ahora"; un toque abre el selector de hora de iPhone).
- **Insulina**: al elegirla se abre el teclado en "Me apliqué". Debajo, "Hora" y una frase: "Insulina sin comida, por ejemplo una corrección." No hay dosis calculada, valores sugeridos ni glucosa: cualquier número de más se leería como una sugerencia.
- **Sin contar**: "Me apliqué" (vacío, opcional), "Hora", "Qué comiste (si querés)" y "Agregar una foto". Una frase, una sola vez: "Sin los HC, la app no calcula la dosis. Si no te aplicaste, dejalo vacío." Tocar "Guardar" sin completar nada anota la comida igual.
- **La alerta de dosis** pasa a ser un aviso común de iPhone ("Revisá antes de guardar", con "Revisar" y "Guardar igual"). En Insulina y en Sin contar también avisa si lo aplicado pasa la alerta, porque ahí no hay otro número.

**Qué sale de la pantalla de hoy, para simplificar**: los chips de recientes y "A esta hora comiste" de la Comida vacía (los recientes siguen en el buscador, y "Repetir esta comida" sigue en el detalle); los valores de la lapicera y "Volver a 8,55" (lo aplicado se tipea); el control "Unidades / Gramos" como renglón propio (pasa a la unidad de la cantidad, que se toca para cambiar); el visor oscuro (pasa a un bloque blanco, igual de fijo y con la dosis igual de grande), y "Guardar comida" abajo (pasa arriba a la derecha, siempre a la vista).

**Qué gana el usuario**: una sola pantalla que ya conoce, sin nada nuevo que aprender. Las tres formas de anotar están a un toque y se ven juntas, así que nadie tiene que saber que existen. La comida contada se guarda sin bajar hasta el final, y la dosis sigue siendo lo más grande de la pantalla.

**Qué pierde**: algunos toques rápidos de hoy (un reciente en un toque, un valor de la lapicera en un toque, repetir la comida de esta hora desde Comida). Son unos segundos, a cambio de una pantalla mucho más limpia.

**Toques**, desde cualquier pestaña:

| Caso | Hoy | Con UX-97 |
|---|---|---|
| Comida contada, con dos alimentos de los recientes | 7 toques, dos números y dos desplazamientos | 6 toques y dos números, sin desplazar: Comida, Agregar alimento, Alfajor, "1", Agregar alimento, Arroz, "250", Guardar. Si se aplicó otra cosa, uno más (tocar "Me apliqué" y tipear) |
| Insulina sola | No se puede | 3 toques y el número: Comida, Insulina, "2", Guardar |
| Comí sin contar | No se puede | 3 toques: Comida, Sin contar, Guardar (más lo que quiera anotar) |

**La otra opción, que no recomiendo**: el mismo formulario sin el control de tres opciones, y la app deduce qué se guarda (con alimentos, una comida; sin alimentos y con un interruptor "Comí sin contar los HC", una comida sin contar; sin nada de eso, insulina sola). Tiene un control menos, pero quien tipea la insulina antes de cargar los alimentos podría guardar una "insulina sola" sin querer. El control de tres opciones cuesta un toque y deja claro qué se guarda.

**Prioridad**: Uso diario y Seguridad. **Esfuerzo**: M. **Cambia**: las decisiones #66 (el aspecto del visor), #71 y #124 (los valores de la lapicera), #74 y #75 (recientes y "A esta hora comiste" en la Comida vacía), #58 (al menos un alimento), UX-63 ("¿Cuándo?") y el spec §6.6, §7.1, §7.2 y §8.5. El cambio de datos es el de la primera vuelta ("El cambio de datos").

#### Para implementar

- El control de tres opciones: `role="radiogroup"` (o tres botones con `aria-pressed`), 44 de alto, fondo `sunken`, la elegida en `surface` con la sombra de la escala 1, texto 15. Al pasar a Insulina, el foco va a "Me apliqué" dentro del mismo toque, para que iOS abra el teclado. Si hay alimentos cargados y se pasa a otra opción, los alimentos quedan en la comida en curso; se guarda solo lo que muestra la opción elegida.
- Listas: renglones de 48 como mínimo, `bg-surface`, esquinas de 12, separadores `line` que arrancan a 16 del borde; títulos de grupo y notas al pie en 13, `ink-soft`. Botones de texto en `accent`, sin subrayar.
- "Guardar" en la barra de arriba: botón de texto seminegrita de 17, 44 de alto; deshabilitado en `line-strong`. Con errores hace lo mismo que hoy "Guardar comida": se desplaza al primer dato a corregir y lo nombra.
- El bloque de la dosis: fijo arriba como el visor de hoy (`sticky`, con la misma franja que esfuma lo de abajo), `bg-surface`; "Dosis calculada" con el número en `text-4xl` `font-display` tabular y "unidades" en 17, sobre la misma línea base.
- "Hora": `input type="datetime-local"` con el aspecto de un renglón ("Ahora" hasta que se elige otra).

### UX-98 — Historial y detalle, con palabras

- **Historial**: la fila no cambia y no suma íconos. Donde una comida dice sus HC, la insulina sola dice "Insulina sola", y la sin contar dice lo que se anotó ("Empanadas") con "Sin contar los HC" en gris, o "Comida sin contar". A la derecha, siempre lo aplicado o "—". El día: "4 comidas, 2 sin contar · 149,5 g de HC". La insulina sola no cuenta como comida.
- **Detalle de una insulina sola**: una lista con "Insulina sola" y el número grande, "Sin comida.", la glucosa de antes y después (igual que en una comida) y, al final, "Corregir" y "Borrar".
- **Detalle de una comida sin contar**: "Me apliqué" con el número grande (o "—"), "Qué comiste", la foto si hay y la frase "Sin contar los HC: la app no calculó una dosis.". Acciones: "Contar los HC" (abre la comida para cargarle alimentos y, al guardar, la reemplaza, como "Corregir"), "Corregir" y "Borrar".

**Prioridad**: Uso diario. **Esfuerzo**: S a M. **Cambia**: spec §6.7. Lo técnico es lo de UX-88 y UX-89, sin los íconos.

### UX-99 — Dos arreglos que valen igual

- El aviso de guardado tiene que ir en tres renglones, sin "·", como se decidió (`out/rev4/12-hoy-comida-guardada.png`).
- Los totales tienen que llevar el punto de miles: "2.454,0 g de HC" y no "2454,0" (`out/rev4/24-historial.png`; el formato va en `src/domain/dose/`).

**Prioridad**: Pulido. **Esfuerzo**: S. Los demás detalles de UX-96 quedan resueltos por UX-97 (salen "A esta hora comiste", el título y los botones de texto subrayados).

### A probar en el iPhone (segunda vuelta)

- Que al tocar "Insulina" se abra el teclado en "Me apliqué" y que "Guardar", arriba, quede a la vista con el teclado abierto.
- Que el bloque de la dosis quede fijo arriba sin tapar el alimento que se está escribiendo.
- El selector de hora de iPhone al tocar "Hora", en la app instalada.

## Tercera vuelta (una pantalla)

**El pedido del usuario**: "No dije que el diseño sea feo, sino que sea más práctico, menos botones, una pantalla, todas las opciones ahí. Innovar, pensar algo. Quiero que sea minimalista y simple."

**Lo que no eligió**: la segunda vuelta (UX-97 a UX-99) leyó mal el pedido: cambiaba el estilo de la app por un formulario genérico de iPhone y mantenía la elección de un modo. El estilo visual se queda como está (los colores, la letra redondeada de los números, el visor oscuro de la dosis). Lo que cambia es **cómo se carga**: una sola pantalla, con todo a la vista, sin elegir modos y con menos botones.

**Qué se tomó de otras apps**:

- **Toshl, Apple Wallet y una calculadora**: el número primero. Toshl abre "Agregar gasto" con el teclado listo y la categoría va después; su widget deja el monto esperando. De acá sale el teclado numérico de la app, siempre abierto.
- **mySugr**: un solo registro que junta glucemia, HC, insulina y notas en la misma pantalla, sin elegir antes qué tipo es. De acá sale que el registro sea "lo que se ve" y no un modo.
- **Loop**: separa la carga de HC del bolo en dos pasos, y eso es justo lo que se quiere evitar. De Loop se toman los "alimentos favoritos" y los atajos de un toque (acá, la tira de recientes).
- **Fantastical, Drafts y Gluroo**: escribir en una línea, como se habla, y que la app lo entienda mientras se escribe. En Gluroo se escribe "Dose 2u" o "45g bagel" y un ícono avisa qué entendió. De acá sale el concepto B, con un límite: acá la app nunca inventa HC.
- **Things (Hoy) y los chats**: ver lo que ya pasó antes de agregar algo. De acá sale el concepto C.
- **Apple Salud**: la referencia de lo que no se busca. "Agregar datos" pide entrar a cada tipo por separado: varias pantallas para lo que acá tiene que ser una.

Las tres ideas cumplen lo acordado:

- La app **nunca adivina HC**.
- **El tipo de registro se lee en palabras antes de guardar**, en el visor y en el botón ("Guardar insulina sola", "Guardar comida sin contar", "Guardar comida"), así que nadie guarda una insulina sola por accidente.
- La glucosa no aparece en la pantalla de carga ni entra al cálculo.

### UX-100 — Concepto A · El número primero (recomendado)

Boceto: [carga-v3-a-teclado.html](bocetos/carga-v3-a-teclado.html).

**La idea**: la pantalla de Comida es una calculadora. Abajo, un teclado numérico grande de la app, siempre abierto. En el medio, el registro se arma con líneas: "Me apliqué" está siempre, y cada alimento que se toca en una tira de recientes suma su línea. Lo que se tipea va a la línea marcada. Arriba, el visor de siempre dice qué se va a guardar.

- **Insulina sola**: se abre la pantalla, se tipea "2" y se toca "Guardar insulina sola". Nada más.
- **Comí sin contar**: un toque en "Sin contar" (en la tira, con borde punteado, porque no es un alimento) suma su línea. Tocarla permite escribir qué fue o sacar una foto, si se quiere. "Me apliqué" sigue lista para tipear o quedar vacía. El visor avisa: "la app no calcula la dosis".
- **Comida contada**: se toca el alfajor en la tira y se tipea "1"; se toca el arroz y se tipea "250". El visor muestra los HC y la dosis calculada en grande, "Me apliqué" la sigue sola y el botón dice "Guardar comida · te aplicaste 6,93 unidades". Si el alimento no está en la tira, "Buscar" abre el buscador de hoy.
- **La hora**: un botón "Ahora" al lado de Guardar, que abre el selector solo si se toca.

**Qué gana el usuario**: el caso más frecuente de la vida real, anotar una insulina, son dos toques. No aparece el teclado de iPhone, así que no hay que cerrarlo, no tapa nada y no hay que desplazarse. Todo cabe en una pantalla y el botón de guardar está siempre a la altura del pulgar. Se parece a algo que todos ya saben usar: una calculadora.

**Qué arriesga**: un teclado propio es trabajo nuevo y hay que cuidarlo con VoiceOver. Si alguien tipea primero la insulina y después agrega alimentos, el número que tipeó queda como aplicado (igual que hoy cuando se tipea "Me apliqué"). Y con más de cuatro alimentos, las líneas se desplazan dentro de su caja.

**Toques**: insulina sola, **2** y el número; comí sin contar, **3**; comida contada con dos alimentos de la tira, **4** y dos números (hoy son 7, dos números y dos desplazamientos). Si se aplicó otra cosa, uno más: tocar "Me apliqué" y tipear.

### UX-101 — Concepto B · Escribilo

Boceto: [carga-v3-b-escribilo.html](bocetos/carga-v3-b-escribilo.html).

**La idea**: una sola línea grande, "¿Qué pasó?", donde se escribe como se habla: "alfajor 1, arroz 250, 7 u". La app lo entiende mientras se escribe y pinta lo que reconoce: un alimento de "Mis alimentos" en el color de la app, las unidades de insulina en el oscuro del visor, mostradas siempre como "unidades". Debajo se arma el registro, con sus HC y la dosis.

- **Insulina sola**: "2 u" y Guardar.
- **Comí sin contar**: "empanadas" o "comí". Una palabra que no está en tus alimentos queda como texto y el registro pasa a "sin contar", dicho en el visor, con la salida "Buscar en la tabla de alimentos" por si sí estaba.
- **Comida contada**: "alfajor 1, arroz 250", con las sugerencias de tus alimentos arriba del teclado.

**Qué gana el usuario**: es lo más rápido para quien escribe rápido y la pantalla queda casi vacía. Además, la frase es el propio registro, que se lee de un vistazo.

**Qué arriesga**: hay que aprender cómo escribir, y lo que se escribe mal se interpreta mal: "2" a secas, ¿son unidades o gramos? La regla (un número después de un alimento es su cantidad; insulina solo con "u" o "unidades") hay que enseñarla. Escribir con una mano y el plato adelante es más lento que tocar. Y es el concepto con más riesgo de que un número termine donde no va: por eso no lo recomiendo para una app que calcula dosis.

**Toques**: insulina sola, **2** y escribir "2 u"; comí sin contar, **2** y escribir una palabra; comida contada, **4** (dos sugerencias) y escribir las cantidades.

### UX-102 — Concepto C · El día en una pantalla

Boceto: [carga-v3-c-el-dia.html](bocetos/carga-v3-c-el-dia.html).

**La idea**: arriba, lo que ya se anotó hoy, en una línea de tiempo; abajo, pegado al pulgar, el mismo anotador de A (las líneas, la tira y el teclado). Al guardar, el registro sube a la línea de tiempo. Con alimentos cargados, la línea de tiempo deja el lugar al visor de la dosis.

**Qué gana el usuario**: antes de anotar ve lo que ya anotó ("13:10 · te aplicaste 7"), así que es más difícil anotar dos veces la misma insulina. Y "lo mismo que antes" es tocar un registro de la línea y "Repetir ahora".

**Qué arriesga**: la pantalla tiene más cosas, y la línea de tiempo repite lo que ya muestran Hoy y el Historial. Con el teclado abierto queda poco lugar para la línea de tiempo.

**Toques**: insulina sola, **2** y el número; comí sin contar, **3**; comida contada, **4** y dos números; repetir una comida de hoy, **3**.

### Recomendación: A, el número primero

Es el que más se acerca a "una pantalla, todas las opciones ahí, menos botones":

- No hay modos ni pantallas intermedias, y los tres casos salen de la misma pantalla.
- El caso más corto son dos toques.
- No depende del teclado de iPhone, que en la app instalada es donde más se traba la carga.
- Mantiene el visor de la dosis arriba y en grande, que es lo que no se negocia.

De C vale tomar una sola cosa, si el usuario quiere: un renglón chico arriba con lo último que anotó ("Lo último: 13:10, 7 unidades"). B queda como idea para más adelante (por ejemplo, para buscar alimentos), no para cargar dosis.

**Prioridad**: Uso diario y Seguridad. **Esfuerzo**: L, por el teclado propio y la pantalla nueva. **Cambia** lo mismo que la primera vuelta (#58, §6.6, §6.7, §7.1, §7.2 y §8.5, con "El cambio de datos"), más:

- #44, por el foco del buscador;
- #70, porque "+ Agregar alimento" y "Con foto" pasan a la tira;
- #71 y #124, porque los valores de la lapicera salen: "Me apliqué" sigue a la calculada y se tipea;
- #74 y #75, porque la tira reemplaza a "Recientes" y "A esta hora comiste";
- UX-63, porque "¿Cuándo?" pasa al botón "Ahora".

Historial y detalle, como en UX-88 y UX-89 (con el estilo de la app).

#### Para implementar (A)

- **Teclado**: 3 × 4 teclas de 52 de alto con 8 de separación, `bg-surface`, `border-line`, número en `font-display` de 26, seminegrita; "," y "⌫" sin fondo. Los campos son `input` con `inputMode="none"` (para que iOS no abra su teclado), y el teclado escribe en el que tiene el foco. Tiene que poder borrarse y moverse con VoiceOver: cada tecla es un `button` con su nombre ("coma", "borrar"). La conversión de lo tipeado sigue en `src/domain/dose/` (§8.7).
- **Líneas**: un bloque `bg-surface` con esquinas de 16 y renglones de 52 como mínimo. La marcada lleva un borde interior de 2 en `accent`. Valor en `font-display` de 22, tabular. La unidad de un alimento que se puede contar por unidad es un `button` en `accent` que alterna con "g", vaciando el campo como hoy.
- **Tira**: chips de 40 dentro de 44, que se desplazan de costado. Primero "Buscar" (abre el buscador a pantalla completa de §6.6) y después hasta 6 recientes que no estén en la comida. Al final, "Sin contar" (borde punteado) y "Foto", que abre la cámara para la foto de la comida sin contar. Agregar una etiqueta nueva sigue desde el buscador ("Agregar con una foto").
- **Botón de guardar**: 52 de alto, en dos renglones: el tipo en 17 seminegrita y lo aplicado en 13. Deshabilitado con el motivo ("Tipeá un número o elegí un alimento"). A su izquierda, "Ahora ⌄", que abre el `datetime-local`.
- **Reglas**: con alimentos, el registro es una comida contada; sin alimentos y con "Sin contar", una sin contar; sin ninguna de las dos cosas, una insulina sola (con lo aplicado mayor que 0). Si la comida tiene "Sin contar" y alimentos a la vez, la línea "Sin contar" se quita sola al agregar el primer alimento, con el aviso "Quitamos “Sin contar”: ahora la app cuenta los HC." en el lugar de la línea, para que el cambio se vea. La alerta de dosis y la confirmación antes de guardar siguen como hoy (UX-86 para los dos tipos nuevos).

### A probar en el iPhone (tercera vuelta)

- Que el teclado propio no deje aparecer el de iPhone, que responda rápido y que se pueda tocar sin errores con el pulgar.
- VoiceOver con el teclado propio: tipear, borrar y saber en qué línea se está escribiendo.
- Que todo entre sin desplazar en un iPhone chico (SE), con la letra agrandada.

### Lo que dijo el usuario sobre la pantalla de hoy (2026-11-29, con una captura del iPhone)

Antes de ver la tercera vuelta, el usuario marcó lo que le sobra en Comida, con un alimento recién agregado:

- **Un alimento que ya usó tiene todo cargado**: solo falta tipear los gramos, y nada más tendría que pedir.
- **El error rojo aparece antes de tipear**: "Poné cuántos gramos comiste." sale apenas se agrega el alimento.
- **"Con foto" no tiene por qué estar ahí**: está al lado de "Agregar alimento" y encima de lo que se aplicó, aunque todavía no agregó nada con foto.
- **"Me apliqué" queda debajo de los botones de agregar**: lo que importa queda abajo de lo que sobra.
- **"¿Cuándo? Ahora · Cambiar" sobra**: casi siempre es ahora.

Conclusión: menos opciones a la vista. Cada cosa aparece solo cuando hace falta, y la carga de un alimento conocido es tocarlo y poner los gramos.

**Decisión del usuario sobre el concepto A** (2026-11-29): se saca **todo control de hora**, ni "Ahora" ni "Cambiar": el registro se guarda con la hora en que se guarda. También sale "Foto" de la tira: la foto solo aparece dentro de la línea "Comí sin contar", y sigue siendo opcional. Criterio para todo M17: es una app en la que se confía y que funciona, no una app para configurar. Lo que no hace falta para anotar, no está en la pantalla.

## Cuarta vuelta: desde el gráfico (versión del diseñador)

Boceto: [bocetos/carga-v5-disenador.html](bocetos/carga-v5-disenador.html). Es la otra versión de la idea del usuario (cargar desde el gráfico, siempre con la hora del momento); la primera es [bocetos/carga-v5-grafico.html](bocetos/carga-v5-grafico.html).

**La idea.** En Hoy no hay un botón de "Anotar": abajo del gráfico, a mano del pulgar, está la pregunta **"¿Qué vas a comer?"**, como el buscador de Mapas de Apple. Empezar a escribir lo que comés ya es anotar. Al lado, un botón **"Insulina"** para cuando solo te aplicás. La pestaña Comida desaparece.

**Qué cambia frente a la primera versión:**

- **La entrada es la pregunta, no un botón.** Se toca el buscador y ya aparece lo que más comés, con la cantidad de la última vez. Solo insulina tiene su propio botón, así que no hay que abrir una pantalla de comida para no cargar comida.
- **La dosis se lee una sola vez.** No hay un cuadro con la dosis y, debajo, un campo de insulina con el mismo número: el número grande es el campo de Insulina, ya completado con lo que calculó la app. Si lo cambiás, abajo queda a la vista "Calculada: 4,2 unidades", para que la diferencia no pase inadvertida. Un número repetido es un número más para comparar con la mano y el plato ocupados.
- **"No sé los hidratos" vive en el buscador**, al final de la lista, con una aclaración ("para la comida comprada o de afuera"), en lugar de como una burbuja más entre los alimentos.
- **La confirmación está donde queda el dato.** Al guardar, la hoja baja y se vuelve la marca nueva del gráfico, llena, a esta hora, con su resumen al lado unos segundos ("Recién · 63,0 g de HC · 4,2 unidades"). No hace falta un aviso aparte.
- **Los nombres**: "¿Qué vas a comer?", "Insulina", "No sé los hidratos", "Agregar otro" y, en el alta, "¿Lo cocinás antes de comerlo?" y "Agregar a la comida". Suenan a una persona, no a un formulario.

**Toques de cada caso** (desde Hoy, sin contar los números que se tipean):

| Caso | Toques |
|---|---|
| Un alimento conocido, en gramos | 3: "¿Qué vas a comer?", el alimento, Guardar |
| Dos alimentos (gramos y unidades) | 5: el buscador, el primero, "Agregar otro", el segundo, Guardar |
| Solo insulina | 2: "Insulina", Guardar |
| No sé los hidratos, sin foto | 3, más la insulina si te pusiste: el buscador, "No sé los hidratos", Guardar |
| Un alimento nuevo con foto | 6: el buscador, "Foto de la etiqueta", la foto, "Sí" o "No" si se cocina, "Agregar a la comida", Guardar |

**Lo que arriesga.** Quien busca un botón "+" puede no darse cuenta de que la pregunta es el lugar para anotar; lo compensa que está siempre en el mismo lugar y a la vista. El gráfico pierde un poco de alto por la barra de abajo.

**Recomendación.** Si el usuario elige entre las dos versiones, me quedaría con la entrada por la pregunta y la dosis una sola vez de esta, aunque la hoja de la otra se mantenga igual: las dos ideas se pueden combinar.

**A probar en el iPhone:** que la hoja suba con el teclado sin tapar Guardar (sobre todo en solo insulina), y que la marca nueva se vea bien en el extremo derecho del gráfico.

**Lo que eligió el usuario (2026-11-30).** El usuario eligió esta versión, con dos ajustes que ya están en el boceto:

- **Textos serios e impersonales**, sin primera persona ni tono coloquial. El buscador dice **"Buscar alimento"** (antes "¿Qué vas a comer?"); "No sé los hidratos" pasa a **"Hidratos desconocidos"**; "Qué comiste (opcional)", a **"Descripción (opcional)"**; la aclaración, a **"Comida sin conteo. No se calcula la dosis."**; "Agregar otro", a "Agregar alimento"; "Tuyo · la última vez, …", a "Propio · última vez: …"; "¿No son los tuyos? Cargalos una vez:", a "Alimento nuevo", con "Foto de la etiqueta" y "Cargar a mano"; en el alta, "¿Se consume cocido?", "Valor leído de la etiqueta. Se puede corregir." y "Se pesa cocido."; solo insulina, "Se guarda con la hora actual."; el resumen de la marca, "Guardado · 63,0 g de HC · 4,2 unidades". "Insulina" queda igual.
- **"Hidratos desconocidos" ya no es un renglón de la lista de alimentos**: es un interruptor aparte, debajo de la lista, apagado y con la aclaración "No se calcula la dosis". Al activarlo, la hoja muestra solo el interruptor (para volver), la descripción y la foto (opcionales), la insulina y Guardar. Así no se confunde con un alimento ni se toca por error al bajar por la lista. Los toques no cambian (3: el buscador, el interruptor, Guardar).

Esto reemplaza lo dicho arriba sobre los nombres ("suenan a una persona") y sobre "No sé los hidratos" al final de la lista.

**Para implementar (ajustes).** El interruptor es un `role="switch"` con `aria-checked`, de 51 por 31 (el de iOS), `line-strong` apagado y `accent` encendido, en una fila de 56 de alto con 8 de separación sobre la lista; la aclaración, 13 en `ink-soft`.

**Para implementar.** La barra de abajo de Hoy: un campo de 48 de alto y un botón `btnsoft` con el ícono de jeringa, relleno de 12 y 16, encima de la barra de pestañas de tres. La dosis: el campo grande de 88 de alto, número de 48 en `--font-display`, borde `line-strong` (con foco, `accent`); la línea de abajo, 15 en `ink-soft`, con `tabular-nums`. El resumen de la marca, sobre `accent` con texto blanco. La hoja tapa la franja de glucosa con el velo, así que nada de `glucose-*` queda al lado de la dosis. Cambia el spec de la pantalla de Comida (la pestaña sale) y es parte de M17; la hora se toma al guardar, sin control (decisión del usuario del 2026-11-29).

## Verificación de M17 (2026-12-01)

Antes: `scripts/ux-screens/out/rev4/` (`main`, 2026-11-29). Después: `scripts/ux-screens/out/m17-despues/`, con los reintentos en `m17-reintento/` y `m17-reintento2/`, y los arreglos en `m17-arreglos/`. La comparación la terminó la sesión principal: la corrida del diseñador se cortó por el límite de uso, con las capturas ya sacadas.

**Punto 2, la carga desde Hoy**

| Qué | Resultado | Captura |
|---|---|---|
| "Buscar alimento" e "Insulina" abajo del gráfico, con hoja; sin la pestaña Comida | Cumplido. Con una comida empezada, el campo dice "Comida sin guardar" | 45, 10 |
| Los alimentos de siempre con la última cantidad; búsqueda con propios y tabla juntos | Cumplido | 41, 03 |
| Un alimento conocido, sin error antes de tipear | Cumplido | 05 |
| Alimento nuevo con foto o a mano, con cuánto rinde | Cumplido (las pantallas de alta no cambian) | 23, 24 |
| La dosis una sola vez, en el campo "Insulina"; la calculada debajo si se cambia | Parcial: el número salía del tamaño de un texto común, no grande (UX-103, arreglado) | 09 |
| "Hidratos desconocidos" aparte, no en la lista | Cumplido: interruptor debajo de la lista | 41, 13 |
| Hora del momento, sin "¿Cuándo?"; la hoja se cierra y queda la marca | Cumplido. El aviso de después de guardar seguía siendo el de antes, en segunda persona (UX-104, arreglado) | 10, 58 |
| Retomar lo que quedó a medio cargar | Cumplido ("Comida sin guardar") | 45 |

La hoja tapa la franja de la glucosa con el velo: nada de su color queda al lado de la dosis (02 a 13).

**Punto 3, historial y detalle**: cumplido. "Insulina" y "Sin conteo" en la lista, el encabezado del día con "1 sin conteo · 1 solo insulina", los detalles con "Solo insulina, sin comida." y "No se calculó la dosis.", la descripción en su tarjeta y "Borrar insulina" o "Borrar comida", sin "Repetir" ni "Corregir" (26, 28, 29).

### Hallazgos

- **UX-103 — La dosis, grande.** El número del campo "Insulina" se veía como un texto común: el dato más importante de la hoja no se leía de un vistazo. El estilo compartido de los campos le ganaba al tamaño grande.
- **UX-104 — El aviso al guardar, impersonal.** Seguía "Listo, guardada. Te aplicaste 8,55 unidades", contra el criterio de M17 (textos serios, sin hablarle al usuario) y distinto del aviso de los otros dos tipos ("Guardado · 2 unidades"). Pasa a "Guardado" y "128,3 g de HC · 8,55 unidades" ("Corregido" en una corrección).
- **UX-105 — "Insulina" repetida.** En solo insulina, el título y el rótulo del campo decían lo mismo. El rótulo queda solo para lectores de pantalla, como en el boceto.
- **UX-106 — La ✕ se va al bajar.** Con varios alimentos, al bajar por la hoja se van el título y la ✕, y la barrita de arriba queda sobre el contenido (09). Para cerrar hay que subir o deslizar.

**Lo que eligió el usuario (2026-12-01)**: UX-103, UX-104 y UX-105, hechos y verificados en `m17-arreglos/` (09, 10 y 11). UX-106 queda afuera.

**Del script**: los estados que abren el buscador desde la hoja vacía (`inicio-falta-rinde`, `buscador-hidratos-desconocidos`, `hidratos-desconocidos`) fallan a veces esperando el campo de búsqueda ("no estable"); corridos de nuevo, pasan. Varias descripciones siguen diciendo "Inicio" o "Comida".

### A probar en el iPhone

1. **Atrás** con la hoja abierta (el gesto de borde y el botón del navegador): tiene que cerrar la hoja y quedar en Hoy, sin perder lo cargado; al volver a tocar el campo, "Comida sin guardar" retoma.
2. **El teclado** al abrir "Insulina" y al tocar "Buscar alimento": la hoja sube con el teclado, Guardar queda a la vista y nada se esconde debajo de la barra de Safari ni de la de inicio.
3. El número grande de la dosis entra entero con 3 dígitos y la coma ("12,5").
4. "Hidratos desconocidos": el interruptor responde al primer toque y, activado, la descripción y la insulina se ven con el teclado abierto.
5. Al guardar, la hoja baja, la marca nueva se ve en el extremo derecho del gráfico y el aviso "Guardado" no la tapa del todo.
6. Historial y detalle de solo insulina y sin conteo, con "← Historial" y atrás.

## Revisión de M18 (2026-12-03)

Esta vez el diseño lo decidió la sesión principal con el usuario (decisiones #152 a #154) y la revisión viene después. Antes: `scripts/ux-screens/out/m17-despues/` y `m17-arreglos/`. Después: `scripts/ux-screens/out/m18/` (el control de dos opciones y el resto) y `m18-radio/` (los dos renglones con redondel). Boceto: [bocetos/m18-insulina.html](bocetos/m18-insulina.html).

### En corto

- **La hoja "Insulina" con los dos renglones es mejor que el control de dos opciones**, y es la que dejaría. Le falta una cosa: una vez elegida, la elección queda arriba y el número y el botón no dicen de qué insulina son. Se arregla sin cambiar la forma (UX-107).
- **Los dos botones de Hoy están bien.** Son dos acciones del mismo peso y se ven así; "Comida" sigue abriendo el buscador con el teclado en el mismo toque. Un detalle chico (UX-110).
- **La marca de la lenta se distingue bien**: es la única marca llena del gráfico y se ve primero. La dejaría como está.
- **Lo que más valor agregaría**: mostrar la última lenta al anotar una, para que nadie se la ponga dos veces (UX-109). Es el error más serio que puede pasar con esta función.

### La hoja "Insulina"

**Qué se ve** (`m18-radio/11-insulina-sola.png`, `12-insulina-lenta.png`). Título, los dos renglones "Rápida" y "Lenta" dentro de un mismo recuadro, el campo grande de unidades, "Sin comida. Se guarda con la hora actual." y Guardar. Ninguno elegido al abrir y sin teclado; al tocar uno, se elige, se marca en negrita y se abre el teclado en las unidades.

**Contra el control de dos opciones** (`m18/11-insulina-sola.png`): el control de antes, sin nada elegido, era un rectángulo beige con dos palabras, y no se entendía si había que tocarlo, si ya había algo elegido o si era un título. Los redondeles vacíos se leen enseguida como "elegí uno" (la gente ya los conoce de cualquier formulario), y el orden de arriba hacia abajo es el orden de la decisión: qué insulina, cuánto, guardar. Además, que tocar la opción abra el teclado hace que elegir no cueste un toque de más. **El cambio del usuario fue bueno.**

**Lo que le falta.** La elección y el número quedan en dos lugares distintos, y el botón final dice solo "Guardar". Con el teclado abierto en el iPhone, la hoja sube y lo que queda a la vista es poco: según el alto del teclado, Guardar o los renglones quedan tapados (esto se prueba en el teléfono). El momento de mayor riesgo es el último toque, y en ese momento la pantalla no repite qué se va a guardar. La guía de factores humanos de la FDA y la heurística de prevención de errores de Nielsen dicen lo mismo: confirmar lo que se va a hacer en el punto donde se hace.

Pensé tres caminos (los tres en el boceto):

| | Qué es | Qué gana | Qué arriesga |
|---|---|---|---|
| **A · La elección viaja con el número** (recomendado) | La hoja de hoy. El botón pasa a decir "Guardar insulina rápida" o "Guardar insulina lenta" según lo elegido, y cada renglón lleva a la derecha la misma marca que el gráfico (vacía para la rápida, llena para la lenta) | El último toque confirma qué se guarda; la marca del gráfico se aprende sin explicarla; respeta lo que eligió el usuario | Poco: un botón con texto más largo |
| **B · Dos campos, cada uno con su nombre** | No hay redondeles: dos campos, "Rápida" y "Lenta", uno arriba del otro; se escribe en el que corresponde y el otro se apaga | No hay que elegir: el aviso "Elegí si es rápida o lenta." deja de existir, porque el número ya está pegado a su nombre | Dos campos vacíos invitan a dudar en cuál escribir; el número pierde tamaño; vuelve a cambiar algo que el usuario acaba de decidir |
| **C · Se elige en Hoy** | "Insulina" abre un globo chico con "Rápida" y "Lenta"; la hoja abre con el título "Insulina lenta" y el teclado ya listo | El tipo es el título, en letras grandes: imposible no verlo. Mismos toques | Cambiar de idea obliga a cerrar la hoja; un globo sobre un botón es menos conocido que una hoja; dos pasos para algo que hoy es uno |

**Recomiendo A.** La forma de la hoja ya es buena y la eligió el usuario; lo único que le faltaba se arregla con el texto del botón. C es el más fuerte para que el tipo no se pase por alto, y sería la opción si en el iPhone se ve que el teclado tapa los renglones. B lo descarto: saca un error pero agrega una duda.

**Lo que descarté**: elegir "Rápida" de antemano (o según la hora). Una elección ya hecha que está mal es justo el error que se quiere evitar, y la lenta es la que más daño hace si se anota como rápida o al revés.

### UX-107 — Guardar dice qué insulina se guarda

- **Pantallas**: hoja "Insulina" (`m18-radio/11`, `12`).
- **Qué se observa**: el botón dice "Guardar" sea cual sea la elección; la elección queda arriba, lejos del último toque.
- **Por qué importa**: prevención de errores (Nielsen, heurística 5: confirmar antes de que la persona se comprometa con la acción) y la guía de la FDA sobre factores humanos: lo que se confirma tiene que estar donde se actúa.
- **La propuesta**: sin elegir, "Guardar". Con "Rápida", **"Guardar insulina rápida"**; con "Lenta", **"Guardar insulina lenta"**. A la derecha de cada renglón, la marca del gráfico: la jeringa en un círculo claro para la rápida y en un círculo lleno para la lenta. Así quien ve después la marca llena en el gráfico ya sabe qué es. Además, "Sin comida. Se guarda con la hora actual." pasa a **"Se guarda con la hora actual."**: el título "Insulina" y la falta de alimentos ya dicen que no hay comida.
- **Prioridad**: Seguridad. **Esfuerzo**: S. **Depende de**: nada. **Cambia**: el texto de spec §6.6 "Solo insulina" (#154).

**Para implementar.** En `InsulinForm.tsx`, el texto del botón de `SaveSection` (hoy fijo) pasa a depender de `insulinType`: `null` → "Guardar", `rapid` → "Guardar insulina rápida", `basal` → "Guardar insulina lenta". La marca: el mismo círculo de 28 px de `LaneMark.tsx` (`markCircle` / `basalCircle`, con `Syringe` de 16), `aria-hidden`, al final de cada `label`, con `flex-1` en el texto. Conviene sacar esas dos clases a `components/styles.ts` para que el gráfico y la hoja usen la misma. "Sin comida." sale del texto de ayuda.

### UX-108 — El detalle dice qué insulina antes que cuánto

- **Pantallas**: detalle de solo insulina (`m18/29-insulina-detalle.png`).
- **Qué se observa**: el número grande "2 unidades" y, debajo, chico y en gris, "Insulina rápida, sin comida.". Lo que distingue un registro de otro es lo que menos se ve.
- **Por qué importa**: el tipo cambia por completo lo que significa el número (2 de rápida no es lo mismo que 2 de lenta). Lo que cambia el sentido de una dosis va antes de la dosis, no en la letra chica (*Refactoring UI*, jerarquía: lo que se lee primero tiene que ser lo que más importa).
- **La propuesta**: arriba del número, **"Insulina rápida"** o **"Insulina lenta"**, con la marca del gráfico al lado; el número igual que hoy; debajo, solo **"Sin comida."**. Ver el boceto.
- **Prioridad**: Seguridad. **Esfuerzo**: S. **Depende de**: nada (comparte la marca con UX-107). **Cambia**: el texto del detalle en spec §6.6 / historial.

**Para implementar.** En `MealDetail.tsx`, una línea encima del número en la tarjeta oscura: 15 seminegrita en `on-display-soft`, con la marca de 24 px (rápida: borde `on-display-soft` sin relleno; lenta: relleno `on-display` con la jeringa en `display`), 8 de separación con el número. La línea de abajo queda "Sin comida." en 13 `on-display-soft`.

### UX-109 — La última lenta, a la vista al anotar una

- **Pantallas**: hoja "Insulina", al elegir "Lenta" (`m18-radio/12-insulina-lenta.png`).
- **Qué se observa**: nada en la hoja dice si ya hubo una lenta hoy o cuándo fue la última. Para saberlo hay que cerrar la hoja y buscar la marca llena en el gráfico o ir al historial.
- **Por qué importa**: ponerse la lenta dos veces por no recordar si ya se la puso es un error conocido y serio en la diabetes tipo 1, porque su efecto dura todo el día ([Terveyskylä, "Double insulin dose"](https://www.terveyskyla.fi/en/diabeteshub/diabetes-self-management/diabetes-management-in-variable-situations/problematic-situations-in-insulin-treatment/double-insulin-dose)). Reconocer es más fácil que recordar (Nielsen, heurística 6): la app ya tiene el dato y lo puede mostrar justo cuando se decide.
- **La propuesta**: al elegir "Lenta", aparece dentro del recuadro, debajo de ese renglón, **"Última lenta: ayer, 22:00 · 18 unidades"** (o "hoy, 08:10 · …"). Sin ninguna anotada: **"No hay ninguna lenta anotada."** (o no se muestra nada; recomiendo mostrarlo, para que la ausencia del renglón no se lea como "no me la puse"). Es un dato, no un aviso: no tiene color de advertencia, no pide confirmar y no dice qué hacer, porque los horarios de la lenta cambian de persona a persona. Aparece dentro del recuadro, así no empuja el resto hacia abajo más que un renglón.
- **Alternativa más fuerte, que no recomiendo por ahora**: avisar con la advertencia de dosis si hubo una lenta en las últimas 12 horas. Sería una indicación médica con un número que la app no conoce de cada persona.
- **Prioridad**: Seguridad. **Esfuerzo**: M. **Depende de**: nada. **Cambia**: spec §6.6 "Solo insulina" (un renglón nuevo) y es una decisión nueva.

**Para implementar.** Una lectura nueva (react-query, en `features/meals/queries.ts` y `api.ts`): el último registro `kind = 'insulin_only'` e `insulin_type = 'basal'` del usuario, sin borrar, ordenado por fecha (limit 1). No hace falta backend nuevo ni migración (la columna ya existe). Se pide al abrir la hoja, para que al elegir "Lenta" ya esté. Texto en 15 `ink-soft` con la fecha y las unidades en `ink` seminegrita y `tabular-nums`, alineado al texto de los renglones (no al redondel), con el formato de fecha del historial ("hoy", "ayer", "lunes 30/11") y el formato de unidades de `src/domain/dose/`. Cargando: no se muestra nada; con error: no se muestra nada (no es parte de guardar). VoiceOver: el renglón "Lenta" lleva `aria-describedby` a ese texto.

### UX-110 — Detalles de la pasada

- **"Comida sin guardar" pierde el ícono** (Hoy, código de `GlucoseChartPage.tsx`; en `m17-despues/43-glucosa.png` se ve el estado anterior). Con una comida empezada, el botón cambia los cubiertos por un punto: los dos botones dejan de verse como un par y el de la izquierda ya no dice con el dibujo qué es. **Propuesta**: dejar los cubiertos y poner el punto como un globito arriba a la derecha del ícono, como el aviso de las apps de iPhone. Texto igual, "Comida sin guardar".
- **El resumen del día corta "2 solo / insulina"** (`m18/27-historial-hoy-ayer.png`, Ayer: "4 comidas · 401,4 g de HC · 1 sin conteo · 2 solo" y abajo "insulina"). Se lee "2 solo" suelto. **Propuesta**: cada parte del resumen ("2 solo insulina", "1 sin conteo") no se parte nunca; si no entra, pasa entera al renglón de abajo.
- **El historial no distingue a la vista una lenta de una rápida** (`m18/27`): "Insulina lenta 18" y "Insulina rápida 2" se ven igual, salvo por la palabra. Lo dejaría así: el nombre está escrito completo, la columna de números es la de las dosis, y agregar marcas en cada renglón de la lista le sumaría ruido a la pantalla de todas las comidas. Si se hace UX-107, se puede reconsiderar con la misma marca.

- **Prioridad**: Pulido. **Esfuerzo**: S. **Depende de**: nada. **Cambia**: nada del spec.

**Para implementar.** El punto: `Utensils` dentro de un `relative`, con un `span` de 10 px `bg-accent` y borde de 2 px `accent-soft`, `absolute -top-0.5 -right-0.5`. El resumen: en `history.ts`, unir las palabras de cada parte con espacio duro (` `), o renderizar cada parte en un `span` con `whitespace-nowrap`.

### Los dos botones de Hoy

**Qué se ve** (`m18/44-glucosa.png`). "Comida" con los cubiertos e "Insulina" con la jeringa, del mismo ancho, suaves, abajo del gráfico y encima de las pestañas.

**Veredicto: bien resuelto.** Acá la simetría es la decisión correcta: son dos acciones del mismo nivel, y verlas iguales dice exactamente eso. Contra el campo "Buscar alimento" de antes, se gana que "Insulina" deja de parecer un agregado al costado de un buscador, que "Hidratos desconocidos" queda claramente dentro de "Comida" y que no se pierde ningún toque (Comida abre el buscador con el teclado en el mismo toque). Los dos están a mano del pulgar.

Lo que marcaría un director de diseño:
- Con una comida empezada, el ícono desaparece (UX-110).
- Hay tres píldoras del mismo violeta claro una cerca de otra: los dos botones y la pestaña "Hoy" marcada. No confunden (las pestañas tienen otra forma y otro tamaño), pero si algún día se toca la barra de pestañas, la marcada podría ser solo el ícono y el texto en violeta, sin el fondo. No lo propongo ahora.
- Descarté dar más peso a "Comida" (relleno oscuro) por ser lo más usado: dos botones de pesos distintos uno al lado del otro se leen como "uno es el bueno y el otro es cancelar".

### La marca de la lenta en el gráfico

**Qué se ve** (`m18/44-glucosa.png`, cerca de las 22 h). Círculo violeta lleno con la jeringa clara; la comida y la rápida son círculos claros con borde.

**Veredicto: se distingue bien y la dejaría.** Es la única marca llena del carril, así que se encuentra de un vistazo aun en un día con muchas marcas, y eso viene bien para la pregunta "¿me puse la lenta?". Que sea la más visible es razonable: hay una por día. El código (lleno = lenta) no se explica en ningún lado, pero se aprende con un toque (el detalle dice "Insulina lenta") y con UX-107 se aprende en el momento de anotarla.

Dos bordes que revisé:
- **Dentro de un grupo** (marcas a menos de un dedo entre sí, que se juntan en un círculo con el número), la lenta pierde su relleno. Lo dejaría así: la lenta suele ir sola, a otra hora que las comidas, y el globo del grupo la nombra ("22:00 · Insulina lenta").
- **El punto del final de la curva** es del mismo violeta y también lleno, pero mucho más chico, adentro del dibujo y no en el carril de arriba: no se confunden.

### Flujos (solo insulina)

| Tarea | Hoy (M18) | Con las propuestas |
|---|---|---|
| Anotar una rápida sola | 3 toques: "Insulina", "Rápida" (abre el teclado), Guardar | Igual; el botón dice "Guardar insulina rápida" |
| Anotar la lenta | 3 toques: "Insulina", "Lenta", Guardar | Igual, viendo cuándo fue la última antes de tipear (UX-109) |
| ¿Me puse la lenta hoy? | Buscar la marca llena en el gráfico (24 h) o ir al historial: 1 o 2 toques y leer | Lo mismo, o abrir "Insulina" y tocar "Lenta": se ve la última, y se cierra sin guardar |
| Ver qué insulina fue un registro | Historial → el registro: leer la letra chica | El tipo, arriba del número (UX-108) |

### A probar en el iPhone

1. **Con el teclado abierto** en la hoja "Insulina": qué queda a la vista. Si se ven los renglones, el número y Guardar, A alcanza. Si el teclado tapa los renglones y Guardar a la vez, el texto del botón de UX-107 es lo único que dice el tipo cuando se baja: en ese caso, pasaría a C (el tipo como título).
2. Tocar el texto "Lenta" (no el redondel) elige y abre el teclado en el mismo toque, y tocar la otra opción con el teclado abierto cambia la elección sin cerrarlo.
3. La marca llena de la lenta a pleno sol y con brillo bajo: que se siga viendo distinta de las claras.
4. VoiceOver: los dos renglones se anuncian como "Rápida, botón de opción, 1 de 2" y el error "Elegí si es rápida o lenta." se lee al tocar Guardar sin elegir.

**Lo que eligió el usuario (2026-12-03)**: las cuatro, UX-107 a UX-110, con el camino A para la hoja.

### Fuentes (M18)

- Nielsen Norman Group, [10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) (5, prevención de errores; 6, reconocer antes que recordar).
- FDA, *Applying Human Factors and Usability Engineering to Medical Devices* (confirmar en el punto de acción), como referencia general.
- Terveyskylä, [Double insulin dose](https://www.terveyskyla.fi/en/diabeteshub/diabetes-self-management/diabetes-management-in-variable-situations/problematic-situations-in-insulin-treatment/double-insulin-dose) (la duda de si ya se puso la lenta y el riesgo de duplicarla).
- Adam Wathan y Steve Schoger, *Refactoring UI* (jerarquía).

## Verificación de UX-107 a UX-110 (2026-12-03)

Antes: `scripts/ux-screens/out/m18/` y `m18-radio/`. Después: `scripts/ux-screens/out/m18-ux/`. Contra el boceto [bocetos/m18-insulina.html](bocetos/m18-insulina.html), camino A.

| Propuesta | Resultado | Dónde se ve |
|---|---|---|
| **UX-107** Guardar dice qué insulina | **Cumplida.** Sin elegir, "Guardar"; con "Lenta", "Guardar insulina lenta". Cada renglón lleva la marca del gráfico a la derecha (clara la rápida, llena la lenta), del mismo tamaño y color que en el gráfico, ahora compartida. La ayuda dice "Se guarda con la hora actual." | `m18-ux/11-insulina-sola.png`, `12-insulina-lenta.png` |
| **UX-108** El tipo antes que el número | **Cumplida.** Arriba, la marca y "Insulina rápida"; el número igual; abajo, solo "Sin comida.". Se lee primero qué insulina es. La lenta (marca llena en claro) se revisó en el código: no hay captura del detalle de una lenta. | `m18-ux/29-insulina-detalle.png` |
| **UX-109** La última lenta a la vista | **Cumplida.** Con "Lenta" elegida aparece, dentro del recuadro y alineado con el texto "Lenta", "Última lenta: **ayer, 22:00 · 18 unidades**", en gris con el dato en negrita, sin color de aviso. Al guardar o borrar se vuelve a leer. El caso "No hay ninguna lenta anotada." no tiene captura (está en el código). | `m18-ux/12-insulina-lenta.png` |
| **UX-110** Detalles | **Cumplida.** El resumen de Ayer pasa "2 solo insulina" entero al renglón de abajo. "Comida sin guardar" conserva los cubiertos con el punto en la esquina (revisado en el código; no hay captura de ese estado). | `m18-ux/27-historial-hoy-ayer.png` |

**Pasada de detalle.** La hoja quedó bien: el orden se lee de arriba abajo (qué, cuánto, guardar) y el último toque repite la elección. El dato de la última lenta usa letra un punto más chica que la propuesta (la de los textos de ayuda), y está bien así: no compite con "Lenta". En el resumen del día, el "·" queda al final del primer renglón; es lo habitual y se lee bien. No empeoró nada en las otras pantallas capturadas.

### Hallazgos

**UX-111 — La lenta se pierde dentro de un grupo del gráfico** (`m18-ux/44-glucosa.png`, cerca de las 22 h). Con los datos de esta captura, la cena de las 21:00 y la lenta de las 22:00 se juntan en un círculo "2", y la única marca llena del gráfico desaparece. En la revisión dije que la lenta "suele ir sola"; esta captura muestra el caso común contrario: la lenta a la noche, una hora después de cenar. Justo ahí se pierde la respuesta a "¿me puse la lenta?" sin tocar el grupo.
- **Propuesta**: un grupo que incluye una lenta se dibuja con la marca llena (el mismo círculo violeta lleno, con el número en claro). El globo del grupo ya la nombra ("22:00 · Insulina lenta"). Así "lleno" sigue queriendo decir "acá hay una lenta".
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Cambia**: nada del spec (afina #152).
- **Para implementar**: en `LaneMark.tsx`, el círculo del grupo usa `basalCircle` si alguna comida del grupo tiene `basal`; el número queda en `on-accent`, `tabular-nums`. Revisar el texto accesible del grupo (que siga nombrando la lenta).

### A probar en el iPhone

1. Con el teclado abierto y "Lenta" elegida: que se vean a la vez "Última lenta…", el número y "Guardar insulina lenta". Si el teclado tapa el botón, el renglón de la última lenta es lo primero que hay que conservar a la vista.
2. Guardar una lenta y volver a abrir "Insulina" → "Lenta": que diga "hoy" con la hora recién guardada.
3. "Comida sin guardar" en Hoy: que el punto se vea pegado a los cubiertos y no los tape.
4. Con letra agrandada: que "Guardar insulina lenta" entre en un renglón y que el resumen del día parta en las partes enteras.

**Lo que eligió el usuario (2026-12-03)**: UX-111 queda afuera.

## Revisión de cómo se anota (M18, 2026-12-04)

Pedido del usuario, probando en el iPhone: si se anota la insulina sola y después la comida sin conteo, quedan dos registros aunque sea todo a la misma hora. Propone sacar los dos botones de Hoy y dejar uno solo ("Agregar" o "+"), que después se divida en comida e insulina. Capturas: `scripts/ux-screens/out/m18-anotar/` (Hoy `44-glucosa.png`, la hoja `11-insulina-sola.png`, la comida `05-inicio-items.png`, el historial `27-historial-hoy-ayer.png`, el detalle sin conteo `30-sin-conteo-detalle.png`). Los estados de "Hidratos desconocidos" no se pudieron capturar esta vez (el script tropezó con la comida a medio cargar); se revisaron en el código. Boceto: [bocetos/m18-anotar.html](bocetos/m18-anotar.html).

### En corto

> **Descartado por el usuario (2026-12-04)**: UX-112 a UX-114 no se hacen. No quiere sumar preguntas ni tildes como "Es de esta comida": la app se vuelve un laberinto de caminos. Decidió que la comida ya no guarda la insulina aplicada y pidió un solo recorrido para anotar las dos. Ver "Segunda vuelta: la comida sin insulina", al final de esta sección.

- **El problema es real, y es más que estético.** Si quedan partidas, el detalle de la comida dice "Sin insulina anotada." cuando sí hubo insulina, el gráfico muestra dos marcas (o un "2") y el día cuenta "1 sin conteo · 1 solo insulina". El caso más delicado es el de la comida contada: si la insulina ya se anotó sola y después se cuenta la comida, su campo "Insulina" arranca con la dosis calculada y queda anotada **dos veces**.
- **El botón único no lo resuelve.** Las dos cosas quedan partidas porque pasan en dos momentos (primero la insulina, un rato después la comida, o al revés), no porque haya dos botones. Con un solo botón se siguen anotando en dos momentos y siguen quedando dos registros. Y le cobra un toque de más a la tarea de todos los días, la comida contada.
- **Recomiendo juntarlas donde nace el problema**: cuando se anota la segunda cosa, la hoja muestra la primera ("Insulina rápida · 13:10 · 4 unidades") con un tilde **"Es de esta comida"**. Tildado, queda un solo registro (UX-112). Lo mismo para la comida contada, donde además evita anotar la insulina dos veces (UX-113). Y un arreglo para lo que ya quedó partido (UX-114).
- **La comida contada ya guarda la insulina**: calcula la dosis y el campo "Insulina" es "lo que me apliqué", en el mismo registro. No hace falta ir después a "Insulina" a poner esa cantidad; hacerlo la partiría en dos, que es justo lo que se quiere evitar.

### Lo que pasa hoy

Ejemplo: a las 13:10 te ponés 4 unidades de rápida antes de comer y lo anotás con "Insulina". A las 13:35 comés dos empanadas sin contar y lo anotás con "Comida" → "Hidratos desconocidos".

- **Registros**: dos. "Insulina rápida · 4 unidades" (13:10) y "Dos empanadas de carne · Sin conteo" (13:35).
- **Detalle de la comida** (`30-sin-conteo-detalle.png`, en su versión sin insulina): "Sin insulina anotada." Es el dato que se lee mal: si alguien mira el historial después ("¿cuánto me puse con las empanadas?"), la respuesta está en otro renglón.
- **Gráfico** (`44-glucosa.png`): dos marcas a 25 minutos, que se juntan en un círculo "2" (como el de las 22 h en la captura).
- **Comida contada después de una rápida sola**: el campo "Insulina" arranca en la dosis calculada; si se guarda así, el historial suma las dos. Nada en la hoja dice que ya hubo una rápida hace un rato.
- **Arreglarlo después**: no se puede. Solo las comidas contadas tienen "Corregir" (#150); habría que borrar la insulina y volver a cargar la comida con las unidades.

### Tres caminos

| | Qué es | Qué gana | Qué arriesga |
|---|---|---|---|
| **A · La hoja ofrece juntarlas** (recomendado) | Quedan los dos botones. Al anotar la segunda cosa, si la primera es de la última hora, la hoja la muestra con un tilde "Es de esta comida" (o "Es de esa comida", desde "Insulina"). Tildado, se guarda un solo registro | Resuelve el caso de verdad (dos momentos distintos), sin cobrar toques a nadie más; en la comida contada evita anotar dos veces la misma insulina; nada se junta sin que la persona lo diga | Un elemento más en la hoja, solo cuando hay algo reciente; hay que decidir qué hora queda (propongo la primera) |
| **B · Un solo botón "Anotar"** (la idea del usuario) | Un botón "+ Anotar" abajo a la derecha, con un menú: Comida, Insulina rápida, Insulina lenta | El gráfico gana el lugar de los dos botones; se parece a apps conocidas (mySugr anota todo desde un "+") | Un toque más en cada carga, también en la comida contada, que además deja de abrir el teclado en el primer toque; **no junta nada**: si se anotan en dos momentos, siguen siendo dos |
| **C · El historial las agrupa solo** | Sin cambiar los registros, lo anotado a menos de una hora se muestra junto, como un "momento" | Cero toques: se ve ordenado sin hacer nada | La app adivina una relación que nadie confirmó (la lenta con la cena, dos comidas seguidas); cada registro sigue diciendo por su cuenta "Sin insulina anotada"; borrar uno de un grupo confunde |

**Recomiendo A.** Es el único que junta las dos cosas cuando se anotan en momentos distintos, que es como pasa en la vida real (la rápida antes de comer, la comida después). B ordena la entrada pero no el resultado, y lo paga la tarea más frecuente: por la ley de Hick, cada opción más en el camino es una decisión más, y acá se suma un paso para elegir entre cosas que hoy ya están a la vista. C es lindo de mirar, pero una app que calcula insulina no debería unir datos de dosis por su cuenta.

**Por qué el tilde arranca sin marcar**: juntar por defecto sería adivinar, y una insulina pegada a la comida equivocada es peor que dos registros. Marcar cuesta un toque y deja la decisión en quien sabe qué pasó.

**Por qué la última hora**: alcanza para la insulina antes de comer (15 a 30 minutos) y para anotar la comida un rato después, sin ofrecer la del almuerzo a la merienda. Si en el uso real queda corta, se agranda.

**Qué no cambia**: la lenta nunca se ofrece ni se junta (va sola, M18). La glucosa no entra en nada de esto (regla 7). No se cambia ningún número sin que la persona lo vea.

### UX-112 — La comida sin conteo y la insulina se juntan en la hoja (descartada por el usuario, 2026-12-04)

- **Pantallas**: la hoja "Comida" con "Hidratos desconocidos" y la hoja "Insulina" (boceto, pantallas 1 a 3).
- **Qué se observa**: anotar la insulina y la comida en dos momentos deja dos registros sueltos; la comida dice "Sin insulina anotada." aunque la hubo.
- **Por qué importa**: el historial tiene que contestar sin esfuerzo "¿cuánto me puse con esto?" (Nielsen, heurística 6: reconocer antes que recordar, y 5: prevención de errores). Y la persona no tiene que adaptar el orden de lo que hace al orden que pide la app (heurística 2: coincidencia con el mundo real).
- **La propuesta**:
  - **Comida → "Hidratos desconocidos"**, si hay una insulina rápida sola de la última hora (la más reciente, no borrada): entre el interruptor y el campo "Insulina", una tarjeta con la marca de la jeringa, "Insulina rápida · 13:10 · **4 unidades**" y el tilde **"Es de esta comida"**, sin marcar. Tildado, el campo "Insulina" se va (no se puede escribir una segunda dosis encima) y la tarjeta queda resaltada; destildado, vuelve. Al guardar queda **un solo registro**, comida sin conteo con esas 4 unidades, **a la hora de la insulina** (13:10). Aviso: "Guardado · Comida sin conteo · 4 unidades".
  - **Insulina → "Rápida"**, si hay una comida sin conteo **sin insulina** de la última hora: **debajo del número** (así no corre nada de lo que está arriba), una tarjeta con los cubiertos, "Comida sin conteo · 13:35" y su descripción en una línea (o nada, si no tiene), y el tilde **"Es de esa comida"**, sin marcar. Tildado, al guardar esas unidades pasan a esa comida y no se crea otro registro; queda la hora de la comida. Aviso: "Guardado · Sumada a la comida de las 13:35 · 4 unidades". Con "Lenta", la tarjeta no aparece.
  - Si no hay nada reciente, la hoja se ve exactamente como hoy.
- **Toques**: los mismos que hoy más uno (el tilde), y queda un registro en vez de dos (ver "Flujos").
- **Prioridad**: Uso diario. **Esfuerzo**: M. **Depende de**: nada. **Cambia**: spec §6.6, "La hoja de carga" (Solo insulina, Hidratos desconocidos y "La hora es siempre la del momento de tocar Guardar", que pasa a tener esta excepción); es una decisión nueva.

**Para implementar.** Sin backend nuevo ni migración, si la base lo permite (revisarlo antes):
- Lectura al abrir la hoja (react-query, en `features/meals/queries.ts` y `api.ts`, como la última lenta de UX-109): el registro más reciente de la última hora que sea `insulin_only` con `insulin_type = 'rapid'`, o `uncounted` sin dosis aplicada; sin borrar. La ventana de una hora, una constante con nombre.
- Comida sin conteo + insulina tildada: **un `update`** del registro de solo insulina, que pasa a `uncounted` con la descripción y conserva unidades, tipo `rapid` y hora. Insulina + comida tildada: **un `update`** de la comida sin conteo con la dosis aplicada. Las dos son una sola operación, sin riesgo de que quede a medias. Hay que confirmar que las CHECK de `meals` (#152) y la política de `update` permiten cambiar `kind` de `insulin_only` a `uncounted`; si no, hace falta una migración y lo decide el planner.
- La tarjeta: `rounded-card`, borde punteado `line-strong` sobre `sunken`; tildada, borde sólido `accent` sobre `accent-soft`. El tilde es un `checkbox` real de 24 px dentro de un `label` de 44 px de alto, texto 17 seminegrita `accent`. El dato en 16 `ink` con las unidades en seminegrita y `tabular-nums`, con el formato de unidades de `src/domain/dose/` y la hora como en el historial. Las marcas, las de `LaneMark` (compartidas desde UX-107).
- El borrador de la comida sin conteo guarda si el tilde estaba marcado (y el `id` del registro); si al volver ese registro ya no está en la ventana o se borró, el tilde se apaga y vuelve el campo.
- VoiceOver: el `checkbox` se llama "Es de esta comida" y tiene como descripción el dato de la tarjeta.
- La advertencia de dosis alta sigue igual (la insulina ya se avisó al anotarla; al juntarla no se vuelve a pedir confirmación porque no cambia el número).

### UX-113 — La comida contada muestra la rápida que ya anotaste (descartada por el usuario, 2026-12-04)

- **Pantallas**: la hoja "Comida" con alimentos (`05-inicio-items.png`; boceto, pantalla 4).
- **Qué se observa**: si una rápida se anotó sola un rato antes (por ejemplo, antes de empezar a comer), la comida contada no lo sabe: su campo "Insulina" arranca en la dosis calculada y, al guardar, el historial tiene la misma insulina dos veces. Peor: en el momento de mirar la dosis, nada recuerda que ya hubo una aplicación hace 20 minutos.
- **Por qué importa**: es el punto donde se decide la dosis. Mostrar lo que ya se aplicó, como dato, es lo mismo que la última lenta de UX-109: la app tiene el dato y lo pone donde se decide (Nielsen, heurística 6). Y evita un registro falso (heurística 5).
- **La propuesta**: debajo de "Calculada con…", si hay una rápida sola de la última hora, la tarjeta de UX-112: "Ya anotaste: insulina rápida · 13:10 · **4 unidades**" y el tilde **"Es de esta comida"**, sin marcar. Tildado, el campo "Insulina" pasa a 4 (lo ya aplicado) y debajo queda "Calculada: 6,62 unidades" con "Volver a 6,62", como cuando se cambia a mano: si te aplicás más, escribís el total. Al guardar queda un solo registro, la comida contada con esa dosis, a la hora de la insulina. **La app no resta ni sugiere**: no calcula "te faltan 2,62"; solo muestra lo anotado y la calculada, y la persona decide.
- **Prioridad**: Seguridad. **Esfuerzo**: L. **Depende de**: UX-112 (la misma tarjeta y la misma lectura). **Cambia**: spec §6.6 (con alimentos) y §8 solo en lo que se muestra, no en el cálculo (la dosis calculada no cambia ni recibe ningún dato nuevo); es una decisión nueva.

**Para implementar.** Acá no alcanza con un `update`: hay que crear la comida contada (con sus ítems) y borrar la insulina sola en una misma operación, para que no quede una a medias. Lo más simple es una función de la base (migración), y eso lo decide el planner, con implementer, tester y reviewer (toca el guardado). El cálculo (`src/domain/dose/`) no cambia: el campo de dosis aplicada ya admite un valor distinto del calculado. Si se tilda, el valor inicial del campo pasa a las unidades anotadas, solo si la persona no lo había cambiado a mano; si ya lo cambió, no se pisa. La advertencia de dosis alta mira el valor del campo, como hoy.

### UX-114 — Juntarlas después, desde el detalle (descartada por el usuario, 2026-12-04)

- **Pantallas**: detalle de solo insulina (boceto, pantalla 5).
- **Qué se observa**: lo que ya quedó partido no se arregla: los registros que no son comidas contadas no tienen "Corregir" (#150).
- **Por qué importa**: control y libertad (Nielsen, heurística 3): un error de carga tiene que tener salida sin borrar y volver a cargar.
- **La propuesta**: en el detalle de una insulina **rápida** sola, un botón secundario **"Agregar qué comiste"** encima de "Borrar insulina". Abre la hoja "Comida" con "Hidratos desconocidos" prendido, la tarjeta de esa insulina ya tildada y el foco en la descripción; al guardar, ese registro pasa a ser una comida sin conteo con las mismas unidades y la misma hora. Si después aparece la comida que quedó suelta, se borra esa. No se ofrece para la lenta.
- **Prioridad**: Uso diario. **Esfuerzo**: S (usa lo de UX-112). **Depende de**: UX-112. **Cambia**: #150 en ese punto.

**Para implementar.** En `MealDetail.tsx`, el botón con la clase del botón secundario de `components/styles.ts`, que navega a `/meal` con el `id` del registro en el estado de navegación (como `mealHandoff.ts`); la hoja arranca en modo sin conteo con ese registro tildado. El guardado es el mismo `update` de UX-112 (sin la ventana de una hora, porque viene elegido).

### El botón único, en detalle

Lo que tiene de bueno la idea del usuario, y por qué no la recomiendo ahora:

- **Lo bueno**: el gráfico gana el alto de los dos botones; un "+" es un gesto que la gente conoce (mySugr anota glucosa, comida e insulina en una misma entrada desde un "+"); y deja lugar para sumar cosas en el futuro sin agregar botones.
- **Lo que cuesta**: hoy "Comida" abre el buscador con el teclado en el primer toque (#44, #153). Con el botón único son dos toques, y el teclado aparece recién en el segundo. Es la tarea de varias veces por día; la insulina sola es menos frecuente.
- **Lo que no arregla**: el problema que lo motivó. El menú elige qué se anota, no lo une con lo de hace 20 minutos.
- **Lo que vale tomar de mySugr**: no el "+", sino la idea de que comida e insulina son **una entrada**. Eso es lo que hacen UX-112 y UX-113, sin agregar un paso.

Si igual se quiere el botón único (por ejemplo, para darle más lugar al gráfico), el boceto B lo muestra: "+ Anotar" abajo a la derecha, y un menú con "Comida", "Insulina rápida" e "Insulina lenta" (así la elección del tipo sale de la hoja y "Insulina" ya no necesita los redondeles). Tiene que ir **junto con UX-112**, no en su lugar.

### Flujos

Toques sin contar lo que se escribe.

| Tarea | Hoy | Con A (UX-112 a 114) | Con B (botón único) |
|---|---|---|---|
| Comida contada, de una vez | "Comida" (teclado listo) … Guardar | Igual | Un toque más y el teclado recién en el segundo |
| Insulina sola | 3: "Insulina", "Rápida", Guardar | Igual (la tarjeta aparece solo si hay una comida sin conteo reciente sin insulina) | 3: "Anotar", "Insulina rápida", Guardar |
| Sin conteo con insulina, de una vez | 5: "Comida", interruptor, Insulina, Descripción, Guardar | Igual | 6 |
| **Insulina primero, comida sin conteo después** | 7, **dos registros**, y la comida dice "Sin insulina anotada." | 8 (el tilde), **un registro** | 9, dos registros |
| **Comida sin conteo primero, insulina después** | 7, dos registros | 8, un registro | 9, dos registros |
| **Insulina primero, comida contada después** | Igual que la contada, y **la insulina queda anotada dos veces** | Un toque más (el tilde), un registro, la calculada a la vista | Un toque más y sigue anotada dos veces |
| Arreglar dos que quedaron partidas | No se puede: borrar y volver a cargar | 5: Historial, la insulina, "Agregar qué comiste", Descripción, Guardar | No se puede |

### Pasada de detalle (lo que vi de paso)

- **Hoy** (`44-glucosa.png`): los dos botones siguen bien como par. En el carril de marcas, el "2" de las 22 h tapa la lenta (UX-111, que quedó afuera). Con UX-112 habría menos "2" de comida e insulina juntas, porque pasan a ser un solo registro: es otro motivo para juntarlas en los datos y no en el dibujo.
- **Detalle sin conteo** (`30-sin-conteo-detalle.png`): "Borrar comida" es lo único que se puede hacer y está en rojo subrayado, solo; con UX-114 el detalle de la insulina tendría una acción positiva antes que la de borrar, que es el orden correcto. El de sin conteo podría tener la inversa ("Agregar insulina"), pero no la propongo: con UX-112 el caso casi no aparece.
- **Historial** (`27-historial-hoy-ayer.png`): "Insulina lenta 18" y "Insulina rápida 2" sin marca, como se decidió en UX-110. Sin cambios.

### A probar en el iPhone

1. Anotar una rápida, esperar unos minutos, abrir "Comida" → "Hidratos desconocidos": que la tarjeta aparezca sin correr el interruptor, y que tildarla saque el campo "Insulina" sin que la hoja salte.
2. Con el teclado abierto en la hoja "Insulina": que la tarjeta de debajo del número quede a la vista junto con "Guardar". Si el teclado la tapa, que la hoja se desplace hasta ella al elegir "Rápida".
3. Comida contada con una rápida reciente: que se lean a la vez el número del campo, "Calculada…" y la tarjeta, con letra agrandada.
4. Que el aviso "Sumada a la comida de las 13:35" se lea entero en un renglón o dos, sin cortarse.

### Fuentes (cómo se anota)

- Nielsen Norman Group, [10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) (2, coincidencia con el mundo real; 3, control y libertad; 5, prevención de errores; 6, reconocer antes que recordar).
- Laws of UX, [Hick's Law](https://lawsofux.com/hicks-law/): "el tiempo para decidir crece con la cantidad y la complejidad de las opciones"; reducir opciones cuando el tiempo de respuesta importa.
- mySugr, manual de [Add an entry](https://assets.mysugr.com/app_logbook/ios/3.8/manual/en/section_add_entry.html): un "+" abre una entrada con glucosa, comida e insulina juntas.

### Segunda vuelta: la comida sin insulina (2026-12-04)

Pedido del usuario después de descartar UX-112 a UX-114: **la comida ya no guarda la insulina que te aplicaste**. Una comida es lo que comiste y, si contaste, el conteo (los HC y la dosis calculada, como referencia); la insulina es siempre un registro aparte, rápida o lenta. Pero anotar las dos tiene que ser un solo recorrido, sin entrar a Comida, guardar, salir, entrar a Insulina y volver a tipear, y sin preguntas ni mensajes de más. Pidió además buscar patrones en cualquier tipo de app, no solo de diabetes, y comparar al menos cuatro conceptos bien distintos.

**Lo que decidió el usuario (2026-12-04):** el número de la insulina **arranca vacío** y lo escribe la persona (no con la dosis de la cuenta): la app no adivina ni decide por nadie, sirve igual a cualquier edad, y no pasa sola de una pantalla a otra. Falta que elija la opción (el diseñador recomienda la 1) y qué pasa con la insulina al borrar una comida.

Capturas: `scripts/ux-screens/out/m18-sin-insulina/` (la comida `05-inicio-items.png`, con alerta `37-inicio-alerta-dosis.png`, el aviso `10-hoy-comida-guardada.png`, la insulina sola `11-insulina-sola.png`, el historial `27-historial-hoy-ayer.png`, los detalles `28-comida-detalle.png` y `30-sin-conteo-detalle.png`). "Hidratos desconocidos" y "Lenta" no salieron en esta corrida; se revisaron con la spec (§6.6). Boceto: [bocetos/m18-comida-e-insulina.html](bocetos/m18-comida-e-insulina.html).

#### En corto

- **Recomiendo "una hoja, dos partes"** (concepto 1, UX-115): Hoy sigue con "Comida" e "Insulina". La hoja de la comida termina con su **insulina rápida**, en un bloque propio con la marca de la jeringa, y un solo "Guardar" anota las dos cosas. Para la persona, **es la misma pantalla y los mismos toques que hoy**; lo que cambia es que la insulina queda guardada como insulina.
- **Después se ve como una sola cosa** (UX-116): la comida y la insulina que se anotaron juntas son un renglón en el historial, una marca en el gráfico y un detalle, como hoy. Y las comidas viejas, que tienen la insulina adentro, se ven exactamente igual (UX-118).
- **Ni una pregunta nueva.** El número arranca en la dosis calculada, como hoy; si no te pusiste, se borra y se guarda solo la comida.

#### Lo que se buscó afuera

Ninguna app de diabetes resuelve esto sin agregar un paso o una decisión: mySugr pone comida e insulina en una entrada, pero con muchos campos; Gluroo y xDrip las anotan por separado; Loop y Omnipod encadenan la comida y la dosis en dos pantallas. Los mejores patrones para "cargar dos cosas relacionadas de una vez" están en otros rubros:

| Patrón | Dónde | Qué resuelve | Qué se toma |
|---|---|---|---|
| La propina al pie del pedido | Uber Eats, PedidosYa, Rappi | Lo relacionado (la propina) va en la misma pantalla que lo principal, con un valor sugerido que se cambia de un toque, y un solo botón confirma todo | **Concepto 1**: la insulina al pie de la comida, con la calculada como valor sugerido |
| Seguir a la pantalla siguiente | Loop ("Continue" → "Save Carbs & Deliver" o "Save without Bolusing"), pagos en pasos, GOV.UK "una cosa por página" | Cada pantalla pide una sola cosa; el botón final dice qué se guarda | **Concepto 2** |
| El monto es el botón | Posnet de Square y de Mercado Pago (propinas como botones grandes), Robinhood con envío automático | Un toque confirma un valor ya armado | **Concepto 3** |
| Una sola entrada para todo | El "+" de mySugr y de Gluroo, la entrada rápida de Things, "Agregar gasto" de Splitwise | Un solo lugar para empezar cualquier carga | **Concepto 4** |
| Acción en el aviso | El "Deshacer" de Gmail y los avisos con botón | Ofrecer el paso siguiente después de guardar | Concepto 5 (descartado) |
| Escribirlo en una línea | Todoist y Things entienden "mañana 9 h" y lo resaltan | Cargar varias cosas sin formulario | Descartado: si la app lee mal un número, el error es en la dosis |

#### Cuatro conceptos (y dos descartados)

| | Qué es | Qué gana | Qué arriesga |
|---|---|---|---|
| **1 · Una hoja, dos partes** (recomendado) | La hoja de la comida termina con un bloque "Insulina rápida" con la calculada escrita; un "Guardar" deja las dos | Los mismos toques que hoy; la persona ya la conoce; se ve el número antes de guardar | Que la persona no note que borrar el número es "sin insulina" (se ve "Sin insulina" en el campo) |
| 2 · Dos pasos | "Seguir" lleva a la pantalla de la insulina, con "Rápida" elegida y la calculada escrita; el botón dice "Guardar comida e insulina" o "Guardar solo la comida" | Una sola pantalla de insulina en toda la app; cada paso pide una cosa | Un toque más en la tarea de todos los días; un botón que cambia de texto se toca sin leer; en pagos en pasos, la gente confunde la revisión con el final (Baymard) |
| 3 · La dosis es el botón | Sin campo: el botón grande dice "Guardar con insulina rápida · 8,55 unidades", con "Otra cantidad" y "Guardar sin insulina" | Un toque si te pusiste justo eso | La lapicera marca de a media unidad: casi nunca te ponés lo exacto, así que el botón grande invita a anotar algo que no pasó; tres botones son una decisión en cada comida |
| 4 · Un solo "Anotar" | Un botón en Hoy y una hoja con "Qué comiste" arriba e "Insulina" (rápida o lenta) abajo | Una sola entrada; el gráfico gana lugar | La hoja más cargada de la app; para la insulina sola hay que bajar el teclado del buscador (un toque más); la lenta queda al lado de la comida |
| 5 · Desde el aviso (descartado) | Se guarda la comida y el aviso ofrece "Anotar 8,55 unidades" | Rápido | Es un mensaje que pide algo, lo que el usuario no quiere; si se cierra, la insulina no queda |
| 6 · Desde la marca del gráfico (descartado) | Tocar la marca de la comida y "Agregar insulina" | Nada en la hoja | Es el "entrar y salir" que se quiere evitar |

**Por qué el 1.** Es el que deja todo como la persona lo conoce y lo hace con los mismos toques: la propina de las apps de delivery prueba que una cosa relacionada con un valor sugerido, al pie de la misma pantalla, se confirma sin pensar. El 2 sigue la regla de GOV.UK de "una cosa por página", pero la misma guía dice que agrupar está bien cuando la persona repite la tarea seguido, que es justo este caso. El 3 es el más rápido en papel, pero premia anotar la calculada exacta, que no es lo que se aplica; el 4 ordena la entrada a costa de la carga más frecuente (ley de Hick: más opciones en el camino, más tiempo para decidir; ley de Tesler: la complejidad que no se puede sacar la tiene que absorber la app, no la persona).

**Toques** (sin contar lo que se escribe), con una comida de dos alimentos:

| Tarea | Hoy | Separar sin rediseñar ("Comida" y después "Insulina") | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|---|
| Comida contada con la insulina de la cuenta | 5 | 8, y se vuelve a tipear el número | **5** | 6 | 5 | 5 |
| Comida contada con otra cantidad (8,5) | 6 | 8 | **6** | 7 | 6 | 6 |
| Comida contada sin insulina | 6 (borrar el número) | 5 | **6** | 7 | 5 | 5 |
| Comida sin conteo con insulina | 5 | 8 | **5** | 6 | 5 | 5 |
| Solo insulina (rápida o lenta) | 3 | 3 | **3** | 3 | 3 | 4 |

#### UX-115 — La hoja de la comida anota también su insulina

- **Pantallas**: la hoja "Comida" con alimentos (`05-inicio-items.png`, `37-inicio-alerta-dosis.png`) y con "Hidratos desconocidos"; boceto, concepto 1 (1a y 1b).
- **Qué se observa**: hoy el campo "Insulina" de la comida es parte de la comida. Con la decisión nueva, la insulina tiene que quedar como insulina, pero sin agregar pasos.
- **Por qué importa**: la tarea de todos los días no puede costar más por un cambio de cómo se guardan los datos (Nielsen, heurística 7, flexibilidad y eficiencia; Laws of UX, [ley de Tesler](https://lawsofux.com/teslers-law/)). Y el número se ve antes de guardar (heurística 1, visibilidad del estado).
- **La propuesta**:
  - Hoy no cambia: "Comida" e "Insulina", como en #153.
  - En la hoja con alimentos, después de "Agregar alimento", un **bloque "Insulina rápida"** con la marca de la rápida (la jeringa en el círculo claro, la misma del gráfico y de la hoja de insulina sola), el número grande y debajo "Calculada con 128,3 g de HC · 1 unidad cada 15 g". El número arranca en la dosis calculada, como hoy (#46); si se cambió, "Calculada: 8,55 unidades" y "Volver a 8,55", como hoy. Vacío, el campo dice **"Sin insulina"** en gris (en lugar de quedar en blanco), así se lee qué se va a guardar.
  - Con "Hidratos desconocidos": el mismo bloque "Insulina rápida", vacío, y debajo "Descripción (opcional)" (#158).
  - **Un solo "Guardar"** (sigue diciendo "Guardar", #157). Guarda la comida y, si el número no está vacío, su insulina rápida, **a la misma hora** y juntas: o se guardan las dos o ninguna.
  - **La alerta de dosis alta** va debajo del número, como hoy, y pide la confirmación antes de guardar; aplica solo a esa insulina rápida. Las alertas de los alimentos no cambian.
  - **El aviso** al guardar no cambia: "Guardado · 128,3 g de HC · 8,5 unidades" (sin insulina, "Guardado · 128,3 g de HC").
  - La lenta no se anota desde la comida: va por "Insulina", como hoy. Así el bloque no tiene que elegir tipo.
- **Prioridad**: Uso diario. **Esfuerzo**: M (L si el guardado de las dos juntas necesita algo nuevo en la base). **Depende de**: nada. **Cambia**: spec §6.6 ("Con alimentos", "Hidratos desconocidos", "Al guardar") y §7 (lo decide el planner); es una decisión nueva.

**Para implementar.** El bloque reemplaza a `mealForm/AppliedDoseField.tsx` (o lo envuelve): borde `line-strong` de 1,5 px, `rounded-card`, fondo `surface`, relleno 12/16; encabezado 16 seminegrita con la marca de `LaneMark` de 28 px; el número con la fuente redondeada de la dosis y `tabular-nums`, como hoy; el texto "Sin insulina" es el `placeholder` del campo, en `line-strong` (ojo: contraste 4,1:1 sobre `surface`; como es texto que informa, mejor `ink-soft`, 7,2:1). El rótulo para VoiceOver: "Insulina rápida de esta comida (unidades)". El cálculo (`src/domain/dose/`) no cambia. El guardado tiene que crear los dos registros en una sola operación (hoy `create_meal` hace una transacción por registro); cómo, lo decide el planner, con implementer, tester y reviewer. El borrador de la comida conserva el número como hoy.

#### UX-116 — La comida y su insulina se ven como una sola cosa

- **Pantallas**: historial (`27-historial-hoy-ayer.png`), detalle (`28-comida-detalle.png`, `30-sin-conteo-detalle.png`), marcas del gráfico; boceto 1c.
- **Qué se observa**: si la insulina pasa a ser un registro aparte y se muestra aparte, cada comida se ve como dos renglones y dos marcas, y el día cuenta "solo insulina" de más.
- **Por qué importa**: lo que la persona anotó de una vez se tiene que ver de una vez (Laws of UX, [región común](https://lawsofux.com/law-of-common-region/) y proximidad); el historial contesta "¿cuánto me puse con esto?" sin buscar (Nielsen, heurística 6).
- **La propuesta**:
  - **Historial**: la comida y la insulina guardadas juntas son **un renglón**, como hoy: los alimentos, los HC (y "calculada 6,62" si difiere) y las unidades a la derecha. Una comida sin insulina dice **"Sin insulina"** chico y en gris a la derecha (hoy, en las sin conteo, "—", que se puede leer como cero: pasa a "Sin insulina" también ahí).
  - **El día**: "solo insulina" cuenta solo la insulina anotada por "Insulina", no la guardada con una comida.
  - **Detalle**: igual que hoy: "Te aplicaste **8,5** unidades", "Calculada: 8,55 unidades"; sin insulina, "Sin insulina anotada.".
  - **Gráfico**: **una marca** (los cubiertos) para la comida con su insulina; el globo dice "15:08 · Alfajor, Arroz, Banana · 8,5 unidades ›" y VoiceOver "Comida de las 15:08: Alfajor, Arroz, Banana. Insulina rápida, 8,5 unidades. Abrir.". Una insulina anotada por "Insulina" tiene su propia jeringa, aunque sea a la misma hora; si quedan cerca, se agrupan como hoy.
- **Prioridad**: Uso diario. **Esfuerzo**: M. **Depende de**: UX-115. **Cambia**: spec §6.7, §6.10 (las marcas) y #150 (el "—").

**Para implementar.** La app necesita saber qué insulina se guardó con qué comida (un vínculo); sin eso no puede juntarlas en la lista, el globo y el día. Cómo se guarda el vínculo lo decide el planner. La lista y el globo tienen que traer la insulina vinculada en la misma lectura, para no romper el tamaño de las páginas (#150).

#### UX-117 — Corregir, repetir y borrar llevan la insulina con la comida

- **Pantallas**: detalle de una comida, "Corregir", "Repetir" y "Borrar comida".
- **Qué se observa**: con dos registros, cada acción sobre la comida tiene que decidir qué hace con su insulina. Si no lo hace, quedan insulinas sueltas que la persona nunca anotó como sueltas.
- **Por qué importa**: lo que se anotó junto se corrige y se borra junto (Nielsen, heurística 4, consistencia; 5, prevención de errores).
- **La propuesta**:
  - **Corregir**: la hoja abre con los alimentos y el bloque "Insulina rápida" con lo que se guardó (no la calculada de nuevo). Guardar corrige las dos; borrar el número saca la insulina.
  - **Repetir**: carga los alimentos y el bloque con la calculada de ahora, como hoy; nunca copia la insulina de aquella vez.
  - **Borrar comida**: borra también su insulina, y lo dice: "¿Borrar la comida de hoy 15:08 y su insulina (8,5 unidades)? Deja de aparecer en el historial y no se puede deshacer.". Sin insulina, el texto de hoy.
- **Prioridad**: Seguridad. **Esfuerzo**: M. **Depende de**: UX-115 y UX-116. **Cambia**: spec §6.6 ("Corregir una comida", "Repetir una comida") y §6.7 ("Borrar").

#### UX-118 — Las comidas viejas con la insulina adentro se ven igual

- **Qué se observa**: todas las comidas guardadas hasta hoy tienen la insulina adentro, y la versión publicada va a seguir guardándolas así un rato, mientras conviven las dos versiones.
- **La propuesta**: para la persona **no hay diferencia**: una comida vieja con su insulina adentro se ve en el historial, el detalle, el día y el gráfico exactamente como una comida con su insulina guardada junto (UX-116). Corregirla la guarda ya de la forma nueva. Nada en pantalla menciona el cambio.
- **Prioridad**: Seguridad. **Esfuerzo**: S (M si el planner decide pasarlas a la forma nueva). **Depende de**: UX-116. **Cambia**: nada visible.

**Para implementar.** Si se mueven los datos viejos o la lectura acepta las dos formas, lo decide el planner. Mientras la versión publicada siga guardando la insulina adentro de la comida, la nueva tiene que mostrar esas comidas bien (y la vieja, las de la nueva, aunque no vea su insulina, sin romperse).

#### A probar en el iPhone

1. Con el teclado abierto en la cantidad del último alimento, que el bloque "Insulina rápida" y "Guardar" queden a un desplazamiento corto, sin que la hoja salte.
2. Que "Sin insulina" en el campo vacío se lea al sol (si se pierde, pasarlo al gris oscuro).
3. Con letra agrandada, que "Calculada con 128,3 g de HC · 1 unidad cada 15 g" y "Volver a 8,55" no se corten.

#### Fuentes (segunda vuelta)

- LoopDocs, [Carb Entry](https://loopkit.github.io/loopdocs/operation/features/carbs/): "Continue" lleva a la pantalla de la dosis; "Save Carbs & Deliver" o "Save without Bolusing".
- mySugr, [Add an entry](https://assets.mysugr.com/app_logbook/ios/3.8/manual/en/section_add_entry.html) y [la calculadora](https://assets.mysugr.com/lib_boluscalculator/common/2.0/manual/en/chapter_calculation.html): comida e insulina en una entrada; al guardar queda la dosis confirmada.
- Gluroo, [FAQ](https://gluroo.com/support/faqs/): "+ > Bolus" o un mensaje de texto, aparte de la comida.
- Omnipod 5, [guía para iPhone](https://omnipod.com/sites/default/files/Omnipod-5_iPhone-User-Guide_US_English.pdf): carbohidratos, confirmar, iniciar el bolo.
- Diabetes:M, [manual](https://www.manula.com/manuals/sirma-medical-systems/diabetes-m-user-guide/mobile/en/topic/main-menu): la calculadora guarda el resultado en el registro.
- xDrip4iOS, [Treatments](https://xdrip4ios.readthedocs.io/en/latest/configure/treatments/): cada tratamiento con "+".
- Uber Eats, [propinas](https://about.ubereats.com/gb/en/how-it-works/delivery-tipping): la propina se elige en el mismo pedido, antes de "Hacer pedido".
- Robinhood, [Auto-send](https://robinhood.com/eu/en/support/articles/auto-send): saltear la revisión para enviar más rápido.
- Baymard, [Review order](https://baymard.com/mcommerce-usability/benchmark/mobile-page-types/review-order): en un paso de revisión, parte de la gente cree que ya terminó.
- Todoist, [fechas en la entrada rápida](https://todoist.com/help/articles/205325931): reconoce y resalta lo que entiende.
- GOV.UK Design System, [Question pages](https://design-system.service.gov.uk/patterns/question-pages/): empezar con una cosa por página; agrupar cuando la persona repite la tarea seguido.
- Nielsen Norman Group, [The Power of Defaults](https://www.nngroup.com/articles/the-power-of-defaults/): un valor inicial bien elegido orienta; uno interesado quita credibilidad.
- Laws of UX, [Tesler](https://lawsofux.com/teslers-law/), [Hick](https://lawsofux.com/hicks-law/) y [región común](https://lawsofux.com/law-of-common-region/).

### Tercera vuelta: la nota de LibreLink (2026-12-04)

El usuario trajo cuatro capturas de FreeStyle LibreLink en su iPhone. En la pantalla principal hay un solo botón, "Add note", debajo del gráfico. Ese botón abre una nota: una lista con casillas (Food, Rapid-Acting Insulin, Long-Acting Insulin, Exercise y Comments), con la glucosa, la fecha y la hora arriba, y "Cancel" y "Done" abajo. Al tildar una casilla se abre su campo ahí mismo: "Meal ▾" y "___ grams of carbs" para la comida, y "___ units" para la insulina. Además, sumó decisiones nuevas: la app no es invasiva ni adivina, **el número de insulina arranca vacío**, nada pasa solo de una pantalla a otra, tiene que servir de los 10 a los 45 años o más, y nada de laberintos. Boceto: [bocetos/m18-nota.html](bocetos/m18-nota.html).

#### Qué pienso

**La nota es mejor que mi opción 1 para lo que el usuario decidió ahora, y cambio la recomendación.** Hay cuatro razones:

- **Dice la verdad sobre lo que se guarda.** Ahora la comida y la insulina son dos cosas distintas, y la nota las muestra así: renglones del mismo nivel que se tildan. En la opción 1, la insulina queda "colgada" de la comida, como antes, y la diferencia solo se ve en los datos.
- **Entra todo lo que pasa de verdad, sin ramas.** Por ejemplo, la cena con su rápida y además la lenta: en la opción 1 son dos cargas (Comida y después Insulina); con la nota es una sola. Lo mismo vale para la rápida sola, la lenta sola y la comida sin insulina: siempre es la misma pantalla y se tilda lo que se hizo.
- **No adivina.** Al abrir no hay nada tildado, y el número arranca vacío. La cuenta se muestra al lado ("La cuenta da 6,93 unidades"), pero no se escribe sola. Con el número vacío, mi opción 1 pierde su gran ventaja, que era la calculada ya escrita.
- **Se entra por un solo lugar, y no es un menú.** Era el pedido original del usuario (un "Agregar"). En la ronda anterior lo descarté porque un menú suma una decisión antes de empezar. Esto no es un menú: es la misma hoja de carga, con lo que se puede anotar a la vista, y se tilda en el mismo lugar donde después se escribe. Tildar casillas es un gesto que se entiende a cualquier edad. Lo mismo hacen una lista del súper, un formulario en papel o la lista de los remedios de Apple Salud ("tomado").

**Lo que cuesta**: un toque más en la comida contada ("Anotar" y después "Comida"), porque nada puede llegar tildado solo. Y la hoja se alarga cuando la comida tiene varios alimentos.

#### Qué se toma y qué no

| De LibreLink | ¿Se toma? | Por qué |
|---|---|---|
| Un solo botón en la pantalla principal | Sí: "Anotar", con un lápiz o un "+", del ancho de los dos de hoy | Se entra siempre por el mismo lugar; el gráfico no pierde lugar |
| Una lista de casillas que abren su campo ahí mismo | Sí: "Comida", "Insulina rápida" e "Insulina lenta", cada una con la marca que tiene en el gráfico (los cubiertos, la jeringa clara y la jeringa rellena) | Lo que se ve es lo que se guarda; el mismo dibujo en la hoja, el gráfico y el historial |
| Un solo "Done" | Sí: "Guardar", abajo y siempre activo, que marca los errores al tocarlo (como hoy) | Un botón gris apagado no dice qué falta; en LibreLink, además, se lee mal |
| La fecha y la hora arriba | Sí, solo la hora: "Hoy, 15:19", en gris debajo del título | Dice cuándo queda anotado, sin preguntarlo |
| La glucosa arriba de la nota | **No** | La glucosa nunca va al lado de la dosis (regla 7, UX-80): la hoja tapa el color, como hoy |
| "Meal ▾" (desayuno, almuerzo…) | No | Es una elección más que no cambia nada; la hora ya lo dice |
| "grams of carbs" escrito a mano | No: la comida abre el buscador de alimentos | Es lo que hace la app; contar es su razón de ser |
| Exercise y Comments sueltos | No | No están en el alcance; el texto vive en "Hidratos desconocidos" |
| "CANCEL" y "DONE" en mayúsculas, al pie y en dos mitades | No: la ✕ arriba y "Guardar" grande abajo, como hoy | Las mayúsculas se leen más lento; con la ✕ ya hay cómo cerrar |
| El campo con una rayita debajo | No: el campo grande con borde, como hoy | Un número de insulina tiene que verse grande y claro |

#### UX-119 — La nota: "Anotar" y se tilda lo que hiciste (reemplaza a la forma de la hoja de UX-115)

- **Pantallas**: Hoy y la hoja de carga (boceto `m18-nota.html`, pantallas 1 a 3; hoy, `10-hoy-comida-guardada.png`, `05-inicio-items.png` y `11-insulina-sola.png`).
- **Qué se observa**: con la insulina como registro aparte y el número vacío, la hoja de la comida con la insulina al pie (UX-115) ya no ahorra nada, y la lenta sigue yendo por otro lado.
- **Por qué importa**: cuando se ven todas las opciones, la persona elige mirando y no tiene que recordar (Nielsen, heurística 6). Es un solo modelo para todas las cargas (heurística 4, consistencia; [ley de Jakob](https://lawsofux.com/jakobs-law/): la gente ya conoce las casillas y la nota de LibreLink). Y la región común agrupa cada casilla con su campo (Laws of UX, [región común](https://lawsofux.com/law-of-common-region/)).
- **La propuesta**:
  - **Hoy**: un solo botón, **"Anotar"**, del ancho de la pantalla, en el lugar de "Comida" e "Insulina". Si hay una nota a medio cargar, lleva el punto, como hoy (#159).
  - **La hoja** "Anotar", con "Hoy, 15:19" debajo del título (la hora se actualiza mientras está abierta) y la ✕. Hay tres renglones de 56 de alto, con su marca a la izquierda y la casilla a la derecha: **Comida**, **Insulina rápida** e **Insulina lenta**. Al abrir no hay ninguno tildado y no aparece el teclado.
  - **Tildar "Comida"** abre debajo, ahí mismo, el buscador de hoy, con los recientes y el foco en el campo en el mismo toque, así el teclado aparece con el tilde. Con alimentos, quedan los renglones de hoy, "Agregar alimento" y al final del bloque "128,3 g de HC · la cuenta da **8,55** unidades", el número en la letra de la dosis. Sin alimentos, aparece el interruptor "Hidratos desconocidos" y, prendido, "Qué comiste (opcional)" (la descripción de hoy).
  - **Tildar "Insulina rápida"** abre el número **vacío** con el foco (el teclado aparece en el mismo toque, como en #154). Si la comida tiene cuenta, debajo dice "La cuenta da **8,55 unidades**", como referencia. La alerta de dosis alta mira este número y pide confirmar antes de guardar, como hoy.
  - **Tildar "Insulina lenta"** abre su número vacío y debajo "Última: ayer, 22:00 · 18 unidades" (#157).
  - **Destildar** cierra el renglón y lo que tenía no se guarda. Si se vuelve a tildar, lo cargado sigue ahí, porque queda en la nota a medio cargar. Con algo cargado, el renglón cerrado dice en gris lo que hay ("3 alimentos"), para que no se pierda de vista.
  - **"Guardar"**, siempre activo. Guarda lo tildado, cada cosa como su registro y todo con la misma hora; o se guarda todo o nada. Sin nada tildado: "Tildá lo que querés anotar.". Una insulina tildada y vacía: "Falta la cantidad de unidades.". El foco va al primer problema, como hoy.
  - **El aviso** junta lo guardado: "Guardado · 128,3 g de HC · Insulina rápida 8,5 unidades" (o "· Insulina lenta 18 unidades").
  - **Corregir** una comida abre la misma nota, con la comida y su rápida tildadas (UX-117).
- **Toques** (sin contar lo que se escribe):

| Tarea | Hoy | Opción 1 (UX-115, con el número vacío) | La nota |
|---|---|---|---|
| Comida contada de dos alimentos con su rápida | 5 | 6 | 7 |
| La misma, sin insulina | 6 (borrar la calculada) | 5 | 6 |
| Comida sin conteo con rápida | 5 | 5 | 5 |
| Solo rápida o solo lenta | 3 | 3 | 3 |
| Cena contada con su rápida y la lenta | 8 (dos cargas) | 9 (dos cargas) | **8, una sola nota** |

- **Prioridad**: Uso diario. **Esfuerzo**: L (la hoja se arma de nuevo y se guardan varios registros juntos). **Depende de**: UX-116 a UX-118, que siguen igual: así se ve todo después. **Cambia**: #153 (los dos botones de Hoy), #154 y #46/#71 (el número ya no arranca en la calculada), spec §6.6 y §6.11; deja sin efecto la forma de la hoja de UX-115. La lenta y la rápida guardadas en la misma nota son dos registros; si la lenta se agrupa con la comida en el historial, lo decide UX-116 (propongo que no: se agrupa solo la rápida tildada con la comida).

**Para implementar.** Los renglones: `label` de 56 px con un `checkbox` real de 26 px (borde `line-strong`; tildado, `accent` con ✓ `on-accent`) y la marca de `LaneMark` de 28 px. La parte abierta, con sangría de 40 px y región `aria-labelledby` del renglón. Tildar, abrir y enfocar el campo van en el mismo toque (`flushSync` y `focus()`, #44). Lo que se guarda: comida (si está tildada), rápida y lenta (si están tildadas), en una sola operación; cómo, lo decide el planner. El número vacío no tiene valor inicial; "La cuenta da…" usa el formato de dosis de `src/domain/dose/`. La "Última:" de la lenta, la misma lectura de UX-109.

#### Por qué no me quedo con la opción 1

La opción 1 se apoyaba en dos ideas: que la calculada ya estuviera escrita y que la comida fuera "la" carga. Las dos se cayeron con las decisiones nuevas. Con el número vacío, la opción 1 es una comida con un campo de insulina abajo, que tiene que explicar que es otra cosa, y la lenta sigue en otro botón. La nota cuesta un toque más en la comida contada, pero a cambio no hay caminos: un botón, una lista y lo que hiciste.

#### A probar en el iPhone

1. Que tildar "Comida" abra el teclado en el mismo toque (como hoy con el botón "Comida"). Si iOS no lo deja, igual se toca el buscador: un toque más.
2. Con tres alimentos y el teclado abierto, que "Insulina rápida" quede a un desplazamiento corto. Si se pierde, que al terminar la cantidad del último alimento la hoja se corra sola hasta ese renglón, sin tildarlo.
3. Que una persona de 10 años y una de más de 45 anoten "comida y rápida" la primera vez, sin explicación.

#### Fuentes (tercera vuelta)

- Capturas del usuario de FreeStyle LibreLink (iOS, 2026-12-04): pantalla principal, "Add Note" vacía, con "Food" y con "Rapid-Acting Insulin".
- Apple, [Medicamentos en Salud](https://support.apple.com/en-ca/105064): se registra tildando "Tomado" en la lista del horario.
- Laws of UX, [ley de Jakob](https://lawsofux.com/jakobs-law/) y [región común](https://lawsofux.com/law-of-common-region/).
- Nielsen Norman Group, [10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) (4, consistencia; 6, reconocer antes que recordar).

### Cuarta vuelta: opciones para anotar (2026-12-04)

Pedido del usuario: repensar desde cero cómo se anotan la comida y la insulina, con opciones bien distintas, cada una con su boceto, de dónde sale y una tabla que las compare. Lo fijo: la comida ya no guarda la insulina (es lo que comiste, contado o sin conteo, y la cuenta queda como referencia); la insulina, rápida o lenta, se anota siempre aparte; anotar las dos no puede obligar a entrar, guardar, salir y volver a entrar; la app no adivina ni pasa sola de una pantalla a otra, no pregunta ni ofrece cosas, y el número de insulina arranca vacío; un solo recorrido, que entienda cualquiera de 10 a 50 años o más. Las vueltas anteriores se leyeron solo para saber qué se descartó.

Capturas: `scripts/ux-screens/out/m18-v4/` (Hoy `44-glucosa.png`, la hoja de insulina `11-insulina-sola.png`, el buscador `03-inicio-buscador.png`, el aviso `10-hoy-comida-guardada.png` y el historial `27-historial-hoy-ayer.png`). La comida con alimentos y "Hidratos desconocidos" fallaron en esta corrida (el script no llegó a tocar el botón); la comida con alimentos se miró en `scripts/ux-screens/out/m18-sin-insulina/05-inicio-items.png`. Bocetos: [opción 1](bocetos/m18-v4-sumar.html), [opción 2](bocetos/m18-v4-planilla.html) y [opción 3](bocetos/m18-v4-en-curso.html).

#### En corto

- **Hay tres opciones bien distintas**: **1 · Sumar a la misma hoja** (quedan los dos botones de Hoy; al pie de la hoja, "+ Insulina rápida" y "+ Insulina lenta", que se agregan ahí mismo y se guardan juntas); **2 · La planilla** (un solo botón "Anotar"; la hoja tiene siempre a la vista el lugar de la comida y dos casilleros vacíos, rápida y lenta, y se llena lo que pasó); **3 · La comida en curso** (la comida queda abierta mientras comés, en Hoy, y se le suma la insulina en el momento en que te la ponés).
- **Recomiendo la 1.** Es la que menos le cobra a la tarea de todos los días: anotar una comida con su rápida cuesta un solo toque más que hoy, que es el mínimo posible ahora que el número arranca vacío. La persona ve siempre lo que tocó y agrega lo demás con un botón que dice qué agrega; no hay casillas, preguntas ni menús, y sirve para todo, incluso la cena con la rápida y la lenta en una sola carga.
- **Corregir y borrar quedan simples**: cada cosa se corrige y se borra por su lado, y la insulina gana "Corregir", que hoy no tiene (UX-123).

#### Antes de proponer: qué cambió y qué miré de nuevo

- **El número vacío cambia las cuentas.** Hasta ahora, la comida con la dosis de la cuenta ya escrita costaba 5 toques. Con el número vacío, cualquier forma de anotar la comida y su rápida necesita al menos uno más: el toque que pone el cursor en el número. **6 toques es el piso**, y una opción que lo logra no se puede mejorar en toques; se gana en claridad.
- **Mirando de nuevo la nota con casillas (UX-119)**, hay dos cosas que hoy no firmaría. Primero, tildar una casilla abría el buscador y el teclado: una casilla que hace algo es una casilla usada como botón, y Nielsen Norman Group lo desaconseja ("solo para cambiar opciones, no como botones de acción"). Segundo, le cobraba un toque más (7) a la comida contada, que es lo que más se hace. La idea de la lista de LibreLink era buena; el control elegido, no tanto.
- **Mirando de nuevo la hoja con la insulina al pie (UX-115)**: con el número vacío, un recuadro de insulina siempre presente obliga a leer "vacío" como "no me puse", y no resolvía la lenta. Sirve de antecedente para la opción 1, que lo cambia por un botón que la persona toca solo si se puso insulina.
- **Una sola forma de hacer las cosas.** Las tres opciones de abajo usan una sola hoja para todo; ninguna tiene dos caminos distintos para lo mismo.

#### De dónde salen las ideas

| Patrón | Dónde | Qué se toma | Opción |
|---|---|---|---|
| "Agregar parada" | Uber: en "¿Adónde vamos?", el "+" agrega una parada en el mismo lugar y la ✕ la saca ([ayuda de Uber](https://help.uber.com/en/h/26f09874-91e9-4fe1-9537-ec680a47ecbe)) | Lo que es opcional no está hasta que lo pedís, y se pide con un botón que dice qué agrega | 1 |
| "Agregar otro" en la misma página | Formularios del gobierno británico (Ministerio de Justicia): un botón secundario con el nombre de lo que agrega ("Agregar otro participante") y un "Quitar" fijo en cada uno; para cargas cortas y pocas veces ([componente "Add another"](https://design-patterns.service.justice.gov.uk/components/add-another)) | El texto del botón dice exactamente qué aparece; "Quitar" siempre en el mismo lugar | 1 |
| Mostrar primero lo importante y lo demás a pedido | Nielsen Norman Group, [Progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/): "lo que aparece en la primera pantalla le dice a la persona que es importante"; el paso a lo secundario tiene que ser obvio y estar rotulado | La comida es lo principal; la insulina, un botón rotulado al pie, nunca escondido en un menú | 1 |
| La libreta de control en papel | La planilla con columnas (hora, comida, rápida, lenta) que muchas personas con diabetes llenaron alguna vez; Apple Salud cuando se cargan datos a mano | Todos los casilleros a la vista; se llena lo que pasó | 2 |
| Lo que está en curso queda a la vista | El reproductor chico de Música y Spotify, el viaje en curso de Uber (se pueden cambiar paradas durante el viaje) y las [Actividades en vivo](https://developer.apple.com/design/human-interface-guidelines/live-activities) del iPhone, pensadas para algo con principio y fin | La comida como algo que dura, a la que se le suma lo que pasa | 3 |
| Casillas que no hacen cosas | Nielsen Norman Group, [casillas y redondeles](https://www.nngroup.com/articles/checkboxes-vs-radio-buttons/) | Por qué no se sigue con las casillas de UX-119 | — |

Ninguna app de diabetes que revisamos en las vueltas anteriores (mySugr, Gluroo, Loop, Omnipod, LibreLink, xDrip) resuelve esto sin sumar un paso, un menú o una casilla; por eso las ideas vienen de afuera.

#### Las tres opciones

| | 1 · Sumar a la misma hoja (recomendada) | 2 · La planilla | 3 · La comida en curso |
|---|---|---|---|
| **Qué es** | Hoy sigue con "Comida" e "Insulina". La hoja arranca con lo que tocaste; al pie, "+ Insulina rápida" y "+ Insulina lenta" (y desde Insulina, "+ Comida"). Cada botón agrega su parte ahí mismo, con el número vacío y el teclado | Un solo botón, "Anotar". La hoja tiene siempre el lugar de la comida y dos casilleros, "Rápida" y "Lenta", vacíos. Lo que se llena se guarda | La comida se abre y queda abierta mientras comés, a la vista en Hoy. Se le suma la rápida cuando te la ponés, y los alimentos cuando servís; se guarda al terminar |
| **De dónde sale** | "Agregar parada" de Uber y "Agregar otro" de los formularios británicos | La libreta de control en papel | El reproductor chico de Música y el viaje en curso de Uber |
| **Qué gana** | El mínimo de toques en todo; la persona ve lo que tocó y agrega a propósito; vacío nunca quiere decir nada, porque lo que no sumaste no está | Lo más fácil de entender a primera vista: todo está ahí, nada se agrega ni se tilda; el gráfico gana el lugar de un botón | Es como pasa en la vida (la rápida antes, la comida después) y cada insulina queda con su hora real, en una sola carga |
| **Qué arriesga** | Que alguien no vea los botones del pie (por eso van justo encima de "Guardar", con su marca); la hoja de Insulina cambia un poco su forma | Un toque más en la comida contada, porque nada se abre solo; dos casilleros de insulina uno al lado del otro se pueden confundir con apuro; la lenta siempre a la vista al lado de la comida | **La insulina no queda anotada hasta que guardás la comida**: si te olvidás de guardar, no está en el historial (y quien lo mire, por ejemplo una familia, no la ve). Suma una idea nueva, "algo abierto", que hay que entender |
| **Boceto** | [m18-v4-sumar.html](bocetos/m18-v4-sumar.html) | [m18-v4-planilla.html](bocetos/m18-v4-planilla.html) | [m18-v4-en-curso.html](bocetos/m18-v4-en-curso.html) |

**Comparación** (toques sin contar lo que se escribe; elegir un alimento de la lista cuenta como un toque; comida contada de dos alimentos):

| | Sin cambiar nada (dos cargas) | La nota de LibreLink (UX-119) | **1 · Sumar** | 2 · Planilla | 3 · En curso |
|---|---|---|---|---|---|
| Comida contada con su rápida | 8 (dos veces "Guardar") | 7 | **6** | 7 | **6** |
| Comida contada sin insulina | 5 | 6 | **5** | 6 | **5** |
| Comida sin conteo con rápida | 6 | 5 | **4** | **4** | **4** |
| Solo rápida o solo lenta | 3 | 3 | **3** | **3** | **3** |
| Cena contada con rápida y lenta | 11 (tres cargas) | 8 | **7** | 8 | **7** |
| Rápida a las 13:10 y la comida a las 13:35 | 8 | 9 | 8 | 9 | 8, pero queda sin anotar media hora |
| Botones en Hoy | 2 | 1 | 2 | 1 | 2, más la comida abierta |
| ¿Algo se agrega o se elige solo? | No | No | No | No | No |
| ¿Se entiende sin explicación? | Sí | Las casillas que abren cosas sorprenden | Sí: "+ Insulina rápida" dice lo que hace | Sí, es lo más evidente | Hay que entender que queda abierta |
| Riesgo con la dosis | Ninguno nuevo | Bajo | Bajo | Medio: casilleros vecinos | **Alto**: una insulina puesta y no anotada |
| Esfuerzo | — | Grande | Mediano | Mediano | Grande |

#### Recomendación: la 1, sumar a la misma hoja

- **Le cobra lo mínimo a lo que más se hace.** La comida con su rápida cuesta 6 toques, el piso con el número vacío, y la comida sin insulina sigue costando lo mismo que hoy. La planilla y la nota cobran uno más en cada comida, varias veces por día.
- **Nada se adivina y nada sobra.** La hoja arranca con lo que tocaste; la insulina aparece solo si la pedís, con un botón que dice qué agrega. Lo que no sumaste no existe, así que no hay que interpretar un casillero vacío.
- **Un solo modelo para todo.** Comida, rápida y lenta son partes de la misma hoja, en el mismo orden siempre, con un "Guardar". La cena con las dos insulinas es una sola carga.
- **Se parece a lo que la gente ya hace**: agregar una parada en Uber, un invitado en el calendario o un destinatario en el correo. Funciona igual a los 10 que a los 60.
- **Por qué no la 2**: es la más clara a primera vista y la elegiría si la prioridad fuera la primera vez. Pero se paga en cada comida, y dos casilleros de insulina uno al lado del otro, con apuro y una mano, son un lugar donde puede caer un número en el casillero equivocado.
- **Por qué no la 3**: es la más fiel a la vida real, pero deja una insulina aplicada sin anotar mientras la comida está abierta. En una app que se usa para saber cuánto te pusiste, eso no se negocia. Además, no ahorra toques en el caso que la motivaría.

#### UX-120 — Sumar a la misma hoja (recomendada)

- **Pantallas**: Hoy (`44-glucosa.png`), la hoja de comida (`m18-sin-insulina/05-inicio-items.png`) y la de insulina (`11-insulina-sola.png`); boceto [m18-v4-sumar.html](bocetos/m18-v4-sumar.html), pantallas 1 a 5.
- **Qué se observa**: con la insulina como registro aparte y el número vacío, hoy hay que guardar la comida, volver a Hoy y abrir "Insulina" (8 toques para la comida con su rápida, 11 para la cena con las dos).
- **Por qué importa**: lo opcional, a pedido y rotulado (Nielsen Norman Group, [progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/)); el texto del botón dice qué agrega (componente [Add another](https://design-patterns.service.justice.gov.uk/components/add-another)); la persona ya conoce el gesto ([ley de Jakob](https://lawsofux.com/jakobs-law/)); lo que va junto, cerca ([proximidad](https://lawsofux.com/law-of-proximity/)).
- **La propuesta**:
  - **Hoy no cambia**: "Comida" e "Insulina" (#153). Los dos abren **la misma hoja** y la misma carga a medio hacer: "Comida" con el buscador y el teclado, como hoy; "Insulina", con las opciones de abajo.
  - **La hoja tiene hasta tres partes, siempre en este orden**: la comida, la insulina rápida y la insulina lenta. Cada una, una sola vez.
  - **Al pie, encima de "Guardar"**, un botón por cada parte que falta, con borde punteado y su marca del gráfico: **"+ Insulina rápida"** y **"+ Insulina lenta"** (y **"+ Comida"** si la comida no está). Tocar uno lo convierte en su parte **en el mismo lugar**, con el número **vacío** y el teclado en el mismo toque; lo de arriba no se mueve.
  - **La parte de la insulina**: su marca, "Insulina rápida" (o "Insulina lenta") y, a la derecha, **"✕ Quitar"**, siempre en el mismo lugar; debajo, el número con "unidades". Debajo de la rápida, si la comida tiene cuenta: "La cuenta da **6,93** unidades" (solo referencia, no se escribe sola). Debajo de la lenta: "Última: ayer, 22:00 · **18** unidades" (#157).
  - **Desde "Insulina"**, la hoja abre vacía, sin teclado y sin nada elegido (como #154): dos opciones grandes, "Insulina rápida" e "Insulina lenta", y debajo, más chico, "+ Comida". Elegir una agrega su parte con el teclado: los mismos tres toques de hoy. "+ Comida" abre el buscador; al elegir el alimento, la comida queda arriba.
  - **El título** es "Comida" si la hoja tiene comida, e "Insulina" si no.
  - **"Guardar"**, siempre activo, guarda todo lo que hay en la hoja, **cada cosa como su propio registro y a la misma hora**; o se guarda todo o nada. Una insulina sin número: "Escribí cuántas unidades, o quitá la insulina." (al salir del campo o al tocar "Guardar", como hoy). La alerta de dosis alta mira solo la rápida y pide confirmar antes de guardar, como hoy.
  - **El aviso** nombra todo, en el mismo orden: "Guardado · 104,0 g de HC · Insulina rápida **7** unidades" (con la lenta, "· Insulina lenta **18** unidades"; sin conteo, "Comida sin conteo · …").
  - **Cerrar no borra**: la carga a medio hacer se retoma con cualquiera de los dos botones, y el punto en el botón avisa que hay algo sin guardar (#159).
- **Prioridad**: Uso diario. **Esfuerzo**: M (L si guardar varias cosas juntas necesita algo nuevo en la base). **Depende de**: nada. **Cambia**: #154 (los dos redondeles de la hoja de insulina pasan a ser las opciones que agregan), #46 y #71 (la comida ya no tiene "Me apliqué", ya decidido por el usuario), spec §6.6 ("Desde Hoy", "Con alimentos", "Hidratos desconocidos", "Solo insulina" y "Al guardar") y §6.11. Deja sin efecto UX-115 y UX-119.

**Para implementar.**
- Una sola hoja (`MealSheet.tsx`) con un borrador que tiene `meal?`, `rapid?` y `slow?` (en `mealDraftStorage.ts`, que hoy guarda la comida en curso); `InsulinForm.tsx` deja de ser una hoja aparte y su campo pasa a ser la parte de insulina. El orden de las partes es fijo; el orden en que se agregan no importa.
- Los botones del pie: clase del botón secundario de `components/styles.ts` con `border-dashed` y `border-line-strong`, texto 16 seminegrita `text-accent`, alto mínimo 44 px, marca de `LaneMark` de 28 px; en fila de a dos (`grid-cols-2 gap-3`) cuando son dos, de ancho completo cuando es uno. Las dos opciones grandes de la hoja vacía de insulina: 64 px de alto, `rounded-card`, `bg-surface`, borde `line-strong` de 1,5 px, texto 18 seminegrita, "+" a la derecha en `accent`.
- Agregar, montar la parte y enfocar el número en el mismo toque (`flushSync` y `focus()`, #44), para que iOS abra el teclado. Al quitar, el foco va al botón "+ …" que vuelve a aparecer.
- La parte de insulina: tarjeta `bg-surface`, `rounded-card`, borde `line-strong` de 1,5 px, relleno 12/16; encabezado 17 seminegrita; "✕ Quitar" como botón de texto `text-ink-soft` de 44 px; el número con la letra redondeada de la dosis y `tabular-nums`, sin valor inicial, `inputmode="decimal"`, rótulo para VoiceOver "Insulina rápida (unidades)". "La cuenta da…" con el formato de dosis de `src/domain/dose/` (regla 2); el texto en 15 `ink-soft` y el número en seminegrita `ink`.
- Guardar: varios registros (`meals`: la comida sin dosis aplicada; cada insulina como solo insulina con su tipo) en una sola operación y con el mismo `eaten_at`; hoy `create_meal` hace un registro por llamada. Cómo (una función nueva que recibe la lista), lo decide el planner, con implementer, tester y reviewer (toca el guardado y la base). Tiene que ser compatible con la versión publicada.
- La validación del número de cada insulina, la misma de la hoja de solo insulina de hoy; los errores al lado de su parte; al tocar "Guardar" el foco va al primero.

#### UX-121 — La planilla (alternativa)

- **Pantallas**: Hoy y la hoja; boceto [m18-v4-planilla.html](bocetos/m18-v4-planilla.html), pantallas 1 a 4.
- **La propuesta**: Hoy con un solo botón ancho, **"Anotar"** (con un lápiz). La hoja "Anotar", con "Hoy, 15:19" debajo, tiene siempre: **"Qué comiste"** con el campo "Buscar alimento" (que abre el buscador a pantalla completa, como hoy) y el link "No sé cuántos hidratos tiene"; y debajo, separados por una línea, **dos casilleros lado a lado, "Rápida" y "Lenta"**, vacíos, cada uno con su marca encima. Al abrir no hay nada elegido ni teclado. Lo que se llena se guarda; lo vacío no. Debajo de la rápida, "La cuenta da…"; debajo de la lenta, "Última…". Un "Guardar". Sin nada lleno: "Escribí qué comiste o cuánta insulina te pusiste.".
- **Por qué podría elegirse**: es la que se entiende sola, sin un solo botón para agregar; para alguien que la abre por primera vez, todo está a la vista.
- **Por qué no la recomiendo**: un toque más en cada comida, y dos casilleros de insulina vecinos con apuro.
- **Prioridad**: Uso diario. **Esfuerzo**: M. **Cambia**: #153 (un solo botón), #154, spec §6.6 y §6.11.

**Para implementar.** Los dos casilleros en `grid-cols-2 gap-3`, cada uno de 56 px de alto como mínimo, con el rótulo visible arriba (16 seminegrita con la marca de 28 px); rótulos para VoiceOver "Insulina rápida (unidades)" e "Insulina lenta (unidades)". El guardado, igual que UX-120.

#### UX-122 — La comida en curso (alternativa, no recomendada)

- **Pantallas**: Hoy y la hoja; boceto [m18-v4-en-curso.html](bocetos/m18-v4-en-curso.html), pantallas 1 a 3.
- **La propuesta**: la hoja de UX-120, con dos diferencias. Cada insulina sumada guarda **la hora en que la sumaste** (se ve al lado de su nombre, "13:10"), y la comida se guarda con la hora de "Guardar". Mientras hay una carga sin guardar, Hoy muestra encima de los botones una tarjeta **"Comida sin guardar · Desde 13:10 · Insulina rápida 4 unidades"** con "Abrir ›", como el reproductor chico de Música.
- **Por qué no la recomiendo**: la insulina aplicada no queda anotada hasta guardar la comida. Si alguien la cierra y se olvida, o el teléfono borra la carga a medio hacer, la dosis no está en el historial. Y la tarjeta es una idea más para entender.
- **Lo que vale tomar igual**: si con la opción 1 el uso real muestra que la gente deja la hoja abierta durante la comida, la tarjeta de Hoy puede sumarse después, sin la hora propia de cada insulina.
- **Prioridad**: Uso diario. **Esfuerzo**: L. **Cambia**: lo de UX-120, más la regla de que todo se guarda con la hora de "Guardar" (§6.6).

#### UX-123 — Corregir y borrar, cada cosa por su lado

- **Pantallas**: el detalle de una comida y de una insulina (`docs/ux/revision-4.md`, M17, `28-comida-detalle.png` y `30-sin-conteo-detalle.png`) y el historial (`m18-v4/27-historial-hoy-ayer.png`).
- **Qué se observa**: si comida e insulina son registros aparte, cada acción tiene que ser clara sobre qué toca. Y hoy una insulina mal tipeada no se puede corregir: solo borrar y volver a cargar (#150).
- **Por qué importa**: lo que se ve es lo que se cambia (Nielsen, [heurísticas](https://www.nngroup.com/articles/ten-usability-heuristics/) 3, control y libertad, y 5, prevención de errores); sin vínculos escondidos que la persona tenga que adivinar.
- **La propuesta**:
  - **Historial**: lo que se guardó junto queda en renglones seguidos, a la misma hora, en el orden comida, rápida, lenta. Una comida sin insulina no dice "—" ni "Sin insulina anotada": dice solo sus HC (y, si contaste, "la cuenta daba 6,93" en gris).
  - **Detalle de la comida**: el resumen oscuro muestra los HC grandes y "La cuenta daba **6,93** unidades"; si en la misma carga se guardó insulina, debajo del resumen una fila **"Anotada con esta comida: Insulina rápida · 7 unidades ›"**, que abre su detalle. Es un dato, no una acción.
  - **Corregir una comida** abre la hoja solo con la comida; **corregir una insulina** (nuevo: "Corregir" en su detalle, encima de "Borrar insulina") abre la hoja solo con esa insulina, con su número. **Borrar** borra solo lo que estás mirando, con el texto de hoy.
  - **Repetir una comida** carga solo los alimentos; nunca copia la insulina de aquella vez.
- **Prioridad**: Seguridad. **Esfuerzo**: M. **Depende de**: UX-120 (o UX-121). **Cambia**: #150 (el "—" y "Corregir" solo para comidas contadas), spec §6.7. Reemplaza a UX-116 a UX-118.

**Para implementar.** "Anotada con esta comida" necesita saber qué se guardó en la misma carga: con el mismo `eaten_at` exacto alcanza si la función de guardado lo pone igual para todos; si no, un identificador de carga. Lo decide el planner. El orden estable dentro de la misma hora (comida, rápida, lenta) también: hoy el historial desempata por `created_at`, que en una sola operación es igual para todos. Las comidas viejas con la insulina adentro se siguen mostrando con su "Te aplicaste" (lo que dice UX-118 sigue valiendo para ellas).

#### UX-124 — Detalles de la pasada

- **Hoja de insulina** (`11-insulina-sola.png`): el campo de las unidades es un recuadro alto y vacío sin rótulo arriba, con "unidades" abajo a la derecha, flotando; no se sabe qué va ahí hasta elegir. Debajo de "Guardar" queda casi un tercio de la hoja vacío. Con UX-120 esta pantalla se reemplaza por las dos opciones grandes; si no se hace, poner el rótulo "Unidades" arriba y bajar el alto del campo al de los demás.
- **Hoy** (`44-glucosa.png`): los rótulos 170 y 80 de la franja van en otro tamaño y color que los del eje, y el 170 queda muy pegado al 200; el grupo "4" arriba a la derecha queda sobre la línea de "ahora" y el corchete se sale del área del gráfico. Son de M11, pero se ven en cada uso.
- **Comida con alimentos** (`05-inicio-items.png`): el selector "Unidades | Gramos" aparece entre dos alimentos y corre la lista para abajo mientras se escribe; el nombre "Alfajor de chocolate" se parte en dos renglones por el ancho del campo. Con las partes de insulina al pie, cada renglón que se gana arriba acerca los botones "+".
- **Buscador** (`03-inicio-buscador.png`): bien. Se lee de un vistazo, "Cancelar" está donde lo espera un usuario de iPhone y la línea gris dice de dónde viene cada alimento sin jerga.
- **Prioridad**: Pulido. **Esfuerzo**: S.

#### Flujos (con UX-120 y UX-123)

| Tarea | Hoy | Con las propuestas |
|---|---|---|
| Comida con dos alimentos (gramos y unidades) y su rápida | 5 toques, la dosis de la cuenta ya escrita; con el número vacío, 8 en dos cargas | 6, una sola carga |
| Alimento nuevo con la foto de la etiqueta | Sin cambios | Sin cambios |
| Qué comiste ayer a la noche y cuánto te pusiste | Historial, "Ayer" abierto, la comida (2 toques) | Igual: la insulina está en el renglón de al lado y en el detalle ("Anotada con esta comida") |
| Corregir una cantidad mal tipeada | Comida: "Corregir" (#150). Insulina: no se puede, hay que borrar y volver a cargar | Las dos con "Corregir" (3 toques desde el historial) |
| Cambiar el ratio | Sin cambios | Sin cambios |

#### A probar en el iPhone

1. Que tocar "+ Insulina rápida" abra el teclado en el mismo toque. Si iOS no lo deja, se toca el número: un toque más, y la opción 1 iguala a la 2 en toques (seguiría recomendándola por los casilleros vecinos).
2. Con dos o tres alimentos y el teclado abierto, que los botones "+" queden a un desplazamiento corto. Si se pierden debajo del teclado, que la hoja muestre siempre el pie con "+ Insulina rápida" y "Guardar" fijo abajo.
3. Con letra agrandada, que "+ Insulina rápida" y "+ Insulina lenta" entren lado a lado; si no, uno debajo del otro.
4. Darle la hoja a alguien de 10 años y a alguien de más de 50 con la consigna "anotá que comiste esto y te pusiste 4 de rápida", sin explicación.

#### Fuentes (cuarta vuelta)

- Uber, [Request a ride with multiple stops](https://help.uber.com/en/h/26f09874-91e9-4fe1-9537-ec680a47ecbe): "+" para agregar una parada; la ✕ al lado la saca.
- Ministry of Justice Design System, [Add another](https://design-patterns.service.justice.gov.uk/components/add-another): botón secundario con el nombre de lo que agrega, "Quitar" en cada uno, para cargas cortas.
- Nielsen Norman Group, [Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/): mostrar primero lo importante; el paso a lo secundario, obvio y rotulado.
- Nielsen Norman Group, [Checkboxes vs. Radio Buttons](https://www.nngroup.com/articles/checkboxes-vs-radio-buttons/): las casillas cambian opciones, no son botones de acción.
- Nielsen Norman Group, [10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) (3, control y libertad; 5, prevención de errores).
- Apple, Human Interface Guidelines, [Live Activities](https://developer.apple.com/design/human-interface-guidelines/live-activities): para algo en curso, con principio y fin.
- Laws of UX, [ley de Jakob](https://lawsofux.com/jakobs-law/) y [proximidad](https://lawsofux.com/law-of-proximity/).

### Quinta vuelta: por experiencia (2026-12-04)

Pedido del usuario: volver a evaluar la nota con casillas (UX-119) y "Sumar", "Planilla" y "En curso" (UX-120 a UX-122) con **un solo criterio: la experiencia de la persona**. Que sea intuitivo, fácil y que no frustre. **La cantidad de toques no sirve para elegir ni para descartar.** Lo fijo no cambia: la comida no guarda la insulina; la insulina (rápida o lenta) se anota aparte, con el número vacío; la app no adivina ni pasa sola de una pantalla a otra; no hay preguntas ni mensajes que ofrecen cosas; no hay laberintos, y la tiene que entender cualquiera, de 10 a 50 años o más.

No hay capturas nuevas: desde la cuarta vuelta no cambió ninguna pantalla (solo hubo commits de documentación), así que valen las de `scripts/ux-screens/out/m18-v4/` y `m18-sin-insulina/05-inicio-items.png`. Boceto nuevo: [bocetos/m18-v5-planilla.html](bocetos/m18-v5-planilla.html), con cinco pantallas y la tabla comparativa.

#### En corto

- **Cambio la recomendación: la planilla, corregida (UX-125).** En la cuarta vuelta elegí "Sumar" casi solo por los toques. Si los toques no cuentan, la planilla gana con claridad: todo está a la vista desde que se abre, nada aparece ni se mueve, y se llena como un formulario en papel, que cualquiera conoce.
- **Le corrijo su punto débil**: la rápida y la lenta dejan de ir lado a lado y pasan a ser **dos renglones, uno debajo del otro**, cada uno con su nombre escrito al lado del número. Además, **"Guardar" dice qué va a guardar** ("Guardar comida e insulina rápida"), como ya hace la hoja de insulina desde UX-107. Si alguien escribe en el renglón equivocado, lo lee en el botón antes de tocarlo.
- **Las casillas, aunque no abran nada de golpe, terminan siendo la planilla con un control de más.** No las recomiendo (abajo explico por qué).

#### Qué es "buena experiencia" acá

Para comparar sin contar toques, se miraron cuatro cosas en cada opción, pensando en alguien con hambre, apurado y con una mano:

1. **¿Se entiende la primera vez, sin explicación?** Lo que se ve al abrir tiene que contar qué se puede hacer (Nielsen, heurística 6: reconocer antes que recordar).
2. **¿Algo sorprende?** Que aparezca el teclado, que se abra algo o que cambie el título sin que la persona lo espere (heurística 4, consistencia).
3. **¿Algo puede frustrar?** No encontrar dónde va algo, escribir algo que después no se guarda o tener que deshacer algo.
4. **¿Puede quedar mal anotada una dosis?** Un número en el lugar equivocado o una insulina que no queda anotada (heurística 5, prevención de errores).

#### Las opciones, una por una

**La nota con casillas, como se propuso (UX-119).** La lista "Comida, Insulina rápida, Insulina lenta" con casillas se entiende enseguida: es lo mejor que tenía. Pero tildar "Comida" abría el buscador y el teclado de golpe, y una casilla no promete eso: promete marcar algo. Además, tenía un problema que antes no marqué y que es el que más frustra: **la casilla y lo escrito pueden decir cosas distintas.** Si alguien escribe 7 en la rápida y después la destilda, el 7 queda guardado en la nota, pero no se anota. O tilda, no escribe y no entiende el error. Son dos controles para decir una sola cosa ("me puse insulina").

**Las casillas, sin abrir nada de golpe (la variante que pidió el usuario).** Tildar solo despliega el lugar, sin teclado ni buscador, y después se toca el campo. Ya no sorprende, y es una mejora real. Pero queda el doble control: con el renglón desplegado, el tilde no le dice a la persona nada que el número escrito no diga. La guía de formularios del gobierno británico, que usa justamente casillas que despliegan una pregunta, pone dos límites: desplegar solo **una pregunta simple** ("si la pregunta es complicada o tiene más de una parte, mostrala en la página siguiente") y avisa que **a sus usuarios de prueba los confundió** desplegar preguntas complicadas. La comida (buscador, alimentos, cantidades) es justamente una pregunta complicada. Si se saca la casilla de la comida y se la deja siempre a la vista, quedan dos casillas para dos números, y sin las casillas es la planilla. **Las casillas mejoradas llevan a la planilla**: por eso no van como opción aparte.

**Sumar a la misma hoja (UX-120).** Para quien ya usó "Agregar parada" se entiende bien. Pero se apoya en algo que no siempre pasa: **ver los botones "+ Insulina rápida" al pie**, debajo de los alimentos y muchas veces debajo del teclado. Lo que no está a la vista no existe para quien está apurado (Nielsen Norman Group, *progressive disclosure*: lo que se muestra primero es lo que la persona cree importante). La frustración típica es "¿y la insulina dónde va?". Además, tiene dos puertas a la misma habitación: tocar "Insulina" abre una hoja que ofrece "+ Comida", y el título cambia de "Insulina" a "Comida" según lo que se agregó. Funciona, pero hay más cosas para entender que en la planilla.

**La planilla (UX-121).** Es la que se entiende sola: al abrir está todo, vacío, y se llena lo que pasó. No aparece nada, no se mueve nada y lo vacío no se guarda. Es un formulario en papel, algo que se aprende de chico. Tenía un punto flojo real: **la rápida y la lenta lado a lado**, dos casilleros iguales de media pantalla, con el nombre arriba y chico. Con apuro, es fácil tocar el de al lado. También puede pasar que alguien piense que tiene que llenar todo.

**La comida en curso (UX-122).** Sigue descartada. Si la persona se olvida de guardar, una insulina aplicada no queda anotada, y eso frustra más que cualquier otra cosa en esta app.

**Comparación** (de la tabla del boceto):

| | Nota con casillas | Casillas sin abrir de golpe | Sumar | Planilla | **Planilla en renglones** | En curso |
|---|---|---|---|---|---|---|
| ¿Se entiende la primera vez? | A medias: la casilla abre un buscador | Sí | Sí, si se ven los botones del pie | Sí | **Sí: es un formulario en papel** | Hay que entender "abierta" |
| ¿Algo sorprende? | Teclado y buscador de golpe | No | Partes que aparecen; el título cambia | No | **No** | Una tarjeta nueva en Hoy |
| ¿Puede frustrar? | Destildar esconde lo escrito y no lo guarda | El tilde no suma nada al número | "¿Dónde pongo la insulina?" | Rápida y lenta lado a lado | Con varios alimentos hay que bajar hasta la insulina (está siempre en el mismo lugar) | La insulina no queda anotada si te olvidás |
| Riesgo con la dosis | Bajo | Bajo | Bajo | Medio | **Bajo** | Alto |

#### UX-125 — La planilla en renglones (recomendada; reemplaza a UX-120 y a UX-121)

- **Pantallas**: Hoy (`m18-v4/44-glucosa.png`), la hoja de comida (`m18-sin-insulina/05-inicio-items.png`) y la de insulina (`m18-v4/11-insulina-sola.png`); boceto [m18-v5-planilla.html](bocetos/m18-v5-planilla.html), pantallas 1 a 5.
- **Qué se observa**: las opciones de la cuarta vuelta piden encontrar algo (Sumar) o elegir bien entre dos casilleros vecinos (Planilla). Ninguna de las dos es lo más claro que se puede hacer.
- **Por qué importa**: lo que se ve al abrir tiene que contar todo lo que se puede hacer (Nielsen, heurística 6). Lo que va junto se ve junto, y lo distinto se separa: la comida en un grupo y la insulina en otro (Laws of UX, [región común](https://lawsofux.com/law-of-common-region/)). Un formulario en papel es el modelo que todos traen ([ley de Jakob](https://lawsofux.com/jakobs-law/)). El botón que nombra lo que guarda previene el número en el lugar equivocado (heurística 5), y ya es así en la hoja de insulina (UX-107).
- **La propuesta**:
  - **Hoy**: un solo botón ancho, **"Anotar"**, con un lápiz, en el lugar de "Comida" e "Insulina". Si quedó algo a medio anotar, lleva el punto (#159).
  - **La hoja "Anotar"**, con "Hoy, 15:19" debajo del título y la ✕. Siempre tiene las mismas dos partes, en el mismo orden y a la vista. Al abrir no hay nada elegido ni aparece el teclado.
    - **"Qué comiste"** (con los cubiertos): el campo "Buscar alimento", que al tocarlo abre el buscador como hoy, y debajo el link "No sé cuántos hidratos tiene" (que lleva a "Hidratos desconocidos", con "Qué comiste (opcional)", como hoy). Con alimentos, los renglones de hoy y "+ Agregar alimento".
    - **"Insulina que te pusiste"**: una tarjeta con **dos renglones, uno debajo del otro**: "Rápida" y "Lenta". Cada uno tiene su marca del gráfico a la izquierda, el nombre en letra normal de lectura y, a la derecha, el número **vacío** con "unidades". Debajo de la rápida, solo si la comida tiene cuenta: "104,0 g de HC · la cuenta da **6,93** unidades", como referencia, nunca escrito en el campo. Debajo de la lenta, siempre: "Última: ayer, 22:00 · **18** unidades" (#157). El título del grupo, "que te pusiste", dice sin otra explicación que se llena solo si pasó.
  - **"Guardar"**, abajo y siempre activo, **dice qué va a guardar**: "Guardar" (si no hay nada), "Guardar comida", "Guardar insulina rápida", "Guardar insulina lenta", "Guardar comida e insulina rápida", "Guardar comida, rápida y lenta" o "Guardar insulina rápida y lenta". Guarda cada cosa como su propio registro, todo a la misma hora, y se guarda todo o nada. Si no hay nada: "Escribí qué comiste o cuánta insulina te pusiste.". La alerta de dosis alta mira la rápida y pide confirmar antes de guardar, como hoy.
  - **El aviso** nombra lo guardado en el mismo orden: "Guardado · 104,0 g de HC · Insulina rápida **7** unidades".
  - **Corregir** (UX-123 sigue igual) abre la hoja con el título "Corregir" y **solo lo que se corrige**: la comida con sus alimentos, o el renglón de esa insulina con su número. No se puede sumar otra cosa en una corrección (pantalla 5).
  - **Cerrar no borra**: lo escrito queda para la próxima vez que se toque "Anotar", con el punto en el botón (#159).
- **Prioridad**: Uso diario. **Esfuerzo**: M (L si guardar varias cosas juntas necesita algo nuevo en la base, como en UX-120). **Depende de**: nada; UX-123 se hace con esta. **Cambia**: #153 (los dos botones de Hoy pasan a ser uno), #154 (la hoja de insulina sola se reemplaza por los renglones), #46 y #71 (ya decididos), spec §6.6 y §6.11. Deja sin efecto UX-119, UX-120 y UX-121. UX-122 sigue descartada.

**Para implementar.**
- Una sola hoja (`MealSheet.tsx`) con un borrador `meal?`, `rapid?` y `slow?` en `mealDraftStorage.ts`. `InsulinForm.tsx` deja de ser una hoja aparte: su campo y su validación pasan a ser cada renglón.
- Títulos de grupo: 17 seminegrita `ink`, el de la comida con la marca de `LaneMark` de 28 px; separación de 24 px entre los dos grupos y de 12 px entre el título y su contenido.
- La tarjeta de insulina: `bg-surface`, borde `line` de 1,5 px, `rounded-card`, relleno horizontal de 14 a 16 px; cada renglón, un `label` de 64 px de alto como mínimo (todo el renglón enfoca el campo), con divisor `line` entre los dos. Marca de `LaneMark` de 28 px (la rápida, clara; la lenta, rellena); nombre 17 seminegrita `ink`; campo de 148 × 48 px, borde `line-strong`, fondo `paper` (enfocado, borde `accent` con el anillo `accent-soft` y fondo `surface`), número con la letra redondeada de la dosis, 26 extranegrita y `tabular-nums`, sin valor inicial, `inputmode="decimal"`, y "unidades" en 14 `ink-soft`. Los rótulos para VoiceOver son "Insulina rápida (unidades)" e "Insulina lenta (unidades)".
- Las líneas de referencia, en 14 `ink-soft` con el número en seminegrita `ink` (contraste 7,2:1 sobre `surface`), con sangría hasta el nombre (38 px). "La cuenta da…" usa el formato de dosis de `src/domain/dose/` (regla 2); "Última:", la lectura de UX-109.
- El texto de "Guardar" lo arma una función chica a partir de qué partes tienen algo (comida con alimentos o en "Hidratos desconocidos", y cada número no vacío). No hace cuentas; va en el componente o en `lib/`. El botón no cambia de alto ni de lugar cuando cambia el texto (un renglón, `truncate` nunca: con letra agrandada, dos renglones).
- Tocar "Buscar alimento" abre el buscador y el teclado en el mismo toque, como hoy (#44). Abrir la hoja no enfoca nada.
- Guardar y validar, igual que UX-120: varios registros en una sola operación, con el mismo `eaten_at` y compatible con la versión publicada (lo decide el planner, con implementer, tester y reviewer). Los errores se muestran al lado de su renglón, y al tocar "Guardar" el foco va al primero.

#### Lo que se pierde, dicho claro

- **Con varios alimentos, la insulina queda más abajo** y hay que desplazar la hoja para llegar. Está siempre en el mismo lugar y con el mismo título, así que se busca sin pensar. Si en el iPhone queda tapada por el teclado, ver "A probar".
- **La lenta está a la vista también al mediodía.** Vacía no molesta, y su línea "Última: ayer, 22:00" le da un uso: confirmar de un vistazo si ya te la pusiste.
- **Para la comida de todos los días, la hoja ya no abre con el teclado del buscador.** Se toca "Buscar alimento". Es un paso a la vista y predecible, y por el pedido no cuenta en contra.

#### Flujos (con UX-125 y UX-123)

| Tarea | Cómo la vive la persona |
|---|---|
| Comida de dos alimentos (gramos y unidades) y su rápida | "Anotar", "Buscar alimento", arma la comida como hoy; ve "la cuenta da 6,93" justo encima del renglón "Rápida", escribe 7 y lee "Guardar comida e insulina rápida" |
| Solo la lenta, a la noche | "Anotar", toca el renglón "Lenta" (ve "Última: ayer, 22:00 · 18"), escribe y lee "Guardar insulina lenta" |
| Cena con rápida y lenta | La misma hoja, llenando los dos renglones: "Guardar comida, rápida y lenta" |
| Rápida a las 13:10 y la comida a las 13:35 | Dos veces "Anotar", cada una con lo suyo: quedan dos registros con su hora real, sin preguntas |
| Qué comiste ayer a la noche y cuánto te pusiste | Igual que UX-123: Historial, "Ayer", la comida y en su detalle "Anotada con esta comida: Insulina rápida · 7 unidades ›" |
| Corregir una cantidad mal tipeada | Desde el detalle, "Corregir": la hoja muestra solo eso, con su número |
| Alimento nuevo con la foto de la etiqueta y cambiar el ratio | Sin cambios |

#### A probar en el iPhone

1. Con tres alimentos y el teclado abierto en la cantidad del último, que el renglón "Rápida" quede a un desplazamiento corto. Si queda tapado, que al tocar el renglón la hoja lo suba por encima del teclado (que no lo deje escondido).
2. Que el texto más largo del botón, "Guardar comida, rápida y lenta", entre en un renglón con la letra normal y pase a dos con la letra agrandada, sin cortarse.
3. Darle la hoja a alguien de 10 años y a alguien de más de 50 con la consigna "anotá que comiste esto y te pusiste 4 de rápida", sin explicación, y mirar si alguno escribe en "Lenta" o duda si tiene que llenar todo. Si duda, el título del grupo puede pasar a "Insulina (si te pusiste)".

#### Fuentes (quinta vuelta)

- GOV.UK Design System, [Checkboxes](https://design-system.service.gov.uk/components/checkboxes/), "Conditionally revealing a related question": "Keep it simple. If the related question is complicated or has more than one part, show it on the next page in the process instead"; y en problemas conocidos: "It confused our test users when we conditionally revealed complicated questions to them".
- Nielsen Norman Group, [10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) (4, 5 y 6) y [Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/).
- Laws of UX, [región común](https://lawsofux.com/law-of-common-region/) y [ley de Jakob](https://lawsofux.com/jakobs-law/).
- UX-107 (esta revisión): "Guardar insulina rápida/lenta", el botón que dice qué guarda.

#### Consulta: una casilla en lugar de "No sé cuántos hidratos tiene" (2026-12-04)

El usuario propone cambiar el link por una casilla en "Qué comiste". Tiene razón en lo de fondo: **un texto que funciona como botón no se reconoce como algo que se toca**, y el que no lo ve no sabe que puede anotar una comida sin la cuenta. Hay dos lecturas posibles de la casilla, y dan resultados opuestos.

**Lectura 1: la casilla muestra los alimentos** ("Cargar los alimentos"; sin tildar, la comida queda sin cuenta). No la recomiendo, por tres cosas:
- **Sin tildar quiere decir dos cosas distintas**: "no comí" (solo vengo a anotar la lenta) y "comí sin contar". Una casilla tiene dos posiciones y la comida tiene tres situaciones (nada, sin contar, contada). La app tendría que adivinar cuál es, o guardar una comida sin contar cada vez que alguien anota solo insulina.
- **Acá sí aplica lo que pasaba con las casillas de antes**: si alguien carga dos alimentos y después destilda, los alimentos desaparecen de la vista y no queda claro si se guardan. El tilde y lo cargado pueden decir cosas distintas.
- **El caso de todos los días queda detrás de un paso que no explica nada**: el campo "Buscar alimento" ya dice qué hacer; tildar antes de buscar no le cuenta nada nuevo a la persona.

**Lectura 2, la que recomiendo: la casilla dice "No sé cuántos hidratos tiene".** Es la misma idea del usuario dada vuelta, y así funciona bien:
- Debajo de "Buscar alimento", una casilla con ese texto. **Tildarla cambia, en el mismo lugar, el buscador por un solo campo**: "Qué comiste (opcional)". No se abre otra pantalla, no aparece el teclado y no se mueve nada más de la hoja. Destildarla vuelve a mostrar el buscador.
- **Acá no aplica el problema de las casillas de antes**: la casilla dice algo que ningún otro campo dice. El texto es opcional, así que el tilde es la única forma de decir "comí, pero no sé cuánto". Antes, el tilde repetía lo que ya decía el número escrito.
- Es el uso que la guía de formularios del gobierno británico aprueba: una casilla que, al tildarla, muestra **una pregunta simple** debajo (un solo campo de texto).
- Las tres situaciones quedan claras y a la vista: sin alimentos y sin tilde, no se anota comida; con el tilde, comida sin contar (con o sin descripción); con alimentos, comida contada.
- Dos reglas para que el tilde y lo cargado nunca se contradigan: **la casilla se ve solo mientras la comida no tiene alimentos** (si ya agregaste uno, la comida tiene cuenta y la casilla no tiene sentido); y **lo que no se ve no se guarda**: si destildás, lo que escribiste en "Qué comiste" no se guarda, pero queda ahí por si volvés a tildar.
- El botón lo confirma, como el resto de la planilla: "Guardar comida sin contar" (o "Guardar comida sin contar e insulina rápida").

Así se ve (sin tildar / tildada):

```
Qué comiste                      Qué comiste
┌──────────────────────────┐     ☑ No sé cuántos hidratos tiene
│ 🔍 Buscar alimento        │     ┌──────────────────────────┐
└──────────────────────────┘     │ Qué comiste (opcional)    │
☐ No sé cuántos hidratos tiene   └──────────────────────────┘
```

Tildada, el buscador se oculta y el campo aparece debajo de la casilla, como en la guía británica: lo que se muestra queda siempre debajo de lo que la persona tocó.

**Para implementar.** Casilla nativa con su rótulo en un `label` de 44 px de alto como mínimo (todo el renglón la tilda), caja de 24 px, borde `line-strong`, tildada en `accent`; texto 17 `ink`. El campo que aparece, con el estilo de campo de `styles.ts` y `aria-controls`/`aria-expanded` en la casilla. Al tildar no se enfoca el campo. La casilla no se renderiza si el borrador tiene ítems. Cambia la pantalla "Hidratos desconocidos" de UX-125: deja de ser una pantalla aparte y pasa a vivir en la hoja.

#### Seguimiento: el botón dice siempre "Guardar" (2026-12-04)

Boceto: [m18-v6-casilla.html](bocetos/m18-v6-casilla.html) (al abrir; tildada, con "Qué comiste" y la rápida; con alimentos, sin la casilla).

El usuario siente que un botón que cambia de texto según el camino ("Guardar comida sin contar", "Guardar comida e insulina rápida"…) es un laberinto. Tiene razón: el botón cambiaba mientras la persona escribía, y repetía en otras palabras lo que la hoja ya muestra. **Cambio en UX-125 (y en la consulta de arriba, que proponía "Guardar comida sin contar"): el botón dice siempre "Guardar"**, no cambia de texto, de lugar ni de tamaño. Deja sin efecto el punto 2 de "A probar" de UX-125 (el texto más largo del botón).

¿Hace falta otra forma de evitar errores? No, y no se suma ningún mensaje ni pregunta:
- **La hoja es el resumen**: arriba del botón se ven los alimentos (o el tilde) y cada número con su nombre al lado; lo vacío se ve vacío.
- **La rápida y la lenta no se confunden por los renglones**, no por el botón: el nombre al lado del número, la rápida arriba con "la cuenta da 6,93" pegada, y la lenta abajo con "Última: ayer, 22:00 · 18".
- **El aviso de "Guardado" nombra cada cosa**, como ya decía UX-125 ("Guardado · Comida sin contar · Insulina rápida 4 unidades"), y lo que quedó mal se corrige desde el Historial (UX-123). La alerta de dosis alta y el mensaje cuando no hay nada escrito siguen como estaban.

**Para implementar.** Se borra la función que armaba el texto de "Guardar"; el texto del aviso de guardado sigue armándose a partir de lo guardado.

#### Lo que decidió el usuario (2026-12-04)

Se hace **UX-125 con UX-123**, con los dos cambios de arriba: la casilla "No sé cuántos hidratos tiene" (lectura 2) y el botón que dice siempre "Guardar". El número de insulina arranca vacío. La comida ya no guarda la insulina: cada insulina es su propio registro.

#### Verificación de UX-125 y UX-123 (2026-12-04)

Capturas en `scripts/ux-screens/out/m18-anotar/`. **Cumplidas**: el botón "Anotar" en Hoy (`43-glucosa.png`); la hoja con "Qué comiste" y "Insulina que te pusiste", los dos renglones vacíos con su marca y "Última: ayer, 22:00 · 18 unidades" (`11-anotar.png`); la casilla que cambia el buscador por "Qué comiste (opcional)" en el mismo lugar (`13-hidratos-desconocidos.png`); "la cuenta da" debajo de la rápida, sin escribirse en el campo (`09-inicio-rapida.png`); "Guardar" con texto fijo; la corrección con solo la comida (`42-inicio-corrigiendo.png`); y el detalle de la insulina con "Corregir" (`28-insulina-detalle.png`). Coincide con los bocetos v5 y v6.

**Para corregir:**

1. **La ✕ de la hoja tapa lo que pasa por debajo al desplazar** (Seguridad). Queda flotando arriba a la derecha y, con la hoja bajada, se pone encima del contenido: en `08-inicio-advertencias.png` tapa la palabra "unidades" del campo "Rápida"; en `09-inicio-rapida.png` queda pegada a la ✕ que borra la banana, y son dos ✕ casi iguales una arriba de la otra. Propuesta: una franja fija arriba de la hoja (la manija y la ✕, sobre el fondo de la hoja) y el contenido desplazándose **debajo** de esa franja, nunca debajo de la ✕. *Para implementar*: en `MealSheet.tsx`, sacar la ✕ del `absolute` y ponerla en un encabezado `shrink-0` de 44 px de alto (con la manija), fuera de `#meal-sheet-scroll`; el título sigue dentro del contenido que se desplaza, sin el `pr-12` si ya no hace falta.
2. **"la cuenta da 16,55 unidades" se parte en dos renglones** (Pulido, cerca de la dosis): con números largos, "la cuenta da" queda en un renglón y "16,55 unidades" en el siguiente (`08-inicio-advertencias.png`). Que esa frase no se parta: si no entra, baja entera al segundo renglón, debajo de "248,3 g de HC". *Para implementar*: en `InsulinRows.tsx`, envolver "la cuenta da **N** unidades" en un `span` con `whitespace-nowrap`.

**A probar en el iPhone**: con la app instalada, que "Guardar" se vea entero al abrir la hoja (en la captura, con el alto de Safari con sus barras, asoma solo su borde); con tres alimentos y el teclado abierto, que el renglón "Rápida" suba por encima del teclado al tocarlo; y la prueba con alguien de 10 y alguien de más de 50 (punto 3 de UX-125).
