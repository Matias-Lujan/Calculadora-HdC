# Calculadora de HdC — Plan de implementación

Este documento lleva las **mejoras** de la app, después del MVP descrito en [spec.md](spec.md). El spec define **qué** hace la app; este plan define **en qué orden** se hace y **cómo se sabe que cada parte está terminada**. Se actualiza a medida que se avanza.

Lo ya hecho (los criterios y las etapas del MVP, y las subsecciones de las mejoras terminadas) está en [historia.md](historia.md), que se lee solo cuando hace falta ese detalle. Este archivo se lee en cada sesión: tiene que quedar corto.

**Estado: MVP terminado y publicado sobre `prod`; se trabaja por mejoras (tabla de abajo). M11 y M17 a M23 terminadas y probadas en el iPhone (2026-12-08); sus subsecciones están en `historia.md`. M24 en curso (`mejora-editar-anotacion`): tandas 1 y 2 hechas, revisadas y verificadas con capturas (2026-12-09); falta probarla en el iPhone con la versión de prueba de la rama. M10 en `prod`; falta confirmar 24 h sin huecos. M9 terminada (PR #93, 2026-12-17); su subsección está en `historia.md`. M26 en curso (`mejora-tablas`): Ciqual 2025 (888 platos) sumada y cada usuario elige sus tablas en Configuración; migraciones en `dev` y en `prod`; falta probarla en el iPhone. El diseño y la UX quedan en pausa: el foco pasa a funcionalidades (2026-12-14). M29 en `prod` (PR #95): falta probarla en el iPhone. Desde el 2026-12-17 no se usan `dev` ni la versión de prueba (#229). M27 en curso (`mejora-otros-sensores`): tanda 1, Nightscout; partes 1 a 5 (la función, la tabla y la app sin pantallas) hechas y revisadas, sin llevar a `prod`; siguen el `ux-designer` (pantalla de Nightscout) y la parte 6, en una sesión nueva. Pendiente: M14.** Última actualización: 2026-12-18.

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
| M10 | Gráfico de glucosa de las últimas 24 horas, para ver de un vistazo cómo viene el día. Las lecturas se guardan (solo 24 h) cuando la app consulta y con una tarea programada de respaldo | Pedido del usuario al probar M8 (2026-11-28) | En `prod` (PR #30 a #37); falta confirmar 24 h sin huecos (subsección en `historia.md`) |
| M11 | Repensar la app: un análisis de producto a fondo de cómo era la app antes de la glucosa y cómo es ahora, y qué hay que cambiar. Cómo se navega y dónde va cada cosa (Inicio, glucosa, gráfico, historial), pensando en la "todo en uno". Puede mover el gráfico de M10 | Pedido del usuario al acordar M10 (2026-11-28); ampliado el 2026-11-28 | ✅ PR #57 |
| M12 | Rango de glucosa configurable: cada usuario elige en Configuración la franja verde (hoy fija en 80-170); el límite debajo del cual la línea va en rojo queda fijo en 70 (#119, #206) | Pedido del usuario al pedir la línea roja (2026-11-28) | ✅ Dentro de M19 (PR #81) |
| M13 | Gastar menos tokens: el implementer en partes chicas, modelo y esfuerzo por agente, el plan corto (con la historia aparte) y diffs acotados para el reviewer (decisiones #134) | Análisis del uso de tokens (2026-11-29) | ✅ PR #52 |
| M14 | Replantear la UI entera de la app, con el criterio de diseño senior e innovador del `ux-designer` (varios conceptos por pantalla, con bocetos) | Pedido del usuario al rediseñar el encabezado de Hoy (2026-11-29) | Pendiente (para después de M11) |
| M15 | Ordenar el código sin cambiar lo que hace la app: sacar los caminos sin uso de "volver a Hoy" y partir `GlucoseChart.tsx` y `MealForm.tsx` (más de 1100 líneas cada uno) | Pedido del usuario de achicar el código (2026-11-29) | ✅ PR #60 |
| M16 | App más minimalista: la glucosa de Comida solo se lee (no abre el gráfico) y Hoy sin el ⓘ (#144) | Pedido del usuario con capturas del iPhone (2026-11-29) | ✅ PR #61 |
| M17 | Cargar todo fácil y rápido, desde el lugar del usuario: una comida, las unidades que se aplicó, solo la insulina sin comer, y una comida sin saber sus HC (comida comprada, sin pesar ni etiqueta) | Pedido del usuario (2026-11-29). Acordado: (1) un registro de solo insulina, con unidades y hora, sin alimentos; (2) "Comí" sin saber los HC: alcanza con anotar que comió y, si quiere, cuánto se aplicó; qué comió es opcional (sin foto, #145); la app no calcula dosis ni estima HC. Empieza con una revisión del `ux-designer` con bocetos | ✅ PR #62 |
| M18 | Insulina rápida y lenta: cada insulina se anota como rápida o lenta, y Hoy con un solo botón, "Anotar", para la comida y la insulina | Pedido del usuario al cerrar M17 (2026-12-01) | ✅ PR #68 |
| M19 | Configuración: entre otras cosas, el nombre de cada insulina (por defecto "Insulina rápida" e "Insulina lenta"; por ejemplo, el de su marca), para que la app los use en todas las pantallas | Pedido del usuario al probar M18 (2026-12-04): se trabaja toda la configuración junta, en una sesión nueva. Suma el período del gráfico, el máximo y el mínimo, y M12 (2026-12-07) | ✅ PR #81 y #82 |
| M20 | Glucosa al instante: al volver a la app, el número nuevo llega rápido, la lectura vieja no se ve como actual y el gráfico queda completo sin hueco | Pedido del usuario con capturas del iPhone (2026-12-04) | ✅ PR #69 |
| M21 | Identidad: que la app se vea robusta y confiable, no caricaturesca ni vieja, y un poco amigable | Pedido del usuario (2026-12-05); revisión 5 de UX | ✅ PR #71 |
| M22 | Ejercicio: cada entrenamiento del Apple Watch (app Fitness) anotado solo, con un atajo del iPhone, y visto en el gráfico de Hoy; no cambia la dosis | Pedido del usuario (2026-12-05) | ✅ PR #80 |
| M23 | Historial sin ruido visual: cada día con su fecha y el nombre del día, sin conteos, negrita ni líneas | Pedido del usuario con captura del iPhone (2026-12-07); revisión 7 de UX | ✅ PR #76 |
| M24 | Editar sin trabalenguas: "Editar" siempre a la vista, una hoja para editar la comida y su insulina juntas, y un solo detalle por anotación | Pedido del usuario (2026-12-09); revisión 12 de UX | En curso (`mejora-editar-anotacion`) |
| M25 | Historial de la misma familia que las demás pantallas: los días en tarjetas por semana, cada día en su pantalla y filas con aire | Pedido del usuario con captura del iPhone (2026-12-12); revisión 13 de UX | En curso (`mejora-historial`) |
| M26 | Tablas de alimentos para elegir: la app trae las tablas de uso libre (empezando por la francesa, Ciqual: tiene ñoquis, ravioles y pizza) y cada usuario elige cuáles usa su buscador. Subir una tabla propia se descartó tras el análisis | Pedido del usuario (2026-12-14), para que la app sea de uso real; la comparación de tablas se hizo el 2026-11-28 (Ciqual, la mejor; la española y la italiana no se pueden copiar; la británica no tiene ñoquis) | En curso (`mejora-tablas`): tandas 1 y 2 hechas; falta probarla en el iPhone |
| M27 | Otros sensores: cada usuario conecta el suyo, de otras marcas y versiones (por ejemplo, Dexcom, y los que se leen por Nightscout) | Pedido del usuario (2026-12-14), a continuación de M9 | En curso (`mejora-otros-sensores`) |
| M28 | Más tablas para elegir: las de Alemania (BLS), Reino Unido (CoFID), Canadá (CNF) y los platos de Estados Unidos (FNDDS), cada una con su ajuste para que los HC queden sin fibra y en gramos | Pedido del usuario al cerrar M26 (2026-12-15); relevamiento en `analisis-m26.md` §11 | En curso (`mejora-mas-tablas`) |
| M29 | Textos del sensor: la pantalla "Sensor de glucosa" con textos comunes y los datos en renglones, como Ajustes del iPhone (hora de la última lectura y email de la cuenta) | Pedido del usuario con captura del iPhone (2026-12-15); revisión 15 de UX | En curso (`mejora-textos-sensor`) |

### M27 — Otros sensores

**Objetivo**: que cada usuario vea la glucosa de su sensor, sea de la marca que sea, y no solo la de un FreeStyle Libre por LibreLink.

Incluye, en tandas, cada una en una sesión nueva (orden elegido por el usuario el 2026-12-18):
1. **Nightscout**: en "Sensor de glucosa", elegir de dónde se lee (LibreLink o Nightscout) y conectar Nightscout con su dirección y su clave de acceso. La glucosa, la flecha y el gráfico de 24 horas salen de ahí, igual que hoy con LibreLink. Nightscout es un servidor del usuario que reúne casi cualquier sensor (Libre 2 y 3, Dexcom, Medtronic, Eversense), que otras apps le suben.
2. **Dexcom**: conectar con la cuenta de Dexcom (la de Dexcom Share), como hoy con LibreLink.

No incluye: subir datos a Nightscout ni leer de ahí otra cosa que la glucosa (comidas, insulina); usar dos sensores a la vez.

**Terminada cuando**:
- [x] El usuario acordó el alcance (2026-12-18).
- [ ] Nightscout se conecta en Configuración y su glucosa se ve en Hoy, en Comida y en el gráfico (tanda 1).
- [ ] Dexcom, igual (tanda 2).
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
6. Pantallas, después del `ux-designer`: `SensorPage.tsx`, `NightscoutConnectForm.tsx` nuevo, `SensorConnected.tsx`, `SensorRow.tsx`.

Avance (2026-12-18): partes 1 a 4 hechas, con tester (sin hallazgos) y reviewer con Opus (dos huecos de la protección de la dirección, arreglados: el DNS que no se puede consultar no llama, y los rangos IPv6 con una IPv4 adentro). Nada llevado a `prod` todavía. Sigue, en una sesión nueva: la parte 5 (implementer y reviewer), el `ux-designer` para la pantalla y la parte 6. Antes de mergear: migración y `glucose-latest` en `prod`, `rls-check` contra `prod` y la prueba del DNS de la nota de la parte 4.

**Parte 5 hecha** (2026-12-18, implementer): la lectura de la glucosa trae `source` y `site` (también en sus errores), opcionales; la app los expone junto con el email como "de dónde se lee" (el de un error gana al de la última lectura, y va entero, así no queda el email de LibreLink al lado de un sitio Nightscout). Los mensajes de error de la glucosa dependen del origen (Hoy ya los usa). Hay mutación para conectar Nightscout (dirección sin espacios en los bordes, clave tal cual, vacía si no hay; mismas invalidaciones que LibreLink; la clave sale de la caché como la contraseña) y la validación de la dirección reusa la de la función, así la app no manda una que la función rechaza. Para la parte 6: los textos del formulario de Nightscout (errores de la dirección y de conectar) son provisorios hasta que los vea el `ux-designer`; el campo de la clave necesita un tope de 256 caracteres (la función rechaza más); "Desconectar" ya borra los dos sensores (la mutación sigue llamándose como la de LibreLink). Reviewer (2026-12-18): sin hallazgos en lo hecho; **obligatorio en la parte 6**: `SensorConnected` y `connectionText` todavía no reciben el origen, así que con Nightscout dirían el texto de LibreLink ("Si la cambiaste en LibreLink…"); `SensorPage` les tiene que pasar `source` (de `useGlucoseOrigin`) y `glucoseErrorMessage` recibirlo.

**DNS comprobado en `prod`** (2026-12-18, con una función de prueba que se borró enseguida, sin tocar `glucose-latest` ni la base): `Deno.resolveDns` anda en el runtime de Supabase. Un nombre con IPv4 y IPv6 da las dos; uno sin IPv6 (como `github.com`) da `NotFound` en AAAA, que se toma como sin registros, así que se puede llamar; uno que no existe da `NotFound` en las dos (`NS_ADDRESS_NOT_FOUND`); y `localtest.me` da `127.0.0.1` y `::1`, que se bloquean. El resolvedor prueba además el dominio interno de AWS cuando un nombre no existe, pero lo que devuelva pasa igual por el chequeo de IP privadas. Antes de mergear alcanza con la prueba de punta a punta (una dirección pública que no es Nightscout da `NS_CONNECT_FAILED BAD_RESPONSE`).

**Casos que el spec no cubre** (van a `decisiones.md` y al PR): si quedan las dos filas, gana Nightscout; de la dirección pegada se descartan la query y el `#`; sin esquema se le agrega `https://`; una lectura de Nightscout de hace días se muestra como vieja, sin error; `GLUCOSE_NOT_SHARED` y `GLUCOSE_ACTION_NEEDED` no se usan con Nightscout (si llegaran, la app dice "No se pudo leer la glucosa"); sin `source` en la respuesta, la app usa los mensajes de LibreLink; la app manda la dirección sin espacios en los bordes, no la normalizada (la normaliza la función).

### M29 — Textos del sensor

**Objetivo**: que la pantalla "Sensor de glucosa" se entienda: textos comunes, ni genéricos ni personalizados, y los datos a la vista. Propuestas UX-204 a UX-209 de [revision-15.md](ux/revision-15.md), elegidas por el usuario (camino B).

Incluye: los textos y los renglones de la pantalla y del renglón de Configuración, y el email de la cuenta, que devuelve `glucose-latest` (campo opcional, compatible con la versión publicada; decisiones #227 y #228).

**Terminada cuando**:
- [x] Implementada y revisada.
- [x] `glucose-latest` desplegada en `prod` (2026-12-17; PR #95 mergeado).
- [ ] Probada en el iPhone.

### M28 — Más tablas para elegir

**Objetivo**: sumar al buscador, para quien las prenda en Configuración, las otras cuatro tablas de uso libre del relevamiento de M26 (`analisis-m26.md` §11): platos de Estados Unidos (FNDDS), Reino Unido (CoFID), Canadá (CNF) y Alemania (BLS), cada una con los HC en gramos y sin fibra. Decisiones #218.

Incluye, en tandas:
1. **FNDDS y CoFID** (datos ya bajados): selección traducida de cada una, sus scripts `scripts/fndds-seed/` y `scripts/cofid-seed/`, la migración que amplía los CHECK con las cuatro tablas, y la app (nombres, cita y un interruptor por tabla). FNDDS resta la fibra como el seed USDA; CoFID pasa sus HC de monosacáridos equivalentes a gramos con una función de `src/domain/dose/`.
2. **CNF y BLS**: sus sitios rechazan las descargas automáticas, así que el usuario baja los archivos desde un navegador: CNF de https://open.canada.ca/data/dataset/1b6139bd-ed7e-4043-bc28-ff00e10f3109 (el zip "all files" en CSV) a `scripts/cnf-seed/data/`, y BLS 4.0 de https://www.openagrar.de/receive/openagrar_mods_00112643 a `scripts/bls-seed/data/`. Después, su selección, su script y su seed (la migración de esquema ya las acepta).

No incluye: prender las tablas nuevas por defecto (arrancan apagadas para todos).

**Terminada cuando**:
- [x] FNDDS y CoFID se pueden prender en Configuración y sus platos aparecen en el buscador (tanda 1).
- [ ] El usuario bajó los archivos de CNF y BLS, y sus platos también aparecen.
- [ ] Probada en el iPhone.

### M26 — Tablas de alimentos para elegir

**Objetivo**: que cualquier usuario tenga en su buscador los platos sin paquete (ravioles, ñoquis, pizza, tartas, milanesas; Ciqual no trae empanadas criollas) eligiendo, entre las tablas de alimentos de uso libre que trae la app, cuáles quiere usar; con los HC sin fibra. El análisis está en [analisis-m26.md](producto/analisis-m26.md); el alcance, en decisiones #215.

Incluye, en tandas, cada una en una sesión nueva:
1. ✅ **Relevamiento de tablas** (hecho 2026-12-14; `analisis-m26.md` §11; entra Ciqual 2025, #216; BLS, CoFID, CNF y FNDDS quedan como candidatas): qué tablas públicas se pueden usar (licencia), cómo informa cada una los HC (sin fibra, o con fibra y la fibra aparte), en qué idioma están y qué platos traen. Va a `analisis-m26.md`, y el usuario elige cuáles entran.
2. ✅ **Las tablas elegidas en la app** (hecha 2026-12-14; 888 platos de Ciqual, `scripts/ciqual-seed/`; casos resueltos en #217): cada una, una selección traducida al español, cargada en `reference_foods` por migración, como el seed USDA (#50), con los HC ya sin fibra. En Configuración, cada usuario elige qué tablas usa su buscador; el ⓘ de cada alimento dice de qué tabla sale, y la cita de cada fuente va en el ⓘ y en el README.

No incluye: subir una tabla propia por foto, PDF, planilla o link (descartado, decisiones #215). Para un alimento que no está en ninguna tabla ya existe la carga a mano en "Alimentos" (§6.3).

**Terminada cuando**:
- [x] El usuario acordó el alcance (2026-12-14).
- [x] Tablas elegidas sobre el relevamiento (las eligió la sesión, por pedido del usuario de no consultarle; #216).
- [x] Cada usuario elige en Configuración sus tablas, y sus alimentos aparecen en el buscador de la comida.
- [ ] Probada en el iPhone con la versión de prueba de la rama.

### M25 — Historial de la misma familia

**Objetivo**: que el Historial se vea como Configuración y Alimentos, y que sus textos no queden apretados.

Incluye (revisión 13 de UX, camino A, elegido por el usuario el 2026-12-12): los días en tarjetas por semana (UX-189); cada día en su pantalla (UX-190); un solo número de insulina por fila y filas en dos columnas (UX-191); "Ver días anteriores" como renglón (UX-192); el texto de cuando no hay nada (UX-193); cargando y error con la misma forma (UX-194); la comida y su rápida en una fila (UX-195); después de borrar, volver al día (UX-196).

Avance: parte 1 de 3 (la lista: semanas en tarjetas, "Ver días anteriores", texto vacío y forma de carga; UX-189, UX-192 a UX-194) hecha 2026-12-12. Los renglones de día ya enlazan a `/history/day/AAAA-MM-DD`, que todavía no existe: la pantalla del día es la parte 2. Parte 2 de 3 (la pantalla de cada día y la vuelta desde el detalle y al borrar; UX-190, UX-196, #211) hecha 2026-12-12; la pantalla del día reusa la fila de anotación de antes. En `scripts/ux-screens/capture.ts`, `historial-hoy-ayer` pasa a `historial-dia` (la pantalla de ayer) y los detalles entran por la pantalla del día. Parte 3 de 3 (las filas de la pantalla del día: un solo número de insulina, dos columnas y la comida con su rápida en una fila; UX-191, UX-195, #212) hecha 2026-12-12. Las tres partes están hechas.

**Terminada cuando**:
- [x] El usuario eligió el camino de la revisión.
- [x] El Historial muestra los días en tarjetas por semana, cada día abre su pantalla y las filas tienen dos columnas.
- [x] Verificada por el `ux-designer` con capturas (2026-12-12, sin retoques).
- [ ] Probada en el iPhone con la versión de prueba de la rama.

### M24 — Editar sin trabalenguas

**Objetivo**: que cambiar algo ya anotado sea simple y claro: un botón "Editar", una hoja, "Guardar", y quedarse donde estaba.

Incluye (revisión 12 de UX, elegidas por el usuario el 2026-12-09), en tandas, cada una en una sesión nueva:
1. ✅ **El detalle** (hecha 2026-12-09; quedan comentarios de código que nombran "Repetir", para limpiar en la tanda 2): uno solo para todo lo anotado a una misma hora (la comida y su insulina), sin filas que lleven a otra pantalla; "Editar" arriba a la derecha en los tres tipos; abajo solo "Borrar", que borra todo lo de esa hora y antes pregunta; sale "Repetir esta comida" (UX-181, UX-187, UX-188).
2. ✅ **La hoja "Editar"** (hecha 2026-12-09, en tres sesiones): encima del detalle, con "Cancelar" y "Guardar", y al guardar se vuelve al detalle; trae la comida y su insulina juntas; no toca lo que se estaba anotando en "Anotar"; sale "Corregir" (UX-182, UX-183).

Al final, el reviewer sobre el conjunto y la verificación del `ux-designer` con capturas. ✅ Hechos (2026-12-09): el reviewer encontró dos detalles (la vuelta al detalle se leía y se gastaba en el render, y el borrador de "Editar" quedaba guardado sin cambios), arreglados; la verificación (`docs/ux/revision-12.md` §11) pidió tres retoques, hechos: "Editar" sin subrayado, "Sin conteo" una sola vez en el detalle y "de hoy a las 00:02" en la pregunta de borrar. En `scripts/ux-screens/`, `inicio-corrigiendo` pasa a `detalle-editar` (la hoja abierta); los otros estados que sugiere la verificación quedan para cuando haga falta.

#### Plan de la tanda 2 (planner, 2026-12-09)

La tanda 2 se reparte en **tres sesiones** (2a y 2b ✅ 2026-12-09): 2a (partes 1 a 3), 2b (partes 4 y 5) y 2c (partes 6 a 8, el reviewer sobre el conjunto, la verificación del `ux-designer` y los docs). Cada parte es un pedido a un implementer y deja pasando los chequeos (la app puede quedar a medias entre partes, pero compila). Rutas bajo `src/features/meals/` salvo que se diga otra cosa. Sin migraciones ni funciones nuevas: el borrado de varios registros usa la política de `update` que ya usa `deleteEntry`.

**Cómo se comparte el formulario**: `MealForm.tsx` se parte en un hook `components/mealForm/useEntryFields.ts` (ítems, renglones de insulina, casilla "Sin contar hidratos", errores, buscador con su entrada en el historial usando `location.pathname`, `clientKey` que se renueva con cada cambio, y `submit(target, onEntry)` con `target = { eatenAt, replaces }`; no conoce ningún almacenamiento ni mutación) y un componente `components/mealForm/EntryFields.tsx` que lo dibuja. "Anotar" (`MealForm.tsx`) suma su borrador, la vuelta de la foto, `useSaveEntry` y el salto a Hoy; "Editar" (`EditEntryForm.tsx`) suma su borrador propio (`entry-edit-draft`, con el `mealId`), `useSaveEdit` (`mutationKey ['save-edit']`, así Hoy no lo ve) y "Cancelar".

- **Parte 1, guardar una edición** (sesión 2a): `types.ts` (`EntryToSave.replaces: readonly string[]`); `api.ts` (`saveEntry` crea todo o nada y después borra todos los `replaces` en un solo `update … in('id', …)`, contando filas: `null` sin ids, `true`/`false`); `queries.ts` (`useSaveEdit`: borra su borrador, saca los ids reemplazados de la lista con `withoutMeal`, invalida `mealsKeys.all` salvo el detalle de los reemplazados y `foodsKeys.list`); `savedNotice.ts` y `SavedMealNotice.tsx` (el aviso de Hoy pierde "Corregido" y la rama ámbar; los estados viejos se siguen leyendo); `mealDraft.ts` (`replaces` desde lo corregido, mientras exista). Tests en `api.test.ts` (3 ids → un `update`; menos filas o error → `false` con los ids nuevos; `[]` → sin `update`; si falla crear, no se borra) y `savedNotice.test.ts` (estado viejo con `replaced`).
- **Parte 2, lógica de "Editar" y su borrador** (2a): `mealCopy.ts` suma `editableEntry(records)` (`{ ids, eatenAt, meal, rapid, basal }`; la dosis de una comida de antes de M18, si es mayor que 0, va a `rapid`; `null` si hay más de una comida o más de una insulina del mismo tipo) y `editForm(entry, foods)` (ítems con `copyMealItems`, `skipped` con `afterKey`, textos, `loaded` y `clientKey` nueva). `storedDraft.ts`: `StoredEditDraft`, `parseStoredEditDraft` y `editUnchanged(loaded, now)` (por valor, sin cuentas: `food.id`, modo y texto de cada ítem, la casilla y su nota, los textos de "Rápida" y "Lenta"). `src/lib/mealDraftStorage.ts`: helpers por clave y `read/write/clearEditDraft`, `clearEditDraftOf`. `src/lib/queryClient.ts`: el cierre de sesión borra también el de "Editar". `src/lib/errors.ts`: `editSkippedMessage` ("Ya no está en Alimentos: al guardar, la comida queda sin él.", "Falta cuánto rinde al cocinarlo: …", "Ya no tiene peso por unidad: …"). Tests de `editableEntry`, `editForm`, `editUnchanged`, `parseStoredEditDraft` y de que los dos borradores no se tocan entre sí.
- **Parte 3, "Anotar" sin corrección** (2a): `mealDraft.ts` (`EntryInput` con `loaded` por tipo en vez de `correcting`; `entryToSave(…, target)`; sale `NO_UNITS`: vaciar todo da el mensaje de siempre); `storedDraft.ts` (sin `correcting`: un borrador viejo con corrección se descarta; salen `copiedMealForm` y `CopyNotice`); `mealCopy.ts` (salen `MealCopyRequest`, `mealCopyState`, `mealCopyRequest(Of)`, `copiedMeal`, `Corrected*`); `MealForm.tsx` (título siempre "Anotar", la hora del reloj); `MealDetailPage.tsx` ("Editar" va a `/history/:mealId/edit` con `{ editStart: true }` y el `back` que tenía; sale "¿La reemplazás por esta?"); se borra `CorrectionNotice.tsx`; `MealNotices.tsx`, `InsulinRows.tsx` (siempre los dos renglones), `formIds.ts`, `errors.ts`; comentarios con "Repetir" o "Corregir" (`MealSheetPage.tsx`, `types.ts`, `formIds.ts`, `api.ts`, `mealDraftStorage.ts`). Tests de `mealDraft` y `storedDraft`.
- **Parte 4, formulario compartido** (sesión 2b): `useEntryFields.ts` y `EntryFields.tsx` como arriba; `MealForm.tsx` queda solo con lo de "Anotar"; `LoadingOrFailed` pasa de `MealSheetPage.tsx` a `components/mealForm/LoadingOrFailed.tsx`. Sin cambio de comportamiento ni tests nuevos.
- **Parte 5, la hoja "Editar"** (2b): ruta `history/:mealId/edit` en `src/router.tsx`; `pages/EditEntryPage.tsx` (el detalle `inert` abajo y la hoja con "Cancelar"; carga o error con `LoadingOrFailed` y título "Editar"; sin registro o sin `editableEntry`, "No encontramos esta comida."); `components/EditEntryForm.tsx` (título "Editar" y la fecha y hora debajo; empieza del borrador si no es `editStart` y es del mismo `mealId`, si no de `editForm`; sin "Última" de la lenta; "Guardar" sin cambios ni `skipped` solo cierra; Cancelar, el velo o Escape con cambios abren la hoja de acciones; `useBlocker` para el gesto de volver y los links, salvo el buscador, `/foods/*` o al salir a propósito; mientras guarda no se sale); `components/DiscardChangesSheet.tsx` (`role="alertdialog"`, `aria-label="¿Descartar los cambios?"`, sin frase visible: "Descartar cambios" en rojo y "Seguir editando" en seminegrita con el foco; Escape = seguir); `src/components/Sheet.tsx` (prop `closeText`: botón de texto arriba a la izquierda en vez de la ✕). Al guardar, `replace` a `/history/<id nuevo>` (se afina en la parte 6).
  - *Hecho en 2b, provisorio hasta la parte 6*: salir sin guardar vuelve con `navigate(-1)`, o tras recargar reemplaza por `/history/:mealId`; al guardar, `replace` a `/history/<primer id nuevo>` sin estado. La hoja "Descartar cambios" se dibuja al lado de la hoja (no adentro), para que su Escape no cierre las dos. Los `skipped` todavía no se ven, pero hacen que "Guardar" guarde. Falta probar `useBlocker` con el gesto de volver de iOS.
- **Parte 6, volver al mismo detalle** (sesión 2c): `src/lib/mealSheetHistory.ts` (`keepsSheetOpener` acepta `/history/<id>/edit`); `editReturn.ts` nuevo, en memoria (`setEditReturn({ from, to, deleteFailed })`, `takeEditReturn`, `takeEditDeleteFailed`); `MealDetailPage.tsx` (`rememberSheetOpener()` antes de "Editar"; al volver al detalle viejo, `replace` al nuevo conservando el estado de origen; aviso ámbar "Se guardaron los cambios, pero no se pudo borrar lo anterior. Borralo desde el historial." con "Ir a lo anterior"; "Editar" oculto si `editableEntry` da `null`); `EditEntryForm.tsx` sale con `sheetCloseDelta()`. Tests de `keepsSheetOpener` y `takeEditReturn`.
  - *Hecho en 2c*: guardar y salir sin guardar usan la misma salida de `EditEntryPage` (vuelve con `sheetCloseDelta()`, o tras recargar reemplaza por el detalle viejo, que se reemplaza por el nuevo). El detalle viejo muestra la carga mientras se reemplaza; el de abajo de la hoja (`behindSheet`) no toma la vuelta. "Ir a lo anterior" lleva al detalle viejo, y el aviso sale una sola vez.
- **Parte 7, foto y alta a mano desde "Editar"** (2c): `src/lib/mealHandoff.ts` (`fromMealState(name?, returnTo?)` y `mealReturnPath`: solo `/meal` o `/history/<guid>/edit`); `FoodSearchSheet.tsx` (prop `returnTo`); `NewFoodPage.tsx` y `NewLabelFoodPage.tsx` vuelven a esa ruta, con "‹ Editar"; `storedDraft.ts` (`withAddedFood` para los dos borradores). Tests de `mealHandoff`.
  - *Hecho en 2c*: la vuelta se valida al leerla (una ruta que no es `/history/<guid>/edit` cae en `/meal`). "Editar" agrega el alimento a su borrador (no al de "Anotar"), le da el foco a la cantidad, y si le falta cuánto rinde no lo agrega y lo avisa, como "Anotar". Al usar el alimento se limpia el estado de navegación, así que una recarga posterior pierde a qué lista volvía el detalle (cae en la de siempre). Las pantallas abiertas desde "Anotar" siguen diciendo "‹ Comida".
- **Parte 8, lo que no se pudo traer, en su lugar** (2c): `MealItemList.tsx` y `EntryFields.tsx`: cada `skipped` en gris, sin campo, después del ítem `afterKey` (o primero; al final si ese se quitó), con `editSkippedMessage`; sale el aviso ámbar de arriba.
  - *Hecho en 2c*: cada uno es un renglón de la lista en gris (`text-ink-soft`), con el nombre y el mensaje, sin campo ni "Quitar"; el lugar lo da `skippedSlots` (`mealCopy.ts`, con tests). El aviso ámbar ya no existía desde la parte 3. Con la casilla "Sin contar hidratos" marcada no se ven (la lista se oculta). Si se quita el último alimento y se agrega otro, el nuevo puede tomar su número y el que no se pudo traer queda después de él, que igual es el final.

**Casos que el spec no cubre** (van a `decisiones.md` como fila nueva y al PR): una carga vieja con dos comidas o dos insulinas del mismo tipo a la misma hora no muestra "Editar", solo "Borrar"; "Guardar" sin cambios solo cierra, salvo que haya alimentos que no se pudieron traer; el gesto de volver y los links con cambios muestran "Descartar cambios", y mientras guarda no se sale; la foto y el alta a mano vuelven a "Editar" ("‹ Editar"); al recargar se retoma el borrador de esa anotación, y abrir "Editar" desde el detalle siempre empieza de cero; el aviso de borrado fallido no vuelve si se recarga; en "Editar" se ve el aviso de alerta de dosis no configurada, como en "Anotar"; la hoja no se arrastra, así que "deslizar para cerrar" no aplica; Hoy dice siempre "Guardado"; tras pasar por la foto, la pestaña marcada puede pasar a Historial.

**Docs al final (2c)**: spec §6.6 ("Repetir y corregir" pasa a "Editar" con UX-182, UX-183 y estos casos; "Corregir una comida", "La hora", "Al guardar", "La comida en curso se conserva"; revisar §10 y §12.2) y §6.7 (el punto "Editar"); decisiones #76, #146, #161, #162, #163 y una fila nueva para la hoja "Editar".

No incluye: cambiar la hora al editar, "Editar" en el aviso de guardado ni el resumen de lo que cambia (UX-184 a UX-186, descartadas).

**Terminada cuando**:
- [x] El usuario eligió las propuestas de la revisión.
- [x] El detalle muestra todo lo de esa hora en una pantalla, con "Editar" arriba y "Borrar" abajo.
- [x] La hoja "Editar" cambia la comida y su insulina de una vez y vuelve al detalle, sin tocar "Anotar".
- [ ] Probada en el iPhone con la versión de prueba de la rama.
