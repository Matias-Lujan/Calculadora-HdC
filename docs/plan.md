# Calculadora de HdC — Plan de implementación

Este documento lleva las **mejoras** de la app, después del MVP descrito en [spec.md](spec.md). El spec define **qué** hace la app; este plan define **en qué orden** se hace y **cómo se sabe que cada parte está terminada**. Se actualiza a medida que se avanza.

Lo ya hecho (los criterios y las etapas del MVP, y las subsecciones de las mejoras terminadas) está en [historia.md](historia.md), que se lee solo cuando hace falta ese detalle. Este archivo se lee en cada sesión: tiene que quedar corto.

**Estado: MVP terminado y publicado sobre `prod`; se trabaja por mejoras (tabla de abajo). Las mejoras hasta M29, salvo M27, están terminadas y probadas en el iPhone (2026-12-17); sus subsecciones están en `historia.md`. El diseño y la UX quedan en pausa: el foco pasa a funcionalidades (2026-12-14). Desde el 2026-12-17 no se usan `dev` ni la versión de prueba (#229). M27 en curso (`mejora-otros-sensores`): Nightscout (PR #100) y Dexcom (PR #101 y #103) hechos, revisados y en `prod`; falta probar en el iPhone, y Dexcom con una cuenta real (el usuario no tiene). M14, el rediseño de la app, terminada (2026-12-22, PR #107 a #117; decisiones #237 a #248); la sesión de alimentos y la foto de la etiqueta siguió en M30: implementada (decisiones #250), falta probarla en el iPhone. M31 (cocido o crudo al anotar) mergeada (PR #123); su migración está en `prod`; falta probarla en el iPhone. M32 (un solo buscador de alimentos) implementada (PR #124), con su migración en `prod`; falta probarla en el iPhone. M33 (la glucosa, protagonista de Hoy) en curso (`mejora-glucosa-protagonista`): implementada y revisada con capturas; falta probarla en el iPhone.** Última actualización: 2027-01-01.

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
| M9 | **Imprescindible antes de abrir el registro**: cada usuario carga su propia cuenta de LibreLink en Ajustes (guardada cifrada en la base) y ve solo su glucosa. Reemplaza los secrets de un solo usuario de M8 | Pedido del usuario al acordar M8 (2026-11-27) | ✅ PR #93 |
| M10 | Gráfico de glucosa de las últimas 24 horas, para ver de un vistazo cómo viene el día. Las lecturas se guardan (solo 24 h) cuando la app consulta y con una tarea programada de respaldo | Pedido del usuario al probar M8 (2026-11-28) | ✅ PR #30 a #37 |
| M11 | Repensar la app: un análisis de producto a fondo de cómo era la app antes de la glucosa y cómo es ahora, y qué hay que cambiar. Cómo se navega y dónde va cada cosa (Inicio, glucosa, gráfico, historial), pensando en la "todo en uno". Puede mover el gráfico de M10 | Pedido del usuario al acordar M10 (2026-11-28); ampliado el 2026-11-28 | ✅ PR #57 |
| M12 | Rango de glucosa configurable: cada usuario elige en Configuración la franja verde (hoy fija en 80-170); el límite debajo del cual la línea va en rojo queda fijo en 70 (#119, #206) | Pedido del usuario al pedir la línea roja (2026-11-28) | ✅ Dentro de M19 (PR #81) |
| M13 | Gastar menos tokens: el implementer en partes chicas, modelo y esfuerzo por agente, el plan corto (con la historia aparte) y diffs acotados para el reviewer (decisiones #134) | Análisis del uso de tokens (2026-11-29) | ✅ PR #52 |
| M14 | Replantear la UI entera de la app, con el criterio de diseño senior e innovador del `ux-designer` (varios conceptos por pantalla, con bocetos) | Pedido del usuario al rediseñar el encabezado de Hoy (2026-11-29) | ✅ PR #107 a #117 |
| M15 | Ordenar el código sin cambiar lo que hace la app: sacar los caminos sin uso de "volver a Hoy" y partir `GlucoseChart.tsx` y `MealForm.tsx` (más de 1100 líneas cada uno) | Pedido del usuario de achicar el código (2026-11-29) | ✅ PR #60 |
| M16 | App más minimalista: la glucosa de Comida solo se lee (no abre el gráfico) y Hoy sin el ⓘ (#144) | Pedido del usuario con capturas del iPhone (2026-11-29) | ✅ PR #61 |
| M17 | Cargar todo fácil y rápido, desde el lugar del usuario: una comida, las unidades que se aplicó, solo la insulina sin comer, y una comida sin saber sus HC (comida comprada, sin pesar ni etiqueta) | Pedido del usuario (2026-11-29). Acordado: (1) un registro de solo insulina, con unidades y hora, sin alimentos; (2) "Comí" sin saber los HC: alcanza con anotar que comió y, si quiere, cuánto se aplicó; qué comió es opcional (sin foto, #145); la app no calcula dosis ni estima HC. Empieza con una revisión del `ux-designer` con bocetos | ✅ PR #62 |
| M18 | Insulina rápida y lenta: cada insulina se anota como rápida o lenta, y Hoy con un solo botón, "Anotar", para la comida y la insulina | Pedido del usuario al cerrar M17 (2026-12-01) | ✅ PR #68 |
| M19 | Configuración: entre otras cosas, el nombre de cada insulina (por defecto "Insulina rápida" e "Insulina lenta"; por ejemplo, el de su marca), para que la app los use en todas las pantallas | Pedido del usuario al probar M18 (2026-12-04): se trabaja toda la configuración junta, en una sesión nueva. Suma el período del gráfico, el máximo y el mínimo, y M12 (2026-12-07) | ✅ PR #81 y #82 |
| M20 | Glucosa al instante: al volver a la app, el número nuevo llega rápido, la lectura vieja no se ve como actual y el gráfico queda completo sin hueco | Pedido del usuario con capturas del iPhone (2026-12-04) | ✅ PR #69 |
| M21 | Identidad: que la app se vea robusta y confiable, no caricaturesca ni vieja, y un poco amigable | Pedido del usuario (2026-12-05); revisión 5 de UX | ✅ PR #71 |
| M22 | Ejercicio: cada entrenamiento del Apple Watch (app Fitness) anotado solo, con un atajo del iPhone, y visto en el gráfico de Hoy; no cambia la dosis | Pedido del usuario (2026-12-05) | ✅ PR #80 |
| M23 | Historial sin ruido visual: cada día con su fecha y el nombre del día, sin conteos, negrita ni líneas | Pedido del usuario con captura del iPhone (2026-12-07); revisión 7 de UX | ✅ PR #76 |
| M24 | Editar sin trabalenguas: "Editar" siempre a la vista, una hoja para editar la comida y su insulina juntas, y un solo detalle por anotación | Pedido del usuario (2026-12-09); revisión 12 de UX | ✅ PR #85 |
| M25 | Historial de la misma familia que las demás pantallas: los días en tarjetas por semana, cada día en su pantalla y filas con aire | Pedido del usuario con captura del iPhone (2026-12-12); revisión 13 de UX | ✅ PR #86 |
| M26 | Tablas de alimentos para elegir: la app trae las tablas de uso libre (empezando por la francesa, Ciqual: tiene ñoquis, ravioles y pizza) y cada usuario elige cuáles usa su buscador. Subir una tabla propia se descartó tras el análisis | Pedido del usuario (2026-12-14), para que la app sea de uso real; la comparación de tablas se hizo el 2026-11-28 (Ciqual, la mejor; la española y la italiana no se pueden copiar; la británica no tiene ñoquis) | ✅ PR #91 |
| M27 | Otros sensores: cada usuario conecta el suyo, de otras marcas y versiones (por ejemplo, Dexcom, y los que se leen por Nightscout) | Pedido del usuario (2026-12-14), a continuación de M9 | En curso (`mejora-otros-sensores`) |
| M28 | Más tablas para elegir: las de Alemania (BLS), Reino Unido (CoFID), Canadá (CNF) y los platos de Estados Unidos (FNDDS), cada una con su ajuste para que los HC queden sin fibra y en gramos | Pedido del usuario al cerrar M26 (2026-12-15); relevamiento en `analisis-m26.md` §11 | ✅ PR #92 |
| M29 | Textos del sensor: la pantalla "Sensor de glucosa" con textos comunes y los datos en renglones, como Ajustes del iPhone (hora de la última lectura y email de la cuenta) | Pedido del usuario con captura del iPhone (2026-12-15); revisión 15 de UX | ✅ PR #95 |
| M30 | Alimentos y la foto de la etiqueta: la parte del rediseño que faltaba, con foco en la pantalla donde se confirman los números que leyó la foto | La sesión 5 de M14 (`docs/ux/revision-18.md` §3), pedida por el usuario al cerrarla (2026-12-22) | En curso (`mejora-alimentos-foto-pantallas`): implementada, falta probarla en el iPhone |
| M31 | Elegir entre cocido y crudo al anotar un alimento que se cocina | Pedido del usuario con captura del iPhone (2026-12-26); revisión 24 de UX | PR #123 mergeado; falta probarla en el iPhone |
| M32 | Un solo buscador de alimentos: lo básico (banana, manzana, papa hervida) se encuentra siempre y aparece primero, sin elegir tablas | Pedido del usuario (2026-12-28) | PR #124; migración en `prod` (2026-12-28); falta probarla en el iPhone |
| M33 | La glucosa, protagonista de Hoy: el número al centro y mucho más grande, y el período junto al gráfico | Pedido del usuario con captura del iPhone (2027-01-01); revisión 26 de UX | En curso (`mejora-glucosa-protagonista`) |

### M33 — La glucosa, protagonista de Hoy

**Objetivo**: que al abrir la app lo primero que se vea sea la glucosa, sin que el gráfico pierda información.

Incluye (idea C ajustada de [revision-26.md](ux/revision-26.md); decisiones #257):
1. **El número** (UX-262): al centro de la franja de color y mucho más grande, con un solo renglón debajo para la flecha, la unidad, la hora y los avisos.
2. **El período** (UX-261): pasa de la franja al gráfico, con el aspecto de los otros selectores de la app.
3. **El eje del gráfico**: la misma escala y los mismos números de siempre, que se siguen leyendo todos aunque el gráfico sea un poco más bajo.

No incluye: cambios en los colores de nivel, en la escala ni en lo que dice VoiceOver.

**Terminada cuando**:
- [x] El usuario eligió la idea (2027-01-01).
- [x] Todos los casos (baja, muy alta, vieja, actualizando, con error, sin lectura, letra agrandada y pantalla chica) se ven como en los bocetos, con capturas.
- [ ] El usuario lo probó en el iPhone.

### M32 — Un solo buscador de alimentos

**Objetivo**: que cualquier comida de todos los días se encuentre a la primera, escrita como la escribe la gente.

**Diagnóstico (2026-12-28)**: los alimentos básicos ya están en `reference_foods`; falla cómo se buscan. Con la tabla de Estados Unidos apagada, "banana" y "papa hervida" no dan nada; Alimentos busca solo en los guardados por el usuario; "papas hervidas" no encuentra "Papa hervida"; y el orden alfabético pone compotas y tartas antes que la manzana. De unas 200 comidas comunes probadas, faltan pocas.

Incluye:
1. **Buscador**: busca siempre en todas las tablas (se va "Tablas de alimentos" de Configuración), entiende singular y plural, ignora palabras como "de" y "al", y ordena por parecido, con lo simple primero y sin repetidos.
2. **Lo que falta**: sumar los alimentos comunes que no están (leche, queso crema, jamón, cerveza y otros), desde las fuentes que ya se usan, con una migración.
3. **Alimentos**: el mismo buscador que en "Anotar". Cómo se ve lo define el `ux-designer`: idea A de [revision-25.md](ux/revision-25.md) (UX-256 a UX-259, decisiones #256).

No incluye: tablas nuevas ni cambios en el cálculo. La columna `user_settings.reference_tables` queda sin uso; se borra en otro PR, cuando la versión publicada ya no la lea.

**Terminada cuando**:
- [x] El usuario acordó el alcance (2026-12-28).
- [x] Una lista de comidas de todos los días, en un test, encuentra lo esperado entre los primeros resultados, en singular y en plural.
- [x] Alimentos y "Anotar" encuentran lo mismo.
- [x] La migración está en `prod` (2026-12-28).
- [ ] El usuario lo probó en el iPhone.

### M31 — Cocido o crudo al anotar

**Objetivo**: que quien pesa el arroz o los fideos antes de cocinarlos los pueda anotar así, sin hacer cuentas aparte.

Incluye (UX-255, idea A de [revision-24.md](ux/revision-24.md); decisiones #253):
1. La cuenta y la base: cada alimento de una comida guarda si se pesó cocido o crudo (hay una migración).
2. "Anotar" y "Editar": la elección dentro del campo, y la cuenta, el buscador y el historial con la palabra que corresponde.

**Terminada cuando**:
- [ ] Se puede elegir entre cocido y crudo, y los hidratos dan bien en los dos casos.
- [ ] Un alimento sin cuánto rinde se puede anotar, solo en crudo.
- [ ] Las comidas ya guardadas se ven y se editan igual que antes.
- [x] La migración está en `prod`.
- [ ] El usuario lo probó en el iPhone.

### M30 — Alimentos y la foto de la etiqueta

**Objetivo**: que en Alimentos, y sobre todo al confirmar lo que leyó la foto de una etiqueta, los números se puedan comparar con el paquete sin dudar.

Incluye:
1. **Diseño**: los estados de la foto en el script de capturas, la revisión del `ux-designer` con bocetos y la elección del usuario.
2. **Implementación** de lo elegido.

No incluye: cambiar cómo se lee la foto (la Edge Function y el modelo) ni el cálculo. Sigue vigente lo elegido en M14 (decisiones #237 a #248).

**Terminada cuando**:
- [x] El script de capturas muestra la espera, la confirmación y los errores de la foto.
- [x] El informe con los bocetos está en `docs/ux/` y la elección del usuario, anotada (2026-12-22).
- [ ] Lo elegido está implementado, verificado con capturas y probado en el iPhone.

**Diseño (2026-12-22, [revision-23.md](ux/revision-23.md))**: el usuario eligió la idea B (UX-250), primero una pantalla solo para comparar los números con la foto grande y después el resto del alimento, y las otras cuatro propuestas (UX-251 a UX-254). La lista, el alta a mano y la edición no cambian (decisiones #249).

**Implementación hecha** (2026-12-22, `mejora-alimentos-foto-pantallas`; decisiones #250): las cinco propuestas, en los tres pedidos de §4 del informe. Reviewer sin bloqueantes (se arregló que, en el detalle de un alimento, el dedo sobre la foto no desplazaba la página); verificación del `ux-designer` en §10 del informe, sin nada para arreglar. Nada para llevar a `prod`. **Sigue**: probar en el iPhone lo de §7 del informe, después del merge; con eso, la subsección pasa a `historia.md`.

### M27 — Otros sensores

**Objetivo**: que cada usuario vea la glucosa de su sensor, sea de la marca que sea, y no solo la de un FreeStyle Libre por LibreLink.

Incluye, en tandas, cada una en una sesión nueva (orden elegido por el usuario el 2026-12-18):
1. **Nightscout**: en "Sensor de glucosa", elegir de dónde se lee (LibreLink o Nightscout) y conectar Nightscout con su dirección y su clave de acceso. La glucosa, la flecha y el gráfico de 24 horas salen de ahí, igual que hoy con LibreLink. Nightscout es un servidor del usuario que reúne casi cualquier sensor (Libre 2 y 3, Dexcom, Medtronic, Eversense), que otras apps le suben.
2. **Dexcom**: conectar con la cuenta de Dexcom (la de Dexcom Share), como hoy con LibreLink.

No incluye: subir datos a Nightscout ni leer de ahí otra cosa que la glucosa (comidas, insulina); usar dos sensores a la vez.

**Terminada cuando**:
- [x] El usuario acordó el alcance (2026-12-18).
- [x] Nightscout se conecta en Configuración y su glucosa se ve en Hoy, en Comida y en el gráfico (tanda 1; PR #100, probado con `fetch` simulado y de punta a punta en `prod`).
- [x] Dexcom, igual (tanda 2; PR #101 y las pantallas, probado con `fetch` simulado; sin cuenta real).
- [ ] Llevada a `prod` y probada en el iPhone.

#### Plan de la tanda 1 (planner, 2026-12-18)

**Decisiones del usuario** (2026-12-18): un solo sensor a la vez (conectar Nightscout borra la cuenta y la sesión de LibreLink, y al revés; desconectar borra todo); se aceptan las dos claves de Nightscout, la principal del sitio (*API secret*) y una de acceso (*token*), y la clave es opcional; el usuario no tiene un sitio Nightscout, así que se prueba con `fetch` simulado y la prueba en el iPhone con Nightscout queda pendiente. La pantalla la diseña el `ux-designer` antes de la parte 6.

**Decisiones técnicas** (del planner): tabla nueva `nightscout_accounts` (no se generaliza `libre_accounts`), con la dirección y la clave cifradas juntas con `LIBRE_CREDENTIALS_KEY` y dato asociado `nightscout:<user_id>`; se extiende `glucose-latest` con un provider propio, `nightscout.ts`; API v1: `GET <base>/api/v1/entries/sgv.json?count=1` y, para el historial, `count=1500&find[date][$gte]=<ms>`; el API secret va como SHA-1 en hex en el encabezado `api-secret` (se guarda solo el SHA-1) y el token en `?token=`; al conectar se prueba como API secret y, si da 401, como token; `sgv` siempre en mg/dL, redondeado al entero, y menos de 39 se saltea; flechas: `DoubleUp`/`TripleUp`/`SingleUp` → subiendo rápido, `FortyFiveUp` → subiendo, `Flat` → estable, `FortyFiveDown` → bajando, `SingleDown`/`DoubleDown`/`TripleDown` → bajando rápido, otro → sin flecha; la dirección solo `https`, puerto 443, sin usuario ni IP ni nombres internos, y antes de cada llamada se resuelve el DNS y se rechaza una IP privada (si `Deno.resolveDns` no anda, se loguea `DNS_CHECK_SKIPPED` y no se llama; corregido por el reviewer, antes se seguía); `redirect: 'manual'`, 10 s y 2 MB como máximo; del historial se guarda una lectura por tramo fijo de 5 min, pedido desde `max(ahora − 24 h, graph_synced_at − 30 min)`, sin borrar las lecturas en vivo que cubre; sin espera después de un 401.

**Partes** (cada una, un pedido a un implementer; las 1 a 4 en una sesión, con tester y reviewer con Opus; la 5 y la 6, en otra):
1. `supabase/functions/glucose-latest/siteAddress.ts` (`parseSiteAddress`, `isPrivateAddress`, puros; los usa también la app) y `nightscout.ts` (`checkSite`, `readLatest`, `readHistory`; errores `BAD_CREDENTIALS`, `UNAVAILABLE`, `BAD_RESPONSE`), con tests.
2. `contract.ts` (acción `connect_nightscout` con `url` y `secret`; `source` y `site` opcionales en las respuestas de lectura), `credentials.ts` (`encryptNightscout`/`decryptNightscout`) y `sync.ts` (`oneEvery5Min`, `historySince`), con tests.
3. Migración `nightscout_accounts` (como `libre_accounts`: RLS sin políticas, solo `service_role`) y su bloque en `scripts/rls-check/check.ts`.
4. `index.ts`: leer de Nightscout si hay fila (si no, LibreLink); `BAD_CREDENTIALS` → `GLUCOSE_LOGIN_FAILED`, lo demás → `GLUCOSE_UNAVAILABLE`; `connect_nightscout`, el `connect` de Libre y `disconnect` con el borrado cruzado; la tarea recorre también Nightscout; logs nuevos solo con códigos (`NS_*`).
   - *Hecha (2026-12-18)*: el chequeo del DNS va dentro del `fetch` que recibe `nightscout.ts`, así corre antes de cada llamada (también la segunda prueba de la clave); la decisión es pura (`checkResolved` y `dnsErrorKind` en `siteAddress.ts`). Logs de más: `NS_ADDRESS_NOT_FOUND`, `DNS_FAILED <nombre>`, `NS_DELETE_FAILED` y `LIBRE_DELETE_FAILED`. Después del reviewer: si el DNS no se puede consultar, **no se llama** (falla cerrado, log `DNS_CHECK_SKIPPED`), y las IPv6 que llevan una IPv4 adentro se juzgan por ella (NAT64, 6to4) o se bloquean (NAT64 de uso local, Teredo). **Paso antes de mergear**: comprobar en `prod` que `Deno.resolveDns` anda en Supabase; conectar una dirección pública que no sea Nightscout tiene que loguear `NS_CONNECT_FAILED BAD_RESPONSE` (no `NS_ADDRESS_NOT_FOUND` ni `DNS_CHECK_SKIPPED`). Si aparece `DNS_CHECK_SKIPPED`, Nightscout no anda en ese entorno y hay que buscar otra forma de proteger la dirección antes de seguir.
5. La app sin pantallas: `src/lib/glucose.ts` y `errors.ts` (`source` y `site`, mensajes según el origen), `src/features/settings/` (`api.ts`, `queries.ts`, `sensor.ts`), con tests.
6. Pantallas, con el diseño de la revisión 16 (abajo).

**Diseño (2026-12-18, [revision-16.md](ux/revision-16.md))**: el usuario eligió el camino C, una hoja que pregunta de a una cosa (de dónde se lee; con Nightscout, la dirección, si pide clave y la clave; con LibreLink, compartir y la cuenta), con "Conectando…" y "Listo" al final ("ES GENIAL LA C"). Aprobó también lo que sumó el diseñador: LibreLink en pasos y el aviso de que el sensor no manda lecturas hace más de una hora; y "token" y "API_SECRET" en la ayuda de la clave (excepción a la regla 4). Propuestas UX-210 a UX-222; reemplazan a las del camino A, que quedan como antecedente. La parte 6 va en los **cuatro pedidos de §7 del informe**, cada uno a un implementer, en este orden y en una sesión nueva (pegando en cada pedido el texto de sus propuestas): (1) lo puro y los textos (`sensor.ts`, `errors.ts`, con tests); (2) la hoja y los pasos de Nightscout; (3) LibreLink en pasos, Conectando y Listo; (4) la pantalla y el renglón de Configuración (acá entra lo obligatorio que pidió el reviewer de la parte 5: pasar `source`). Al final, el reviewer sobre el conjunto; sin capturas de verificación, porque `dev` no existe. Docs: §6.8 del spec reescrita y una decisión nueva, como dice §7 del informe.

Avance (2026-12-18): partes 1 a 4 hechas, con tester (sin hallazgos) y reviewer con Opus (dos huecos de la protección de la dirección, arreglados: el DNS que no se puede consultar no llama, y los rangos IPv6 con una IPv4 adentro). Nada llevado a `prod` todavía. Sigue, en una sesión nueva: la parte 5 (implementer y reviewer), el `ux-designer` para la pantalla y la parte 6. Antes de mergear: migración y `glucose-latest` en `prod`, `rls-check` contra `prod` y la prueba del DNS de la nota de la parte 4.

**Parte 5 hecha** (2026-12-18, implementer): la lectura de la glucosa trae `source` y `site` (también en sus errores), opcionales; la app los expone junto con el email como "de dónde se lee" (el de un error gana al de la última lectura, y va entero, así no queda el email de LibreLink al lado de un sitio Nightscout). Los mensajes de error de la glucosa dependen del origen (Hoy ya los usa). Hay mutación para conectar Nightscout (dirección sin espacios en los bordes, clave tal cual, vacía si no hay; mismas invalidaciones que LibreLink; la clave sale de la caché como la contraseña) y la validación de la dirección reusa la de la función, así la app no manda una que la función rechaza. Para la parte 6: los textos del formulario de Nightscout (errores de la dirección y de conectar) son provisorios hasta que los vea el `ux-designer`; el campo de la clave necesita un tope de 256 caracteres (la función rechaza más); "Desconectar" ya borra los dos sensores (la mutación sigue llamándose como la de LibreLink). Reviewer (2026-12-18): sin hallazgos en lo hecho; **obligatorio en la parte 6**: `SensorConnected` y `connectionText` todavía no reciben el origen, así que con Nightscout dirían el texto de LibreLink ("Si la cambiaste en LibreLink…"); `SensorPage` les tiene que pasar `source` (de `useGlucoseOrigin`) y `glucoseErrorMessage` recibirlo.

**Parte 6, pedido 1 hecho** (2026-12-18, implementer): lo puro de la hoja (los pasos, la clave dentro de la dirección, el aviso de lecturas de más de una hora, el corte con "…" del sitio y "Revisar la clave" o "Revisar la contraseña") y los textos de UX-213 y UX-216 a UX-220, con tests; los provisorios de la parte 5 quedaron reemplazados. Ninguna pantalla cambió todavía, salvo "No entra", que ya dice "Revisar la contraseña". El texto de la clave en el link va con comillas tipográficas (“Pasarla a Clave”), no con «», por la regla de UX-73.

**Parte 6, pedido 2 hecho** (2026-12-18, implementer): la hoja de pasos (`SensorConnectSheet`) con el paso 1 y los tres de Nightscout (UX-211 a UX-214 y UX-217), todavía sin abrirse desde ninguna pantalla (pedido 4). Arranca en el paso 1 (con el sensor actual marcado, o ninguno) o solo en la clave ("Volver a conectar", con la dirección guardada). La hoja de "Anotar" suma un lugar en la franja de la ✕ para "‹ Atrás" y "Paso N de M". El error del servidor vuelve al paso de la clave o de la dirección según el código (función pura, con tests); lo demás, aviso rojo en el último paso. Provisorio hasta el pedido 3: LibreLink en el paso 1 lleva a pasos vacíos, la ✕ sigue mientras conecta y, al conectar, la hoja muestra solo "Nightscout conectado" con "Listo".

**Parte 6, pedido 3 hecho** (2026-12-18, implementer): la hoja suma LibreLink en dos pasos (compartir la glucosa, con "Ya lo hice", y la cuenta), "Conectando…" (sin ✕, Escape ni toque afuera) y el final: "Listo" con la última lectura a medida que llega, o "Falta un paso" si faltan aceptar las condiciones (UX-215, UX-216 y UX-217). "Volver a conectar" con LibreLink abre la hoja solo en la cuenta, con los campos vacíos. "Se borró …" sale si al tocar "Conectar" estaba guardado el otro sensor. La hoja sigue sin abrirse desde ninguna pantalla (pedido 4): la pantalla todavía usa el formulario viejo de LibreLink, que el pedido 4 borra junto con el aviso viejo de "LibreLink conectado".

**Parte 6, pedido 4 hecho** (2026-12-18, implementer): la pantalla y el renglón de Configuración (UX-210, UX-218 a UX-221). Sin sensor, "Conexión — No conectado", la nota y "Conectar sensor", que abre la hoja en el paso 1; con sensor, el grupo con el nombre del origen, "Sitio" o "Cuenta", el aviso de lecturas viejas (más de una hora, contra la hora de la última consulta) y las acciones ("Volver a conectar" solo con la clave o la contraseña rechazadas, "Cambiar de sensor o de sitio/cuenta" y "Desconectar", con su pregunta y su aviso según el origen). `glucose-latest` suma `address` (opcional) en las lecturas y errores de Nightscout, la dirección guardada sin la clave, para "Volver a conectar" sin perder la ruta; sin ella, la app usa `https://` y el nombre. Se borraron el formulario viejo de LibreLink y el aviso "LibreLink conectado". Casos resueltos sin el informe: con un problema de la cuenta no se marca la lectura vieja (gana su aviso); con Nightscout, un "Falta un paso" o "No comparte" (no deberían llegar) muestra el aviso genérico; si con Nightscout no vino el nombre del sitio, "Volver a conectar" abre el paso 1; al abrir la hoja se va el aviso verde de "desconectado"; al cerrarla, el foco vuelve al botón que la abrió, o al título si ya no está.

**Parte 6 revisada** (2026-12-18, reviewer sobre el conjunto): sin hallazgos importantes; spec §6.8 reescrita y decisión #232. Menores sin cambiar: chequeos de `pending` que no hacen nada dentro de los pasos (la vista de Conectando se dibuja antes).

**En `prod`** (2026-12-18): migración `nightscout_accounts` aplicada, `glucose-latest` desplegada y `rls-check` contra `prod` sin fallas. Prueba de punta a punta con el usuario descartable: una dirección pública que no es Nightscout da `NS_CONNECT_FAILED BAD_RESPONSE`; `localtest.me`, `NS_ADDRESS_BLOCKED`; un nombre que no existe, `NS_ADDRESS_NOT_FOUND`. Ningún `DNS_CHECK_SKIPPED`.

**DNS comprobado en `prod`** (2026-12-18, con una función de prueba que se borró enseguida, sin tocar `glucose-latest` ni la base): `Deno.resolveDns` anda en el runtime de Supabase. Un nombre con IPv4 y IPv6 da las dos; uno sin IPv6 (como `github.com`) da `NotFound` en AAAA, que se toma como sin registros, así que se puede llamar; uno que no existe da `NotFound` en las dos (`NS_ADDRESS_NOT_FOUND`); y `localtest.me` da `127.0.0.1` y `::1`, que se bloquean. El resolvedor prueba además el dominio interno de AWS cuando un nombre no existe, pero lo que devuelva pasa igual por el chequeo de IP privadas. Antes de mergear alcanza con la prueba de punta a punta (una dirección pública que no es Nightscout da `NS_CONNECT_FAILED BAD_RESPONSE`).

**Casos que el spec no cubre** (van a `decisiones.md` y al PR): si quedan las dos filas, gana Nightscout; de la dirección pegada se descartan la query y el `#`; sin esquema se le agrega `https://`; una lectura de Nightscout de hace días se muestra como vieja, sin error; `GLUCOSE_NOT_SHARED` y `GLUCOSE_ACTION_NEEDED` no se usan con Nightscout (si llegaran, la app dice "No se pudo leer la glucosa"); sin `source` en la respuesta, la app usa los mensajes de LibreLink; la app manda la dirección sin espacios en los bordes, no la normalizada (la normaliza la función).

#### Plan de la tanda 2, Dexcom (planner, 2026-12-18)

**Decisiones del usuario** (2026-12-18): la región se pregunta en la hoja ("fuera de Estados Unidos" o "en Estados Unidos"; Japón queda afuera); la tanda se divide en dos sesiones: esta, el servidor y la base (partes 1 a 5); la siguiente, la app, el diseño y las pantallas.

**Decisiones técnicas** (del planner): API no oficial de Dexcom Share (la de pydexcom y share2nightscout-bridge): servidores `share2.dexcom.com` (EE. UU.) y `shareous1.dexcom.com` (afuera), login en dos POST (`AuthenticatePublisherAccount` → account id, `LoginPublisherAccountById` → session id; el UUID en ceros es login fallido) y lecturas con `ReadPublisherLatestGlucoseValues` (`minutes` de 1 a 1440, `maxCount` hasta 288); la hora sale de `WT`; `Value` en mg/dL, redondeado y menos de 39 se saltea; las flechas como en Nightscout. Errores: contraseña o cuenta → `BAD_CREDENTIALS` (`GLUCOSE_LOGIN_FAILED`); bloqueo por intentos → `LOCKED`; sesión rechazada → se entra de nuevo una sola vez; lo demás → `GLUCOSE_UNAVAILABLE`. Después de un login fallido o un bloqueo, 15 minutos sin intentar (conectar no la respeta). La sesión se reusa hasta que Dexcom la rechaza. Una tabla, `dexcom_accounts`, con la cuenta cifrada (dato asociado `dexcom:<user_id>`) y la sesión adentro. Si quedan varias filas, gana Nightscout, después Dexcom y después LibreLink. Compartir apagado no se puede detectar (el login anda y la lista viene vacía).

**Partes** (cada una, un implementer; las 1 a 5 en esta sesión, con tester y reviewer con Opus):
1. `dexcom.ts` (login, `readLatest`, `readHistory`, errores), con tests.
2. `dexcomLatest.ts` (`latestDexcom` con la sesión y la espera, `connectDexcom`), con tests; copia la lógica de `latest.ts` sin tocar LibreLink.
3. `contract.ts` (acción `connect_dexcom` con `username`, `password` y `region`; `source: 'dexcom'` y `region` opcional en las lecturas) y `credentials.ts` (`encryptDexcom`/`decryptDexcom`), con tests.
4. Migración `dexcom_accounts` (RLS sin políticas, solo `service_role`) y su bloque en `scripts/rls-check/check.ts`.
5. `index.ts`: leer de Dexcom, conectar con el borrado cruzado de los otros sensores, `disconnect` y la tarea programada; el historial cada 15 min, nunca en una llamada que entró; logs `DX_*` sin datos de la cuenta.
Avance (2026-12-18): partes 1 a 5 hechas, con tester (sumó un control de cuántos pedidos hace una lectura; sin errores) y reviewer con Opus (sin errores en el código; faltaba la documentación: spec §7.1, §7.3 y §9.8, decisión #233 y la regla 1 de `CLAUDE.md`, hecha). Para la parte 6: a `glucoseErrorSchema` de `src/lib/glucose.ts` le falta `region` (ya exportado desde el contrato); con la cuenta bloqueada, conectar devuelve la hora para reintentar pero no la hace cumplir, así que el texto tiene que sugerir esperar, no prohibir; si entra pero la lectura falla, la app lo ve como "sin lecturas todavía".

**En `prod`** (2026-12-18): migración `dexcom_accounts` aplicada, `glucose-latest` desplegada, tipos regenerados y `rls-check` contra `prod` sin fallas. De punta a punta con el usuario descartable: una cuenta inventada da `GLUCOSE_LOGIN_FAILED` en las dos regiones (los servidores de Dexcom responden), una región que no existe da `INVALID_REQUEST`, y después la lectura sigue en `GLUCOSE_NOT_CONFIGURED` (no se guardó nada). Falta probar con una cuenta de Dexcom real (el usuario no tiene).

6. (Sesión siguiente) la app sin pantallas: `errors.ts`, `api.ts`, `queries.ts`, `sensor.ts`; antes, el `ux-designer` diseña los pasos de Dexcom en la hoja (Compartir con un seguidor, la región, la cuenta) y los textos de la pantalla; después, las pantallas.

**Diseño (2026-12-18, [revision-17.md](ux/revision-17.md))**: el usuario eligió el camino A: Dexcom en cuatro pasos como LibreLink (de dónde, compartir con "Ya lo hice", la región en su paso y la cuenta), y la ayuda de compartir vuelve al final de la hoja y en la pantalla mientras no llegue ninguna lectura. Propuestas UX-223 a UX-232; la UX-232 arregla los textos de qué se borra, que todavía suponen dos sensores. La parte 6 va en los **cinco pedidos de §8 del informe**, cada uno a un implementer, en ese orden y en una sesión nueva (pegando en cada pedido el texto de sus propuestas); el primero (los datos de la app) con reviewer. Al final, el reviewer sobre el conjunto; sin capturas de verificación. Docs: spec §6.8 y §6.9 y la decisión #234, como dice §8 del informe.

**Parte 6, pedido 1 (los datos de la app)**: hecho (2026-12-18). La app lee la región de Dexcom en las lecturas y en los errores, junto con el resto del origen, y conecta Dexcom; solo un login bueno cambia el sensor guardado (un error, también el de la cuenta bloqueada con su hora para reintentar, deja el anterior como estaba). Siguen los pedidos 2 a 5.

**Parte 6, pedido 2 (lo puro y los textos)**: hecho (2026-12-18, implementer). Los pasos de Dexcom en la hoja (compartir, región y cuenta), los errores de sus campos (solo vacíos: el usuario puede no ser un email), "Volver a conectar" solo en la cuenta con la región guardada, el nombre de cada sensor y todos los textos de UX-227 a UX-229, UX-231 y UX-232 (los avisos al conectar, la cuenta frenada con la hora redondeada al minuto, lecturas viejas, sin lecturas, contraseña rechazada en la pantalla y en Hoy, desconectar, la nota sin sensor y "se borra / se borró" según el sensor guardado), con tests. Ninguna pantalla cambió: salvo Hoy y la pantalla del sensor, que ya muestran el aviso de contraseña rechazada y el de lecturas viejas de Dexcom, las pantallas siguen usando los textos viejos hasta el pedido 4. Casos resueltos sin el informe: sin una hora válida, la cuenta frenada se muestra como "Dexcom no responde" (como LibreLink); con Dexcom, un "Falta un paso" o "No comparte" (no deberían llegar) es "No se pudo leer la glucosa".

**Parte 6, pedido 3 (los tres pasos de Dexcom)**: hecho (2026-12-18, implementer). Los pasos de compartir (con los dos pasos numerados, que se reusan en la pantalla del sensor), la región y la cuenta (UX-224 a UX-227 y UX-230), todavía sin usar; el aviso rojo de la cuenta, con "Cambiar la región", es un componente aparte que la hoja pone arriba de "Conectar", donde va el de los otros sensores, y la línea de qué se borra la sigue poniendo la hoja. El paso 1 ya muestra Dexcom primero (UX-223): hasta el pedido 4, elegirlo lleva a pasos vacíos.

**Parte 6, pedido 4 (la hoja)**: hecho (2026-12-18, implementer). La hoja conecta Dexcom en sus cuatro pasos (UX-224 a UX-228) y, con la región guardada, solo en la cuenta (UX-230, todavía sin abrirse así: lo hace el pedido 5). El aviso rojo arriba de "Conectar" trae "Cambiar la región" cuando corresponde; cambiar un campo o la región lo borra. "Al conectar, se borra…" y "Se borró…" nombran el sensor guardado antes, para los tres (UX-232). "Dexcom conectado" sin lecturas suma la ayuda gris en el recuadro. Casos resueltos sin el informe: el usuario y la contraseña de Dexcom van aparte de los de LibreLink, así que cambiar de sensor en el paso 1 no lleva la contraseña de uno al otro; volver a la región (con "Cambiar" o con el botón del aviso) sin cambiarla deja el aviso, que reaparece al volver a la cuenta, como con "Atrás" en los otros sensores.

**Parte 6, pedido 5 (la pantalla y el renglón)**: hecho (2026-12-18, implementer). La pantalla "Sensor de glucosa" y el renglón de Configuración nombran a Dexcom (UX-229, UX-231, UX-232): el grupo "Dexcom" con "Cuenta" (el usuario), el aviso ámbar y los dos pasos de compartir si está conectado sin ninguna lectura, "Volver a conectar" solo en la cuenta con la región guardada (sin la región, el paso 1), "Cambiar de sensor o de cuenta", la pregunta y el aviso de desconectar, la nota sin sensor y "Dexcom · Conectado/Revisar". Spec §6.8 al día con la pantalla y el renglón (la hoja con los pasos de Dexcom todavía no está en el spec). Casos resueltos sin el informe: el aviso de "sin lecturas" no sale mientras carga ni con un error (gana el de la cuenta o "No se pudo leer"); con Dexcom, un "No comparte" (no debería llegar) muestra el aviso genérico, sin los pasos de LibreLink.
