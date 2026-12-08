# Calculadora de HdC — Plan de implementación

Este documento lleva las **mejoras** de la app, después del MVP descrito en [spec.md](spec.md). El spec define **qué** hace la app; este plan define **en qué orden** se hace y **cómo se sabe que cada parte está terminada**. Se actualiza a medida que se avanza.

Lo ya hecho (los criterios y las etapas del MVP, y las subsecciones de las mejoras terminadas) está en [historia.md](historia.md), que se lee solo cuando hace falta ese detalle. Este archivo se lee en cada sesión: tiene que quedar corto.

**Estado: MVP terminado y publicado sobre `prod`; se trabaja por mejoras (tabla de abajo). M11 (repensar la app) en curso en `mejora-repensar-app`: las cinco tandas hechas y verificadas con capturas (la 1, en `prod`), más el gráfico como primera pantalla con el período "Día"; faltan probar en el iPhone las tandas 2 a 5 y eso último. M17 (cargar fácil) terminada (PR #62). M18 (insulina rápida y lenta) en curso en `mejora-tipo-insulina`: el punto 5, un solo botón "Anotar", está implementado, revisado y con la migración `create_entry` en `dev` y en `prod` (PR #68); falta probarlo en el iPhone. M20 (glucosa al instante) en curso en `mejora-glucosa-instante`: hecha y revisada, con `glucose-latest` en `dev` y en `prod`; falta probarla en el iPhone. M21 (identidad) en curso en `mejora-identidad`: las cuatro tandas hechas y verificadas con capturas; falta probarla en el iPhone. M19 (configuración) en curso en `mejora-configuracion`: tanda 3 hecha (las cuatro partes, revisada y verificada); tanda 4 (nombres comunes, revisión 10): las cuatro partes hechas, revisadas y verificadas con capturas (revisión 10, sección 8, `out/m19-t4/`); los cuatro arreglos obligatorios de esa verificación, hechos (2026-12-08, capturas en `out/m19-t4-arreglos/`); el usuario eligió los tres opcionales recomendados (2026-12-08), hechos. M22 (ejercicio) en curso en `mejora-ejercicio`: tanda 1 hecha (el atajo usa la app Actions; ver `docs/notas/atajo-ejercicio.md`); próxima, la tanda 2 (recibir y guardar). M10 en `prod`; falta confirmar 24 h sin huecos. M9 es imprescindible antes de abrir el registro.** Última actualización: 2026-12-08.

---

## Después del MVP

Desde el cierre de la etapa 7 la app está publicada sobre `prod`. Lo que sigue son **mejoras**: cada una con su rama (`mejora-<tema>`), su sesión y su PR, con el flujo de `CLAUDE.md`. Como lo que se mergea llega enseguida a la app publicada, cada mejora se prueba antes en la versión de prueba de su rama (sobre `dev`), y lo que toque la base o la Edge Function se lleva a `prod` antes de mergear ("Cambios que llegan a prod" en `CLAUDE.md`).

**Cómo se usa esta sección**:
- La tabla es la lista de mejoras, en el orden en que se piensan hacer. "Próxima" marca la que toma una sesión nueva si el usuario no pide otra.
- Al empezar una mejora, se le escribe una subsección abajo (objetivo, qué incluye y "Terminada cuando", como las etapas), con el OK del usuario sobre el alcance, y su fila pasa a "En curso (`<rama>`)". Al cerrarla, "✅ PR #N", y su subsección se mueve al final de [historia.md](historia.md) ("Mejoras terminadas").
- Una idea nueva se agrega como fila; no hace falta decidir el alcance hasta empezarla. Lo que el spec dejó fuera del MVP (§2.2: glucemia de referencia, código de barras, recetas, exportar, uso sin conexión) entra a la tabla solo si el usuario lo pide.

**Hacia dónde va**: la idea es llevar la app a una "todo en uno" para diabetes (2026-11-28). No cambia el alcance de ninguna mejora, pero pesa al decidir: datos por usuario desde el diseño (M9), y lo de salud guardado solo cuando hace falta.

| # | Mejora | De dónde sale | Estado |
|---|---|---|---|
| M1 | Revisión de UI/UX: un agente revisor de UX con criterios explícitos (a definir con el usuario antes de empezar) y una pasada por todas las pantallas, priorizando el uso diario en el iPhone | Pedido del usuario al cerrar el MVP | ✅ PR #17 |
| M2 | Sesión que el servidor no reconoce: guardar responde `42501` y se ve el error genérico; tendría que llevar al login, como un 401 (`isUnauthorized`, §10) | Hallado al probar `create_meal` (etapa 7, PR #14) | ✅ PR #22 |
| M3 | Comida duplicada si se pierde la respuesta de `create_meal` y se reintenta (§7.2, riesgo aceptado en #58); por ejemplo, con una clave de idempotencia | Etapa 7 (#58) | ✅ PR #25 |
| M4 | Salir de Inicio mientras se guarda y volver antes de que termine: la comida se ve cargada y se puede guardar dos veces (#61) | Etapa 7 (#61) | ✅ PR #25 |
| M5 | Fotos de etiquetas que quedan sin alimento en `food-photos` (se corta la conexión o se sale de la pantalla, §6.1) | Etapa 6 (#55) | ✅ PR #25 |
| M6 | Pendientes del spec (§15): revisar la Res. GMC 05/25 y los límites de Gemini, y renombrar "Jugo de limón" en el seed USDA (migración nueva) | Spec §15 | Descartada (2026-11-26): no vale la pena (#84) |
| M7 | Aviso de uso aceptado por usuario: una ventana la primera vez que entra cada usuario, y la aceptación guardada en su configuración | Pedido del usuario, por si otra persona usa la app (2026-11-18) | Terminada (PR #20) |
| M8 | Glucosa del sensor en vivo en Inicio (FreeStyle Libre, vía LibreLinkUp), solo como referencia: no entra al cálculo ni se guarda | Pedido del usuario (2026-11-27); spec §2.2 y §13 | ✅ PR #27 |
| M9 | **Imprescindible antes de abrir el registro**: cada usuario carga su propia cuenta de LibreLink en Ajustes (guardada cifrada en la base) y ve solo su glucosa. Reemplaza los secrets de un solo usuario de M8 | Pedido del usuario al acordar M8 (2026-11-27) | Pendiente |
| M10 | Gráfico de glucosa de las últimas 24 horas, para ver de un vistazo cómo viene el día. Las lecturas se guardan (solo 24 h) cuando la app consulta y con una tarea programada de respaldo | Pedido del usuario al probar M8 (2026-11-28) | En `prod` (PR #30 a #37); falta confirmar 24 h sin huecos (subsección en `historia.md`) |
| M11 | Repensar la app: un análisis de producto a fondo de cómo era la app antes de la glucosa y cómo es ahora, y qué hay que cambiar. Cómo se navega y dónde va cada cosa (Inicio, glucosa, gráfico, historial), pensando en la "todo en uno". Puede mover el gráfico de M10 | Pedido del usuario al acordar M10 (2026-11-28); ampliado el 2026-11-28 | En curso (`mejora-repensar-app`) |
| M12 | Rango de glucosa configurable: cada usuario elige en Configuración la franja verde (hoy fija en 80-170) y el límite debajo del cual la línea va en rojo (hoy fijo en 70), decisiones #119 | Pedido del usuario al pedir la línea roja (2026-11-28) | Va dentro de M19 (2026-12-07) |
| M13 | Gastar menos tokens: el implementer en partes chicas, modelo y esfuerzo por agente, el plan corto (con la historia aparte) y diffs acotados para el reviewer (decisiones #134) | Análisis del uso de tokens (2026-11-29) | ✅ PR #52 |
| M14 | Replantear la UI entera de la app, con el criterio de diseño senior e innovador del `ux-designer` (varios conceptos por pantalla, con bocetos) | Pedido del usuario al rediseñar el encabezado de Hoy (2026-11-29) | Pendiente (para después de M11) |
| M15 | Ordenar el código sin cambiar lo que hace la app: sacar los caminos sin uso de "volver a Hoy" y partir `GlucoseChart.tsx` y `MealForm.tsx` (más de 1100 líneas cada uno) | Pedido del usuario de achicar el código (2026-11-29) | ✅ PR #60 |
| M16 | App más minimalista: la glucosa de Comida solo se lee (no abre el gráfico) y Hoy sin el ⓘ (#144) | Pedido del usuario con capturas del iPhone (2026-11-29) | ✅ PR #61 |
| M17 | Cargar todo fácil y rápido, desde el lugar del usuario: una comida, las unidades que se aplicó, solo la insulina sin comer, y una comida sin saber sus HC (comida comprada, sin pesar ni etiqueta) | Pedido del usuario (2026-11-29). Acordado: (1) un registro de solo insulina, con unidades y hora, sin alimentos; (2) "Comí" sin saber los HC: alcanza con anotar que comió y, si quiere, cuánto se aplicó; qué comió es opcional (sin foto, #145); la app no calcula dosis ni estima HC. Empieza con una revisión del `ux-designer` con bocetos | ✅ PR #62 |
| M18 | Insulina rápida y lenta: cada insulina se anota como rápida o lenta, y Hoy con un solo botón, "Anotar", para la comida y la insulina | Pedido del usuario al cerrar M17 (2026-12-01) | En curso (`mejora-tipo-insulina`) |
| M19 | Configuración: entre otras cosas, el nombre de cada insulina (por defecto "Insulina rápida" e "Insulina lenta"; por ejemplo, el de su marca), para que la app los use en todas las pantallas | Pedido del usuario al probar M18 (2026-12-04): se trabaja toda la configuración junta, en una sesión nueva. Suma el período del gráfico, el máximo y el mínimo, y M12 (2026-12-07) | En curso (`mejora-configuracion`) |
| M20 | Glucosa al instante: al volver a la app, el número nuevo llega rápido, la lectura vieja no se ve como actual y el gráfico queda completo sin hueco | Pedido del usuario con capturas del iPhone (2026-12-04) | En curso (`mejora-glucosa-instante`) |
| M21 | Identidad: que la app se vea robusta y confiable, no caricaturesca ni vieja, y un poco amigable | Pedido del usuario (2026-12-05); revisión 5 de UX | En curso (`mejora-identidad`) |
| M22 | Ejercicio: cada entrenamiento del Apple Watch (app Fitness) anotado solo, con un atajo del iPhone, y visto en el gráfico de Hoy; no cambia la dosis | Pedido del usuario (2026-12-05) | En curso (`mejora-ejercicio`) |

### M22 — Ejercicio

Rama: `mejora-ejercicio`. Alcance acordado con el usuario el 2026-12-05.

**Objetivo**: que cada entrenamiento del Apple Watch quede anotado solo en la app y se vea en el gráfico de Hoy, junto a la glucosa. Es solo para ver: no entra al cálculo ni cambia la dosis (#171).

Cómo llega: la app es web y Safari no lee Salud ni Fitness, así que el ejercicio lo manda un atajo de la app Atajos del iPhone, con la automatización que se dispara al terminar un entrenamiento en el reloj. No se anota a mano.

Incluye, en tandas (cada una en una sesión nueva):
1. **Prueba en el iPhone**: armar el atajo a mano y ver qué datos devuelve Atajos de cada entrenamiento (tipo, inicio y fin, duración, calorías; si da más, como la distancia, se decide) y si la automatización corre sin pedir confirmación. Si no sirve, se replantea antes de escribir código. El resultado va a `docs/notas/`. **Hecha** (2026-12-07): Atajos no lee entrenamientos por su cuenta, así que el atajo usa la acción **Find Workout** de la app gratuita Actions, que trae cada entrenamiento con un identificador único. Con el iPhone bloqueado iOS no deja leer Salud, así que el atajo corre al terminar el entrenamiento y también al abrir WhatsApp, y manda los del último día (#173). Detalle en [docs/notas/atajo-ejercicio.md](notas/atajo-ejercicio.md).
2. **Recibir y guardar**: una tabla nueva con RLS y una Edge Function que recibe lo que manda el atajo, con una clave por usuario que se genera en Configuración. Sin duplicados si el atajo manda dos veces el mismo entrenamiento (por su identificador; el atajo manda varias veces los del último día).
3. **Verlo en el gráfico**: el `ux-designer` propone cómo se ve el ejercicio en el gráfico de Hoy (en cualquier día), el usuario elige y se implementa.
4. **Instrucciones**: los pasos para configurar el atajo, en Configuración.

Terminada cuando:
- [ ] Un entrenamiento terminado en el Apple Watch aparece solo en el gráfico de Hoy, en `prod`, sin abrir el atajo a mano.
- [ ] Otro usuario no ve ni puede mandar ejercicios de otro (`scripts/rls-check/`).
- [ ] El cálculo de la dosis no cambia.
- [ ] Las instrucciones del atajo están en Configuración y se probaron siguiéndolas en el iPhone.

### M19 — Configuración

Rama: `mejora-configuracion`. Alcance acordado con el usuario el 2026-12-07. Incluye M12 (rango de glucosa), a pedido del usuario.

**Objetivo**: que cada usuario ajuste la app a su gusto desde Configuración: cómo abre el gráfico, su rango de glucosa y cómo se llaman sus insulinas.

Incluye, en tandas (cada una en una sesión nueva):
1. **Revisión del diseñador** (`ux-designer`, con bocetos): cómo se ordena Configuración con lo nuevo, y cómo se elige cada cosa. El nombre de las insulinas va con una lista de marcas de rápida y otra de lenta, con "Otra" para escribirlo (elegido por el usuario); el diseñador propone cómo se ve. El usuario elige.
   - **Hecha** (`docs/ux/revision-9.md`, #193): el usuario eligió UX-158 a UX-160 y UX-162 a UX-166; la marca reemplaza a "Insulina rápida"/"Insulina lenta" (no va UX-161); una cuenta nueva arranca con 70 a 180.
2. **Guardarlo**: columnas nuevas en `user_settings` (migración compatible con la versión publicada, con los permisos por columna): el período con el que abre el gráfico (6, 12, 24 h o "Día"; hoy, 24 h), si se muestran el máximo y el mínimo del período (hoy, siempre) el rango de glucosa (la franja verde, hoy 80-170, y el límite de la línea roja, hoy 70; M12, #119) y el nombre de la insulina rápida y de la lenta (sin nombre, "Insulina rápida" e "Insulina lenta").
   - **Hecha** (#194): migración `user_settings_preferences` con siete columnas nuevas (`chart_default_period`, `chart_show_extremes`, `range_low_mgdl`, `range_high_mgdl`, `low_line_mgdl`, `rapid_insulin_name`, `basal_insulin_name`), sus check y el `grant update` por columna; las cuentas que ya existían quedan en 80 a 170 y 70, y las nuevas arrancan en 70 a 180 y 70. Casos nuevos en `rls-check` (B no cambia las de A, A cambia las suyas y las deja como estaban, y ocho rechazos por check o por permisos). Spec §7.1 y §7.3 al día. Aplicada en `dev`, con `database.types.ts` regenerado y `rls-check` pasando; revisada por el reviewer. En `prod` desde el 2026-12-07 (sin `rls-check` contra `prod`, por decisión del usuario: no cambia RLS ni crea tablas).
3. **Usarlo**: la pantalla de Configuración según lo elegido en la tanda 1; el gráfico abre en el período elegido, muestra o no el máximo y el mínimo y usa el rango del usuario; el nombre de cada insulina en todas las pantallas (hoja "Anotar", historial, detalle, aviso al guardar, marca del gráfico).
   - En cuatro partes, una por sesión (pedido del usuario, 2026-12-07):
     1. **Hecha**: la pantalla en dos zonas, "Para la dosis" (bloque oscuro, con "Guardar" adentro) y debajo "Cuenta"; las alertas en una frase con sus ⓘ al día; sin "Tu ratio" (UX-158, UX-159, UX-166). Spec §6.8 al día.
     2. **Hecha**: grupo "Gráfico" con "Abre en" y "Máximo y mínimo", guardados al tocarlos, y el gráfico usándolos (UX-162, UX-163, UX-165, #195). Spec §6.8 y §6.10 al día.
     3. **Hecha**: tu rango (UX-164, #196, #197): el gráfico (Hoy, `/glucose` y "Glucosa antes y después") y el color y el texto para VoiceOver de arriba siguen el rango guardado, y el renglón "Tu rango" de "Gráfico" abre una hoja con el gráfico de ejemplo, las dos frases y "Guardar rango". La hoja de "Anotar" pasó a `components/`; el gráfico de ejemplo llega a Configuración desde el router. Spec §6.8 al día. Capturas nuevas: `configuracion-rango` y `configuracion-rango-error`.
     4. **En curso**: tus insulinas: la hoja con la lista de marcas y el nombre en todas las pantallas (UX-160; la marca reemplaza a "Insulina rápida"/"Insulina lenta"). Parte 4a **hecha** (#198): el grupo "Tus insulinas" de Configuración con su hoja, guardada al tocar; las listas y el nombre a mostrar en `src/lib/insulins.ts`. Parte 4b **hecha** (#199): la marca en el historial, el detalle, el aviso al guardar y la marca del gráfico; la hoja "Anotar" sigue con "Rápida" y "Lenta". Faltan el reviewer y la verificación con capturas.
     Al final, el reviewer sobre el conjunto y la verificación del `ux-designer` con capturas. **Hechos** (2026-12-07): el reviewer, sin hallazgos importantes (un menor arreglado y otro anotado en #198); la verificación (revisión 9, sección 8, `out/m19-t3/`) pide dos arreglos obligatorios (las alertas del bloque de la dosis en tres renglones y el "170" de "Tu rango" que baja solo) y deja tres opcionales para que elija el usuario. Esos arreglos los reemplaza la tanda 4.
4. **Nombres comunes** (pedido del usuario al ver las capturas, 2026-12-07): títulos y formas como en otras apps, nada personalizado. Revisión 10 de UX; el usuario eligió el camino B y los nombres en toda la app (UX-173 a UX-178, #200). En cuatro partes, una por sesión: (1) Configuración como lista del iPhone con los nombres comunes (UX-173, UX-174): **hecha** (2026-12-07; los tres renglones de "Dosis" abren por ahora una sola hoja con los tres campos, #201); (2) el ratio y las alertas en una hoja con "Guardar" (UX-175): **hecha** (2026-12-08; una hoja por renglón, que guarda solo su valor, #202); (3) las hojas del rango y de la insulina (UX-176, UX-177): **hecha** (2026-12-08; dos hojas, "Rango objetivo" y "Glucosa baja", cada una guarda solo sus números, sin "Volver a…", #203; la hoja de la insulina con tilde, título fijo y "Otra…" en la misma hoja, #204); (4) los nombres del resto de la app (UX-178): **hecha** (2026-12-08; "Hoy", "Alimentos", "Comida", "Insulina", "Sin contar hidratos" y "Dosis calculada", #205). El reviewer sobre la tanda: sin hallazgos importantes (los menores, arreglados). La verificación (revisión 10, sección 8): cumplidas UX-173, UX-174, UX-176 a UX-178, y UX-175 parcial. Los cuatro arreglos obligatorios, **hechos** (2026-12-08): el campo de las hojas de gramos más angosto, así "Gramos de HC por unidad" entra en un renglón; el error de las hojas de "Dosis" dentro de la tarjeta, debajo del campo, como en el rango; el valor de cada renglón pasa a un segundo renglón en lugar de cortarse con "…"; y en el script, `configuracion-insulinas` con la hoja "Otra insulina" y los estados nuevos `configuracion-insulinas-lista`, `configuracion-alerta-dosis`, `configuracion-alerta-alimento` y `configuracion-ratio-error` (capturas en `out/m19-t4-arreglos/`). Los opcionales: el usuario eligió los tres recomendados y dejar "Otra insulina" como está (2026-12-08); **hechos**: la nota de las alertas repartida en dos renglones, el ratio como "1 unidad cada 15 g de HC" en todos lados y, en el ejemplo de "Glucosa baja", solo el número de la línea roja (capturas en `out/m19-t4-opcionales/`). Falta probar la tanda en el iPhone (revisión 10, sección 8).

No incluye: la cuenta de LibreLink (M9).

**Terminada cuando**:
- [x] El usuario eligió las propuestas de la revisión.
- [x] La migración está en `dev` y en `prod`, con `rls-check` al día.
- [ ] El gráfico abre en el período elegido, respeta lo del máximo y el mínimo y usa el rango del usuario.
- [ ] El nombre de cada insulina se ve en todas las pantallas.
- [ ] Probada en el iPhone con la versión de prueba de la rama.

### M21 — Identidad

Rama: `mejora-identidad`. Alcance acordado con el usuario el 2026-12-05.

**Objetivo**: que la app se vea robusta y confiable, no caricaturesca ni vieja, y un poco amigable. Cambia cómo se ve, no la estructura ni los textos.

Hecho: la revisión 5 de UX ([docs/ux/revision-5.md](ux/revision-5.md)), con bocetos. El usuario eligió el concepto D (azul tinta) y el ícono del plato medido (#170).

Incluye, en tandas (cada una en una sesión nueva, con el ciclo de textos y pantallas; al final de cada una, el `ux-designer` verifica con capturas):
1. **La piel**: UX-126 (letra), UX-127 (bordes) y UX-128 (azul tinta, claro y oscuro). **Hecha** (2026-12-05): paleta del concepto D en `src/index.css`, la letra común con los números grandes en seminegrita, bordes finos y esquinas de 10, 12 y 14, sin sombra en campos, tarjetas y lo elegido, chips con esquinas, el botón secundario gris, las marcas en cuadradito, y `theme-color` y el manifest al día. El ícono sigue violeta hasta la tanda 4.
2. **Hoy y la barra**: UX-129, UX-130 y UX-131. **Hecha** (2026-12-05): "Anotar" como botón principal (el punto de sin guardar, blanco con borde azul), la barra sin pastilla (la elegida en azul y seminegrita) y el período elegido lleno de azul (con la glucosa baja, blanco con letra roja; `segmented.filled`). Verificada con capturas, sin arreglos (`out/m21-t2-*`; revisión 5, "Verificación de la tanda 2").
3. **La hoja Anotar y el gráfico**: UX-132, UX-133 y UX-134. **Hecha** (2026-12-05): en la hoja, títulos de sección chicos, en mayúsculas y gris, sin ícono; los alimentos en una lista agrupada blanca y "Agregar alimento" con borde de trazos; Rápida y Lenta con fondo blanco; en el gráfico, la curva más fina, las marcas en cuadradito blanco con borde azul (`markCircle`, también al lado de "Rápida") y las líneas de las otras comidas más claras. Verificada con capturas, sin arreglos obligatorios (`out/m21-t3-*`; revisión 5, "Verificación de la tanda 3", con dos opcionales y tres cosas que no son de la tanda).
4. **Ícono y detalles**: UX-135 (el plato medido), UX-136 y UX-137. Suma, por pedido del usuario (2026-12-05), que la cantidad larga no se corte en su campo ("1.250,5" pierde la última cifra contra "g cocidos"; revisión 5, "Verificación de la tanda 3"). **Hecha** (2026-12-05): el plato medido en `public/icon.svg` y los PNG, la entrada sin sombra en el ícono, los botones de texto con subrayado fino y separado, la cruz de la hoja sin círculo, el trazo de los íconos en 1,75 (desde el `LucideProvider`) y la cantidad con letra más chica cuando es larga (7 caracteres, `text-lg`; 8 o más, `text-base`). El visor de la dosis en oscuro ya tenía el borde gris. Verificada con capturas, sin arreglos obligatorios (`out/m21-t4-*`; revisión 5, "Verificación de la tanda 4").

Terminada cuando:
- [x] Las cuatro tandas hechas y verificadas con capturas.
- [ ] Probada en el iPhone (sección 5 de la revisión).
- [ ] `docs/ux/revision-1.md` §2 y `docs/decisiones.md` al día.

### M11 — Repensar la app

Rama: `mejora-repensar-app` (alcance acordado con el usuario, 2026-11-28).

**Objetivo**: que la app deje de ser una calculadora con la glucosa agregada al costado y pase a conectar **qué comiste, cuánto te pusiste y cómo te fue** (camino B, #120). La glucosa sigue siendo solo referencia de lo que ya pasó: nunca entra al cálculo ni sugiere una dosis (regla 7).

Hecho: el análisis de producto, [docs/producto/analisis-m11.md](producto/analisis-m11.md) (antes y después de la glucosa, comparación con otras apps, tres caminos y qué cambiar). El usuario eligió el camino B (#120), guardar la glucosa de la ventana de cada comida (#121) y diseñar para un usuario sin cerrar la puerta a abrir el registro (#122).

Incluye:
1. **Revisión 3 de UX de toda la app** (`docs/ux/revision-3.md`), con el `ux-designer` y el análisis como base: navegación y dónde va cada cosa (la propuesta de partida es la sección 5.2 del análisis: Hoy, Comida, Historial y Alimentos, con Configuración arriba en Hoy), la glucosa mientras se carga la comida (revisar #118) y los colores de la glucosa como familia propia. El usuario elige qué propuestas se hacen.
2. **Las propuestas elegidas**, en tandas (cada una en una sesión nueva), con el ciclo que corresponda. El usuario eligió las 22, de UX-53 a UX-74 (2026-11-28). Orden:
   1. **Guardar la glucosa de cada comida** (#121, la base del punto 3): migración con RLS, función, tarea y `rls-check`, sin pantalla. Ciclo completo, con planner, y a `prod` antes de mergear. Va primero porque esa glucosa solo se guarda desde que esto existe. **Hecho** (#123): migración `glucose_meal_windows` con la función `prune_glucose_readings` (solo `service_role`), que `glucose-latest` usa para borrar lo de más de 24 h salteando la ventana de cada comida no borrada; sin tabla, columna ni índice nuevos, y la tarea programada no cambia. Casos nuevos en `rls-check` y un SQL de prueba en `scripts/rls-check/prune-glucose.sql`. Probada en `dev` (los casos del SQL de prueba y `rls-check`) y llevada a `prod` antes de mergear: migración, `glucose-latest` y `rls-check` contra `prod` (2026-11-28).
   2. **Coherencia y colores**: UX-58, UX-61, UX-62, UX-64, UX-65, UX-66, UX-70, UX-72, UX-73 y UX-74. Implementer, más reviewer por UX-62. **Hecho** (#124 a #126): la familia de colores `glucose-*` con la franja verde agua (cambia #106 y #119; `CLAUDE.md` al día), la escala cerrada con `text-2xs` y `text-4xl` de 36 px (cambia #114), el visor en grilla con banda de `paper` y degradé, "Me apliqué" sin el chip de la calculada y con "Volver a 8,55" (cambia #71; el foco pasa a los valores de la lapicera), el gráfico sin selector cuando no hay lecturas, el buscador con "Cancelar", recientes y sugerencias más livianos, el título del detalle con la fecha, las confirmaciones apiladas y los textos parejos ("g de HC", plurales, comillas “ ”, con un test). Revisada por el reviewer y verificada con capturas en dos vueltas (`out/tanda-m11-2-*`, `out/tanda-m11-2b-*`; revisión 3, "Verificación de la tanda 2"). Pasan a la tanda 5: la cuenta del alfajor que todavía dice "1 × unidad de 50 g" y los HC de un alimento que se parten en renglones en pantallas angostas. Falta probarla en el iPhone (lista en la verificación).
   3. **Glucosa antes y después** (la pantalla del punto 3): UX-56 y UX-57. Implementer y reviewer. **Hecho** (#127 y #128; cambia UX-33, #102 y #108): en el detalle de la comida, la sección "Glucosa antes y después" con el mismo gráfico de 24 h en la ventana de 1 h antes a 4 h después (la comida como línea continua, un dato por renglón: "Al comer", "Más alta" y "● Más baja" si hay menos de 70, o "Una sola lectura", "Se completa a las…" y "Faltan lecturas…"), con todos sus estados; las lecturas se leen de `glucose_readings` (sin migración) y se vuelven a leer cada 5 min hasta que pasan las 4 h. En los dos gráficos, las marcas de comida en un carril de 32 px que abren la comida ("‹ Glucosa" para volver) y se agrupan con el número, un trazo ┬ que las une a sus líneas y un globo si quedan a menos de 32 px; la consulta de las marcas trae el `id` y los nombres de los alimentos. Decisiones de detalle en #127 y #128 (el alto de 280 px con el carril, sin números sobre la curva, un dato por renglón, los bordes de la ventana cuentan como lecturas que faltan, el volver desde el gráfico de otra comida, la curva chica de Inicio sin carril). Estados nuevos en `scripts/ux-screens/`: `comida-glucosa-reciente`, `-completa`, `-hueco`, `-sin-lecturas` y `glucosa-comidas-juntas`. Verificada con capturas (revisión 3, "Verificación de la tanda 3"); sus arreglos 0 a 7 (el script de capturas, la línea de esta comida encima, 280 px, sin números sobre la curva, un dato por renglón, el punto de ahora y "Faltan lecturas desde…", el trazo de las agrupadas y "Una sola lectura") están hechos, revisados y verificados con capturas (`out/tanda-m11-3b-*`; revisión 3, "Verificación de los arreglos de la tanda 3"), con el "●" de "Más baja" colgado en el margen. Falta probarla en el iPhone (lista en la verificación).
   4. **Navegación y Hoy**: UX-53, UX-54, UX-55, UX-59, UX-63 y UX-71. Implementer y reviewer, con el spec y las decisiones al día. **Hecho** (#129 a #133; cambia UX-20, UX-40, #104, #107, #109, #118 y, en los textos, #52, #76 y #81): la barra Hoy · Comida · Historial · Alimentos, con la comida en `/meal` y el punto en Comida; Configuración con el engranaje de Hoy y "‹ Hoy"; la pestaña marcada de cada pantalla en `src/lib/appTabs.ts` (por el estado de navegación); la pantalla Hoy (spec §6.11) con la fecha, la tarjeta de la glucosa con el gráfico de 6 h (guías de 100 en 100, carril, "24 h ›"), el buscador que pasa a Comida con el alimento, "Seguir" la comida a medio cargar y "Comidas de hoy" desde la lista del historial; sale la curva chica de 3 h; el renglón de la glucosa arriba de Comida, con y sin alimentos, que abre el gráfico con "‹ Comida"; al guardar, a Hoy con el aviso (y "Está en el historial, el…" con "Ver" para otro día); la corrección en un renglón con ⓘ y "Cancelar"; "¿Cuándo?" en un renglón; Configuración con el ratio en una frase de un renglón y las unidades dentro de los campos. Decisiones de detalle en #129 a #133 (los 160 px son el dibujo, y en ese alto el 100 y el 200 pueden quedar sin número; el alimento de Hoy viaja por el estado de navegación; el aviso de guardado se saca del estado al llegar; un detalle abierto desde el gráfico de 24 h marca Hoy). Estados en `scripts/ux-screens/`: `hoy` y `hoy-sin-glucosa` nuevos; `hoy-comida-guardada` y `hoy-glucosa-info` reemplazan a los de Inicio; los `inicio-*` son de Comida. Revisada por el reviewer (sus tres hallazgos menores, arreglados: "Guardando…" en Hoy si la comida a medio cargar se está guardando, las altas abiertas desde Hoy vuelven a Hoy, textos viejos) y verificada con capturas (`out/tanda-m11-4-*`; revisión 3, "Verificación de la tanda 4"). Los nueve arreglos de la verificación, elegidos por el usuario, están hechos: la curva de Hoy sin guías sin número (300, 170 y 80), sin los números de la más baja y la más alta ni "mg/dL"; el aviso de guardado debajo de la fecha, en tres renglones; Hoy sin el título "¿Qué vas a comer?"; el total del día sin la cantidad; la fecha con mayúscula; la corrección "Reemplaza a la de hoy 00:17 ⓘ" sin dejar el ⓘ solo; el campo del ratio con 8 px a cada lado; el trazo de las marcas agrupadas solo desde 28 px; y en el script, Hoy arriba de todo y los estados `comida-glucosa-items`, `comida-glucosa-items-desplazada`, `hoy-guardada-glucosa` y `hoy-sin-guardar`. Los arreglos están verificados con capturas (`out/tanda-m11-4b-*` y `out/tanda-m11-4c-claro/`; revisión 3, "Verificación de los arreglos de la tanda 4"), con dos retoques al final: "Tenés una comida sin guardar" y "N alimentos" en dos renglones fijos, y el script de capturas al día (`inicio-corrigiendo` y Hoy sin comida a medio cargar). Falta probarla en el iPhone (lista en la verificación).
   5. **La comida y Alimentos**: UX-60, UX-67, UX-68 y UX-69. Implementer, tester (por la cuenta nueva de UX-68) y reviewer. **Hecho** (#135 a #138; cambia #52, #62 y, en parte, #69): los HC de cada alimento son el botón de su cuenta, que se abre en el globo de #111 (en Comida, en el visor y en el detalle de la comida), con la cuenta en unidades como la cantidad ("1 unidad de 50 g = 50 g") y "g de HC" sin partirse (baja de renglón si no entra); Mis alimentos con el buscador, "Con foto" y "A mano" y la lista a la vista; el detalle del alimento con "Editar" arriba y una ficha, con los HC de una unidad (`carbsPerUnit` en `src/domain/dose/`, con tests; sin cambiar `CALC_VERSION`); y en el formulario, cuánto rinde fuera de "Más opciones". Revisada por el reviewer (su hallazgo, la flecha del visor que quedaba abierta, arreglado) y verificada con capturas (`out/tanda-m11-5-*`; revisión 3, "Verificación de la tanda 5"). Los cuatro arreglos de la verificación, elegidos por el usuario, están hechos (revisión 3, "Arreglos de la verificación de la tanda 5"): el campo de la cantidad en 160 px con la reserva del sufijo medida, sin botones repetidos sin coincidencias, "crudos" parejo y "Falta cuánto rinde" en la ficha. Falta probarla en el iPhone.

   6. **El gráfico primero** (pedido del usuario al terminar las tandas, 2026-11-29): la pestaña Hoy es el gráfico de glucosa ocupando la pantalla, sin lo de comida de abajo, con el engranaje y el ⓘ arriba; el gráfico sin "‹ Hoy", y los períodos 6 h, 12 h, 24 h y "Día" (sale "3 h"). **Hecho** (#139; PR #54 y el siguiente), con tests de la ventana del día y los estados de `scripts/ux-screens/` al día (`glucosa-dia` nuevo; salen los de la Hoy vieja). Quedan sin uso los caminos de "volver a Hoy" de las altas y del detalle abiertos desde la Hoy vieja (`FROM_TODAY_STATE`, `fromToday`, `pickedFoodState`): se limpian aparte. Después, a pedido del usuario con una captura del iPhone, el `ux-designer` propuso aprovechar el espacio de arriba (revisión 3, UX-75 a UX-78) y el usuario eligió las cuatro: **hecho** (#140), verificado con capturas (`out/hoy-arriba-despues/`; revisión 3, "Verificación de UX-75 a UX-78") y con sus dos arreglos (el ⓘ en una caja de 44 y la ✕ de 20 px). Falta probarlo en el iPhone (lista en la verificación).
   7. **El encabezado de Hoy, con color según el nivel** (revisión 3, UX-79 a UX-84, "Hoy: el encabezado, rediseño"): el usuario eligió el concepto A, la franja de color (2026-11-29), con los bocetos en `docs/ux/bocetos/hoy-a-franja.html`. **Hecho** (#142): los colores por nivel (`glucoseLevel` y `headerLevel`, con tests; una lectura vieja nunca lleva color), la franja con el número grande y sus estados, "Listo, guardada." flotando sobre la barra de pestañas y, sin sensor, "Todavía no conectaste tu sensor." sin botón (hasta M9). Revisada por el reviewer (sus cinco hallazgos, arreglados). Falta la verificación del `ux-designer` y probarla en el iPhone. Cambia la regla de colores de `CLAUDE.md` (la familia de la glucosa pasa también al encabezado de Hoy y de `/glucose`, nunca a Comida) y las decisiones #125, #140 y UX-59/UX-78; las decisiones nuevas, al implementarlo.

   Para verificar las tandas 3 y 4 hacen falta estados nuevos en `scripts/ux-screens/` (revisión 3, "Tandas sugeridas").
3. **"Cómo te fue" en cada comida**: guardar la glucosa de 1 h antes a 4 h después de cada comida (#121; migración, función y `rls-check`) y mostrarla en el detalle de la comida, y las marcas de comida del gráfico que abren la comida (cambia UX-33). Su ciclo y su lugar entre las tandas se deciden después de la revisión 3. La parte de guardar quedó hecha con la tanda 1 (#123); falta mostrarla (tanda 3), con la misma ventana de 1 h antes a 4 h después.

No incluye: alarmas, corrección por glucemia, insulina activa, informes ni predicciones (análisis, 5.3). M12 va después de M11; M9, antes de abrir el registro.

**Terminada cuando**:
- [x] El análisis de producto está escrito y el usuario eligió el camino.
- [x] El usuario vio la revisión 3 y eligió qué se hace (las 22 propuestas).
- [ ] Lo elegido está implementado, verificado con capturas y probado en el iPhone.
- [ ] Una comida guardada muestra su glucosa de antes y después, también pasadas las 24 h.
- [ ] Spec y `docs/decisiones.md` al día.

### M18 — Insulina rápida y lenta

Rama: `mejora-tipo-insulina`. Alcance acordado con el usuario el 2026-12-01, al cerrar M17.

**Objetivo**: que una dosis de insulina lenta no se confunda con una de rápida, y que la carga desde Hoy se lea como dos acciones iguales: anotar una comida o anotar insulina.

Incluye:
1. **Rápida o lenta** (implementer, tester y reviewer, por la base y la alerta):
   - En la hoja "Insulina", "Rápida" y "Lenta" (nombres genéricos, sirven para cualquier marca), en dos renglones con un redondel, uno arriba del otro, y debajo las unidades (#154). Arranca **sin ninguna elegida** y sin el teclado: elegir abre el teclado en las unidades. Hay que elegir antes de guardar, para no anotar una lenta como rápida sin querer.
   - La insulina de una comida (contada o sin conteo) es siempre rápida; no se elige.
   - La alerta de dosis alta aplica solo a la rápida.
   - Se guarda en `meals` con una columna nueva, compatible con la versión publicada (los registros de antes y los de la versión publicada son rápida). Va a `prod` antes de mergear.
   - El historial, el detalle, el aviso al guardar y la marca del gráfico dicen cuál es ("Insulina rápida", "Insulina lenta").
   - Estado: código, tests, `rls-check` y docs hechos (migración `20261201151415_meal_insulin_type.sql`, #152). Aplicada en `dev` (2026-12-01), con `database.types.ts` regenerado y `rls-check` en `dev`; tester y reviewer sin hallazgos. Aplicada en `prod` (2026-12-03); sin `rls-check` contra `prod`, porque no crea tablas ni cambia RLS.
2. **Hoy con dos botones** (sesión principal o implementer): "Comida" e "Insulina", del mismo tamaño, en lugar del buscador. "Comida" abre la hoja con el buscador listo para tipear (los mismos toques que hoy); con una comida a medio cargar, el botón lo indica.
   - Estado: hecho (#153), revisado por el reviewer.
3. **Revisión del diseñador** (pedida por el usuario, 2026-12-03; `docs/ux/revision-4.md`, "Revisión de M18"): la hoja con los dos renglones queda (#154), y el usuario eligió UX-107 a UX-110: "Guardar insulina rápida/lenta" con la marca del gráfico en cada renglón, la última lenta a la vista al elegir "Lenta", el tipo arriba del número en el detalle y dos retoques (#155 y #156).
   - Estado: hecho, revisado por el reviewer sin hallazgos y verificado con capturas (`out/m18-ux/`). UX-111 (un grupo de marcas que incluye una lenta, dibujado lleno) queda afuera: el usuario no la eligió (2026-12-03).

4. **Una marca sola del gráfico abre el globo** (pedido del usuario al probar en el iPhone, 2026-12-04; #160): como las agrupadas, con una fila que dice qué fue y abre el detalle. Estado: hecho.
5. **Un solo botón para anotar** (pedido del usuario, 2026-12-04): una comida sin conteo y una insulina anotadas por separado a la misma hora quedan como dos registros. El usuario propone un solo botón en Hoy que se divide en comida e insulina; lo revisa el `ux-designer` (`docs/ux/revision-4.md`, "Revisión de cómo se anota" y sus vueltas) y el usuario elige **UX-125 con UX-123**, con la casilla "No sé cuántos hidratos tiene" y el botón que dice siempre "Guardar" (#161 a #165):
   - Hoy con un solo botón, "Anotar", que abre una hoja con "Qué comiste" e "Insulina que te pusiste" (rápida y lenta, vacías). Cada parte se guarda como su propio registro, en una sola operación (función nueva `create_entry`, migración `20261204225216_create_entry.sql`), todo o nada. La comida ya no guarda dosis aplicada.
   - Historial y detalle según UX-123: la comida sin "—", "la cuenta daba…", "Anotada con esta comida" en el detalle, "Corregir" también en la insulina y en la comida sin conteo, "Repetir" sin la insulina.
   - Estado: implementado (partes 1 a 7 del plan), con tests y `rls-check`; migración aplicada en `dev` (2026-12-04) con `database.types.ts` regenerado; spec y decisiones al día. Revisado por el reviewer (un hallazgo importante y dos menores, arreglados) y verificado con capturas (`out/m18-anotar/`, con dos retoques). Migración en `prod` (2026-12-04). Falta probarlo en el iPhone.

No incluye: nombres o marcas configurables (van en M19), ni juntar una comida y su insulina en un solo registro: van separados, vinculados por la hora exacta.

Terminada cuando:
- [x] Se puede anotar insulina rápida y lenta, y cada una se ve con su nombre en el gráfico, el historial y el detalle.
- [x] La lenta no dispara la alerta de dosis.
- [x] Hoy tiene los dos botones. (Reemplazado por el punto 5: un solo botón, "Anotar".)
- [ ] Desde "Anotar" se anota todo en una hoja (comida contada o sin conteo, rápida y lenta), y se guarda todo o nada.
- [ ] Historial y detalle según UX-123 ("Anotada con esta comida", "Corregir" en la insulina, la comida sin "—").
- [x] Migración `create_entry` en `dev` y en `prod` (2026-12-04) antes de mergear, con `rls-check` en `dev` (no crea tablas ni cambia RLS).
- [ ] Probado en el iPhone con los "A probar" de UX-125 (sin el punto 2, que quedó sin efecto).
- [x] Migración en `dev` y en `prod` antes de mergear, con `rls-check` y tests al día.
- [ ] Verificado con capturas (2026-12-03); falta probarlo en el iPhone.
- [x] Spec y `docs/decisiones.md` al día.

### M20 — Glucosa al instante

Rama: `mejora-glucosa-instante`. Alcance acordado con el usuario el 2026-12-04.

**Objetivo**: que al volver a la app (que iOS deja suspendida) no se vea una glucosa vieja como si fuera la actual, que la nueva llegue rápido y que el gráfico quede completo, sin el puente punteado hasta el punto en vivo.

Causa: `glucose-latest` guarda el gráfico (otra llamada a LibreLinkUp y varias operaciones de base) y la lectura en vivo **antes** de contestar, y al volver después de más de 15 min el gráfico siempre está vencido. Además, las lecturas guardadas se vuelven a pedir al mismo tiempo que la glucosa y llegan antes de que la función las guarde: el gráfico queda con lo de la tarea programada (cada 3 h) más el punto en vivo, unidos por el puente.

Estado: los tres puntos implementados (#166 a #168), revisados por el reviewer sin hallazgos; `glucose-latest` en `dev` y en `prod` (2026-12-04). Falta probarlo en el iPhone.

Incluye (implementer y reviewer):
1. **La función contesta apenas tiene la lectura**: en el modo de la app, el guardado del gráfico y de la lectura en vivo sigue después de la respuesta (`EdgeRuntime.waitUntil`). La tarea programada sigue esperando todo. El guardado de la sesión de Libre después de un login sigue antes de la respuesta.
2. **"Actualizando…"** en Hoy y `/glucose`: mientras se actualiza una lectura de más de 15 min, el número apagado con "Actualizando…" en lugar de "Hace N min · puede no ser la actual". Si falla, vuelve el texto de siempre.
3. **El gráfico se completa solo**: cuando llega una lectura en vivo que las lecturas guardadas no alcanzan, la app las vuelve a pedir unas pocas veces en los segundos siguientes, hasta que llegan; mientras tanto no dibuja el puente hasta el punto en vivo.

Terminada cuando:
- [ ] Al volver a la app no se ve una glucosa vieja como actual, y el número nuevo llega bastante más rápido que hoy.
- [ ] El gráfico queda completo, sin hueco y sin cambiar de pestaña.
- [x] Chequeos pasando; spec y decisiones al día.
- [x] `glucose-latest` en `dev` y en `prod` antes de mergear (2026-12-04).
- [ ] Probado en el iPhone.
