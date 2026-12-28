# CLAUDE.md

**Respuestas en el chat: cortas, siempre.** Una o dos frases; como mucho 3 a 5 renglones. Solo lo que el usuario tiene que saber o decidir, sin listas de detalle, sin términos técnicos ni códigos (UX-xx, #N) sin explicar. El detalle va en los docs o el PR, no en el chat.

App web para contar hidratos de carbono y calcular el bolo de insulina rápida (diabetes tipo 1). Es mobile-first: se usa desde Safari en iPhone, agregada a la pantalla de inicio. **No es un dispositivo médico.**

## Dónde está cada cosa

- **[docs/plan.md](docs/plan.md)**: **el estado del proyecto** (encabezado). Se trabaja por **mejoras**, listadas en la sección "Después del MVP" con su estado. Es lo primero que hay que leer al arrancar una sesión. Se trabaja **una mejora por vez**, respetando su "Terminada cuando". Tiene solo lo que está en curso o pendiente: al cerrar una mejora, su subsección pasa a [docs/historia.md](docs/historia.md), junto con las etapas del MVP (0 a 7). La historia se lee solo cuando hace falta el detalle de algo ya hecho.
- **[docs/prod.md](docs/prod.md)**: cómo se llevan a `prod` las migraciones, la Edge Function y los secrets. Lo lee solo la sesión principal, antes de tocar `prod`.
- **[docs/spec.md](docs/spec.md)**: qué hace la app. Es la fuente de verdad para alcance, modelo de datos, cálculo y Edge Function. La arquitectura está en §4, §7, §8, §9 y §12.2; los entornos (proyectos de Supabase, Vercel), en §12.1. Dice **qué** hace la app, no cómo está escrito el código.
- **[docs/decisiones.md](docs/decisiones.md)**: la tabla de decisiones tomadas (antes spec §14; las referencias "§14 #N" apuntan ahí). Se lee solo cuando hace falta el porqué de una decisión puntual.
- **[docs/notas/](docs/notas/)**: resultados de pruebas. Hoy, [gemini-probe.md](docs/notas/gemini-probe.md), la prueba de Gemini con etiquetas reales (etapa 1b), y [atajo-ejercicio.md](docs/notas/atajo-ejercicio.md), la prueba del atajo que lee los entrenamientos (M22, tanda 1).
- **[docs/producto/](docs/producto/)**: análisis de producto. Hoy, [analisis-m11.md](docs/producto/analisis-m11.md): qué era la app antes de la glucosa, qué es ahora y el camino elegido (decisiones #120 a #122); y [analisis-m26.md](docs/producto/analisis-m26.md): las tablas de alimentos para elegir (M26; la tabla propia se descartó).
- **`scripts/`**: herramientas que no son parte de la app. `gemini-probe/` prueba la transcripción con fotos reales; `rls-check/` prueba el aislamiento de datos contra la API real; `usda-seed/` arma la migración del seed de `reference_foods` desde SR Legacy de USDA (la lista curada es `selection.json`; los CSV van en `scripts/usda-seed/data/`, que no se commitea). Si cambia la lista, se genera una migración nueva (spec §14 #50). `ciqual-seed/` hace lo mismo con la tabla francesa Ciqual 2025 (los XML van en `scripts/ciqual-seed/data/`, que no se commitea; decisiones #216). `fndds-seed/` y `cofid-seed/` hacen lo mismo con los platos de USDA (FNDDS) y la tabla del Reino Unido (CoFID), con sus datos en su carpeta `data/` (M28, decisiones #218). `ux-screens/` saca capturas de todas las pantallas y sus estados, con WebKit y el tamaño de un iPhone, sin conectarse a Supabase: responde en el navegador todos los pedidos con datos inventados (decisiones #235; las capturas van en `scripts/ux-screens/out/`, que no se commitea).
- **`.claude/agents/`**: los cuatro agentes del ciclo por funcionalidad (planner, implementer, tester y reviewer) y el `ux-designer`, que revisa la UI y la UX con capturas reales y propone mejoras (ver "Ciclo por funcionalidad").
- **[docs/ux/](docs/ux/)**: los informes de revisión de UX (`revision-<n>.md`), con las propuestas `UX-xx` y lo que decidió el usuario.

Si un pedido contradice el spec, frená y preguntá. No implementes la contradicción. Cuando se toma una decisión nueva, se actualizan el spec, `docs/decisiones.md` (una fila corta) y, si corresponde, el plan.

Si el spec no cubre un caso, elegí la opción más simple que lo resuelva y dejala anotada en la descripción del PR, para revisarla. No inventes abstracciones, parámetros ni capas "por las dudas": se agregan cuando un caso concreto las necesita.

## Flujo de trabajo

Cada mejora se trabaja en una **sesión nueva**, que arranca solo con lo que está escrito en el repo. Por eso el estado tiene que quedar siempre al día. (Hasta el MVP la unidad de trabajo fue la etapa, con ramas `etapa-<n>-<tema>`; esas secciones están en `docs/historia.md`.)

1. **Al empezar**: leer el estado en `docs/plan.md`. Se toma la mejora que pida el usuario o, si no dice, la marcada como "Próxima" en la tabla de "Después del MVP". Si no está en la tabla, se agrega. Se crea su rama desde `main` actualizado (`mejora-<tema>`) y se escribe su subsección en el plan (objetivo, qué incluye y "Terminada cuando"), con el OK del usuario sobre el alcance. Si la mejora ya está en curso, el plan nombra su rama: se sigue en esa rama (`git checkout <rama>` y `git pull`), sin crear otra. Una mejora puede ocupar más de una sesión: si se hace en tandas (como las de diseño), **cada tanda va en una sesión nueva**, porque una sesión larga relee toda la conversación en cada respuesta y gasta mucho más.
2. **Durante la mejora**: cada funcionalidad pasa por el [ciclo de agentes](#ciclo-por-funcionalidad-agentes). Una funcionalidad es un punto del "Incluye" de la mejora, o un grupo chico de puntos relacionados. Lo que el spec no cubra se resuelve con la opción más simple y se anota para el PR.
3. **Al terminar**:
   - pasar los chequeos de la sección Comandos;
   - si hay migraciones, Edge Function o secrets nuevos, llevarlos a `prod` como dice [docs/prod.md](docs/prod.md);
   - marcar los "Terminada cuando" de la mejora y actualizar su fila en la tabla y el encabezado del plan; si la mejora quedó terminada, mover su subsección a `docs/historia.md`;
   - registrar las decisiones nuevas en `docs/decisiones.md` y actualizar las secciones del spec que correspondan.
4. **Pedir confirmación antes de cada commit, push y PR.** No se hacen sin el OK explícito del usuario.
5. Los mensajes de commit van en inglés. La descripción del PR va en español: un resumen de lo hecho, cómo se probó, qué hay que hacer en `prod` (si hay algo) y una sección "Decisiones para revisar" con todo lo que se resolvió donde el spec no decía nada.
6. El usuario revisa y mergea el PR. Después se vuelve a `main` con `git checkout main` y `git pull`. Las ramas mergeadas se conservan.

Con el MVP publicado, cambia una cosa importante: **lo que se mergea a `main` le llega enseguida a la app publicada.** Desde el 2026-12-17 no se usan `dev` ni la versión de prueba de la rama (decisiones #229): con los chequeos y el reviewer en verde, lo que toca la base o las Edge Functions se lleva a `prod` antes de mergear, y el usuario prueba en el iPhone después del merge.

Solo se usa Claude Code. Si algún día se suma otro asistente que lee `AGENTS.md` (por ejemplo, Codex), el contenido de este archivo pasa a `AGENTS.md`, y acá queda una sola línea, `@AGENTS.md`, que lo importa. Así hay una sola fuente de reglas.

### Cambios que llegan a prod

`prod` tiene los datos de los usuarios, y Vercel despliega `main` sobre `prod` apenas se mergea un PR. El procedimiento completo (orden con migraciones, Edge Function, secrets, qué hacer si algo se rompe y los comandos) está en [docs/prod.md](docs/prod.md): **la sesión principal lo lee antes de llevar cualquier cosa a `prod`**. Lo que necesita saber todo el que escribe código:

- No se usa `dev` (está pausado): `prod` recibe lo que pasó los chequeos y el reviewer, con el OK del usuario.
- **Toda migración, Edge Function o secret tiene que ser compatible con la versión publicada**, porque se aplican en `prod` antes de mergear y la app de producción corre un rato el código viejo contra la base nueva. Agregar (columnas que aceptan `null` o tienen default, funciones, tablas) está bien. Renombrar, borrar o volver obligatorio algo que la versión publicada usa se hace en dos PR: primero el código deja de usarlo, después la migración.
- **Nunca** se usan cuentas ni datos reales para probar, se cargan datos de prueba ni se borran datos en `prod` (las excepciones están en `docs/prod.md`).

### Ciclo por funcionalidad (agentes)

Los agentes están en `.claude/agents/`. La **sesión principal coordina**: le pasa a cada agente lo que necesita, le muestra los resultados al usuario y no escribe la lógica (sí los cambios de texto, pantalla o docs, ver abajo). Cada agente arranca sin la conversación, así que el pedido tiene que incluir la funcionalidad y lo que dejó el paso anterior (el plan o los hallazgos).

| Paso | Agente | Herramientas | Qué hace |
|---|---|---|---|
| 1 | `planner` | Lectura y documentación web | Arma el plan de implementación. Si encuentra una contradicción con el spec o algo que necesita una decisión del usuario, el ciclo se frena hasta que conteste. |
| 2 | `implementer` | Lectura, escritura y `Bash` solo para comandos locales | Implementa el plan, escribe los tests que pide el spec, anota las decisiones en el spec y el plan, y deja pasando los chequeos. |
| 3 | `tester` | Lectura, escritura de tests y `Bash` | Solo si se toca el cálculo o la base. Corre los chequeos, agrega los pocos casos borde que falten y arma la lista de verificación manual (iPhone, paneles). |
| 4 | `reviewer` | Lectura y `Bash` solo para git de lectura | Revisa los cambios contra el spec, las reglas de este archivo y la documentación. Responde "Sin hallazgos" o una lista de problemas. |

- **El ciclo es proporcional al cambio.** El tiempo y los tokens importan: no se usan cuatro agentes para lo que resuelve uno.
  - **El planner va solo si hay decisiones abiertas** o el pedido no alcanza para implementar, también en el cálculo. Si ya está todo decidido (por el usuario o por el spec), la sesión principal le pasa el pedido directo al implementer.
  - **Cálculo de HC o de dosis (`src/domain/`), migraciones o RLS**: implementer, tester y reviewer (planner según el punto anterior).
  - **Lógica de un feature sin cuentas** (queries, guardado, validación de un formulario): implementer y reviewer; sin tester.
  - **Textos, pantallas o docs**: los hace la sesión principal, o un implementer si son muchos archivos. Sin planner, tester ni reviewer.
  - **Diseño (UI y UX)**: el `ux-designer` revisa con capturas y escribe un informe en `docs/ux/` con propuestas numeradas; **el usuario elige** cuáles se hacen (se anota en el informe). Las elegidas se implementan en tandas, con el ciclo que corresponda a lo que tocan, y al final de cada tanda el `ux-designer` verifica con capturas de antes y después. Después del merge, el usuario las prueba en el iPhone.
  - Los tests se escriben para lo que tiene riesgo (el cálculo, la base, el guardado). No se testean textos uno por uno ni se hacen barridos masivos ni mutaciones fuera del cálculo.
- **Cada pedido a un agente nombra las secciones del spec que hacen falta** (por ejemplo, "§6.1 y §9.3"), para que no lea el spec entero, y **los archivos que va a tocar o revisar**, cuando la sesión principal ya los sabe. El pedido es breve: el agente lee el resto del repo por su cuenta.
- **El implementer trabaja en partes chicas.** Cada agente relee todo su contexto en cada llamada, así que una corrida larga gasta mucho más que varias cortas: una corrida con una tanda entera llegó a 136 llamadas sobre 250k tokens (decisiones #134). Cada pedido al implementer cubre **una propuesta UX-xx, o un grupo chico que toca los mismos archivos** (como guía, hasta unos cinco archivos de código). Una tanda se hace con varios implementers seguidos, en la misma sesión, y el reviewer revisa al final el conjunto. El pedido **pega el texto de las propuestas** que implementa, en vez de mandarlo a leer el informe de UX entero.
- **Modelo y esfuerzo por agente** (en la definición de cada uno): el planner y el reviewer van con esfuerzo medio; el reviewer y el tester, con Sonnet. El implementer, la sesión principal y el `ux-designer` en modo revisión quedan con el modelo y el esfuerzo de la sesión. Excepciones que pide la sesión principal al lanzar el agente: el **reviewer va con Opus** cuando el cambio toca `src/domain/`, migraciones o RLS, y el `ux-designer` va con **esfuerzo medio en modo verificación**.
- **Si el reviewer encuentra problemas**, la funcionalidad vuelve al implementer con los hallazgos importantes. La segunda vuelta del reviewer va solo si el arreglo cambia lógica; si es chico (unas líneas, un botón, un texto), la sesión principal revisa el diff (y vuelve al tester si se tocó el cálculo). Los detalles menores de docs los arregla la sesión principal sin otra vuelta. **Máximo 2 vueltas**: si siguen los problemas, se frena y se consulta al usuario.
- **Migraciones**: el implementer las crea, pero no las aplica. Las aplica la sesión principal en `prod`, antes de mergear y solo como dice [docs/prod.md](docs/prod.md).
- **Los agentes nunca** hacen commit, push ni PR, ni corren `db push`, `link`, `secrets set`, `functions deploy` o `config push`, ni cambian la configuración de Supabase o Vercel, ni tocan `prod` de ninguna forma (tampoco con `.env.prod.local`). Eso lo hace la sesión principal, con el OK del usuario (punto 4 del flujo).
- Las restricciones de `Bash` del implementer y del reviewer están escritas en sus definiciones. La herramienta no permite limitar `Bash` a ciertos comandos.
- **Cambios chicos** (corregir un texto, un comentario, un typo o una línea de documentación) no pasan por el ciclo: los hace la sesión principal, pasando igual los chequeos.

## Reglas que no se negocian

1. **RLS en toda tabla nueva.** La migración que crea una tabla, en el mismo archivo, activa RLS y define sus políticas, aunque la tabla parezca interna. La única excepción es una tabla que usa solo una Edge Function con la key secreta (hoy `libre_sessions`, `libre_accounts`, `nightscout_accounts` y `dexcom_accounts`, spec §7.3 y decisiones #90 y #220): RLS activada **sin** políticas y sin ningún `grant` a `anon` ni `authenticated`, para que ningún usuario la lea ni la escriba. Los proyectos tienen desactivada la exposición automática de tablas, así que la misma migración da los permisos explícitos (`revoke all ... from anon, authenticated` y después solo los `grant` necesarios, por columna cuando corresponde). Además, la tabla tiene `user_id` con FK a `auth.users on delete cascade`, salvo los datos públicos de solo lectura como `reference_foods`. También se agregan sus casos a `scripts/rls-check/`.
2. **Las cuentas viven solo en `src/domain/`**: el cálculo de HC y dosis, el formato para mostrarlos y la conversión y el formato de lo que tipea el usuario, en `dose/`; la conversión del texto de una etiqueta a número y de porción a 100 g, en `label/`. Ningún componente, hook ni función SQL hace cuentas de HC o de dosis por su cuenta: todos llaman a esos módulos. Las CHECK de la base son una red de seguridad (spec §7.2), no una segunda implementación. El módulo es TypeScript puro y no importa React, Supabase ni APIs del navegador. Lo hace cumplir oxlint: dentro de `src/domain/**` solo se permiten imports de la misma carpeta (`./`) y `vitest`, y están prohibidos `window`, `document`, `fetch`, `console` y otros globals del navegador.
3. **Ningún secret en el frontend ni en el repo.** En el frontend solo van `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`, que es pública por diseño. En la app, la `service_role`, `GEMINI_API_KEY` y cualquier otra key van solo en los secrets de Supabase. Los scripts locales leen `GEMINI_API_KEY` y las credenciales de los usuarios de prueba de `.env.local` (de `dev`) o de `.env.prod.local` (solo para correr `rls-check` contra `prod`), que no se commitean. Toda variable con prefijo `VITE_` termina en el bundle público: nunca le pongas ese prefijo a un secret.
4. **Código en inglés, UI en español.** Identificadores, tablas, columnas, comentarios y nombres de archivo van en inglés. Los textos que ve el usuario van en español rioplatense, y los docs también en español. **Sin términos técnicos en la pantalla**: nada de "factor", "estado", "HC asimilables" ni nombres parecidos; se dice con palabras de todos los días ("100 g crudo rinden 260 g cocido") y, si hace falta, con un ícono de información (ⓘ) que lo explique en una o dos frases (spec §14 #48).
5. **Datos personales fuera del repo.** No se commitean configuración real, registros, fotos ni seeds con datos reales. Los tests usan datos inventados. Las credenciales de usuarios reales no se guardan en ningún archivo, ni siquiera en `.env.local`: las pruebas usan usuarios descartables. El repo es público: todo lo que se commitea se lee desde afuera.
6. **Cambios de esquema solo por migraciones.** Nunca se cambia el esquema desde el panel. Una migración ya aplicada no se edita: se crea una nueva.
7. **El cálculo no recibe la glucemia.** Si en el futuro se integra LibreLinkUp, el valor se muestra como referencia y nunca entra al cálculo (spec §13).

## Comandos

Si cambian los scripts de npm, se actualiza esta sección.

```bash
npm install
npm run dev           # servidor local de Vite
npm run build         # chequeo de tipos + build de producción (tsc -b && vite build)
npm run typecheck     # tsc -b (el tsconfig usa project references; tsc --noEmit no chequea nada); también chequea supabase/functions
npm run lint          # oxlint, con los warnings tratados como error
npm run format        # Prettier (escribe)
npm run format:check  # Prettier (solo verifica; lo usa la CI)
npm test              # vitest run (lo mismo que corre la CI)
npm run test:watch    # vitest en modo watch
```

Supabase (no hay Docker ni se usa `dev`; los comandos contra `prod` están en [docs/prod.md](docs/prod.md)). La CLI está instalada como dependencia del proyecto, por eso se usa con `npx`. Los proyectos y sus *refs* están en spec §12.1. En esta máquina la CLI queda sin vincular: se vincula a `prod` solo para un cambio y se desvincula al terminar (`npx supabase unlink`). Desde Claude Code, la CLI pide `--yes` para cambiar un proyecto remoto (`db push`, `functions deploy`): se agrega solo después del OK del usuario.

```bash
npx supabase migration new <descriptive_name>
npx supabase db push --remote                               # sin --remote, la CLI 3 busca una base local
npx supabase migration list --remote                        # qué migraciones están aplicadas
npx supabase gen types typescript --project-id zoxlvutjqolwfjcsbtog > src/lib/database.types.ts
npx supabase functions deploy transcribe-label --use-api
npx supabase functions deploy glucose-latest --use-api --no-verify-jwt
npx supabase functions deploy record-workout --use-api --no-verify-jwt
npx supabase secrets set GEMINI_API_KEY=... GEMINI_MODEL=...
```

**No usar `npx supabase config push`**: `supabase/config.toml` es solo para un stack local que no se usa, y pisaría la configuración real de Auth (por ejemplo, podría reabrir el registro). La configuración de Auth se cambia desde el panel.

Scripts (leen `.env.local`; ver `.env.example`):

```bash
node --env-file=.env.local scripts/rls-check/check.ts                 # aislamiento; crear antes los dos usuarios de prueba
node --env-file=.env.local scripts/gemini-probe/probe.ts <corrida> gemini-3.5-flash-lite
node scripts/gemini-probe/summarize.ts <corrida>
node scripts/pwa/generate-icons.ts                                    # regenera los íconos desde public/icon.svg
node scripts/usda-seed/build.ts <carpeta con los CSV> <migración nueva y vacía>   # seed USDA; nunca pisa una migración con contenido
node scripts/usda-seed/buildBasics.ts <CSV de SR Legacy> <CSV de FNDDS> <migración nueva y vacía>  # solo agrega los básicos de basics.json (M32)
node scripts/ciqual-seed/build.ts <carpeta con los XML> <migración nueva y vacía>  # seed Ciqual; igual que el de USDA
node scripts/fndds-seed/build.ts <carpeta con los CSV> <migración nueva y vacía>  # seed FNDDS; igual que el de USDA
node scripts/cofid-seed/build.ts <planilla .xlsx> <migración nueva y vacía>       # seed CoFID; igual que el de USDA
node scripts/ux-screens/capture.ts [--out <carpeta>] [--device "iPhone 15"] [--url <url>] [--sin-alerta] [--oscuro] [--solo <estado,estado>]   # capturas para el ux-designer; datos inventados, sin Supabase ni .env
npx playwright install webkit                                         # una vez por máquina, para ux-screens
```

Antes de dar una tarea por terminada tienen que pasar `npm run typecheck`, `npm run lint`, `npm run format:check` y `npm test`. Prettier no formatea los `.md`, que se editan a mano.

Vercel corre `npm test && npm run build` (en `vercel.json`): si fallan los tests, no se despliega.

## Convenciones de código

- **TypeScript en modo `strict`.** No se usa `any`. Los datos externos (respuestas de la Edge Function, JSON en general) entran como `unknown` y se validan con zod.
- **Tipos de la base**: se generan en `src/lib/database.types.ts` y ese archivo no se edita a mano. Se regeneran después de cada migración.
- **Componentes**: funciones con named exports, en archivos `PascalCase.tsx`. El resto de los archivos va en `camelCase.ts`, los hooks son `useSomething.ts` y los tests van junto al archivo que prueban, como `something.test.ts`.
- **Números**: ningún valor se redondea en la lógica ni al guardar. Solo se redondea al mostrar, con los helpers de formato de `src/domain/dose/`. No uses `toFixed` suelto en componentes.
- **Fechas**: en la base son `timestamptz`, y en la UI se muestran en `America/Argentina/Buenos_Aires` con `Intl.DateTimeFormat`.
- **Estilos**: clases de Tailwind en el componente, diseño mobile-first. Los elementos táctiles tienen que tener un tamaño cómodo para el dedo (44 px como mínimo). **Los colores se usan por su token** (`bg-paper`, `text-ink`, `bg-accent`…, definidos en `src/index.css` y explicados en `docs/ux/revision-1.md` §2), nunca por el nombre de Tailwind (`slate-500`): la paleta de Tailwind está anulada. Rojo, ámbar y verde (`danger`, `warning`, `success`) se usan solo para error, advertencia y guardado, y el rojo también para la acción que borra o corta algo ("Borrar", "Desconectar", "Descartar cambios"; UX-241); la única otra excepción es la familia de la glucosa (`glucose-*`): en los gráficos, la franja verde agua de 80 a 170 mg/dL y la línea roja debajo de 70 (`docs/ux/revision-3.md` §2.3, UX-58, y decisiones #125), y como fondo según el nivel de la lectura (`glucose-level-*`), en el encabezado de Hoy y de `/glucose`; nunca en Comida ni cerca de la dosis (UX-80). Lo mismo con la familia del ejercicio (`activity-*`, violeta): solo en los gráficos de la glucosa, nunca en la hoja Anotar ni cerca de la dosis (`docs/ux/revision-6.md`, UX-143). Las clases que comparten varios componentes (botones, campos, tarjetas) están en `src/components/styles.ts`.
- **SQL**: `snake_case`. En las políticas se usa `(select auth.uid())` y no `auth.uid()` suelto. Las funciones son `security invoker`, salvo que haya un motivo documentado.
- **Edge Function**: `provider.ts` es el único archivo que conoce a Gemini (spec §9.2). Recibe la configuración y `fetch` por parámetro, sin leer `Deno.env` adentro, para que se pueda testear con Vitest. En `glucose-latest`, su `provider.ts` es el único que conoce LibreLinkUp (spec §9.8), con la misma regla.
- No se loguean datos de salud (HC, dosis, alimentos) en la consola ni en los logs de la Edge Function.

## Estructura de un feature

```
src/
  domain/            # lógica pura, sin dependencias: dose/, label/
  lib/               # supabase.ts, database.types.ts, queryClient.ts, errors.ts,
                     # y lo que comparten varios features: foods.ts, settings.ts, search.ts,
                     # foodText.ts (textos de un alimento sin Supabase, para que los tests no lo carguen),
                     # referenceFoods.ts (la lectura de las tablas de alimentos y la búsqueda de su copia guardada) y tableFoods.ts (qué se hace con esos alimentos, sin Supabase),
                     # useFoodSearch.ts (la búsqueda de alimentos, igual en "Anotar" y en Alimentos),
                     # mealDraftStorage.ts (lo que se está anotando en la hoja "Anotar", en sessionStorage; la borra también el cierre de sesión)
                     # mealHandoff.ts (el alimento que vuelve de la foto o del alta manual a la hoja "Anotar", por el estado de navegación)
                     # glucose.ts (la última lectura del sensor, que usan Hoy, Comida y Configuración)
                     # y appTabs.ts (qué pestaña de la barra queda marcada en cada pantalla)
  components/        # UI reutilizable, sin lógica de negocio
  features/
    foods/
      api.ts         # ÚNICO lugar del feature que llama a Supabase
      queries.ts     # query keys + hooks de react-query (useFoods, useCreateFood…)
      types.ts       # tipos del feature, derivados de database.types.ts
      components/    # componentes propios del feature
      pages/         # pantallas (una por ruta)
```

Dirección de dependencias: `pages → components / queries → api → lib`. Cualquiera de ellos puede usar `domain`, pero `domain` no importa nada del proyecto. Los componentes no llaman a Supabase directo. Un feature no importa archivos internos de otro: si algo se comparte, se mueve a `components/`, `lib/` o `domain/`.

## Cuándo usar react-query

**Sí:**
- Toda **lectura** del servidor va con `useQuery`, con las query keys centralizadas en `queries.ts` de cada feature, por ejemplo `['foods', 'list', { search }]` o `['foods', 'detail', id]`. Si una lectura la usan varios features, su fetch, sus keys y su hook van en `lib/` (hoy `lib/foods.ts` con `foodsKeys` y `useFoods`, y `lib/settings.ts` con `settingsKeys` y `useSettings`), y cada key sigue definida en un solo lugar.
- Toda **escritura** va con `useMutation`, y al terminar invalida las keys afectadas.
- La llamada a `transcribe-label` también es una `useMutation`, porque es una acción y no un dato que se cachea.

**No:**
- **Para el cálculo de dosis.** Es síncrono y puro: se deriva en el render (con `useMemo` si hace falta) a partir del estado del formulario.
- Para el estado del formulario o de la UI: eso va en estado local del componente.
- **Sin optimistic updates** en registros de comida ni en alimentos. La UI muestra "guardado" solo cuando el servidor lo confirma.

## Manejo de errores en la UI

Hay cuatro tipos de error, y cada uno se muestra distinto:

| Tipo | Ejemplo | Cómo se muestra |
|---|---|---|
| Error de validación del cálculo | `INVALID_QUANTITY`, `MISSING_COOKING_FACTOR` (spec §8.4) | Al lado del campo o del ítem. El error de un campo tipeado (el `INVALID_QUANTITY` de un ítem) aparece **cuando el usuario sale del campo (blur)**, no en cada tecla. Los que no dependen de un campo se muestran enseguida: los del alimento (`MISSING_COOKING_FACTOR`), en el ítem, y los de la comida (total o dosis que desbordan, spec §14 #45), en el cuadro del total, junto con el desglose en vivo. Bloquea "Guardar". |
| Advertencia | `DOSE_ABOVE_THRESHOLD` (spec §8.5) | Pide una confirmación explícita antes de guardar. No bloquea. |
| Error esperable del backend | `VISION_QUOTA_EXCEEDED`, `DAILY_CAP_REACHED` (spec §9.3) | El mensaje de la tabla del spec, junto con la acción que corresponda ("Cargar a mano", "Reintentar"). |
| Error inesperado | Red caída, 500, excepción | Un mensaje genérico ("No se pudo guardar. Revisá la conexión y reintentá"), con la opción de reintentar y sin perder lo que se cargó. |

Reglas:
- Los errores de validación de un campo tipeado aparecen al salir del campo (los que no dependen de un campo, según la tabla), para que no salten mientras el usuario está escribiendo (por ejemplo, un campo vacío a mitad de tipeo). El desglose en vivo se sigue calculando con cada tecla; lo que espera al blur es solo el mensaje de error. Al tocar "Guardar" se muestran todos los errores pendientes, aunque el usuario no haya pasado por esos campos.
- Al usuario **nunca** se le muestran códigos, stack traces ni mensajes crudos de Supabase o Gemini.
- La traducción de código a mensaje en español se centraliza en `src/lib/errors.ts`, en un solo lugar.
- Un 401 o una sesión vencida llevan al login.
- Cada ruta tiene un error boundary, para que un fallo de render no deje la pantalla en blanco.
- Ante un error, el formulario conserva lo que el usuario cargó.

## Tests

- `src/domain/` tiene que estar cubierto por tests, **con casos borde** y no solo el caso normal (lista mínima en spec §8.6). Un cambio en el cálculo sin test no se acepta.
- Si cambia el comportamiento del cálculo, se sube `CALC_VERSION`.
- El mapeo de errores de los dos `provider.ts` se testea con un `fetch` simulado.
- El aislamiento por RLS se prueba con `scripts/rls-check/` (`docs/historia.md`, etapa 2), y se actualiza con cada tabla o política nueva.
