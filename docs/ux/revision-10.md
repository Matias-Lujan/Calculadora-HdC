# Revisión 10 de UX: Configuración con nombres y formas de todos los días

Fecha: 2026-12-07. Rama `mejora-configuracion` (M19). Capturas: `scripts/ux-screens/out/m19-t3/` (las del pedido: `32-configuracion-full.png`, `60-configuracion-rango.png`, `62-configuracion-insulinas.png`) y `scripts/ux-screens/out/rev8/` (toda la app, sacadas hoy). iPhone 15, WebKit.

Pedido del usuario, tal cual: "quiero que uses títulos comunes a como se usan en otras aplicaciones, lo que un usuario está acostumbrado, porque lo haces demasiado personalizado, en todo sentido. Entonces parece recontra bycodeado, hecho para un usuario específico, y quiero que deje de verse así."

Bocetos (cada uno se ve en el ancho de un iPhone; los PNG salen de estos HTML):

- [bocetos/comun-pantalla.html](bocetos/comun-pantalla.html): Configuración, antes y después.
- [bocetos/comun-hojas.html](bocetos/comun-hojas.html): las hojas del rango, la glucosa baja y la insulina, antes y después.
- [bocetos/comun-dosis.html](bocetos/comun-dosis.html): cambiar el ratio y las alertas (después).
- [bocetos/comun-caminos.html](bocetos/comun-caminos.html): los tres caminos (A, B y C).
- [bocetos/comun-titulos-app.html](bocetos/comun-titulos-app.html): los títulos del resto de la app, antes y después.

Numeración: la revisión 9 llegó a UX-166 y la 7 (en la carpeta principal) a UX-172; esta sigue en UX-173.

**Lo que eligió el usuario (2026-12-07)**: el camino **B** (la lista del iPhone) y también los nombres del resto de la app: se hacen UX-173 a UX-178.

## 1. Resumen

Lo que el usuario llama "personalizado" tiene nombre en diseño: **convenciones** (las formas y palabras que la gente ya conoce de otras apps). La ley de Jakob lo resume: la gente pasa casi todo su tiempo en otras apps y espera que la tuya funcione igual. Configuración hoy rompe casi todas: títulos en segunda persona ("Tus insulinas", "Tu rango"), frases con campos en el medio ("Franja verde de [80] a [170]"), un bloque oscuro que no existe en ninguna pantalla de ajustes y rótulos inventados ("Abre en", "Sin nombre").

1. **UX-173, Configuración como la del iPhone**: una lista de renglones iguales, con el nombre a la izquierda y el valor a la derecha; cuatro grupos, **Dosis, Insulinas, Gráfico y Cuenta**. Sale el bloque oscuro.
2. **UX-174, Nombres comunes**: "Ratio", "Alerta de dosis", "Rango objetivo", "Glucosa baja", "Período predeterminado", "Mostrar máximo y mínimo", "Ninguna". Son los que usan las apps de los sensores y las de ajustes.
3. **UX-175, El ratio y las alertas se cambian en una hoja con "Guardar"**: lo que cambia la dosis nunca se guarda solo, y se ve qué dosis da antes de guardarlo. La pregunta "¿Cambiar el ratio de 15 a 12?" sigue igual.
4. **UX-176, Rango objetivo con "Mínimo" y "Máximo"**: un rótulo y un campo por renglón, que nunca se corta; la glucosa baja, en su propio renglón. El gráfico de ejemplo deja de parecer real.
5. **UX-177, Elegir la insulina como en el iPhone**: tilde a la derecha en la elegida, título siempre a la vista, "Otra…" en su propia hoja.
6. **UX-178, Los mismos nombres en toda la app**: el título de cada pantalla es el de su pestaña ("Hoy", "Alimentos"), las secciones de "Anotar" son "Comida" e "Insulina", y el detalle dice "Dosis calculada".

Los dos arreglos obligatorios de la verificación de la tanda 3 (revisión 9, §8) **quedan resueltos por UX-173 y UX-176** si se elige el camino B; si se elige el A, van como se describen en UX-173 (camino A).

## 2. Identidad y sistema visual

No cambia la identidad de la revisión 5 (precisa, serena, cercana), ni la paleta, la letra o las formas. Cambia **cuánto se personaliza la forma de cada pantalla**: la identidad se lleva en el color, la letra y el gráfico; los controles (listas, interruptores, campos, hojas) se ven como los del iPhone. Las apps muy cuidadas hacen eso: Things, Carrot Weather o Strava tienen mucha personalidad en lo suyo, y sus pantallas de ajustes son listas del iPhone sin vueltas.

