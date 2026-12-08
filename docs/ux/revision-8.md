# Revisión 8 de UX: los pasos del atajo de ejercicio, en Configuración

Pedido (2026-12-07): M22, tanda 4, "Instrucciones: los pasos para configurar el atajo, en Configuración". El usuario eligió que la persona consiga el atajo con un **link de iCloud ya armado**, que al instalarlo le pide la clave. Los pasos técnicos están en `docs/notas/atajo-ejercicio.md`, "Cómo se arma el atajo que se comparte". El link todavía no existe: las propuestas le dejan su lugar.

Capturas de hoy: `scripts/ux-screens/out/rev8-config/32-configuracion.png` (lo que entra en pantalla) y `32-configuracion-full.png` (la pantalla entera; la barra de abajo aparece en el medio porque la captura completa pega la barra fija donde estaba, no es un error de la app).

Bocetos (HTML sin dependencias, del ancho de un iPhone):
- `docs/ux/bocetos/m22-instrucciones-1.html`: el concepto recomendado (C), en tres momentos.
- `docs/ux/bocetos/m22-instrucciones-2.html`: los otros dos caminos (A y B).

Las propuestas siguen desde la última usada (UX-152, revisión 7).

## 1. Resumen

**Decisión del usuario (2026-12-07)**: "El que sea más fácil para el usuario": el **concepto C**, con UX-153 a UX-156.

1. **UX-153, Ejercicio con su propia pantalla**: en Configuración, "Ejercicio" pasa a ser un solo renglón que dice cómo está ("Último: Correr, hoy 18:52") y abre una pantalla con los pasos. Configuración no se alarga por algo que se hace una sola vez.
2. **UX-154, Cinco pasos numerados, cada uno con su botón**: instalar Actions, copiar la clave, agregar el atajo, probarlo y dejarlo andando solo. Todos a la vista, en orden, con un solo botón principal: "Abrir el atajo".
3. **UX-155, La app avisa cuando funcionó**: al volver de Atajos después de probarlo, el paso 4 dice "Llegó. Correr, hoy de 18:10 a 18:52". La persona no tiene que ir a buscar al gráfico si salió bien.
4. **UX-156, "Generar otra clave" dice qué hacer después**: hoy avisa que el atajo deja de andar, pero no cómo arreglarlo; el texto nuevo lo dice.
5. **UX-157, "Ratio" en lugar de "Tu ratio"**: el título queda como en las otras apps y como las demás tarjetas.

## 2. Identidad y sistema visual

No cambia: sigue el concepto D de la revisión 5 (azul tinta sobre blanco cálido, letra del iPhone, bordes finos, sin sombras en tarjetas). Esta revisión suma dos piezas que se reusan en cualquier explicación por pasos que venga después:

- **El número de paso**: un cuadradito azul claro con el número en azul, de la misma familia que las marcas del gráfico (cuadrado, no círculo). Ordena sin gritar.
- **La lista de pasos**: una sola tarjeta blanca con los pasos uno abajo del otro, separados por una línea fina que empieza donde empieza el texto (como las listas del iPhone), no cinco tarjetas sueltas. Menos bordes, menos ruido visual.

El aviso de "llegó" usa el verde de guardado: es exactamente eso, algo que llegó y quedó guardado. El violeta del ejercicio sigue siendo solo de los gráficos (UX-143).

### Para implementar

- Número de paso: `flex size-7 items-center justify-center rounded-lg bg-accent-soft text-sm font-semibold text-accent tabular-nums`, `aria-hidden` (el número va en el texto que lee VoiceOver, ver UX-154). `accent` sobre `accent-soft`: 9,2:1.
- Lista: `card` sin padding propio, cada paso `grid grid-cols-[28px_1fr] gap-x-3 p-4`; separador `before:` con borde `line` desde 56 px (16 de margen + 28 del número + 12). Es una `<ol>`.
- Título de sección arriba de la lista, como los de la hoja Anotar (UX-132): `text-xs font-semibold uppercase tracking-wide text-ink-soft`.
- Aviso de llegó: `rounded-control bg-success-soft text-success`, ícono de tilde. `success` sobre `success-soft`: 5,7:1. En oscuro, los mismos tokens.
- Título del paso `text-base font-semibold`; explicación `text-sm text-ink-soft` (6,5:1 sobre `paper`, más sobre `surface`).