Lo que cambia del sistema de la revisión 9 (§2):

- **El bloque oscuro vuelve a ser solo de los números de la dosis** (el detalle de una comida). En Configuración no hay bloques especiales: lo que cambia la dosis se distingue por estar primero, en su grupo "Dosis", y por guardarse con botón y con la pregunta de siempre, no por un color.
- **Renglón con valor**: rótulo a la izquierda en tinta, valor a la derecha en gris, "›" si abre una hoja. Nada de íconos sueltos en los renglones (hoy solo las insulinas tenían).
- **Lista de una elección**: tilde a la derecha en el azul de la app, en lugar de redondeles a la izquierda (que son de la web y de Android).
- **Período**: un renglón con el valor y la flechita doble (↕) que abre el menú de opciones del iPhone, en lugar del control de cuatro botones dentro de la lista.
- **Hojas de edición**: título a la izquierda, ✕ a la derecha, renglones con el campo a la derecha y un "Guardar" grande abajo, igual en todas.
- **Notas al pie de un grupo**: una frase, solo cuando evita un error ("No te frenan", "no la dosis"). Se van los ⓘ de Configuración: su explicación queda escrita en la hoja.

### Para implementar (sistema)

| Pieza | Tokens y medidas | Contraste |
|---|---|---|
| Renglón con valor | `min-h-13 px-4 py-2.5`, rótulo `text-ink` 17 px, valor `text-ink-soft` 17 px alineado a la derecha, "›" `text-line-strong` | valor 7,1:1 sobre `surface` |
| Tilde de la elegida | `text-accent`, 20 px, a la derecha; `role="radio"` + `aria-checked` en el renglón entero | 11:1 |
| Campo en un renglón | `min-w-24 h-11 rounded-control border-[1.5px] border-line-strong`, número 20 px seminegrita a la derecha, unidad 15 px `text-ink-soft` adentro | borde 3,6:1 |
| Nota al pie de grupo | 13 px `text-ink-soft` sobre `paper`, `px-1` | 6,5:1 |
| Valor faltante ("Completar") | `text-warning` 600 | 8,7:1 sobre `surface` |
| Período | `<select>` nativo dentro del renglón (el iPhone abre su propio menú), con el valor y un ícono ↕ de 10 × 16 | — |

Las clases de renglón y grupo ya están en `src/components/styles.ts` (revisión 9); se suman el renglón con campo y la lista con tilde. El fondo `display` deja de usarse en `SettingsForm.tsx`.

## 3. Propuestas

### UX-173 — Configuración como la del iPhone

- **Pantallas**: `scripts/ux-screens/out/m19-t3/32-configuracion-full.png`, `52-configuracion-info-full.png`, `35-configuracion-cambiar-ratio.png`.
- **Qué se observa**: cada parte de la pantalla tiene una forma distinta: un bloque oscuro con una frase-formulario, dos campos con rótulos de distinto alto (la frase "Avisar si la rápida pasa / de / ⓘ" en tres renglones, al lado de "o un alimento de ⓘ" en uno), una lista con íconos, un control de cuatro botones metido en una lista, un interruptor con explicación, un renglón con un resumen en código ("Franja de 80 a 170 · roja debajo de 70"). Cinco formas en una pantalla corta: por eso se ve "hecha a mano".
- **Por qué importa**: ley de Jakob (https://lawsofux.com/jakobs-law/); heurística 4 de Nielsen, "Consistencia y estándares: seguí las convenciones de la plataforma y del rubro" (https://www.nngroup.com/articles/ten-usability-heuristics/); Apple pide pocos ajustes y fáciles de encontrar (https://developer.apple.com/design/human-interface-guidelines/settings).
- **Tres caminos** (boceto `bocetos/comun-caminos.html`):
  - **A, solo los nombres** (seguro): queda la forma de hoy y cambian los textos de UX-174. Los dos arreglos obligatorios se hacen así: arriba de cada campo, "Alerta de dosis ⓘ" y "Alerta por alimento ⓘ", un renglón cada uno, a la misma altura; en la hoja del rango, "Mínimo [80]" y "Máximo [170] mg/dL". Gana: poco trabajo. Arriesga: sigue viéndose distinta de toda otra pantalla de ajustes, que es justo la queja.
  - **B, como Configuración del iPhone** (recomendado): una lista de renglones iguales (boceto `bocetos/comun-pantalla.html`):
    - **Dosis**: "Ratio · 1 unidad cada 15 g ›", "Alerta de dosis · más de 15 unidades ›", "Alerta por alimento · más de 500 g ›". Al pie: "Las alertas te marcan lo que pase de estos valores. No te frenan."
    - **Insulinas**: "Rápida · Fiasp ›", "Lenta · Ninguna ›".
    - **Gráfico**: "Período predeterminado · 24 h ↕", "Mostrar máximo y mínimo" con su interruptor, "Rango objetivo · 80–170 mg/dL ›", "Glucosa baja · menos de 70 mg/dL ›". Al pie: "Solo cambian cómo se ve el gráfico, no la dosis."
    - **Cuenta**: el correo con el que entraste, en gris, y "Cerrar sesión" en azul.
    - Al final, la nota de USDA y "No es un dispositivo médico.", como hoy.
    Gana: se entiende sin leer, se parece a lo que la persona ya usa, todo número se lee en la misma columna, y los dos arreglos obligatorios desaparecen porque ya no hay frases que se corten. Arriesga: el ratio queda un toque más lejos (se abre una hoja), lo que está bien para algo que se cambia pocas veces y que conviene cambiar a propósito.
  - **C, una pestaña más** (rompe la forma actual): la lista de B, pero Configuración pasa a ser la cuarta pestaña y sale el engranaje de Hoy. Gana: es donde muchas apps la ponen. Arriesga: ocupa un lugar fijo de la barra para algo que se toca una vez por mes (Apple pide llevar a la pestaña lo que se usa seguido), y achica las otras tres pestañas.
- **Recomendación**: **B**.
- **Prioridad**: Uso diario. **Esfuerzo**: M. **Depende de**: UX-174 a UX-177 (son sus piezas).
- **Cambia**: UX-158 (las dos zonas y el bloque oscuro), UX-159 (las alertas como frase) y parte de UX-162 (el control de cuatro botones en Configuración) de la revisión 9; decisiones #193 y #195; spec §6.8 (dos zonas, rótulos, "Guardar" único para los tres campos).

**Para implementar**: `src/features/settings/pages/SettingsPage.tsx`, `components/SettingsForm.tsx` (deja de ser un formulario de tres campos: pasa a tres renglones que abren hojas, UX-175), `ChartSettings.tsx`, `InsulinSettings.tsx`. El correo sale de la sesión de Supabase que ya tiene la app (`session.user.email`), sin pedir nada nuevo; si no hay, el renglón no va. El aviso de cuenta nueva ("Para empezar, completá hasta cuántas unidades de rápida avisar.") queda arriba del grupo "Dosis", en `warning-soft`, y el renglón "Alerta de dosis" muestra "Completar" en `text-warning` (boceto `comun-dosis.html`, cuarto teléfono). El período: `<select>` nativo con las opciones "6 h", "12 h", "24 h" y "Día"; guardado al elegir, con el "✓ Guardado" de UX-165 a la derecha del título del grupo. La nota de "Día" ("Desde las 0 h de hoy…") sale: la elección es clara y el gráfico ya lo muestra.

### UX-174 — Nombres comunes

- **Pantallas**: `32-configuracion-full.png`, `60-configuracion-rango.png`, `62-configuracion-insulinas.png`.
- **Qué se observa**: títulos y rótulos que no usa ninguna otra app; varios en segunda persona, como si la app le hablara a una persona en particular.
- **Por qué importa**: heurística 2 de Nielsen, "usá palabras y conceptos familiares para el usuario, no jerga interna" (misma fuente). Las apps de los sensores que la persona ya usa dicen "Rango objetivo" (Dexcom, https://www.dexcom.com/en-us/faqs/how-do-i-customize-dexcom-g7-alert-settings; mySugr, https://www.mysugr.com/support/en/how-do-i-set-my-agp-target-range) y "Alertas".
- **Propuesta** (textos exactos):

| Hoy | Queda |
|---|---|
| PARA LA DOSIS | DOSIS |
| 1 unidad cada [15] g de HC | Ratio · 1 unidad cada 15 g |
| Avisar si la rápida pasa de [15 unidades] | Alerta de dosis · más de 15 unidades |
| o un alimento de [500 g] | Alerta por alimento · más de 500 g |
| TUS INSULINAS | INSULINAS |
| Sin nombre | Ninguna |
| Abre en | Período predeterminado |
| Máximo y mínimo (con "El número de la más alta y la más baja") | Mostrar máximo y mínimo (sin nota) |
| Tu rango (con "Franja de 80 a 170 · roja debajo de 70") | Rango objetivo · 80–170 mg/dL, y Glucosa baja · menos de 70 mg/dL |
| Es solo cómo se ve el gráfico: no cambia la dosis. | Solo cambian cómo se ve el gráfico, no la dosis. |
| Mi pluma (texto de ejemplo de "Otra") | Nombre (rótulo), sin texto de ejemplo |

- "Ratio" se queda: es la palabra que usa la persona con su médico y la que ya dice la app en el detalle de una comida. "Período predeterminado" es la forma de decirlo de los ajustes del iPhone y de Windows.
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Cambia**: spec §6.8 (rótulos), #198 ("Sin nombre").

**Para implementar**: los textos para VoiceOver siguen la misma regla: el renglón se lee "Alerta de dosis, más de 15 unidades, botón". El rango se escribe con raya corta y sin espacios ("80–170"), igual en todos lados.

### UX-175 — El ratio y las alertas, en una hoja con "Guardar"

- **Pantallas**: `32-configuracion-full.png`, `35-configuracion-cambiar-ratio.png`; boceto `bocetos/comun-dosis.html`.
- **Qué se observa**: hoy los tres valores se editan a la vista y se guardan juntos con un botón. Con la lista de UX-173, cada uno necesita dónde cambiarse.
- **Propuesta**: cada renglón de "Dosis" abre una hoja (la misma de "Anotar", con ✕ arriba a la derecha):
  - **Ratio**: renglón "Gramos de HC por unidad" con el campo a la derecha ("12 g"); debajo, mientras escribís, "1 unidad cada 12 g de HC: 60 g de HC dan 5 unidades."; botón "Guardar". Si el ratio cambió, en el lugar del botón aparece la pregunta de hoy, igual: "¿Cambiar el ratio de 15 a 12?", con "Cambiar el ratio" y "No cambiar".
  - **Alerta de dosis**: "Avisar con más de [15 unidades]"; debajo, "Si anotás más rápida que esto, la app te lo marca debajo del campo. No te frena. La lenta no avisa."; "Guardar".
  - **Alerta por alimento**: "Avisar con más de [500 g]"; debajo, "Si anotás más gramos de un alimento que esto, la app te lo marca debajo del campo. No te frena."; "Guardar".
  - Al guardar, la hoja se cierra y el renglón muestra el valor nuevo. Si falla, la hoja queda abierta con lo tipeado y "No se pudo guardar. Revisá la conexión y reintentá."
- **Por qué es seguro**: lo que cambia la dosis se cambia a propósito, de a uno, viendo qué dosis da antes de guardarlo, y con la confirmación de siempre. Es el patrón de cualquier app para un dato sensible (editar, ver, confirmar). El valor guardado se lee siempre en la lista, en palabras.
- **Prioridad**: Seguridad. **Esfuerzo**: M. **Depende de**: UX-173. **Cambia**: spec §6.8 ("Guardar" único para los tres; ahora uno por hoja, que valida solo su campo).

**Para implementar**: reusar la hoja de `components/` (la de "Anotar" y "Tu rango"). El campo se enfoca al abrir la hoja. La validación y los mensajes de error no cambian (`parsePositiveUserNumber`; "Poné tu ratio.", "Completá este campo."), y el error aparece al salir del campo o al tocar "Guardar". La frase de la dosis de ejemplo la siguen armando los helpers de `src/domain/dose/` (sin cuentas en el componente, regla 2). Aviso de guardado: el "✓ Guardado" del grupo (UX-165) y, si cambió el ratio, "Ratio guardado: 1 unidad cada 12 g de HC." como hoy.

### UX-176 — Rango objetivo con "Mínimo" y "Máximo"

- **Pantallas**: `60-configuracion-rango.png`, `61-configuracion-rango-error.png`; boceto `bocetos/comun-hojas.html` (primera fila).
- **Qué se observa**: "Franja verde de [80] a" y el "[170] mg/dL" cae al renglón de abajo (arreglo obligatorio 2 de la revisión 9). El gráfico de ejemplo tiene las horas de hoy y el punto de "ahora": parece la glucosa real (opcional 3). El error queda fuera de la vista (opcional 4).
- **Propuesta**:
  - Hoja **"Rango objetivo"**: el gráfico de ejemplo, más bajo, sin horas ni punto final, con "Ejemplo" adentro arriba a la derecha; dos renglones, "Mínimo [80 mg/dL]" y "Máximo [170 mg/dL]"; debajo, "La franja verde del gráfico."; "Guardar".
  - Hoja **"Glucosa baja"**: el mismo gráfico de ejemplo; un renglón, "Menos de [70 mg/dL]"; debajo, "La línea se pinta de rojo debajo de este valor."; "Guardar".
  - El error de cada campo, debajo de su renglón (con el gráfico más bajo, entra sin desplazar).
- **Resuelve**: el arreglo obligatorio 2 y los opcionales 3 y 4 de la revisión 9.
- **Prioridad**: Uso diario. **Esfuerzo**: S. **Cambia**: UX-164 (una hoja con las dos frases), #196.

**Para implementar**: `RangeSheet.tsx` pasa a tomar qué parte edita (el rango o la línea baja); las reglas cruzadas de hoy (la línea baja menor o igual que el mínimo, el mínimo menor que el máximo) se validan igual y el mensaje va en el campo que hay que cambiar, aunque el otro esté en la otra hoja ("Tiene que ser menor que el mínimo del rango, 80."). Gráfico de ejemplo de 120 px, sin eje de horas.

### UX-177 — Elegir la insulina como en el iPhone

- **Pantallas**: `62-configuracion-insulinas.png` y `-full.png`; boceto `bocetos/comun-hojas.html` (segunda fila).
- **Qué se observa**: redondeles a la izquierda (como un formulario web), la hoja sin título a la vista al bajar, "Listo" más alto que el campo (opcional 5), y "Mi pluma" como texto de ejemplo, que suena a una persona en particular.
- **Propuesta**: hoja **"Insulina rápida"** (o "Insulina lenta"), con el título fijo arriba. Renglones: "Ninguna", las marcas en orden alfabético con la droga debajo en gris, y "Otra… ›". La elegida, con una tilde azul a la derecha. Tocar una la guarda y cierra la hoja. "Otra…" abre, en la misma hoja, "‹ Insulina rápida", título "Otra insulina", un campo con el rótulo "Nombre", "Hasta 24 letras." debajo y "Guardar". Al pie de la lista: "Se ve en el historial y en el gráfico en lugar de "Insulina rápida"."
- **Resuelve**: el opcional 5 de la revisión 9 (ya no hay "Listo" al lado del campo).
- **Prioridad**: Pulido. **Esfuerzo**: S. **Cambia**: #198 (redondeles, "Sin nombre", "Listo").

**Para implementar**: `InsulinSheet.tsx`. Renglón entero con `role="radio"` y `aria-checked`, grupo con `role="radiogroup"` y el título como nombre. La tilde es un SVG de 20 px en `text-accent`, a la derecha. Si la marca guardada no está en la lista, la tilde va en "Otra…" y el valor se ve debajo de "Otra…" en gris.

### UX-178 — Los mismos nombres en toda la app

- **Pantallas**: `scripts/ux-screens/out/rev8/10-hoy-comida-guardada.png` (título "Glucosa" en la pestaña "Hoy"), `14-alimentos-full.png` ("Mis alimentos"), `23-alimento-agregar-a-mano-full.png` ("‹ Mis alimentos"), `11-anotar.png` ("Qué comiste", "Insulina que te pusiste"), `27-comida-detalle-full.png` ("La cuenta daba 8,55 unidades"); boceto `bocetos/comun-titulos-app.html`.
- **Propuesta** (solo textos):
  - Hoy sin sensor: el título "Glucosa" pasa a **"Hoy"**, el nombre de su pestaña (en el iPhone, el título grande de una pestaña es su nombre).
  - "Mis alimentos" pasa a **"Alimentos"** (título y "‹ Alimentos"); el buscador, "Buscar".
  - Hoja "Anotar": "QUÉ COMISTE" pasa a **"COMIDA"**; "INSULINA QUE TE PUSISTE", a **"INSULINA"**; la casilla "No sé cuántos hidratos tiene", a **"Sin contar hidratos"** (lo mismo que dice el historial, "sin conteo").
  - Detalle de una comida: "La cuenta daba **8,55** unidades" pasa a "Dosis calculada: **8,55** unidades". El número no se mueve ni cambia de tamaño. (Va con UX-167 de la revisión 7, que lo saca de la lista.)
- **Prioridad**: Identidad. **Esfuerzo**: S. **Cambia**: #136 ("Mis alimentos"), #161 y #165 (títulos de "Anotar"), #163 ("la cuenta daba"); spec §6.4, §6.6 y el detalle.

**Para implementar**: solo textos, en las páginas de Hoy, Alimentos, la hoja "Anotar" y el detalle, más sus nombres para VoiceOver. El script de capturas busca algunos de estos textos (por ejemplo, "Más que tu alerta de"): actualizarlo junto.

## 4. Flujos

- **Cambiar el ratio**. Hoy: se tipea en el bloque oscuro, se baja hasta "Guardar", aparece la pregunta. Con UX-173 y UX-175: Hoy, engranaje, "Ratio · 1 unidad cada 15 g", se abre la hoja con el campo listo para escribir, se ve "60 g de HC dan 5 unidades", "Guardar", la pregunta de siempre, y el renglón muestra el ratio nuevo. Un toque más, y cero dudas sobre qué se guardó.
- **Ponerle la marca a la rápida**: "Rápida · Ninguna" → la lista con título → tocar "Fiasp" → la hoja se cierra y el renglón dice "Fiasp".
- **Cambiar el rango**: "Rango objetivo · 80–170 mg/dL" → "Mínimo", "Máximo" → "Guardar".
- **Cargar una comida, agregar un alimento con foto, buscar qué comiste ayer, corregir una cantidad**: no cambian; solo los títulos de UX-178 ("Comida", "Insulina", "Alimentos", "Dosis calculada").

## 5. A probar en el iPhone

- El renglón "Período predeterminado": que el menú del iPhone se abra al tocar cualquier parte del renglón, no solo el valor. Si en la app instalada aparece la rueda en lugar del menú, igual vale (es el control propio del iPhone).
- Las hojas de "Ratio" y las alertas con el teclado abierto: que se vean el campo, la frase de la dosis y "Guardar" sin cerrar el teclado.
- Con la letra agrandada: que "Alerta por alimento · más de 500 g" pase el valor a un segundo renglón sin cortarse.
- El correo largo en "Cuenta": que se corte con "…" y no empuje nada.

## 6. Fuentes consultadas

- Ley de Jakob: https://lawsofux.com/jakobs-law/
- Nielsen Norman Group, las 10 heurísticas (2, el lenguaje del usuario; 4, consistencia y estándares): https://www.nngroup.com/articles/ten-usability-heuristics/
- Apple, Human Interface Guidelines, Settings: https://developer.apple.com/design/human-interface-guidelines/settings
- Dexcom G7, alertas y rango objetivo: https://www.dexcom.com/en-us/faqs/how-do-i-customize-dexcom-g7-alert-settings
- mySugr, rango objetivo: https://www.mysugr.com/support/en/how-do-i-set-my-agp-target-range y https://www.mysugr.com/support/en/how-navigate-mysugr-setup-screens

## 7. Lo que decidió el usuario

(Pendiente.)

## 8. Verificación de la tanda 4 (M19)

Capturas nuevas en `scripts/ux-screens/out/m19-t4/`, comparadas con `out/rev8/` y `out/m19-t3/`. De 73 estados, fallaron 4: dos ya fallaban antes de la tanda (`04-inicio-falta-rinde` y `36-inicio-alerta-dosis`, también en `rev8`), uno es del gráfico con comidas inventadas y no tiene relación con esta tanda (`57-glucosa-comidas-juntas`), y uno sí es de la tanda: **la hoja de la insulina** (`62-configuracion-insulinas`), porque el script todavía busca el campo "Nombre" en la lista, y ahora está en la hoja "Otra insulina". Esa hoja la revisé en el código.

### Resultado por propuesta

| Propuesta | Resultado | Dónde se ve |
|---|---|---|
| UX-173, Configuración como la del iPhone | **Cumplida.** Cuatro grupos de renglones iguales, nombre a la izquierda y valor a la derecha, todos los números en la misma columna; sin el bloque oscuro; el correo en gris y "Cerrar sesión" en "Cuenta"; el período con el menú del iPhone y "✓ Guardado" al lado del título del grupo. | `32-configuracion.png`, `32-configuracion-full.png`, `59-configuracion-grafico.png` |
| UX-174, Nombres comunes | **Cumplida.** Todos los textos de la tabla, sin segunda persona en los títulos. | Las mismas |
| UX-175, Ratio y alertas en una hoja | **Parcial.** La hoja, la dosis de ejemplo y la pregunta "¿Cambiar el ratio de 15 a 12?" están bien, pero el rótulo "Gramos de HC por unidad" se corta en dos renglones, y el error del campo queda fuera de la tarjeta, distinto de las hojas del rango (arreglos 1 y 2). | `35-configuracion-cambiar-ratio.png` |
| UX-176, Rango con "Mínimo" y "Máximo" | **Cumplida.** Un rótulo y un campo por renglón, nada se corta; el gráfico de ejemplo es más bajo, sin horas ni punto de "ahora", con "Ejemplo"; el error, debajo de su campo y dentro de la vista. | `60-configuracion-rango.png`, `61-configuracion-rango-error.png` |
| UX-177, Elegir la insulina | **Cumplida en el código, sin captura.** Tilde a la derecha, título fijo, "Otra…" en su propia hoja con "‹ Insulina rápida", "Nombre" sin texto de ejemplo y "Hasta 24 letras.". Falta actualizar el script para verla (arreglo 3). | `InsulinSheet.tsx` |
| UX-178, Los mismos nombres en toda la app | **Cumplida.** "Hoy" como título, "Alimentos" y "‹ Alimentos", "Buscar", "Comida", "Insulina", "Sin contar hidratos" y "Dosis calculada: **8,55** unidades", con el número igual que antes. | `10-hoy-comida-guardada.png`, `11-anotar.png`, `13-hidratos-desconocidos.png`, `14-alimentos.png`, `23-alimento-agregar-a-mano.png`, `27-comida-detalle.png` |

### Qué quedó bien

- **Configuración ya se ve como una pantalla de ajustes del iPhone**: se recorre de un vistazo, cada valor está en palabras a la derecha y no queda ninguna frase con campos en el medio. Los dos arreglos obligatorios de la tanda 3 desaparecieron.
- **Cambiar el ratio es más seguro que antes**: se cambia solo, viendo qué dosis da ("60 g de HC dan 5 unidades") y con la misma pregunta de confirmación.
- **Las hojas del rango** se leen sin desplazar, aun con el error abierto, y el gráfico de ejemplo ya no se confunde con la glucosa real.
- **Los nombres coinciden en toda la app**: el título de cada pantalla es el de su pestaña, y el detalle de una comida dice "Dosis calculada" sin mover el número.

### Hay que arreglar (obligatorio)

1. **El rótulo del ratio se corta en dos renglones** ("Gramos de HC por / unidad", `35-configuracion-cambiar-ratio.png`). Es la hoja del dato que más pesa en la dosis, y un texto cortado se ve descuidado justo ahí. Arreglo: el campo de las hojas de gramos ("Ratio" y "Alerta por alimento") pasa a ser más angosto, porque solo lleva un número corto y "g"; el de "Alerta de dosis" queda como está, porque lleva "unidades".
2. **El error del campo, siempre dentro de la tarjeta, debajo del campo.** En las hojas del rango va adentro (`61-configuracion-rango-error.png`); en las de "Dosis" va afuera, entre la tarjeta y la nota. Son hojas hermanas: el mismo error tiene que aparecer en el mismo lugar.
3. **Actualizar el script de capturas** para ver las hojas nuevas: la de la insulina (lista con la tilde y la hoja "Otra insulina" con un nombre escrito) y las de las dos alertas, que hoy no tienen captura. Sin eso, la próxima verificación no puede ver la mitad de lo nuevo.
4. **Con la letra agrandada, un valor nunca se corta con "…".** Hoy el valor de cada renglón se recorta si no entra; con la letra grande del iPhone, "1 unidad cada 15 g" podría verse "1 unidad cad…" y esconder el número del ratio. El valor tiene que pasar a un segundo renglón entero, como prometía el punto 5 de este informe.

#### Para implementar (obligatorios)

- 1: en `DoseSheet.tsx`, `boxClassName` por campo: `w-24` (96 px) para `carb_ratio_g_per_unit` y `max_item_grams_warning` (entra "1000 g" en `text-xl`); `w-[8.5rem]` para `max_dose_warning_units`. Con 96 px quedan unos 220 px para el rótulo. Se puede sumar `text-pretty` al `label`, para que si igual parte (letra agrandada), parta parejo.
- 2: en `DoseSheet.tsx`, mover el `FieldMessage` adentro del `div` de `group`, debajo de la fila del campo, con el mismo relleno que en `RangeSheet.tsx` (líneas 147 a 169), y que la nota (`groupNote`) quede fuera de la tarjeta, como en el rango.
- 3: `scripts/ux-screens/capture.ts`, estado `configuracion-insulinas` (línea 1791): tocar `radio` "Otra…", esperar `dialog` "Otra insulina" y escribir en "Nombre"; agregar `configuracion-insulinas-lista` (la hoja recién abierta, con la tilde) y `configuracion-alerta-dosis` (la hoja abierta con el campo enfocado). Actualizar la descripción (ya no hay "Listo").
- 4: en `src/components/styles.ts`, `valueRow.value` sin `truncate` (con `break-words`) y `valueRow.label` con `min-w-0` en lugar de `shrink-0` cuando el valor no entra; la regla es que ningún número de "Dosis" se recorte. El correo de "Cuenta" sí puede seguir con `truncate`.

### Opcional (elige el usuario)

**Lo que eligió el usuario** (2026-12-08): los tres recomendados (1 a 3) y dejar el 4 como está. Hechos, junto con los cuatro obligatorios.

1. **La nota de "Dosis" deja una palabra sola en el segundo renglón** ("No te / frenan.", `32-configuracion.png`). Recomiendo repartirla parejo en los dos renglones (o acortarla a "Las alertas te marcan lo que pase de estos valores, sin frenarte."). Es un detalle chico, pero es lo primero que se lee debajo de la dosis.
2. **El ratio se escribe de dos formas**: "1 unidad cada 15 g" en Configuración y "1 unidad cada 15 g de HC" en el detalle de una comida y en la hoja del ratio. Recomiendo "1 unidad cada 15 g de HC" en todos lados: entra en el renglón y es la forma que ya conoce la persona. Cambia el texto de UX-174 para ese renglón.
3. **En la hoja "Glucosa baja", el gráfico no dice el número que se está cambiando**: marca 80 y 170 (el rango), pero no 70, que es donde empieza el rojo. Recomiendo que en esa hoja el eje muestre solo el valor de la glucosa baja, para que se vea qué parte del dibujo mueve el campo.
4. **"Otra insulina" usa el rótulo arriba del campo**, mientras que las demás hojas de Configuración ponen el rótulo a la izquierda, en una tarjeta. Para un nombre largo está bien arriba (el campo necesita todo el ancho), así que recomiendo dejarlo como está.

#### Para implementar (opcionales)

- 1: `text-pretty` en `groupNote` (`styles.ts`), que sirve para todas las notas de grupo.
- 2: `doseRowValues` en `src/features/settings/fields.ts`, línea 73: sumar " de HC"; revisar que el renglón entre en 393 px sin cortarse (rótulo "Ratio" corto, entra).
- 3: `RangeSampleChart` con una prop `marks` (`'range' | 'lowLine'`) que pase a `ChartScale` qué rótulos mostrar; en `lowLine`, solo el valor de `range.lowLine` a la altura de la línea roja.

### Nada empeoró

En las demás pantallas (Hoy con lectura, Anotar, Historial, Alimentos, el detalle y las hojas de la glucosa) no hay cambios fuera de los textos de UX-178. El valor nuevo "Completar" (cuenta nueva, sin alerta de dosis) va en el color de advertencia, que contrasta bien sobre blanco (más de 9 a 1); ese estado no tiene captura.

### A probar en el iPhone

- La hoja del ratio con el teclado abierto: que se vean el campo, la dosis de ejemplo y "Guardar" (o la pregunta) sin cerrar el teclado.
- Con la letra agrandada (Ajustes, Accesibilidad, Tamaño del texto): que los valores de "Dosis" pasen a un segundo renglón sin "…" (después del arreglo 4).
- Tocar cualquier parte del renglón "Período predeterminado": que se abra el menú del iPhone.
- La hoja de la insulina: que el título quede fijo al desplazar la lista, y que "‹ Insulina rápida" vuelva con "Otra…" marcado si se guardó un nombre propio.