## 3. Propuestas

### UX-153 — Ejercicio con su propia pantalla

**Pantallas**: Configuración (`out/rev8-config/32-configuracion-full.png`), tarjeta "Ejercicio".

**Qué se observa**: la tarjeta tiene hoy la clave y "Crear clave", y una frase que nombra "el atajo del iPhone" sin decir qué es ni cómo se consigue. Para armarlo hacen falta cinco pasos, tres de ellos en otras apps (App Store, Atajos), con ida y vuelta. Si los cinco pasos entran en la tarjeta, Configuración pasa a ser casi toda una explicación que se usa una sola vez, arriba de "Cuenta".

**Por qué importa**: una configuración de varios pasos que se hacen afuera de la app necesita estar a la vista entera, para volver y encontrar dónde ibas (GOV.UK, [Step by step navigation](https://design-system.service.gov.uk/patterns/step-by-step-navigation/): pasos numerados para un recorrido con principio y fin, en orden). Que el sistema diga en qué estado está es la primera heurística de Nielsen ([visibilidad del estado](https://www.nngroup.com/articles/ten-usability-heuristics/)). Shopify recomienda que las guías de configuración sean cortas (no más de cinco pasos) y que la app marque sola lo que puede comprobar ([Shopify, onboarding](https://shopify.dev/docs/apps/design/user-experience/onboarding)).

**Tres caminos** (bocetos en `m22-instrucciones-1.html` y `-2.html`):

| | Qué es | Qué gana | Qué arriesga |
|---|---|---|---|
| **A, seguro: los pasos en la tarjeta** | La tarjeta "Ejercicio" crece con los cinco pasos. Cuando llega el primer entrenamiento se achica: el último recibido, la clave y "Ver los pasos" en una hoja. | Nada nuevo para aprender; todo en Configuración. | La primera vez, Configuración se vuelve larga y el ratio y las alertas quedan perdidos arriba de una receta. Dos versiones de la misma tarjeta (larga y corta) que mantener. |
| **B, audaz: un paso por pantalla** | Un asistente de cinco pantallas, con barra de progreso, el número grande, un dibujo de lo que se ve en el iPhone y botones que dicen qué hiciste ("Ya lo agregué"). Toma la idea de emparejar un reloj o agregar una tarjeta a la billetera del iPhone. | Foco total en un paso; el dibujo ayuda a quien nunca usó Atajos. | Hay que salir de la app en tres pasos y volver: si la app se recarga al volver, hay que recordar en qué paso ibas. No se ve el recorrido entero (NN/g, [Wizards](https://www.nngroup.com/articles/wizards/): ocultan el contexto y se pierden si se interrumpen). Los dibujos de iOS envejecen con cada versión. Es lo que más cuesta hacer. |
| **C, rompe la forma: renglón con estado y pantalla propia** (recomendado) | En Configuración, un solo renglón "Ejercicio" con un segundo renglón que cambia solo. Abre la pantalla "Ejercicio": los cinco pasos a la vista, cada uno con su botón, y arriba el último entrenamiento recibido cuando ya hay alguno. | Configuración queda corta y prolija. Los pasos se ven todos y en orden, así que al volver de Atajos se encuentra enseguida el que sigue. El renglón responde "¿esto anda?" sin entrar. | Una pantalla más (y una ruta). Un toque más para ver la clave, que se usa una vez. |

**Recomendación: C.** Es el que menos ruido le suma a Configuración, la pantalla que más se usa de las de ajuste (el ratio), y el que mejor acompaña el ida y vuelta con Atajos. De B se toma la idea de que los botones digan exactamente qué hacen ("Abrir el atajo", no "Siguiente"). El dibujo de B queda descartado por ahora: si en la prueba en el iPhone alguien se pierde en Atajos, se suma uno solo, en el paso 5, que es el más difícil.

**El renglón en Configuración** (en el lugar de la tarjeta de hoy, antes de "Cuenta"): título "Ejercicio" y, abajo, en gris, una de tres frases:
- sin clave: "Tus entrenamientos del reloj, en el gráfico";
- con clave y ningún entrenamiento recibido: "Todavía no llegó ningún entrenamiento";
- con alguno: "Último: Correr, hoy 18:52" (el nombre como en el gráfico; la hora es la de fin; "hoy", "ayer" o "05/12" según el día).

**La pantalla "Ejercicio"**: "‹ Configuración", título "Ejercicio", una frase de presentación en gris: "Cada entrenamiento del Apple Watch aparece solo en el gráfico de Hoy. Se configura una vez, en este iPhone. No cambia la dosis." Después, si ya llegó alguno, la tarjeta "Último entrenamiento recibido · Correr, hoy de 18:10 a 18:52" (UX-155). Después, el título de sección "Cómo se configura" y los pasos (UX-154). Al final, "Generar otra clave" como botón de texto (UX-156).

**Prioridad**: Uso diario. **Esfuerzo**: M. **Depende de**: nada. **Cambia el spec**: §6.8 ("Tarjeta Ejercicio": pasa a renglón con estado y pantalla propia) y la lista de qué pestaña marca cada pantalla (§6.12, la pantalla nueva marca Hoy, como Configuración).

#### Para implementar

- Ruta nueva `/settings/exercise` (pantalla `ExercisePage.tsx` en `src/features/settings/pages/`), con su error boundary como las demás; en `src/lib/appTabs.ts`, marca Hoy.
- El renglón en `SettingsPage`: `card` con `p-0`, un `Link` de toda la tarjeta (`min-h-14 px-4 py-2 flex items-center gap-3`), título `text-xl font-semibold`, segunda línea `text-sm text-ink-soft`, `ChevronRight` en `text-line-strong`. Nombre accesible: "Ejercicio, Último: Correr, hoy 18:52".
- La clave, "Copiar", "Crear clave" y "Generar otra" se mudan de `WorkoutKeyCard.tsx` a la pantalla nueva (el paso 2 y el final). `WorkoutKeyCard` pasa a ser el renglón.
- El último entrenamiento: una lectura nueva en `src/features/settings/api.ts` (`workouts`, del usuario, ordenado por fin, el primero; la RLS ya lo permite) y su hook en `queries.ts`. Se vuelve a leer al volver a la app (`visibilitychange`), como el gráfico. El nombre sale de `src/lib/workoutText.ts`; las horas, con `Intl.DateTimeFormat` en Buenos Aires.

### UX-154 — Cinco pasos numerados, cada uno con su botón

**Pantallas**: la pantalla "Ejercicio" de UX-153 (boceto `m22-instrucciones-1.html`, segundo teléfono).

**Qué se observa**: no hay pasos todavía. Lo que la persona tiene que hacer mezcla tres apps y nombres que no conoce ("Actions", "automatización").

**Por qué importa**: cada paso tiene que decir qué se hace, en una frase, con la palabra exacta que se va a encontrar en el iPhone (GOV.UK, [Step by step navigation](https://design-system.service.gov.uk/patterns/step-by-step-navigation/): el texto de cada paso, solo el contexto imprescindible para hacerlo). Un solo botón principal por pantalla marca el paso que más importa (Refactoring UI, jerarquía de acciones). Lo que la app puede abrir, lo abre con un botón, en vez de pedirle a la persona que lo busque (Krug, *Don't Make Me Think*).

**La propuesta**, textos exactos:

1. **Instalá la app Actions**
   "Es gratis. Abrila una vez y, cuando te lo pida, dejala ver tus entrenamientos."
   Botón secundario: **Abrir el App Store** (con la flechita de "se abre afuera").
2. **Copiá tu clave**
   "La vas a pegar en el paso 3."
   La clave, como hoy (letra de máquina de escribir, seleccionable) y el botón secundario **Copiar** ("Copiada" un par de segundos).
   Sin clave todavía: en lugar de la clave y "Copiar", "Primero creá tu clave." y el botón secundario **Crear clave**.
3. **Agregá el atajo**
   "Tocá «Agregar atajo» y, cuando te pida la clave, pegala."
   Botón principal (el único de la pantalla): **Abrir el atajo** (con la flechita).
4. **Probalo una vez**
   "En la app Atajos, tocá «Ejercicio a Calculadora HdC». Si te pide permiso para ver Salud o para conectarse, elegí «Permitir siempre»."
   Abajo, en gris, con un relojito, mientras no llegó ninguno: "Si entrenaste en las últimas 24 horas, cuando vuelvas lo vas a ver acá." (UX-155).
5. **Hacé que corra solo**
   "En Atajos, en Automatización, creá estas dos con el atajo y elegí «Ejecutar de inmediato»:"
   Dos recuadros finos:
   - **Al terminar un entrenamiento** · "Entrenamiento → Termina → Cualquiera"
   - **Al abrir WhatsApp** · "Manda lo que quedó pendiente si el iPhone estaba bloqueado. Sirve cualquier app que abras seguido."

Notas sobre los textos:
- El paso 4 insiste en "Permitir siempre" porque, si no se acepta ahí, la automatización falla sin avisar (nota de la tanda 1). Es el error más probable y el más silencioso.
- "Sirve cualquier app que abras seguido": WhatsApp es la del usuario; a otra persona le puede servir Instagram o Mail. La persona decide.
- Los nombres de Atajos en castellano ("Automatización", "Ejecutar de inmediato", "Termina", "Cualquiera", "Permitir siempre") hay que confirmarlos en un iPhone en español antes de publicar: Apple no los publica en su manual (ver §5).

**Mientras no exista el link de iCloud**: la pantalla no se publica en `prod`. En `dev`, el paso 3 va sin botón y con "Pronto vas a poder agregarlo desde acá." en gris, para poder revisar el resto.

**Prioridad**: Uso diario. **Esfuerzo**: S (con UX-153 hecha). **Depende de**: UX-153. **Cambia el spec**: §6.8 (los pasos); cierra "Los pasos para armar el atajo llegan en otra tanda".

#### Para implementar

- `<ol>` con cada paso como `<li>`; el número va visible en el cuadradito (`aria-hidden`) y la lista ordenada le da el número a VoiceOver ("1 de 5").
- Títulos de paso `h3` dentro de la sección `h2` "Cómo se configura" (visualmente, el título chico en mayúsculas).
- Botones: "Abrir el App Store" y "Copiar"/"Crear clave", `button.secondary w-full mt-3`; "Abrir el atajo", `button.primary w-full mt-3`. Los dos que salen son `<a href target="_blank" rel="noopener">` con `ExternalLink` (o `ArrowUpRight`) de Lucide al lado del texto, `size-[18px]`, `aria-hidden`.
- Link del App Store: `https://apps.apple.com/app/id1586435171` (Actions, gratis; pide iOS 26 o posterior, según [la página de Actions](https://sindresorhus.com/actions)).
- Link del atajo: una constante única (por ejemplo `WORKOUT_SHORTCUT_URL` en `src/lib/`), vacía hasta tenerlo; si está vacía, el paso 3 muestra la frase de "Pronto" y no el botón.
- Recuadros del paso 5: `rounded-control border border-line px-3 py-2.5 text-sm`, título `font-semibold text-ink`, detalle `text-ink-soft`; separados `gap-2`.
- Explicación de cada paso: `mt-1 text-sm text-ink-soft`.

### UX-155 — La app avisa cuando funcionó

**Pantallas**: la pantalla "Ejercicio" (boceto `m22-instrucciones-1.html`, tercer teléfono) y el renglón de Configuración.

**Qué se observa**: hoy, para saber si el atajo anda, hay que entrenar e ir al gráfico de Hoy a buscar el telón violeta. Si no aparece, no hay ninguna pista de qué falló.

**Por qué importa**: la persona termina de configurar en otra app y vuelve; lo primero que necesita es saber si salió bien (Nielsen, visibilidad del estado; Shopify, marcar solo lo que se puede comprobar). La app sabe una sola cosa de verdad: si le llegó algún entrenamiento y cuál fue el último. Eso, y nada más, es lo que muestra: no dice "funcionando", porque si pasaron días sin entrenar no lo sabe.

**La propuesta**:
- **Arriba de la pantalla**, cuando ya llegó alguno: una tarjeta con tilde verde, "Último entrenamiento recibido" y, en gris, "Correr, hoy de 18:10 a 18:52".
- **En el paso 4**: mientras no llegó ninguno, la línea gris "Si entrenaste en las últimas 24 horas, cuando vuelvas lo vas a ver acá.". Si el primero llega con la pantalla abierta (la persona vuelve de Atajos), esa línea cambia por un recuadro verde: "**Llegó.** Correr, hoy de 18:10 a 18:52. Ya está en el gráfico de Hoy.", justo donde está mirando. Si ya había entrenamientos al abrir la pantalla, el paso 4 queda solo con su texto.
- **En Configuración**, el segundo renglón de "Ejercicio" (UX-153).

**Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: UX-153. **Cambia el spec**: §6.8.

#### Para implementar

- La tarjeta de arriba: `card flex gap-3`, ícono `Check` en un cuadradito `size-7 rounded-lg bg-success-soft text-success`; aparece con `enter`.
- El aviso del paso 4: estado local "no había ninguno al abrir" y "ahora hay"; `role="status"` para que VoiceOver lo diga al aparecer; `rounded-control bg-success-soft text-success px-3 py-2.5 text-sm`, con `enter`.
- No se muestran datos de salud en la consola (regla de `CLAUDE.md`).

### UX-156 — "Generar otra clave" dice qué hacer después

**Pantallas**: la confirmación de "Generar otra" (hoy en la tarjeta; con UX-153, al final de la pantalla "Ejercicio").

**Qué se observa**: la confirmación dice "El atajo deja de mandar tus entrenamientos hasta que pegues la nueva." pero no dónde pegarla. Con el atajo instalado desde el link, la tentación es volver a tocar "Abrir el atajo": eso agrega un **segundo** atajo, y las automatizaciones siguen apuntando al viejo, con la clave vieja. Falla sin avisar.

**Por qué importa**: ayudar a recuperarse de un error es una heurística de Nielsen ([n.º 9](https://www.nngroup.com/articles/ten-usability-heuristics/)); un aviso que dice qué pasa pero no qué hacer deja a la persona sola.

**La propuesta**, textos exactos:
- Botón de texto al final de la pantalla: **Generar otra clave** (antes "Generar otra", que sin la clave al lado no se entiende).
- Confirmación: "**¿Generar otra clave?**" / "El atajo deja de mandar tus entrenamientos hasta que le pongas la nueva: en Atajos, mantené apretado «Ejercicio a Calculadora HdC», tocá «Editar» y cambiá la clave vieja por la nueva." Botones "Generar otra" y "Cancelar", como hoy.

**Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: UX-153 (el lugar). **Cambia el spec**: §6.8 (el texto de la confirmación).

#### Para implementar

- `button.text` "Generar otra clave", fuera de la tarjeta de pasos, `mt-2`. Mismo `Confirmation` de hoy. "Editar" a confirmar en el iPhone en español (§5).

### UX-157 — "Ratio" en lugar de "Tu ratio"

**Pantallas**: Configuración (`out/rev8-config/32-configuracion.png`).

**Qué se observa**: la primera tarjeta se llama "Tu ratio"; las demás, "Alertas", "Ejercicio", "Cuenta". El posesivo es el único y rompe la serie.

**Por qué importa**: los títulos van como en las otras apps, sin personalizar (pedido del usuario); la coherencia entre títulos hermanos ayuda a leer la pantalla de un vistazo (Nielsen, [consistencia](https://www.nngroup.com/articles/ten-usability-heuristics/)).

**La propuesta**: el título pasa a **Ratio**. El renglón "1 unidad cada [15] g de HC" y el ejemplo no cambian.

**Prioridad**: Pulido. **Esfuerzo**: S. **Depende de**: nada. **Cambia el spec**: §6.8, si lo nombra.

### Pasada de detalle sobre Configuración (sin propuesta aparte)

- Lo que entra sin desplazar es justo el ratio y las alertas, con "Guardar" asomando detrás de la barra de abajo. Está bien: es lo que se cambia; con UX-153, debajo de "Guardar" queda un renglón y "Cuenta", y la pantalla entera entra en poco más de una vista.
- "Guardar" está entre "Alertas" y "Ejercicio": con la tarjeta de ejercicio grande de hoy, no queda claro si guarda también la clave. Con el renglón de UX-153 deja de haber duda.
- El texto de la tarjeta "Ejercicio" de hoy va en letra de cuerpo (más grande que las explicaciones de las otras tarjetas, que van en chico y gris). Con UX-153 desaparece; en la pantalla nueva, todas las explicaciones van en chico y gris.

## 4. Flujos

**Configurar el ejercicio por primera vez.**
- Hoy: en Configuración, "Crear clave" y "Copiar". No dice qué es el atajo, de dónde se saca ni que hace falta otra app. Sin ayuda, no se puede.
- Con las propuestas: Configuración → "Ejercicio · Tus entrenamientos del reloj, en el gráfico" → la pantalla con cinco pasos. Abre el App Store (paso 1), vuelve, crea y copia la clave (2), toca "Abrir el atajo" y la pega (3), lo corre en Atajos (4) y, al volver, ve "Llegó. Correr…" en el mismo paso. Crea las dos automatizaciones (5) con los nombres exactos a la vista. A la próxima vez que entra a Configuración, el renglón dice "Último: Correr, hoy 18:52".

**Saber si el atajo sigue andando (semanas después).**
- Hoy: buscar el telón violeta en el gráfico de un día con entrenamiento.
- Con las propuestas: lo dice el renglón de Configuración, sin entrar.

**Cambiar la clave (por ejemplo, porque se compartió una captura).**
- Hoy: "Generar otra" avisa que el atajo deja de andar, sin decir cómo arreglarlo.
- Con las propuestas: la confirmación dice exactamente dónde cambiarla en Atajos, y el paso 2 ya muestra la nueva con "Copiar".

**Las tareas de todos los días** (cargar una comida, la foto de una etiqueta, el historial, corregir una cantidad, cambiar el ratio): esta revisión no las toca. Cambiar el ratio sigue igual, arriba de todo en Configuración, y la pantalla queda más corta.

## 5. A probar en el iPhone

- **Los nombres de Atajos en castellano**: "Automatización", "Ejecutar de inmediato" (o "Ejecutar inmediatamente"), "Termina", "Cualquiera", "Permitir siempre", "Editar" y "Agregar atajo". Si alguno no coincide, se cambia el texto del paso por el que muestra el iPhone; si el iPhone del usuario está en inglés, los pasos se escriben igual en castellano (es lo que verá la mayoría).
- **Abrir el atajo desde la app instalada**: que el link de iCloud abra Atajos y no una página de Safari dentro de la app. Si abre Safari, hay que tocar "Obtener atajo": se agrega esa palabra al paso 3.
- **La pregunta al instalar**: que pida la clave con "Pegá la clave de Configuración → Ejercicio" y que pegar funcione con un toque largo.
- **Volver de Atajos**: que la pantalla "Ejercicio" siga en el mismo lugar (no se recargue arriba de todo) y que el aviso "Llegó" aparezca sin tocar nada. Si la app se recarga y vuelve arriba, recomiendo que la tarjeta de arriba (UX-155) diga lo mismo que el aviso del paso 4.
- **Actions pide iOS 26**: en un iPhone más viejo, el App Store no deja instalarla. Si pasa, se suma al paso 1 "Necesita iOS 26 o posterior".
- **Modo oscuro**: el cuadradito del número y el aviso verde.
- **Letra agrandada**: que los títulos de los pasos y los recuadros del paso 5 pasen a dos renglones sin cortarse.

## 6. Fuentes consultadas

- GOV.UK Design System, [Step by step navigation](https://design-system.service.gov.uk/patterns/step-by-step-navigation/).
- Nielsen Norman Group, [10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) y [Wizards: Definition and Design Recommendations](https://www.nngroup.com/articles/wizards/).
- Shopify, [Onboarding (setup guides)](https://shopify.dev/docs/apps/design/user-experience/onboarding).
- Appcues, [Checklist best practices](https://docs.appcues.com/checklist-best-practices).
- Sindre Sorhus, [Actions](https://sindresorhus.com/actions) (App Store, precio y versión mínima de iOS).
- Apple, [Manual de uso de Atajos: automatizaciones](https://support.apple.com/es-lamr/guide/shortcuts/apdfbdbd7123/9.0/ios/26) (confirma "Automatización" y "Crear automatización personal"; no publica los nombres de las opciones de ejecución).
- `docs/notas/atajo-ejercicio.md` (tanda 1 y "Cómo se arma el atajo que se comparte").

## 7. Verificación (tanda 4, 2026-12-07)

Capturas en `scripts/ux-screens/out/m22-t4/` (claro) y `m22-t4-oscuro/`, estados `configuracion`, `ejercicio` y `ejercicio-recibido`, comparadas con `m22-instrucciones-1.html`.

| Propuesta | Resultado | Dónde se ve |
|---|---|---|
| UX-153 | Cumplida | `32-configuracion-full.png`: "Ejercicio" es un renglón con flecha ("Tus entrenamientos del reloj, en el gráfico"), antes de "Cuenta". `33-ejercicio-full.png`: pantalla propia con "‹ Configuración", título y la frase de presentación. |
| UX-154 | Cumplida | `33-ejercicio-full.png`: los cinco pasos numerados, con los textos del informe; paso 2 sin clave con "Primero creá tu clave." y "Crear clave"; paso 3 con "Pronto vas a poder agregarlo desde acá." (esperado: el link todavía no existe); recuadros del paso 5. Lista ordenada y títulos de paso en el código. |
| UX-155 | Cumplida (lo capturable) | `34-ejercicio-recibido-full.png`: tarjeta con tilde verde "Último entrenamiento recibido · Correr, hoy de 19:49 a 20:31" y el paso 4 sin la línea del relojito. El aviso "Llegó." (con `role="status"`) y el renglón "Último: …" de Configuración están en el código; no hay estado de captura para ellos. |
| UX-156 | Cumplida (en el código) | "Generar otra clave" como botón de texto fuera de la tarjeta y la confirmación con el texto exacto. El usuario de demo no tiene clave, así que no se ve en las capturas. |
| UX-157 | Cumplida | `32-configuracion.png`: "Ratio". |

**Pasada de detalle**: márgenes iguales a los dos lados, números de paso alineados con el título, separación pareja entre pasos, explicaciones en chico y gris en toda la pantalla; en oscuro, los cuadraditos de número, los recuadros y el texto gris se leen bien. Nada empeoró en Configuración. Sin arreglos obligatorios.

**Observaciones menores** (no bloquean): `ejercicio-recibido` muestra un entrenamiento recibido sin clave creada, una combinación que en la vida real no pasa (es la demo); conviene que el script cree la clave en ese estado para capturar también "Copiar" y "Generar otra clave", y sumar un estado con el aviso "Llegó.". **Arreglado** (2026-12-08): `ejercicio-recibido` muestra una clave inventada en el navegador (sin escribir en la base), con "Copiar" y "Generar otra clave", y el estado nuevo `ejercicio-llego` abre la pantalla sin entrenamientos, hace llegar uno y muestra "Llegó." en el paso 4.

**A probar en el iPhone**: volver de Atajos con la pantalla abierta y ver que aparezca "Llegó." sin tocar nada; "Copiar" y el "Copiada"; la confirmación de "Generar otra clave" con el teclado y VoiceOver; "Abrir el App Store" abre la ficha de Actions.
