# Calculadora de HdC — Historia del plan

Lo que ya se hizo, sacado de [plan.md](plan.md) para que el plan quede corto (se lee en cada sesión). Acá están los criterios con los que se ordenó el MVP, sus etapas (0 a 7) y las subsecciones de las mejoras terminadas, tal como quedaron al cerrarlas. Se lee solo cuando hace falta el detalle de algo ya hecho. Cuando una mejora se termina, su subsección pasa del plan a este archivo.

---

## Criterios del orden

1. **Lo crítico primero.** El cálculo de dosis se construye y se testea antes que cualquier pantalla.
2. **Validar temprano lo incierto.** La calidad de transcripción de Gemini se prueba con un script en la etapa 1b, antes de invertir en la integración completa (etapa 6).
3. **Probar en el iPhone desde el principio.** No hay Mac, así que las rarezas de Safari y de la app instalada en la pantalla de inicio se tienen que detectar en la etapa 3, no al final.
4. **Que la app sirva lo antes posible.** Al terminar la etapa 5, con carga manual y registro de comidas, ya reemplaza la cuenta a mano. La foto suma comodidad, pero no es imprescindible.
5. **Simple de usar.** El uso diario tiene que ser "qué como, cuánto pesa en el plato, y listo". Cargar un alimento tiene que costar lo menos posible: la foto de la etiqueta (etapa 6) es la forma principal para los productos con paquete, y la tabla de referencia (etapa 6b), para los que no tienen. El formulario manual queda como último recurso. Lo que se cocina (arroz, fideos) se elige por defecto de la tabla con su valor cocido; medir el factor es **opcional**, para el producto en que se quiera más precisión (spec §14 #42).

## Convenciones de trabajo

- Hasta el MVP, una rama por etapa (`etapa-0-base`, `etapa-1-calculo`, …); después, una rama por mejora (`mejora-<tema>`). Se mergea a `main` cuando se cumplen todos los puntos de "Terminada cuando". Las ramas mergeadas se conservan.
- La CI (etapa 0) tiene que pasar en cada PR.
- **Cada etapa o mejora se trabaja en una sesión nueva de Claude Code**, que arranca solo con lo que está escrito en el repo. Por eso, al cerrarla se actualizan el estado de este plan (encabezado, tabla y "Terminada cuando") y el spec, con sus decisiones en `docs/decisiones.md`. El flujo completo está en `CLAUDE.md`.
- **Backend**: la URL de producción de Vercel apuntó al proyecto Supabase `dev` hasta el cambio a prod de la etapa 7; desde entonces apunta a `prod`, con los datos de los usuarios. Lo que se mergea llega enseguida a la app publicada: cómo se llevan a `prod` las migraciones, la Edge Function y los secrets está en `CLAUDE.md`, "Cambios que llegan a prod" (spec §14 #63).
- Ningún secret, configuración personal ni dato real se commitea (spec §11). Las fotos de etiquetas que se usen para probar van en carpetas incluidas en `.gitignore`.

## Resumen de las etapas del MVP

| # | Etapa | Terminada cuando… | Estado |
|---|---|---|---|
| 0 | Base del repo | Un push a `main` despliega en Vercel y la CI corre | ✅ PR #1 |
| 1 | Módulo de cálculo | Pasan todos los tests de spec §8.6, sin UI ni base | ✅ PR #2 |
| 1b | Prueba de Gemini con un script | Cinco etiquetas reales transcriptas y evaluadas; modelo elegido | ✅ PR #3 |
| 2 | Supabase: esquema, RLS y storage | La prueba con dos usuarios confirma el aislamiento | ✅ PR #4 |
| 3 | Login, sesión, configuración, app instalable | Login en el iPhone desde la pantalla de inicio, y la sesión sobrevive al cerrar la app | ✅ PR #7 |
| 4 | Catálogo | Papa, arroz y un alfajor cargados desde el iPhone | ✅ PR #8 |
| 5 | Registro de comida e historial | **La app se puede usar todos los días** | ✅ PR #10 |
| 6b | Tabla de referencia y formulario simple (se hace antes que la 6) | Un alimento sin paquete se elige de la tabla directo desde la comida, y el alta a mano tiene solo nombre, HC y "¿Se cocina?" | ✅ PR #11 |
| 6 | Alta por foto | Etiqueta real leída de punta a punta; la cuota agotada muestra el mensaje y deja cargar a mano | ✅ PR #12 |
| 7 | `create_meal`, pulido y paso a producción | Uso real sobre `prod` | ✅ PR #14 |

---

## Etapa 0 — Base del repo

**Objetivo**: un proyecto vacío pero completo, que compila, testea y despliega.

Incluye:
- Proyecto Vite + React + TypeScript (modo estricto), Tailwind CSS y Vitest.
- Lint y formato: oxlint (el linter que trae la plantilla actual de Vite) y Prettier.
- Estructura de carpetas de spec §12.2, con carpetas vacías donde todavía no hay código.
- `.env.example` sin valores y `.gitignore` actualizado (`.env*.local`, carpetas de muestras).
- `README.md` con el **aviso destacado** (proyecto personal, no es un dispositivo médico, no reemplaza la indicación médica), qué hace y qué no hace, y la licencia.
- GitHub Actions: chequeo de tipos (`tsc -b`), lint, formato, tests y build, en cada push.
- `vercel.json` con `npm test && npm run build`, para que Vercel no despliegue si fallan los tests.
- Proyecto en Vercel conectado al repo, con deploy automático de `main`.

**Terminada cuando**:
- [x] `npm run dev` levanta una página mínima.
- [x] Un push a `main` despliega en Vercel y la página abre desde el iPhone (https://calculadora-hdc.vercel.app/).
- [x] La CI corre y falla si se rompe un test de ejemplo.
- [x] El README tiene el aviso médico.

## Etapa 1 — Módulo de cálculo

**Objetivo**: la capa de cálculo de spec §8, completa y testeada, sin depender de nada más.

Incluye:
- `src/domain/dose/`: tipos de entrada y salida, fórmulas (§8.2), errores (§8.4), advertencias (§8.5) y `CALC_VERSION`.
- Función de redondeo **solo para mostrar** (HC con 1 decimal, dosis con 2), con tests de 1,005 y 2,675.
- `src/domain/label/`: parseo de texto a número para la transcripción (§9.7), es decir "12,5", "1.234,5", "<0,5" y textos no numéricos, más la cuenta de HC por porción a HC/100 g.
- Todos los tests de spec §8.6, incluidos los casos borde.

No incluye: UI, Supabase ni Gemini.

**Terminada cuando**:
- [x] Están implementados y pasan todos los casos de spec §8.6.
- [x] El ejemplo de spec §8.3 es un test y da exactamente ese desglose.
- [x] El módulo no importa nada de React, Supabase ni del navegador. Lo verifica una regla de oxlint (override de `src/domain/**` en `.oxlintrc.json`).

## Etapa 1b — Prueba de Gemini con un script

**Objetivo**: validar **temprano** que Gemini transcribe bien las etiquetas reales y respeta la consigna de no inventar datos. Es una etapa corta: no se integra nada a la app.

Requisitos previos (cumplidos):
- Un proyecto de Google dedicado, **sin facturación**.
- Una API key generada en Google AI Studio, guardada en `.env.local` (no se commitea).

Incluye:
- Un script en `scripts/gemini-probe/` que manda una foto con las instrucciones (§9.5) y el esquema (§9.6) y guarda la respuesta JSON. Las instrucciones y el esquema se escriben acá por primera vez y son el punto de partida de la etapa 6.
- **Tres fotos de etiquetas reales**, elegidas para cubrir casos distintos:
  1. una etiqueta con columna **por 100 g**;
  2. una etiqueta con valores **solo por porción**;
  3. una etiqueta **difícil**: con dos columnas ("tal como se vende" / "preparado"), o con reflejos o letra chica.
- Las fotos van en `scripts/gemini-probe/samples/`, que está en `.gitignore`.
- Cada foto se corre con **Flash y con Flash-Lite**.

**Criterios de evaluación**, campo por campo y contra la etiqueta real:
- Exactitud de nombre, marca, base (100 g o porción), gramos de porción y HC.
- **Cero datos inventados**: todo lo que no se ve en la foto tiene que venir como `illegible` o `not_present`.
- Las columnas múltiples se devuelven separadas y con su rótulo.
- Las respuestas cumplen el esquema.

**Terminada cuando**:
- [x] Las etiquetas pasaron por los dos modelos. En lugar de tres fotos elegidas por caso se usaron cinco productos comunes, sacados como lo haría un usuario común; ninguno traía columna por 100 g ni "preparado" (ver limitaciones en las notas).
- [x] Los resultados están anotados en [docs/notas/gemini-probe.md](notas/gemini-probe.md): aciertos, errores y datos inventados (ninguno), **sin incluir las fotos**.
- [x] Hay una decisión: `gemini-3.5-flash-lite`, con tres reglas nuevas en las instrucciones (tabla en español; observaciones en español; regla estricta para fotos borrosas, porque sin ella el modelo inventó números) y el esquema sin cambios. Además, la Edge Function va a reintentar una vez ante fallas momentáneas (spec §9.3).

En la etapa 6, las instrucciones (`prompt.ts`) y el esquema (`schema.ts`) pasaron de `scripts/gemini-probe/` a `supabase/functions/transcribe-label/`, y el script los importa de ahí (spec §14 #54).

## Etapa 2 — Supabase: esquema, RLS y storage

**Objetivo**: la base de datos de spec §7 en `dev`, con la seguridad probada.

Incluye:
- Crear los proyectos `dev` y `prod`, en São Paulo y con la configuración de spec §12.1. A `prod` todavía no se le aplica nada.
- Supabase CLI instalada como dependencia del proyecto y vinculada a `dev` (`npx supabase link`). Las migraciones van en `supabase/migrations/` y se aplican con `npx supabase db push --remote`.
- Migraciones:
  - tablas `user_settings`, `foods`, `reference_foods` (**vacía**: el seed va en la etapa 6b; al principio estaba en la 7), `meals`, `meal_items` y `vision_requests`;
  - todos los CHECK, las FK compuestas y los índices de spec §7;
  - RLS activada y con políticas en **todas** las tablas (§7.3);
  - permisos explícitos por tabla (la exposición automática está desactivada), y por columna en `meals` (solo `deleted_at` se puede actualizar);
  - trigger que crea `user_settings` al dar de alta un usuario;
  - bucket privado `food-photos` y sus políticas (§7.4).
- Las FK de `user_id` a `auth.users` van con `on delete cascade`, para que borrar un usuario desde el panel borre también sus datos. Lo necesita la limpieza de la prueba de aislamiento.
- **Deshabilitar el registro** de usuarios en `dev`. El usuario propio se crea desde el panel después de la prueba de aislamiento, con la base limpia.

No incluye: `create_meal` (pasa a la etapa 7) ni el seed USDA (pasa a la etapa 6b).

**Prueba de aislamiento**:
1. Crear a mano, desde el panel, **dos usuarios de prueba descartables**, A y B. Se puede aunque el registro esté deshabilitado. Se usan dos usuarios de prueba, en lugar del propio y uno de prueba, para que la limpieza sea solo borrarlos.
2. Correr `scripts/rls-check/check.ts`, que se loguea con supabase-js como cada usuario y pasa por la API, igual que la app. Las credenciales están en `.env.local`. El script verifica que el usuario B:
   - **no** ve filas del usuario A en `user_settings`, `foods`, `meals`, `meal_items` ni `vision_requests`;
   - **no** puede insertar filas con el `user_id` de A;
   - **no** puede actualizar ni borrar filas de A;
   - **no** puede crear un `meal_item` que apunte a un `meal` o a un `food` de A (lo bloquean las FK compuestas);
   - **no** puede listar, descargar ni subir archivos en la carpeta de A dentro de `food-photos`;
   - puede leer `reference_foods`, pero **no** escribir en ella.

   Además verifica que ningún usuario puede actualizar columnas de `meals` distintas de `deleted_at`, ni borrar filas de `foods` o `meals`; que sin sesión no se lee ninguna tabla; y que los CHECK principales (unidades en `raw_cooked`, coherencia de HC y dosis) rechazan datos incoherentes.
3. Limpieza:
   - el script borra las fotos de prueba, porque los archivos no se borran con el usuario;
   - se **borran los dos usuarios desde el panel**, y el `cascade` se lleva sus datos.

**Terminada cuando**:
- [x] `npx supabase db push --remote` aplica las migraciones en `dev` desde cero, sin errores.
- [x] El script de aislamiento pasa completo: 42 de 42 chequeos. Además se verificó que cada rechazo viene del mecanismo esperado (RLS, permisos, FK, CHECK o tipo de archivo) y no de un error del script.
- [x] Los usuarios de prueba están borrados y no quedan datos suyos: después de borrarlos, todas las tablas y el bucket quedaron en 0. Borrar al usuario A, que tenía una comida con un ítem que apuntaba a un alimento, confirmó que la cascada funciona en toda la cadena.
- [x] El registro de usuarios está deshabilitado en `dev`. El usuario propio ya está creado.

## Etapa 3 — Login, sesión, configuración y app instalable

**Objetivo**: entrar a la app desde el iPhone y quedarse logueado.

Incluye:
- Cliente Supabase (`src/lib/supabase.ts`) con `persistSession` y `autoRefreshToken` (spec §10).
- Pantalla de login con email y contraseña. Las rutas protegidas redirigen al login.
- Pantalla de configuración: ratio, umbral de dosis máxima (se pide la primera vez) y umbral de gramos por ítem (spec §6.8).
- PWA: manifest, íconos y pantalla completa al abrirla desde la pantalla de inicio.
- Navegación básica entre secciones (inicio, catálogo, historial, configuración), mobile-first. Se instalan `react-router` y `@tanstack/react-query` (spec §4.2).
- **Regla de redirección en `vercel.json`** para que todas las rutas sirvan `index.html`. Sin ella, recargar o abrir directamente una pantalla que no sea la inicial da 404 en Vercel.
- **Números que tipea el usuario**: el ratio y los umbrales se escriben con coma decimal ("12,5"), y el teclado del iPhone en español muestra coma. La conversión de texto a número va en una función pura en `src/domain/`, con tests, y no en el componente. Se decide en esta etapa si comparte reglas con `parseLabelNumber` (spec §9.7) y se anota en el spec. Decidido: `applyTypedEdit` y `parseUserNumber` en `src/domain/dose/`, sin código compartido con `parseLabelNumber` (spec §8.7, §14 #35).
- Variables de Vercel apuntando a `dev`: `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`, las mismas de `.env.local`. **Hecho: cargadas como tipo Config (no Secret, porque son públicas), en Production y Preview.**
- En Auth de `dev`: verificar que no estén activados el *time-box* de sesión ni el timeout por inactividad. **Verificado: apagados.**

Funcionalidades (ciclo de agentes): 1) base de la app y login (cliente Supabase, react-query, rutas, barra de navegación, `RequireAuth`, error boundary por ruta, rewrite de `vercel.json`) — implementada; 2) PWA (manifest, íconos, metas de iOS y safe areas, sin service worker) — implementada; 3) parseo de números tipeados en `src/domain/` (`applyTypedEdit` y `parseUserNumber`) — implementada; 4) pantalla de configuración, con el botón "Cerrar sesión" — implementada. Incluye el componente de input numérico `src/components/NumberInput.tsx`, que usa `applyTypedEdit` (no controlado, con listeners nativos: las inserciones se arman desde `beforeinput` y `paste` y se cancelan; los borrados los hace el navegador y se reconstruyen en `input` con `deletionEdit`, porque `getTargetRanges()` en un `<input>` siempre devuelve vacío; campos `type="text"` con `inputMode="decimal"`, spec §8.7), los textos en español de `DECIMAL_DOT` y `REJECTED` en `src/lib/errors.ts`, `formatUserNumber` y `parsePositiveUserNumber` en `src/domain/dose/`. Decidido: la cache de react-query se limpia en cada `SIGNED_OUT` (spec §14 #33) y "Cerrar sesión" usa `scope: 'local'` (spec §10, §14 #36).

Verificado en el iPhone (2026-11-13), con la app instalada desde el *preview* de la rama (la protección de los *preview* de Vercel está desactivada, spec §12.1):
- instalación, pantalla completa y safe areas;
- login dentro de la app, y la sesión sigue activa al cerrar la app y reabrirla al día siguiente;
- la configuración guarda y lee los tres valores, con el aviso del umbral de dosis la primera vez, y "Cerrar sesión" funciona;
- en los campos numéricos, el teclado muestra coma.

**Terminada cuando**:
- [x] Desde Safari en el iPhone, la app se agrega a la pantalla de inicio y abre a pantalla completa.
- [x] El login funciona **dentro de la app instalada**.
- [x] Al cerrar la app y volver a abrirla al día siguiente, la sesión sigue activa.
- [x] La configuración se guarda y se lee desde `user_settings`.

## Etapa 4 — Catálogo

**Objetivo**: cargar y administrar alimentos (spec §6.2–§6.5), sin foto todavía.

Incluye:
- Lista del catálogo con búsqueda por nombre y marca, y detalle de cada alimento.
- **Alta manual** (§6.3), con nota obligatoria.
- **Alta desde tabla de referencia, variante ARGENFOODS** (§5.2, §6.2): formulario con `reference_db = 'argenfoods'`, código, descripción y HC asimilables ingresados a mano.
- **Factor de cocción** (§6.4): medición asistida (peso crudo y peso cocido), carga directa, edición, y advertencia si queda fuera de 1,0–4,0. La cuenta `cocido ÷ crudo` es una cuenta como cualquier otra: va en `src/domain/dose/`, como función pura con tests de casos borde (pesos en 0, negativos o vacíos), y no en el componente (CLAUDE.md, regla 2).
- Peso por unidad opcional.
- Editar y archivar alimentos.

No incluye: la búsqueda en `reference_foods`, que necesita el seed y por eso pasa a la etapa 6b.

Funcionalidades (ciclo de agentes): 1) factor de cocción en el dominio (`cookingFactorFromWeights` e `isCookingFactorUnusual` en `src/domain/dose/cookingFactor.ts`, spec §6.4, §14 #37) — implementada; 2) lista del catálogo con búsqueda y detalle (búsqueda en el cliente, detalle en `/foods/:foodId`, `formatCookingFactor` en `src/domain/dose/format.ts`, spec §6.5, §14 #38) — implementada; 3) alta y edición (manual y ARGENFOODS, factor medido o directo con advertencia, peso por unidad) — implementada: rutas `/foods/new` y `/foods/:foodId/edit` con un único formulario (`FoodForm`), validación pura en `src/features/foods/foodForm.ts` (llama al dominio, sin cuentas propias), `parseCarbsPer100g` e `isValidCarbsPer100g` en `src/domain/dose/carbsPer100g.ts` (la regla 0–100 que usa también el cálculo), mensajes en `src/lib/errors.ts`, spec §6.2–§6.5 y §14 #39; 4) archivar — implementada: `archiveFood` en `api.ts`, `useArchiveFood` en `queries.ts` y `ArchiveFoodSection` en el detalle (recuadro de confirmación, sin desarchivar), spec §6.5 y §14 #40.

Notas para la funcionalidad 3: el catálogo no valida un factor < 1 combinado con HC/100 g alto (lo bloquea el cálculo de la comida con `EFFECTIVE_CARBS_OVER_100`); el factor medido se muestra con `formatCookingFactor` (2 decimales, ya existe en `src/domain/dose/format.ts`), y no se copia como texto al campo del factor directo.

Probado en el iPhone (2026-11-13), con la app instalada desde el *preview* de la rama y la lista de verificación de la etapa (alta manual y ARGENFOODS, factor medido y directo con su confirmación, peso por unidad, errores, edición, lista con búsqueda, detalle, archivar y sin conexión): funciona.

Al probarla, el usuario vio que cargar alimentos a mano con este formulario es engorroso y no es la app que buscaba. El catálogo (lista, búsqueda, detalle, archivar) se conserva, porque lo usan la foto y la tabla; el formulario manual pasa a ser el último recurso y se simplifica en la etapa 6 (spec §14 #41).

**Terminada cuando**:
- [x] Desde el iPhone se cargaron una papa (ARGENFOODS, a mano), un arroz (crudo, con factor medido) y un alfajor (con peso por unidad).
- [x] Un alimento `raw_cooked` sin factor queda marcado como "falta el factor".
- [x] Los alimentos archivados no aparecen para elegir (hoy, en la lista del catálogo; el selector de la etapa 5 usa la misma query).

## Etapa 5 — Registro de comida e historial

**Objetivo**: el flujo central (spec §6.6–§6.7). Con esta etapa la app ya reemplaza la cuenta a mano. Tiene que ser simple (criterio 5): buscar el alimento, poner los gramos del plato y ver los HC y la dosis, sin pasos de más.

Incluye:
- Pantalla de nueva comida: elegir alimentos, cargar gramos o unidades, ver el **desglose en vivo** calculado por el módulo de la etapa 1, la dosis exacta, el campo de dosis aplicada y la fecha y hora ajustables.
- Formato para mostrar gramos (por ejemplo, 0,5 unidades × 45 g = 22,5 g), agregado a `src/domain/dose/format.ts` con tests. Hoy existen `formatCarbs`, `formatDose` y `formatCookingFactor`, y `CLAUDE.md` prohíbe `toFixed` suelto en los componentes.
- Confirmación extra cuando hay advertencias (§8.5).
- Si `max_dose_warning_units` es `null` (el usuario todavía no lo configuró), la pantalla de comida muestra un aviso con un link a Configuración (spec §6.8, §14 #36).
- Historial: lista y detalle, mostrados desde los valores guardados en el registro. Borrado lógico.
- **Guardado provisorio sin `create_meal`**: el cliente inserta primero el `meal` y después sus `meal_items`. No es atómico. Si falla el segundo insert, el cliente marca el `meal` como borrado (`deleted_at`, que sí se puede actualizar), para que no quede un registro sin ítems. Los CHECK de la base siguen actuando. En la etapa 7 se reemplaza por `create_meal`.

Decidido: sin atajo de tandas. Al registrar una comida no se ofrece actualizar el factor del alimento; se edita solo desde el catálogo (spec §6.4, §14 #43).

Nota del catálogo (etapa 4): el selector de alimentos de la comida usa la misma query de la lista (`useFoods`, `foodsKeys.list`, ahora en `src/lib/foods.ts`), que excluye los archivados. Decidido: si un alimento se archiva mientras está en una comida sin guardar, la pantalla no saca el ítem (guarda una copia del alimento) y se guarda igual; la FK no lo impide (spec §14 #44).

Funcionalidades (ciclo de agentes): 1) pantalla de nueva comida, sin guardar (Inicio `/`, buscador, ítems en gramos o unidades, desglose en vivo con `calculateMeal`, aviso del umbral sin configurar, `formatGrams` y `needsCookingFactor` en `src/domain/dose/`, lo compartido movido a `src/lib/` y `src/components/`, spec §6.6 y §14 #44) — implementada; al revisarla, un resultado no finito (desborde) pasó a dar `INVALID_QUANTITY` y `CALC_VERSION` subió a "2" (spec §14 #45); 2) guardado provisorio (dosis aplicada, que sigue a la calculada hasta que se la toca y admite 0; fecha y hora, "Ahora" por defecto, en hora de Buenos Aires; confirmación de advertencias; insert del `meal` y después de todos sus `meal_items` en un solo pedido, con `deleted_at` en el `meal` si fallan los ítems; después de guardar, el formulario se vacía y aparece "Comida guardada."; spec §6.6, §7.2 y §14 #46) — implementada; 3) historial (lista, detalle y borrado lógico) — implementada: lista en `/history` y detalle en `/history/:mealId`, en `features/meals` (se borró `features/history`); las comidas borradas o sin ítems no aparecen (`meal_items!inner`, en la lista y en el detalle); páginas de 50 con "Ver más" (`useInfiniteQuery`, por el tope de 1000 filas de Supabase); el detalle arma el desglose con `savedItemLines` desde los valores guardados, sin recalcular ni leer el catálogo; "Borrar" con recuadro de confirmación y vuelta a la lista con `replace`; "Ver en el historial" debajo de "Comida guardada."; `ScrollRestoration` en `AppLayout` para toda la app, y "← Historial" vuelve atrás en el historial del navegador (recuperando el scroll de la lista) cuando el detalle se abrió desde una fila de la lista (una sola vez aunque se toque dos veces; con modificadores o el botón del medio actúa como link normal), con la lista 30 minutos en la cache (`gcTime`); sin migración (spec §6.7 y §14 #47).

Probado en el iPhone (2026-11-14), en Safari con el *preview* de la rama: comida mixta, guardado con advertencia, historial (detalle, editar un alimento ya usado, "← Historial", borrar) y modo avión. Funciona.

**Terminada cuando**:
- [x] Una comida mixta (arroz + banana + alfajor) muestra el mismo desglose que la cuenta a mano.
- [x] Al editar un alimento del catálogo, los registros anteriores siguen mostrando los valores originales.
- [x] Una cantidad fuera de umbral pide confirmación.
- [x] Si se simula una falla del segundo insert, no queda un registro visible sin ítems. Cubierto por los tests de `src/features/meals/api.test.ts` (falla del insert de los ítems, y también del update de `deleted_at`) y por el filtro `meal_items!inner` del historial; no se probó a mano con DevTools.
- Se quitó "Varios días de uso real, en `dev`, sin problemas": el usuario decidió cerrar la etapa con la prueba en el iPhone (spec §14 #48).

## Etapa 6 — Alta por foto

**Objetivo**: cargar alimentos desde la foto de la etiqueta (spec §6.1 y §9). Es la forma principal de cargar un producto con paquete (criterio 5).

Incluye:
- La pantalla de confirmación de la foto usa el formulario simple de la etapa 6b (spec §14 #41 y #48).
- **Lo que se cocina**: por defecto se usa la variante cocida de la tabla (etapa 6b, spec §14 #42). Si el usuario igual carga un producto que se cocina desde la foto, la confirmación ofrece medir el factor (crudo y cocido) en ese momento o después; mientras tanto queda "Falta cuánto rinde" (spec §14 #52). **Decidido** (usuario, spec §14 #55): no se sugiere la entrada cocida de la tabla; queda "Falta cuánto rinde" y la medición opcional.
- Edge Function `transcribe-label`: `index.ts`, `prompt.ts`, `schema.ts` y `provider.ts` (§9.2), más `readLabel.ts` (reintento y validación) y `dailyCap.ts` (tope de 30 por día de Buenos Aires), spec §14 #54. Las instrucciones y el esquema son los de la etapa 1b, movidos a la función.
- Secrets `GEMINI_API_KEY` y `GEMINI_MODEL` en `dev`.
- Tope diario propio en `vision_requests`.
- Tests del mapeo de errores de `provider.ts`, con un `fetch` simulado.
- Reintento automático único ante 5xx o error de red (spec §9.3), con tests: un 503 seguido de un 200 da éxito; dos 503 dan `VISION_UNAVAILABLE`; un 429 o un timeout no se reintentan.
- En el cliente:
  - captura o selección de la foto;
  - redimensión a JPEG y subida a `food-photos`;
  - llamada a la función;
  - **pantalla de confirmación** (§6.1), con columnas múltiples, cuenta por porción, aviso por rótulo no Mercosur y estados ilegible o ausente;
  - borrado de la foto si se cancela.
- **Carga a mano si falla la lectura** (§9.4): mensajes claros, botón "Cargar a mano" (misma pantalla, con la foto a la vista) y botón "Reintentar" solo si el error es `retryable`.
- Mostrar las fotos con URLs firmadas.
- Arreglo menor, anotado en la etapa 3: `parseLabelNumber('9'.repeat(400))` devuelve `Infinity` porque no chequea `Number.isFinite`. Hoy no hace daño, porque el cálculo rechaza los valores no finitos. Se arregla con una línea y un test.

**Avance**:
- **Funcionalidad 1, implementada** (Edge Function y arreglo de `parseLabelNumber`, spec §14 #54): código y tests en `supabase/functions/transcribe-label/`, chequeada por `npm run typecheck` y `npm test`. **Falta**: cargar los secrets `GEMINI_API_KEY` y `GEMINI_MODEL` en `dev` y desplegarla (`npx supabase functions deploy transcribe-label --use-api`), con el OK del usuario.
- **Funcionalidad 2, implementada** (el flujo en el cliente, spec §6.1, §9.4 y §14 #55): `/foods/label` desde el Catálogo ("Agregar con una foto"), foto → JPEG achicado → subida → lectura → confirmación, carga a mano, borrado al cancelar y la foto en el detalle. Las cuentas en `src/domain/label/` (`labelCarbsPer100g`, `isMercosurCarbsLabel`, `singleUnitLabel`) y la pantalla en `src/features/foods/labelForm.ts`, con tests; chequeada por `npm run typecheck`, `npm run lint`, `npm run format:check` y `npm test`. Sin migración. **Falta**: la prueba en el iPhone (necesita la función desplegada) y marcar los "Terminada cuando".
- **Funcionalidad 3, implementada** (instrucciones v5 y control de calorías, spec §14 #56): tras la prueba con fotos reales apuradas, reglas nuevas en `prompt.ts` (sin elegir entre dos lecturas, cada valor solo), `energy` en cada columna del esquema, `parseLabelEnergyKcal` y `carbsExceedLabelEnergy` en `src/domain/label/energy.ts`, y el aviso en el recuadro de la confirmación con la confirmación al guardar compartida con cuánto rinde. Sin migración. **Falta**: redesplegar la función (antes que el cliente) y volver a correr `scripts/gemini-probe/` con las fotos reales apuradas, anotando los resultados en `docs/notas/gemini-probe.md`.

Probado en el iPhone (2026-11-16), en la versión de prueba de la rama: etiqueta real leída y guardada con su foto, foto que no es una etiqueta, "Cancelar" y la cuota agotada (respuesta forzada en `provider.ts`, desplegada un rato en `dev` y sin commitear). El tope diario se probó contra `dev` con un usuario de prueba: con 30 lecturas en el día da `DAILY_CAP_REACHED`. La prueba con fotos reales apuradas está en `docs/notas/gemini-probe.md`. En el iPhone apareció un error: «Carbohidratos, de los cuales:» (etiqueta argentina) ofrecía restar la fibra; corregido (spec §14 #57).

**Terminada cuando**:
- [x] Una etiqueta real se lee, se confirma y se guarda con su foto, desde el iPhone.
- [x] En la pantalla de confirmación, la porción y los HC se ven destacados y juntos, con la foto a la vista (spec §6.1).
- [x] **Prueba con desenfoque real**: sacar tres fotos de etiquetas deliberadamente apuradas (movidas o mal enfocadas) y pasarlas por `scripts/gemini-probe/`. El desenfoque gaussiano de la etapa 1b degrada la imagen en forma pareja. Una foto real deja zonas legibles y zonas que no, y ahí es donde el modelo tiende a completar. Anotar los resultados en `docs/notas/gemini-probe.md` y, si aparece un número inventado, ajustar las instrucciones antes de cerrar la etapa.
- [x] Simulando la cuota agotada (por ejemplo, forzando un 429 en `provider.ts` en `dev`), la app muestra el mensaje y la carga a mano funciona con la foto.
- [x] El tope diario propio corta en el valor configurado.
- [x] Una foto que no es una etiqueta da el mensaje correspondiente.
- [x] La key de Gemini no aparece en el bundle del frontend ni en el repo.
- [x] En el caso normal, cargar un producto con paquete lleva la foto, responder ¿Se cocina antes de comer? (y elegir la columna si hay varias) y Guardar, sin tipear números. (Reescrito por el usuario en la etapa 6: antes decía "la foto y un toque para confirmar", pero la pregunta de si se cocina es obligatoria y sin valor por defecto, spec §6.3.)

## Etapa 6b — Tabla de referencia y formulario simple

**Objetivo**: los alimentos sin paquete (fruta, papa, pan, verduras) y lo que se cocina (arroz, fideos) se eligen de una tabla ya cargada, sin tipear sus HC y sin darlos de alta antes; y lo que haya que cargar a mano se carga con un formulario mínimo (spec §5.2, §6.2, §14 #41, #42 y #48). La app no tiene que parecer "un trámite": elegir qué como, poner cuánto pesa y ver la dosis.

**Se hace antes que la etapa 6**, aunque conserva su nombre para no cambiar las referencias del spec: resuelve lo que se come todos los días, no depende de Gemini y deja usar la app antes. Por eso no depende de nada de la etapa 6.

Incluye:
- **Formulario simple** (adelantado de la etapa 6, spec §14 #41 y #48). El alta y la edición a mano (`FoodForm`) muestran solo el nombre, "HC cada 100 g" y "¿Se cocina antes de comer?" (Sí / No, con palabras claras en lugar de "Estado"). El factor de cocción (opcional), la marca y el peso por unidad pasan a "Más opciones". El estado sigue siendo obligatorio: un crudo guardado como "tal como se come" triplica los HC.
- **Sin ARGENFOODS en la pantalla**: se saca la opción "Tabla ARGENFOODS", su código, su descripción y el rótulo "HC asimilables". Los alimentos ya cargados así se siguen mostrando y usando. Se decide en la etapa qué hacer con `reference_db = 'argenfoods'` en el esquema (mantenerlo o sacarlo con una migración).
- **La nota deja de ser obligatoria** en el alta manual: migración que saca o cambia el CHECK `foods_manual_requires_note`.
- **Elegir de la tabla directo desde la comida**: el buscador de Inicio muestra también los alimentos de la tabla (no solo el catálogo propio); al tocar uno, se usa en la comida sin pasar por el catálogo (si hace falta, se copia al catálogo en el momento, como dice §6.2). Para lo que se cocina, aparece la variante cocida.
- Revisar la pantalla de comida con el mismo criterio: que no pida nada de más.
- **Palabras claras en toda la app** (spec §14 #48): ningún término técnico a la vista. "Factor de cocción" no se usa: se habla de cuánto rinde al cocinarse, por ejemplo "100 g crudo rinden 260 g cocido", y en el desglose la cuenta se explica con esas palabras. Lo mismo con "Estado", "HC asimilables" y similares. Donde haga falta una explicación, un ícono de información (ⓘ) que la muestre en una o dos frases simples.
- **Seed curado de USDA FoodData Central** (dominio público, CC0), cargado por migración en `reference_foods`: entre 150 y 300 alimentos comunes sin etiqueta, con nombres en español rioplatense y HC/100 g **sin fibra** (`carbohydrate − fiber`; si no informa la fibra, no se carga). Incluye las variantes cocidas, que son la forma por defecto de cargar lo que se cocina (spec §14 #42): arroz blanco, integral y parboil hervidos; fideos comunes e integrales hervidos; legumbres; polenta; papa hervida y puré. La app avisa que el valor cocido de una tabla depende de cómo se coció, y que se puede medir el factor para más precisión (spec §5.1).
- Un script en `scripts/` que arma la migración del seed desde los archivos de USDA (sin API en la app), con la lista de `fdc_id` elegidos y sus nombres en español versionados en el repo.
- **Búsqueda en `reference_foods`** (§6.2), con las mismas reglas que la búsqueda del catálogo (sin mayúsculas ni tildes, por palabras).
- Atribución a USDA FoodData Central en la app y en el README.

Decidido: `reference_db = 'argenfoods'` se mantiene en el esquema (sin migración); los alimentos ya cargados así se conservan (spec §14 #49).

Funcionalidades (ciclo de agentes): 1) formulario simple — implementada: a la vista nombre, "¿Se cocina antes de comer?" (Sí / No, obligatoria) y "HC cada 100 g" (", en crudo" con "Sí"), con ⓘ (`src/components/InfoTip.tsx`); en "Más opciones", cuánto rinde (peso crudo y cocido, sin modo; vacíos conservan el factor guardado; "100 g crudo rinden X g cocido" con `cookedGramsPer100gRaw` en `src/domain/dose/`), la unidad, la marca y la nota opcional; sin fuente, ARGENFOODS, código ni descripción (el alta es siempre `manual` y la edición no envía las columnas de referencia); migración `foods_note_optional` (saca `foods_manual_requires_note`) y su caso en `scripts/rls-check/` (spec §6.3, §6.4 y §14 #49); 2) seed USDA — implementada: SR Legacy (abril 2018, CSV; los CSV van en `scripts/usda-seed/data/`, que no se commitea), lista curada de 185 alimentos en `scripts/usda-seed/selection.json`, script `scripts/usda-seed/build.ts` (funciones puras en `seed.ts`, con tests) que arma la migración `20261115032505_reference_foods_usda_seed.sql` (`delete` + `insert`, todo `as_eaten`), `carbsWithoutFiber` en `src/domain/dose/` y tres casos nuevos de `reference_foods` en `scripts/rls-check/` (spec §5.2, §7.1 y §14 #50). La migración la aplica la sesión principal en `dev`. 3) elegir de la tabla desde la comida — implementada: el buscador de Inicio busca también en las 185 filas de `reference_foods`, solo las que se comen tal cual (`as_eaten`, todo el seed) (`useReferenceFoods`, una sola lectura con `staleTime: Infinity`), con los grupos "Tus alimentos" y "Tabla de alimentos" (`pickerResults` en `src/features/meals/tableFoods.ts`; una entrada se oculta si su copia está entre los resultados del catálogo); al tocar una se agrega a la comida sin pedido al servidor, y al guardar `createMeal` busca la copia en el catálogo o la crea (`findOrCreateTableFood`) antes de insertar el `meal`; ⓘ con el aviso del valor de tabla en la línea de HC de cada ítem que viene de la tabla; se borró el estado "Todavía no cargaste alimentos." de la comida; sin migración (spec §6.2, §6.6, §7.2 y §14 #51). El "Terminada cuando" de la banana y el arroz se marca al probarlo en el iPhone. 4) palabras claras — implementada: ninguna pantalla dice "factor", "Estado", "Fuente", "Tabla de referencia", USDA, el código ni la descripción en inglés; cuánto rinde se dice "100 g crudo rinden X g cocido" (comida, historial, catálogo y advertencias; `cookedPer100gText`, `isFromTable` y `TABLE_VALUE_INFO` pasaron a `src/lib/foodText.ts`); el detalle del alimento muestra "De la tabla de alimentos" + ⓘ solo en las copias de la tabla, "¿Se cocina antes de comer?", el rótulo del HC del formulario y "Cuánto rinde al cocinarlo"; "Falta cuánto rinde"; Configuración con "Alerta de gramos por alimento (g)" y ⓘ en las dos alertas (`src/features/settings/fields.ts`); en la comida y el historial, a la vista los HC de cada ítem, "HC total" y "Dosis", y la cuenta en "Ver la cuenta" (`CalculationDetails`, cerrado por defecto; decisión del usuario), con la cuenta del cocido "Cocido: 78,0 × 100 ÷ 260 = 30,0 g de HC cada 100 g" y en el total solo la línea de la dosis (la suma de los ítems se sacó en la revisión porque no siempre cerraba por el redondeo); el ⓘ de la tabla, junto al nombre del alimento; se borraron `formatCookingFactor` y `REFERENCE_DB_LABELS`; test de protección `src/plainWords.test.ts`; sin migración (spec §6.5–§6.8, §8.1–§8.3, §8.6 y §14 #52); 5) atribución a USDA — implementada: texto con link al pie de Configuración y cita en el README (spec §14 #52 (10)). Al terminar la funcionalidad 4 el usuario pidió que el ciclo de agentes sea proporcional al cambio: `CLAUDE.md` y `.claude/agents/tester.md` se ajustaron. Probado en el iPhone (2026-11-15), en la versión de prueba de la rama: alta a mano, banana y arroz hervido desde la tabla, "Ver la cuenta" y la atribución a USDA. `scripts/rls-check/` pasó entero contra `dev`, con los cuatro casos nuevos. Ajustes tras la prueba: con ítems, botón «Agregar alimento» que despliega el buscador (sin ítems se ve abierto, como antes), HC sin ruido binario en la edición y texto de cuánto rinde más claro (spec §14 #53).

**Terminada cuando**:
- [x] El seed está cargado: el usuario no tiene que cargar a mano la fruta, la verdura, el pan ni lo que se cocina (185 alimentos, migración aplicada en `dev` el 2026-11-15).
- [x] Desde Inicio, una banana y un arroz hervido se buscan, se eligen de la tabla y se usan en una comida, sin darlos de alta antes, desde el iPhone.
- [x] El alta a mano muestra solo nombre, HC cada 100 g y "¿Se cocina antes de comer?", sin ARGENFOODS, código ni nota obligatoria.
- [x] La atribución a USDA está visible: al pie de Configuración (con link a FoodData Central) y en el README, "Fuentes de datos".

## Etapa 7 — `create_meal`, pulido y paso a producción

**Objetivo**: completar lo que quedó diferido y empezar a usar la app sobre `prod`.

Incluye:
- **`create_meal(payload jsonb)`** (spec §7.2): inserción atómica, `security invoker`, verificación de que los totales y la dosis coincidan con la suma de los ítems. El cliente pasa a usarla y se elimina el guardado provisorio de la etapa 5.
- Pulido: estados vacíos, mensajes de error y revisión general de la UI en el iPhone — hecho (spec §14 #62; probado en el iPhone, 2026-11-16).
- Salir de Inicio pierde la comida en curso (también los links «Cargar cuánto rinde» e «Ir a Configuración», spec §14 #52): conservarla al salir, por ejemplo en `sessionStorage` — hecho (spec §6.6 y §14 #61).
- Entrada al alta por foto desde Inicio («Agregar con una foto»), una vez que la comida en curso se conserve al salir (spec §6.1 y §14 #55) — hecho (spec §6.6 y §14 #61).
- **Cambio a prod**:
  - aplicar todas las migraciones en `prod`: `npx supabase link --project-ref zoxlvutjqolwfjcsbtog`, `npx supabase db push --remote`, y después volver a vincular `dev` (`npx supabase link --project-ref xyolhiklqqoejkapqbxt`), porque la CLI queda vinculada a un solo proyecto;
  - correr la prueba de aislamiento contra `prod`, con dos usuarios de prueba creados ahí y borrados al terminar;
  - crear el usuario propio desde el panel (el registro ya está cerrado desde la etapa 2);
  - cargar los secrets de Gemini;
  - apuntar las variables de Production de Vercel a `prod`;
  - volver a loguearse en la app instalada (al cambiar de proyecto, la sesión anterior no sirve).

  Hecho el 2026-11-16: `prod` estaba pausado por inactividad y se reactivó desde el panel; las 10 migraciones aplicadas, la Edge Function `transcribe-label` desplegada (faltaba en esta lista) con sus secrets, `scripts/rls-check/` en verde contra `prod` (60 casos), las variables de Production de Vercel apuntando a `prod` y la CLI vinculada de nuevo a `dev`. **Los usuarios se crean después de las migraciones**: el trigger `on_auth_user_created` crea su fila de `user_settings`. Los tres primeros se habían creado antes y no tenían esa fila (fallaban dos casos de `user_settings`); se borraron y se volvieron a crear. Los usuarios de prueba se borraron, el PR #14 se mergeó y el usuario se logueó en el iPhone.
- **Datos cargados en `dev`**: decidido, `prod` empieza de cero (no se migra nada de `dev`; spec §14 #59).
- README completo (spec §12.4) — hecho.
- Revisar el tamaño del bundle: desde la etapa 3, el build avisa que el JS supera los 500 kB (666 kB) — hecho (spec §14 #60).

Funcionalidades (ciclo de agentes): 1) `create_meal` — implementada: migración `create_meal` con la función (`security invoker`, `search_path` vacío, al menos un ítem, verifica la suma de los ítems y la dosis con tolerancia 0,001, devuelve el `id`; `execute` solo para `authenticated`) y sus casos en `scripts/rls-check/`; el guardado de la app pasa a una sola llamada con el payload `{ meal, items }`, después de resolver las copias de la tabla; se borró el guardado provisorio (spec §7.2 y §14 #58). Migración aplicada en `dev`, tipos regenerados y `scripts/rls-check/` en verde (60 casos, 14 de `create_meal`). 2) README completo — hecho: sección "Cómo levantarla desde cero" (spec §12.4). 3) Bundle — hecho: las librerías van en chunks propios (`vite.config.ts`), sin rutas lazy; el JS de la app quedó en 95 kB y ya no aparece el aviso de 500 kB (spec §14 #60). 4) Comida en curso y foto desde Inicio — implementada: la comida en curso se guarda con cada cambio en `sessionStorage` (validada al leerla; se borra sin ítems, al guardar con éxito y en cada `SIGNED_OUT`), y el botón "Agregar con una foto" de Inicio abre `/foods/label`, que al guardar vuelve a Inicio con el alimento por el estado de navegación y lo suma al final (un alimento cocido sin cuánto rinde no se suma y se avisa) (spec §6.1, §6.6, §10 y §14 #61). Falta probarla en el iPhone. 5) Pulido de UI — implementado: el historial agrupado por día de Buenos Aires (cada día plegable, con la cantidad de comidas y los HC del día, sumados en `src/domain/dose/`; cada comida con la hora y los nombres de sus alimentos; un día que puede seguir en la página siguiente muestra solo su nombre; los días abiertos se conservan al volver del detalle), el catálogo pasa a "Alimentos" en la barra y "Mis alimentos" en la pantalla (resultados solo con texto en la búsqueda y la lista completa detrás de "Ver todos los alimentos"), Inicio sin ítems no muestra el cuadro del total y la dosis aplicada del detalle va dentro del cuadro del total (spec §6.5, §6.6, §6.7 y §14 #62). Probadas en el iPhone por el usuario (4 y 5). 6) Cambio a prod — hecho (ver arriba).

**Terminada cuando**:
- [x] `create_meal` está en uso y el guardado no atómico ya no existe. Probado en el iPhone sobre `dev`; en `prod`, la función está aplicada y la usa la app desde el merge.
- [x] La app funciona sobre `prod` desde el iPhone. Confirmado por el usuario (2026-11-17).
- [x] El registro de usuarios está deshabilitado en `prod` (se cerró en la etapa 2, para que nadie pudiera crearse una cuenta mientras tanto).
- [x] Se tomó la decisión sobre los datos de `dev`. `prod` empieza de cero (#59).

---


## Mejoras terminadas

### M1 — Revisión de UI/UX

**Objetivo**: que la app sea más clara, más rápida de usar y más linda, con identidad propia. El usuario no es diseñador: un agente diseñador propone y el usuario elige.

Incluye (alcance acordado con el usuario, 2026-11-17, spec §14 #64):
1. **El agente `ux-designer`** (`.claude/agents/ux-designer.md`): revisa con capturas reales y propone sin límites todo lo que sea UI y UX, con criterios y fuentes explícitos (Apple HIG, heurísticas de Nielsen, Laws of UX, *Refactoring UI*, GOV.UK, WCAG 2.2, ISMP y factores humanos de la FDA, entre otros). **No imita el estilo de una app de salud**: busca una identidad propia y prioriza lo que haga mejor la app; la lectura segura de la dosis es un criterio que no se negocia. Propone; no implementa.
2. **El script de capturas** `scripts/ux-screens/`: levanta la app, se loguea con un usuario de demo de `dev` (`UX_DEMO_EMAIL` y `UX_DEMO_PASSWORD` en `.env.local`), le carga datos inventados y saca capturas de cada pantalla y estado con WebKit y el tamaño de un iPhone (Playwright 1.64.1). Nunca corre contra `prod`.
3. **Primera revisión**: el informe `docs/ux/revision-1.md` (resumen, identidad y sistema visual, propuestas `UX-xx`, flujos, a probar en el iPhone, fuentes), que se le muestra al usuario como página con las capturas. **El usuario elige** qué propuestas se hacen; se anota en el informe.
4. **Implementar lo elegido**, en tandas ordenadas por prioridad, cada una con el ciclo que corresponda a lo que toca y verificada por el `ux-designer` con capturas de antes y después.

**Terminada cuando**:
- [x] Existen el agente y el script, y el script corre de punta a punta contra `dev` (2026-11-17: 29 estados, 45 capturas; las 2 de "sin alerta" se sacan con `--sin-alerta`).
- [x] El usuario vio el informe de la primera revisión y eligió qué se hace (2026-11-17: las 27 propuestas, `UX-01` a `UX-27`, anotado en el informe, con berenjena como color de la app).
- [x] Lo elegido está implementado, verificado con capturas y probado en el iPhone (2026-11-18: las 6 tandas, PR #17; probada también en producción, anda bien).

**Tandas** (el "Orden sugerido" del informe). Cada una se verifica con el `ux-designer` en modo verificación, contra las capturas de antes en `scripts/ux-screens/out/revision-1/` (no se commitean; si no están en la máquina, se sacan de `main` antes de empezar), y el usuario la prueba en el iPhone con la versión de prueba de la rama. Los cambios al spec y a `docs/decisiones.md` van en la tanda que implementa cada propuesta.

| Tanda | Propuestas | Ciclo | Estado |
|---|---|---|---|
| 1. Base | UX-18 (colores, letra y componentes; sección 2 del informe) y UX-19 (íconos, con `lucide-react`) | Pantallas: implementer | ✅ Verificada con capturas (`out/tanda-1/`) |
| 2. Seguridad | UX-01, UX-02, UX-03 y UX-04 | Formato nuevo en `src/domain/dose/`: implementer, tester y reviewer | ✅ Testeada, revisada y verificada con capturas (`out/tanda-2b/`; spec §6.6 a §6.8, §8.1 a §8.6; #65 a #68) |
| 3. Pantalla de comida | UX-05, UX-06, UX-07, UX-13, UX-14 y UX-15 | UX-07 toca `src/domain/dose/` (cambia #46): implementer, tester y reviewer | ✅ Testeada, revisada y verificada con capturas (`out/tanda-3b/`; #69 a #73) |
| 4. Atajos | UX-08, UX-09 y UX-10 | Lógica de un feature: implementer y reviewer. UX-10 decide si reemplazar la comida necesita una función nueva en la base | ✅ Revisada y verificada con capturas (`out/tanda-4b/`; #74 a #76) |
| 5. Historial y alimentos | UX-11, UX-12, UX-17 y UX-16 | Pantallas: implementer | ✅ Verificada con capturas (`out/tanda-5/`; #77 a #80) |
| 6. Cierre | UX-20, UX-21, UX-22, UX-23, UX-24, UX-25, UX-26 (puntos 1 a 5) y UX-27 | Pantallas: implementer | ✅ Verificada con capturas en claro y oscuro (`out/tanda-6/`, `out/tanda-6b-oscuro/`; #81) |

**Decisiones para revisar en el PR** (lo que se resolvió sin que el informe lo dijera):
- Tanda 1: la paleta de Tailwind queda anulada (`--color-*: initial`) y se suman los tokens `on-accent` y `on-danger`. Las clases compartidas van en `src/components/styles.ts` (no un componente `Button`, porque hay botones que son `<Link>` o `<label>`), más `Notice`, `FieldMessage` y `DisclosureIcon`. La opción elegida del control de dos opciones lleva borde `accent` (blanco sobre `sunken` da 1,19:1). "De una porción / Cada 100 g" también pasa a control de dos opciones; "¿Qué columna usás?" sigue como lista. Los rótulos de la barra de abajo pasan a 13 px para que entre "Configuración". `lucide-react` 1.68.0 fijo: +3,2 kB de JS comprimido.
- Tanda 2 (detalle en #65 a #68): dominio nuevo `doseForCarbs` (que ahora usa `calculateMeal`, sin cambiar su resultado), `formatDoseCompact` (no toca un número con exponente), `withUnitsWord` y `unitsWord`. El visor lleva sombra siempre y, sin dosis, "—" con el mensaje en el renglón del ratio (no cambia de alto al tipear); el mensaje de ítems incompletos pierde "de arriba"; la flecha de "Ver la cuenta" es ⌄/⌃; la columna de los hidratos tiene ancho mínimo. Todo lo enfocable de Inicio tiene un margen de desplazamiento fijo (18rem más la zona segura) para no quedar bajo el visor, y lo que se desplaza deja libre el alto de la barra de abajo. Las confirmaciones (Inicio, Configuración y los dos formularios de alimento) ocupan el lugar de "Guardar" (y de "Cancelar" en los de alimento), se ubican en el medio de la pantalla y mueven el foco a su botón seguro. Los avisos en vivo (de cada alimento y el de dosis del visor) van en regiones de estado que se anuncian al aparecer. "No cambiar" vuelve el campo al ratio guardado; lo guardado es la configuración vigente, que toma la fila del servidor apenas se guarda. La fila del historial cambia solo el texto, con "Dosis" y "Aplicada" pegadas a su número (la letra de sus números queda para UX-11). Tres estados nuevos de capturas, al final: `configuracion-cambiar-ratio`, `inicio-alerta-dosis` y `alimento-rinde-raro`.
- Tanda 3 (detalle en #69 a #73): el control de dos opciones dice "Unidades | Gramos" (sin el plural del nombre de la unidad) y la unidad adentro del campo es "g", "g cocidos" o "unidades"; el campo mide 11rem (unos 176 px) para que entre "1.250,5 g cocidos" (medido en WebKit: a 10,5rem entraba con 2 px de sobra), con el espacio del sufijo justo (4,75rem), y la pista "1 alfajor = 50 g" va justo debajo del campo. "Ver la cuenta" queda debajo de los HC y sus líneas se abren a lo ancho de la tarjeta. El aviso "Quitaste…" con "Deshacer" va en el lugar de la tarjeta quitada, dentro de la lista (fijo abajo tapaba "Guardar comida"); el foco va a "Deshacer" al quitar, a la tarjeta al deshacer y, si vence con el foco adentro, a la tarjeta siguiente, a "+ Agregar alimento" o al buscador. "Deshacer" se va al guardar y, si se quitaron otros ítems mientras tanto, vuelve al final como mucho. "Con foto" se llama "Agregar con foto" para lectores de pantalla. Los atajos de la dosis van en un grupo "Valores de la lapicera"; el de la calculada nunca se marca (tocarlo vuelve al estado inicial). Al guardar con errores, el dato se ubica en el medio de la pantalla (no con el margen del visor); si el problema es del alimento, el foco va a su tarjeta; "Falta…" si está vacío y "Revisá…" si está mal; si solo fallan el total o la dosis, se mantiene "Corregí los datos marcados para poder guardar." sin moverse. En los formularios de alimento y en Configuración se va al primer campo marcado con error; el nombre vacío tiene su código propio (`NAME_REQUIRED`), cada campo de número obligatorio de los formularios de alimento tiene su mensaje (el formulario le pasa qué campo es), las dos preguntas sin elegir tienen el suyo y las alertas vacías siguen con "Completá este campo."; "Me apliqué" dice "(unidades)" solo para lectores de pantalla; los chips van en 17 px y el de la calculada lleva `aria-pressed` falso. UX-13: el contorno de foco de botones y links con teclado va en `index.css` para toda la app (también para lo que tiene `tabindex`), y la flecha del visor lo usa claro. UX-15: `setSelectionRange` en el `focus` y otra vez con `setTimeout` 0, y se cancela el `mouseup` del toque que da el foco. Estados nuevos de capturas, al final: `inicio-deshacer`, `inicio-guardar-con-error` e `inicio-cantidad-larga`.
- Tanda 4 (detalle en #74 a #76): una sola lectura nueva para los atajos de Inicio, las últimas 30 comidas con sus ítems (`['meals', 'recent']`), que Inicio no espera; los recientes no muestran lo que se cocina sin cuánto rinde. Sin ítems, "Con foto" va a la derecha del campo de búsqueda. El buscador a pantalla completa tiene su entrada en el historial del navegador: "atrás", la ✕ y elegir la sacan (la ✕ y elegir vuelven atrás), y los links que salen del panel la reemplazan; va fuera del `fieldset`, se cierra con Escape, deja inerte el resto de la página (y la barra), arranca siempre cerrado (al montar se saca la marca del estado) y no se reabre mientras vuelve atrás. "Agregar a mano" lleva lo buscado como nombre. "Repetir" y "Corregir" viajan del detalle a Inicio por el estado de navegación, con la confirmación en el detalle; si no se trae ningún ítem, la comida en curso no cambia. La lectura del detalle suma `food_id`. La corrección son dos pedidos (crear y después borrar, sin migración); el borrado filtra lo ya borrado; la fecha (al minuto) y la dosis aplicada ("8,55") se precargan para verse, y si no se tocan se guardan los valores exactos de la original; lo que no se trajo queda fijo en el aviso de la corrección, y el título pasa a "Corregir comida". "A esta hora comiste" deja afuera lo de las últimas 3 horas. `Notice` suma el tono `info` para los avisos neutros. Estados nuevos de capturas, al final: `inicio-recientes`, `inicio-buscador-pantalla-completa`, `inicio-repetir` e `inicio-corrigiendo`; `inicio-buscador` e `inicio-falta-rinde` ahora abren el panel.
- Tanda 5 (detalle en #77 a #80): el historial abre "Hoy" y "Ayer" (cambia #62 (1)), y la fila muestra solo los HC si la aplicada se ve igual que la calculada con 2 decimales, sin la flecha de la derecha. El resumen del detalle de una comida no tiene "Ver la cuenta". El detalle del alimento muestra los HC con 1 decimal ("78,0 g"), la foto debajo de los botones y, en un archivado, solo "Editar". La foto elegida pasa a la pantalla de la foto en memoria (no en el historial del navegador); sin foto (recarga o URL) queda el paso intermedio de respaldo; también el "Agregar con una foto" del buscador sin resultados abre directo la cámara; "Cancelar" también mientras se prepara; la foto fija mide un quinto largo (22 %) del alto chico de la pantalla (`svh`) y se ve entera en un `<dialog>` con "Cerrar" (sin zoom propio). A probar en el iPhone: que "Con foto" abra la cámara, la foto fija con el teclado abierto y que el foco quede debajo de ella.
- Tanda 6 (detalle en #81): el punto de Inicio no se ve estando en Inicio, y para lectores de pantalla la pestaña suma ", con una comida sin guardar"; la barra no crece con la letra del iPhone (como las de iOS). Al tocar, el oscurecido es instantáneo y está siempre (no es movimiento); el achicarse, las entradas y los giros, solo sin "Reducir movimiento". Al quitar un alimento no se pliega la tarjeta: "Quitaste…" entra con el mismo fundido (plegar pedía demorar el borrado, que maneja el foco y "Deshacer"); plegar y desplegar es un fundido del contenido, no una animación de altura. Los campos de Configuración siguen a todo el ancho. Los atajos (chips) pasan a fondo blanco con el borde de los campos (3,8:1 sobre `paper` en claro, 4,9:1 en oscuro), porque el fondo hundido no se distinguía. "¿Borrar la comida…?" nombra el día como el resto con la forma que va dentro de una frase ("de hoy 13:05", la de "Copiaste la comida…"): "Hoy, 13:05" no entra en la oración. Con la letra al máximo, "unidades" baja debajo de la dosis en el visor. En oscuro, `warning-line` es `#C99A3A` (5,4:1 sobre `warning-soft`; la tabla no lo daba), `on-accent` y `on-danger` pasan a `#221B1F`, las sombras son negras más marcadas y el resto de la tabla 2.3 pasa sin ajustes (todo medido; lo más bajo, `line-strong` sobre `surface`, 4,45:1). La raíz mide 17 px (`106.25 %`) en todos lados y, en Safari de iOS (`@supports` con `-webkit-touch-callout`, porque en la Mac `-apple-system-body` es de 13 px), la letra del sistema; los tamaños de texto pasan a rem sobre 17, y los espacios, las esquinas y el ancho de página a px (`--spacing: 4px`), para que con la letra más grande no se coman la pantalla; el visor limita sus números a 1,5 veces; el lugar del sufijo de un campo va en `em`. "Borrar comida" también es el botón que abre la confirmación. La entrada usa `public/icon.svg`. El formulario de la foto no cambió (sus campos siguen con "(g)" en el rótulo). Capturas: `--oscuro`, y la espera también aguarda que no queden formas grises. A probar en el iPhone: "Tamaño del texto" al máximo (con y sin tamaños de accesibilidad) en el visor, las tarjetas de alimento, el rinde en una fila, Configuración y la barra; que al tocar un botón se note (`:active` en iOS); "Reducir movimiento"; el modo oscuro de noche y la barra de estado de la app instalada en oscuro; y el ícono nuevo, que seguramente pide quitar la app de la pantalla de inicio y volver a agregarla.

**Cerrada** el 2026-11-18 (PR #17). Detalle conocido del script de capturas: si corta temprano por un error (por ejemplo, credenciales mal puestas), en Windows Node termina con "Assertion failed … UV_HANDLE_CLOSING" y el código 127 en lugar de 1; cuando todo sale bien, termina limpio. El permiso para correrlo está en `.claude/settings.json`.

### M2 — Sesión que el servidor no reconoce

Rama: `mejora-sesion-no-reconocida`.

**Objetivo**: que una sesión que el servidor ya no reconoce lleve al login, igual que un 401, en lugar de mostrar "No se pudo guardar…" una y otra vez. Hoy, si la llamada llega sin usuario (como `anon`, que no tiene permisos sobre nada, §7.3), PostgREST responde `42501` (permiso denegado) e `isUnauthorized` no lo reconoce. Pero `42501` también lo puede dar una política de RLS o un `grant` por columna con un usuario válido. Por eso no se trata como 401 directamente: se le pregunta al servidor si la sesión sigue viva.

Incluye:
1. **Ante un `42501`** (en una lectura o en una escritura, desde el `onError` global de `src/lib/queryClient.ts`), la app pide el usuario al servidor (`supabase.auth.getUser()`). Si no hay sesión o el servidor la rechaza (`isUnauthorized`, más `user_not_found` y la sesión que falta), cierra la sesión local y vuelve al login, sin mensaje, como un 401 (§10, #33). Si el servidor confirma el usuario, o la red falla, no hace nada: queda el error genérico de siempre. Varios `42501` juntos hacen una sola consulta.
2. **Tests** de la decisión (con el cliente de Auth simulado): `42501` con sesión válida no cierra; sin sesión, con `session_not_found` o con `user_not_found` cierra; una falla de red no cierra; otros códigos no consultan.
3. Spec §10 y una fila en `docs/decisiones.md`.

Ciclo: lógica de un feature sin cuentas, así que implementer y reviewer. No hay migración ni Edge Function.

**Terminada cuando**:
- [x] Con la sesión borrada del servidor, guardar una comida en la versión de prueba lleva al login.
- [x] Un `42501` con una sesión válida sigue mostrando el error genérico (test).
- [x] Spec y `docs/decisiones.md` al día.

Hecho por el implementer (#83): la decisión va en `src/lib/session.ts`, que recibe `getUser` y `signOut` por parámetro (con sus tests en `session.test.ts`, el cliente simulado), y el `onError` global de `queryClient.ts` la usa para todo error que no sea un 401; el reconocimiento del `42501` es `isPermissionDenied`, en `errors.ts`. Resuelto sin que el plan lo dijera: (1) `user_not_found` se sumó a los códigos de sesión inválida de `isUnauthorized` (lo más simple; también vale para un error directo de Auth); (2) si `getUser` tira una excepción, no se hace nada; (3) las lecturas con `42501` conservan sus reintentos (hasta 3), así que la consulta al servidor llega después del último; los guardados no se reintentan, así que van directo.

**Cerrada** el 2026-11-26 (PR #22). Se probó en la versión de prueba y se confirmó en el iPhone que todo sigue andando.

### M7 — Aviso de uso aceptado por usuario

**Objetivo**: que cada persona que use la app lea y acepte una vez que no es un dispositivo médico y que la dosis depende de sus propios datos, y que quede registrado que lo aceptó. Hoy no hay registro abierto, pero el aviso cubre a quien la use si algún día se abre.

Incluye (alcance acordado con el usuario, 2026-11-18):
1. **Migración**: una columna nueva en `user_settings`, la fecha en que el usuario aceptó el aviso (`timestamptz`, acepta `null`, así es compatible con la versión publicada). El usuario la puede escribir solo para sí mismo: revisar los `grant` por columna y las políticas de RLS, y sumar el caso a `scripts/rls-check/`. Spec §7 y §8 de RLS, y la tabla de permisos.
2. **La ventana**: después de entrar, si la columna está vacía, una ventana que tapa la app con el aviso completo: "Proyecto personal. No es un dispositivo médico y no reemplaza la indicación médica. La dosis sale de tu ratio y de los datos que cargues: revisalos con tu médico. El uso es bajo tu responsabilidad." y el botón "Entendido". Al tocarlo se guarda la fecha (sin optimistic update: la ventana se cierra cuando el servidor confirma; si falla, el error de siempre y se puede reintentar). No vuelve a aparecer para ese usuario, en ningún teléfono.
3. **La entrada** sigue con su línea corta ("Proyecto personal. No es un dispositivo médico y no reemplaza la indicación médica."). El README ya tiene el aviso para otra persona que la use (commit de esta rama).

Ciclo: toca la base, así que implementer, tester y reviewer. Antes de mergear, la migración se aplica en `prod` y se corre `rls-check` contra `prod` ("Cambios que llegan a prod" en `CLAUDE.md`), con el OK del usuario.

**Terminada cuando**:
- [x] La migración está aplicada en `dev`, probada con `rls-check`, y la ventana aparece una sola vez por usuario.
- [x] Spec y `docs/decisiones.md` al día.
- [x] La migración está en `prod`, con `rls-check`, antes de mergear; y se probó en el iPhone.

Hecho por el implementer (#82): la migración `20261118184810_user_settings_usage_notice` (columna y `grant update` de esa columna; el `select` ya era de toda la tabla), la ventana sobre toda la app con sesión, sus casos en `rls-check` y, en `ux-screens`, la aceptación automática del aviso del usuario de demo (sin estado nuevo de captura). La migración está aplicada en `dev`, `database.types.ts` regenerado y `rls-check` pasa en `dev`. El tester sumó que guardar Ajustes no manda la columna; el reviewer, sin hallazgos de lógica (el comentario de la migración cita §6.8 en vez de §10; no se edita porque ya está aplicada).

La migración está aplicada en `prod` y `rls-check` pasa contra `prod` (2026-11-18). La prueba en la versión de prueba se salteó (el usuario no tenía a mano su usuario de `dev`).

**Cerrada** el 2026-11-23 (PR #20). Después del merge, se confirmó en el iPhone que la ventana aparece una vez y no vuelve.

### M3, M4 y M5 — Comida que no se guarda dos veces y fotos sueltas

Rama: `mejora-guardado-y-fotos` (las tres juntas, un solo PR; alcance acordado con el usuario, 2026-11-26).

**Objetivo**: que una comida nunca quede dos veces en el historial por un reintento o por salir y volver a Inicio mientras se guarda, y que no se acumulen fotos de etiquetas que no usa ningún alimento.

Incluye:
1. **M3 y M4, una clave por comida**: cada comida en curso lleva un identificador propio (un uuid creado por el cliente, guardado junto con la comida en curso, así sobrevive a salir de Inicio). `create_meal` lo recibe; si ese usuario ya guardó una comida con esa clave, no inserta nada y devuelve el `id` de la que ya está. Migración nueva, compatible con la versión publicada: columna que acepta `null` en `meals`, único por usuario (sin `grant` nuevo: el `insert` y el `select` de la tabla cubren la columna, y el `update` sigue limitado a `deleted_at`) y `create_meal` reemplazada. Cubre la respuesta perdida (M3, #58 (5)) y el guardado doble al volver a Inicio (M4, #61 (6)): al volver, Inicio muestra ese guardado en curso y se vacía cuando termina bien. Spec §6.6, §7.1 y §7.2.
2. **M5, limpieza de fotos**: al abrir la pantalla de la foto, la app lista la carpeta del usuario en `food-photos` y borra las fotos de más de un día que no usa ningún alimento (archivados incluidos). Sin migración: las políticas de §7.4 ya permiten listar y borrar las propias. Spec §6.1 y §7.4.

Ciclo: M3 y M4 tocan la base (implementer, tester y reviewer); M5 es lógica de un feature (implementer y reviewer). Antes de mergear, la migración se aplica en `prod` y se corre `rls-check` contra `prod`, con el OK del usuario.

Hecho por el implementer, punto 1 (#85): la migración `20261127030023_meals_client_key.sql` (aplicada en `dev`, con `database.types.ts` regenerado) agrega `meals.client_key` (uuid null, unique `(user_id, client_key)`) y reemplaza `create_meal` con `on conflict do nothing`, que devuelve el `id` de la comida existente con esa clave (también si está borrada). La comida en curso lleva su clave en `sessionStorage` (se renueva con cada cambio de lo cargado) y la manda al guardar, también en una corrección; al terminar un guardado, el borrador se borra solo si tiene esa clave; el borrado de la corregida ya no filtra `deleted_at is null`. Si se vuelve a Inicio mientras sigue el guardado que empezó el Inicio anterior, el formulario lo encuentra (por la clave), se muestra guardando y se vacía con el aviso cuando termina bien; si falla, queda para reintentar. Casos nuevos en `scripts/rls-check/` y tests de la clave en el borrador, en el payload y de ese guardado en curso.

**Terminada cuando**:
- [x] Guardar dos veces la misma comida (misma clave) deja una sola en el historial (test contra `dev` en `rls-check` y tests del cliente).
- [x] Las fotos sueltas de más de un día se borran al abrir la pantalla de la foto, y las que usa un alimento no (tests).
- [x] Spec y `docs/decisiones.md` al día.
- [x] La migración está en `prod` antes de mergear (2026-11-27; sin `rls-check` en `prod`: no crea tablas ni cambia RLS), y se probó en la versión de prueba.

Hecho por el implementer, punto 2 (#86): `src/features/foods/photoCleanup.ts` (qué borrar, con tests), la lectura y el borrado en `api.ts`, un hook en `queries.ts` y el disparo al montar `NewLabelFoodPage` (una vez por apertura, también en StrictMode). Sin migración: las políticas de `food-photos` ya permiten listar y borrar lo propio. Falta probarlo en `dev` con una foto suelta de más de un día.

**Cerrada** el 2026-11-27 (PR #25). La migración está en `prod`; se probó en la versión de prueba y, después del merge, se confirmó en el iPhone que todo sigue andando.

### M8 — Glucosa del sensor en vivo

Rama: `mejora-glucosa-en-vivo` (alcance acordado con el usuario, 2026-11-27).

**Objetivo**: ver en Inicio la glucosa actual del sensor (un FreeStyle Libre, que sube sus lecturas desde la app LibreLink del celular), actualizada sola, mientras se carga la comida. Es solo una referencia: **no entra al cálculo** (regla 7 de `CLAUDE.md`) **ni se guarda** con la comida.

Incluye:
1. **Edge Function `glucose-latest`**: entra a LibreLinkUp (API no oficial) con el email y la contraseña de una cuenta principal de LibreLink, guardados en los secrets de Supabase (`LIBRE_EMAIL`, `LIBRE_PASSWORD`; el comando lo corre el usuario, en `dev` y en `prod`), y devuelve el último valor en mg/dL, la tendencia y la hora de la lectura. Solo la ve el usuario de la app habilitado en el secret `LIBRE_APP_USER_ID` (su id en cada proyecto); para otro usuario, la función responde "no configurada" y el recuadro no aparece. Que cada usuario cargue su propia cuenta es M9, y es obligatorio antes de abrir el registro. La conexión con LibreLinkUp va en un archivo propio que recibe la configuración y `fetch` por parámetro, con su mapeo de errores testeado con un `fetch` simulado. Guarda la sesión de LibreLinkUp (el pase que dura unos 6 meses) en una tabla nueva, `libre_sessions`, que solo lee y escribe la función con la key secreta (RLS sin políticas, sin `grant` a `anon` ni `authenticated`), para no entrar en cada consulta: Supabase no conserva la memoria de la función, y Abbott bloquea la cuenta si se entra muchas veces. Después de un login fallido, espera 15 min (o lo que pida Abbott) antes de reintentar. Decidido por el usuario (2026-11-27). Spec §9 (como referencia de la otra función) y §13.
2. **Recuadro en Inicio**: el valor, la flecha de tendencia y "hace X min"; se actualiza cada minuto mientras la app está visible y al volver a ella. Una lectura de más de 15 min se marca como vieja; si falla, un aviso corto que no bloquea nada. Sin colores de rango (rojo, ámbar y verde quedan para errores, advertencias y guardado). Sin términos técnicos.
3. **Docs**: spec (§2.2 y §13 pasan a funcionalidad) y `docs/decisiones.md` (cuenta principal, una cuenta real en `dev` como excepción, no se guarda).

Paso previo, en esa cuenta de LibreLink: Aplicaciones conectadas → LibreLinkUp → agregar el email de la misma cuenta; después entrar a la app LibreLinkUp con el mismo email y contraseña y aceptar la invitación y las condiciones. Sin eso, LibreLinkUp no devuelve lecturas para la cuenta principal.

Ciclo: planner (hecho, la API no oficial tenía detalles abiertos), implementer, tester (hay migración) y reviewer. Antes de mergear, la migración, la función y los secrets van a `prod`, y `rls-check` corre contra `prod`, con el OK del usuario.

Hecho por el implementer (#87 a #93): la migración `20261127040533_libre_sessions.sql` (aplicada en `dev` el 2026-11-27, con `database.types.ts` regenerado), la función `supabase/functions/glucose-latest/` (`provider.ts`, `latest.ts`, `contract.ts`, `index.ts`, con tests del mapeo de errores con `fetch` simulado y de cuándo entra y cuándo espera), los casos de `libre_sessions` en `scripts/rls-check/`, y en Inicio el recuadro (`GlucoseCard`, con `useLatestGlucose` y los textos en `glucose.ts` y `lib/errors.ts`, con tests). Spec §2.1, §6.9, §7.1, §7.3, §9.8, §11, §12.2 y §13. El tester sumó 3 casos borde y endureció los casos de `rls-check` (las cuatro operaciones de A tienen que dar error); el reviewer, sin hallazgos de código (los de docs, corregidos: la excepción de la regla 1 y de los datos reales en `dev`, en `CLAUDE.md` y spec §11). Función desplegada en `dev` (2026-11-27; sin secrets todavía: sin sesión responde 401 y el preflight 200). PR #27 abierto, CI en verde, **sin mergear**. El 2026-11-28 el usuario cargó los usuarios de prueba y los secrets en `dev`: `rls-check` pasa en `dev` (72 casos, 5 de `libre_sessions`) y un usuario que no es el habilitado recibe `GLUCOSE_NOT_CONFIGURED`. Al probar en el iPhone, el recuadro quedó trabado en "LibreLink pide que aceptes sus condiciones…" después de aceptarlas: ahora solo `GLUCOSE_NOT_CONFIGURED` corta el minuto a minuto, y la función manda `retry_at` en las respuestas de una espera, que el recuadro muestra como "Se vuelve a probar a las HH:MM:SS" (#94). Cambia la función: hay que volver a desplegarla en `dev` antes de probar.

**En `prod` (2026-11-28)**: la migración `libre_sessions` está aplicada, `glucose-latest` desplegada (con el cambio de "ahora" y la hora del próximo intento) y `rls-check` pasa contra `prod`. Se probó en `dev` que el valor coincide con LibreLink y se actualiza solo. Falta: los secrets en `prod` (los carga el usuario), borrar los dos usuarios de `rls-check` de `prod`, el merge y la confirmación en el iPhone.

**Terminada cuando**:
- [x] En el iPhone, sobre `dev`, Inicio muestra el mismo valor que la app LibreLink y se actualiza solo.
- [x] El mapeo de errores de la conexión con LibreLinkUp está testeado.
- [x] Spec y `docs/decisiones.md` al día.
- [x] `libre_sessions` está en `dev` con sus casos en `rls-check`, y la función entra a LibreLinkUp una sola vez y no en cada consulta (logs).
- [x] La migración, la función y los secrets están en `prod` antes de mergear, con `rls-check` contra `prod`, y se confirmó en el iPhone.

**Cerrada** el 2026-11-28 (PR #27). Después del merge se confirmó en el iPhone que la glucosa aparece en `prod` y el resto sigue andando.

### M10 — Gráfico de glucosa de 24 horas

Cerrada el 2026-12-17: el usuario confirmó que la probó.

Rama: `mejora-grafico-glucosa` (alcance acordado con el usuario, 2026-11-28).

**Objetivo**: ver en un gráfico cómo transcurrió la glucosa en las últimas 24 horas, de un vistazo. Como M8, es solo referencia: **no entra al cálculo** (regla 7).

Lo que se sabe:
- LibreLinkUp devuelve, además de la lectura actual, las de las últimas ~12 horas (una cada ~15 min, `/llu/connections/<patientId>/graph`). Para 24 horas hay que guardarlas.
- **Guardado híbrido** (decidido por el usuario): (a) cuando la app consulta la glucosa, la función guarda de vez en cuando las 12 horas que devuelve LibreLinkUp; (b) una tarea programada en Supabase (por ejemplo `pg_cron`, cada pocas horas, siempre menos de 12) hace lo mismo aunque la app esté cerrada, para que no queden huecos. Ninguna de las dos entra a LibreLinkUp más de lo que ya permite `libre_sessions` (M8).
- **Solo se guardan 24 horas**: lo más viejo se borra al guardar. No es un historial largo.

Incluye (a planificar):
1. Migración: tabla de lecturas por usuario (`user_id`, hora de la lectura, mg/dL; única por usuario y hora), con RLS: el usuario lee solo las suyas; escribe solo la función con la key secreta. Casos en `scripts/rls-check/`.
2. Función: guardar las lecturas de las 12 horas (la misma `glucose-latest` o una aparte; decide el planner) y una forma segura de que la llame la tarea programada sin un usuario logueado.
3. Tarea programada en `dev` y en `prod` (por migración si se puede, regla 6).
4. **Gráfico de 24 h, en una pantalla aparte** que se abre tocando el recuadro de glucosa de Inicio. Dónde va cada cosa en la app se repiensa en M11; por eso el gráfico es un componente que se puede mover sin rehacerlo. Lleva una **franja gris de 70 a 180 mg/dL**, fija e igual para todos (sin rojo, ámbar ni verde), y **una marca en la hora de cada comida guardada** en esas 24 h, sin mostrar HC ni dosis. Librería o SVG a mano: decide el planner (preferible sin dependencias nuevas). Decidido por el usuario (2026-11-28).

Ciclo: planner (decisiones abiertas: misma función o aparte, cómo llama la tarea sin usuario, librería), implementer, tester (hay migración) y reviewer.

Hecho por el implementer, parte 1 (base y función, #95 a #99): las migraciones `20261127234822_glucose_readings.sql` (la tabla con RLS y `libre_sessions.graph_synced_at`) y `20261127234824_glucose_sync_schedule.sql` (`pg_cron` y `pg_net`, la tarea `glucose-sync` cada 3 h, que lee la URL y la key de Vault); en `glucose-latest`, el modo tarea (key secreta en `apikey`), la lectura del gráfico en `provider.ts`, `sync.ts` (cuándo toca y qué se guarda) y el guardado en `index.ts`, con tests; `verify_jwt = false` en `supabase/config.toml`; los casos de `glucose_readings` y del 401 sin usuario en `scripts/rls-check/`. Spec §7.1, §7.3, §7.5, §9.8, §11, §12.1, §12.2 y §13. El tester sumó casos (`readGraph` nunca entra; `loggedIn` cuando la sesión recién dada se rechaza) y el reviewer pidió sacar a `sync.ts` la condición que decide si se lee el gráfico (`shouldSyncGraph`), con tests.

Hecho por el implementer, parte 2 (pantalla y gráfico, #100 a #104): `glucoseChart.ts` (ventana, escala, cortes, marcas, horas y la descripción para lectores de pantalla, con tests), `components/GlucoseChart.tsx` (SVG a mano, solo props), `pages/GlucoseChartPage.tsx` en `/glucose`, `useNow.ts` (sacado del recuadro), el recuadro de Inicio como link al gráfico, `fetchGlucoseDay` y `fetchDayMealTimes` en `api.ts`, `useGlucoseDay` y `useMealMarks` en `queries.ts` (borrar una comida relee las marcas), con tests; los textos nuevos en `plainWords.test.ts`; tres estados nuevos en `scripts/ux-screens/` (`inicio-glucosa` y `glucosa`, con lecturas inventadas respondidas en el navegador, y `glucosa-sin-lecturas`). Spec §6.9, §6.10 (nueva), §12.2 y §13.

**Tanda de diseño (revisión 2, 2026-11-27)**: el `ux-designer` revisó el gráfico y el recuadro con capturas (`docs/ux/revision-2.md`) y el usuario eligió las nueve propuestas (UX-28 a UX-36), con UX-31 arrancando en 24 h, UX-33 sin link al detalle de la comida y UX-34 con la franja **verde** (opción B, cambia la regla de colores de `CLAUDE.md`; #106). Hecho: el valor actual arriba del gráfico (`components/GlucoseNow.tsx`, compartido con el recuadro); el selector 3 · 6 · 12 · 24 h; tocar o arrastrar para ver una lectura, también como control ajustable para VoiceOver y teclado (#105); guías, "mg/dL", "ahora" y un gráfico más alto; los puntos de ahora, el más bajo y el más alto; el ícono de cubiertos en cada comida; la franja verde con tokens propios (`range`, `range-line`) y una leyenda; la curva de 3 horas en el recuadro de Inicio (`components/GlucoseSparkline.tsx`, #107); los textos de sin lecturas y la línea punteada en los huecos de más de una hora. Las cuentas del dibujo nuevas, en `glucoseChart.ts` con tests. Spec §6.9, §6.10 y §12.2; decisiones #87, #104 y #105 a #108. Un estado nuevo en `scripts/ux-screens/` (`glucosa-toque`). La lista de "A probar en el iPhone" está en la revisión 2, §5. (El punto 4 de "Incluye" decía "franja gris": ahora es verde.)

**En `dev` (2026-11-28)**: las dos migraciones aplicadas, `database.types.ts` regenerado, `glucose-latest` desplegada con `--no-verify-jwt` y `rls-check` pasa (con los casos de `glucose_readings` y el 401 sin usuario). Falta en `dev`: los dos secrets de Vault (los carga el usuario, spec §12.1), una corrida de la tarea a mano y ver en los logs que `GRAPH` aparece como mucho cada 15 min y nunca junto a `LOGIN`; probar el gráfico en el iPhone.

**En `prod`, antes de mergear y en este orden**: `db push` de las dos migraciones; deploy de `glucose-latest` con `--no-verify-jwt` (después de la migración: la función nueva lee `graph_synced_at`); los dos secrets de Vault de `prod` (con su URL y su key; los carga el usuario); `rls-check` contra `prod`; ver una corrida buena de la tarea en `cron.job_run_details`.

**En `prod` (2026-11-28)**: las dos migraciones aplicadas, `glucose-latest` desplegada con `--no-verify-jwt`, los dos secrets de Vault cargados por el usuario, `rls-check` pasa contra `prod` (con los usuarios de prueba que ya había), y una corrida a mano de la tarea respondió `{"ok":true}` y guardó las lecturas; la tarea `glucose-sync` está activa. En `dev` el usuario probó la pantalla en el iPhone (versión de prueba, en el navegador): anda bien; la leyenda queda debajo del borde en el navegador, y se confirma en la app instalada después del merge. La tarea `glucose-sync` de `dev` quedó apagada (2026-11-28, decisión del usuario): en `dev` no queda nada leyendo la cuenta de LibreLink.

**Revisión del espacio (rama `mejora-grafico-glucosa-espacio`, 2026-11-28)**: el gráfico se veía chico en la app instalada, con espacio vacío abajo, y en Safari tapaba la leyenda. El `ux-designer` lo comparó con otras apps (`docs/ux/revision-2.md`, "Revisión del espacio") y propuso UX-37 a UX-40, con la decisión delegada por el usuario. Hecho: la página ocupa el alto visible y solo crece el dibujo (260 a 520 px, medido y dibujado en px reales), el panel de borde a borde, el encabezado en un renglón y la pestaña Inicio marcada en `/glucose`. Spec §6.10; decisiones #108 (en px) y #109. Falta probarlo en el iPhone (lista en la revisión, R.7).

**Lectura actual guardada (misma rama, 2026-11-28)**: en `prod` se vio que el gráfico de LibreLinkUp llega con 15 a 30 min de atraso y el último tramo nunca quedaba guardado. `glucose-latest` guarda también la lectura actual, como mucho una cada 15 min (`sync.ts`, con tests; #110, spec §9.8). Falta desplegar la función en `dev` y en `prod` antes de mergear (sin migración).

**Revisión de detalle (misma rama, 2026-11-28)**: el `ux-designer` propuso UX-41 a UX-52 (`docs/ux/revision-2.md`, "Revisión de detalle"), seis pedidas por el usuario y el resto delegadas. Hecho, salvo UX-48 (resuelta por #110): el gráfico sin ⓘ ni leyenda, con el título centrado, guías de 50 en 50, textos a 13 px, la hora actual al final del eje, la lectura tocada en un globo arriba del dibujo y el panel hasta la barra de pestañas; el número y "mg/dL" sobre la misma línea; la franja de la curva de Inicio del ancho de la línea; y todos los ⓘ de la app abren un globo encima, sin mover nada (#111 a #113). Falta probarlo en el iPhone (D.5 del informe).

**Terminada cuando**:
- [x] El gráfico muestra las últimas 24 h en el iPhone, sin huecos aunque la app haya estado cerrada más de 12 h. Se comprueba en `prod`, con la app instalada, al día siguiente del merge (en `dev` se confirmó el guardado de 12 h, y la tarea quedó apagada para no leer la cuenta real; se prende con `cron.alter_job(..., active := true)`).
- [x] La tabla tiene RLS probada con `rls-check` y guarda solo 24 h.
- [x] Spec y `docs/decisiones.md` al día.
- [x] Migración, función y tarea en `prod` antes de mergear, con `rls-check` contra `prod`; se confirmó en el iPhone.


### M15 — Ordenar el código

Rama: `mejora-dividir-archivos` (alcance acordado con el usuario, 2026-11-29).

**Objetivo**: código más fácil de leer y de cambiar, sin cambiar nada de lo que se ve ni de lo que hace la app.

Incluye:
1. Sacar los caminos de "volver a Hoy" que quedaron sin uso con la tanda 6 de M11 (`FROM_TODAY_STATE`, `fromToday`, `pickedFoodState`).
2. Partir `src/features/meals/components/GlucoseChart.tsx` en archivos más chicos.
3. Partir `src/features/meals/components/MealForm.tsx` en archivos más chicos.

No incluye: cambios de pantalla, de textos ni del cálculo (`src/domain/` no se toca).

**Terminada cuando**:
- [x] Los tres puntos están hechos, sin cambios de comportamiento, y revisados por el reviewer.
- [x] Pasan typecheck, lint, format y los tests.

Resultado: 193 líneas menos de caminos sin uso; `GlucoseChart.tsx` de 1130 a 537 líneas (subcarpeta `glucoseChart/`) y `MealForm.tsx` de 1254 a 796 (subcarpeta `mealForm/`), sin cambios de comportamiento.


### M17 — Cargar todo fácil y rápido

Rama: `mejora-carga-facil`. El alcance lo acordó el usuario el 2026-11-30, al elegir la versión del diseñador de la revisión 4 ("Cuarta vuelta: desde el gráfico"; boceto `docs/ux/bocetos/carga-v5-disenador.html`).

**Objetivo**: que anotar sea rápido y sin vueltas. Una comida, solo la insulina o una comida de la que no se saben los hidratos se cargan desde el gráfico de Hoy, en una hoja, sin elegir antes qué tipo de registro es y sin nada que configurar.

**Criterio para todo M17**: es una app en la que se confía, no una para configurar. Lo que no hace falta para anotar no está en pantalla. Los textos son serios e impersonales: "Insulina", "Hidratos desconocidos", "Descripción (opcional)"; nada en primera persona.

Incluye:
1. **Los datos** (ciclo completo, con planner): un registro puede no tener alimentos. Lo que se guarda depende de lo que se carga:
   - con alimentos, una comida con sus HC y su dosis, como hoy;
   - sin alimentos, solo la insulina;
   - con "Hidratos desconocidos", una comida sin conteo, con descripción opcional y la insulina si se cargó. Sin foto: la foto es solo para la etiqueta de un alimento nuevo (usuario, 2026-11-30).

   La app nunca estima HC ni calcula dosis sin alimentos. La migración tiene que ser compatible con la versión publicada (`CLAUDE.md`), con RLS, `rls-check` y tests. Va a `prod` antes de mergear. Cambia spec §6.6, §7.1, §7.2 y §8.5, y la decisión #58.

   Avance: hechos el código, la migración `20261130034031_meal_kinds`, los tests y los casos de `rls-check` (#145). Aplicada en `dev` y en `prod` (2026-11-30), con `database.types.ts` regenerado y `rls-check` en `dev`. Las lecturas no cambian hasta los puntos 2 y 3.
2. **La carga desde Hoy** (implementer y reviewer):
   - Abajo del gráfico, "Buscar alimento" y un botón "Insulina". Los dos abren una hoja sobre el gráfico, y sale la pestaña Comida.
   - Al tocar el buscador aparecen los alimentos de siempre, con la cantidad de la última vez. La búsqueda trae los alimentos propios y la tabla juntos.
   - Un alimento conocido se toca y se le ponen los gramos, sin error antes de tipear.
   - Un alimento nuevo se carga con la foto de la etiqueta o a mano, como hoy, incluido cuánto rinde si se cocina.
   - La dosis calculada aparece una sola vez, como valor inicial del campo Insulina. Si se cambia, se ve la calculada debajo.
   - "Hidratos desconocidos" es una opción aparte, no un alimento de la lista.
   - La hora es siempre la del momento de guardar: no hay "¿Cuándo?". Al guardar, la hoja se cierra y queda la marca en el gráfico.
   - Si se cierra a medio cargar, se retoma donde quedó.

   Avance: hecho (#146 a #149), revisado por el reviewer (su hallazgo, la comparación con la alerta de dosis fuera de `src/domain/`, arreglado). Las marcas de solo insulina y sin conteo abren un detalle que todavía no los lee (punto 3). Verificado con capturas (punto 4); falta probarlo en el iPhone, sobre todo el "atrás" y el teclado al abrir la hoja.
3. **Historial y detalle**: muestran la insulina sola y la comida sin conteo con palabras claras (implementer).

   Avance: hecho (#150): la lista y el detalle leen los tres tipos (los recientes de la hoja siguen solo con comidas contadas), con sus textos por tipo y sin "Repetir" ni "Corregir" fuera de las contadas. Estados nuevos en `scripts/ux-screens/`: `insulina-detalle` y `sin-conteo-detalle` (y "Ayer" con los tres tipos en `historial-hoy-ayer`), con un registro de cada tipo que el script agrega ayer. Revisado por el reviewer sin hallazgos y probado en `dev`.
4. **Verificación**: el `ux-designer`, con capturas de antes y después, y el usuario, en el iPhone.

   Avance: verificado con capturas (`docs/ux/revision-4.md`, "Verificación de M17"): los puntos 2 y 3 cumplidos, con tres arreglos elegidos por el usuario y hechos (UX-103 a UX-105, #151; UX-106 descartado). Falta probarlo en el iPhone con la lista de esa nota (sobre todo el "atrás" y el teclado al abrir la hoja); después, el PR.

Las decisiones que cambian (además de #58, las de Comida que la hoja reemplaza: #66, #71, #74, #75, #124, #129 y UX-63) se registran al implementar.

No incluye: elegir o corregir la hora de un registro, estimar HC por tamaño de plato, ni los conceptos descartados de la revisión 4.

Terminada cuando:
- [x] El usuario eligió el diseño (revisión 4, 2026-11-30).
- [x] Un registro sin alimentos (solo insulina, o comida sin conteo) se guarda en `dev` y en `prod`, sin romper la versión publicada, con `rls-check` y tests al día.
- [x] Los tres casos se cargan desde Hoy como en el boceto, sin la pestaña Comida (falta verlo en el iPhone).
- [x] Historial y detalle muestran los tres tipos (falta verlo en `dev` y en el iPhone).
- [x] Verificado con capturas (2026-12-01). La prueba en el iPhone (lista de la verificación en `docs/ux/revision-4.md`) la hace el usuario en `prod`, después del merge.
- [x] Spec y `docs/decisiones.md` al día.

Resultado: PR #62, mergeado el 2026-12-01. UX-106 (la ✕ que se va al bajar) quedó afuera por elección del usuario.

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
- [x] Lo elegido está implementado, verificado con capturas y probado en el iPhone.
- [x] Una comida guardada muestra su glucosa de antes y después, también pasadas las 24 h.
- [x] Spec y `docs/decisiones.md` al día.

Resultado: terminada y probada en el iPhone (confirmado por el usuario el 2026-12-08). Último PR: #57.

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
- [x] Desde "Anotar" se anota todo en una hoja (comida contada o sin conteo, rápida y lenta), y se guarda todo o nada.
- [x] Historial y detalle según UX-123 ("Anotada con esta comida", "Corregir" en la insulina, la comida sin "—").
- [x] Migración `create_entry` en `dev` y en `prod` (2026-12-04) antes de mergear, con `rls-check` en `dev` (no crea tablas ni cambia RLS).
- [x] Probado en el iPhone con los "A probar" de UX-125 (sin el punto 2, que quedó sin efecto).
- [x] Migración en `dev` y en `prod` antes de mergear, con `rls-check` y tests al día.
- [x] Verificado con capturas (2026-12-03) y probado en el iPhone.
- [x] Spec y `docs/decisiones.md` al día.

Resultado: terminada y probada en el iPhone (confirmado por el usuario el 2026-12-08). Último PR: #68.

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
- [x] Al volver a la app no se ve una glucosa vieja como actual, y el número nuevo llega bastante más rápido que hoy.
- [x] El gráfico queda completo, sin hueco y sin cambiar de pestaña.
- [x] Chequeos pasando; spec y decisiones al día.
- [x] `glucose-latest` en `dev` y en `prod` antes de mergear (2026-12-04).
- [x] Probado en el iPhone.

Resultado: terminada y probada en el iPhone (confirmado por el usuario el 2026-12-08). Último PR: #69.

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
- [x] Probada en el iPhone (sección 5 de la revisión).
- [x] `docs/ux/revision-1.md` §2 y `docs/decisiones.md` al día.

Resultado: terminada y probada en el iPhone (confirmado por el usuario el 2026-12-08). Último PR: #71.

### M22 — Ejercicio

Rama: `mejora-ejercicio`. Alcance acordado con el usuario el 2026-12-05.

**Objetivo**: que cada entrenamiento del Apple Watch quede anotado solo en la app y se vea en el gráfico de Hoy, junto a la glucosa. Es solo para ver: no entra al cálculo ni cambia la dosis (#171).

Cómo llega: la app es web y Safari no lee Salud ni Fitness, así que el ejercicio lo manda un atajo de la app Atajos del iPhone, con la automatización que se dispara al terminar un entrenamiento en el reloj. No se anota a mano.

Incluye, en tandas (cada una en una sesión nueva):
1. **Prueba en el iPhone**: armar el atajo a mano y ver qué datos devuelve Atajos de cada entrenamiento (tipo, inicio y fin, duración, calorías; si da más, como la distancia, se decide) y si la automatización corre sin pedir confirmación. Si no sirve, se replantea antes de escribir código. El resultado va a `docs/notas/`. **Hecha** (2026-12-07): Atajos no lee entrenamientos por su cuenta, así que el atajo usa la acción **Find Workout** de la app gratuita Actions, que trae cada entrenamiento con un identificador único. Con el iPhone bloqueado iOS no deja leer Salud, así que el atajo corre al terminar el entrenamiento y también al abrir WhatsApp, y manda los del último día (#173). Detalle en [docs/notas/atajo-ejercicio.md](notas/atajo-ejercicio.md).
2. **Recibir y guardar**: una tabla nueva con RLS y una Edge Function que recibe lo que manda el atajo, con una clave por usuario que se genera en Configuración. Sin duplicados si el atajo manda dos veces el mismo entrenamiento (por su identificador; el atajo manda varias veces los del último día). **Hecha** (2026-12-07, #174 a #181): migración `workouts` (tablas `workouts` y `workout_keys` con RLS, y `regenerate_workout_key`), Edge Function `record-workout` (clave en el header `x-workout-key`, un pedido por entrenamiento, lo principal en columnas y el resto en `details`, y si llega dos veces queda el último) y la tarjeta "Ejercicio" en Configuración (crear, copiar y generar otra clave). Migración y función en `dev` y en `prod` (2026-12-07), con `rls-check` pasando en los dos; falta probar el atajo real.
3. **Verlo en el gráfico**: el `ux-designer` propone cómo se ve el ejercicio en el gráfico de Hoy (en cualquier día), el usuario elige y se implementa. Propuestas en [docs/ux/revision-6.md](ux/revision-6.md), con bocetos. **El usuario eligió** (2026-12-07) el concepto B (telón y cinta) en violeta, con UX-139 a UX-143. Se hace en tres partes, cada una en una sesión: (1) UX-138, solo el dibujo (telón y cinta), y UX-142 (la medianoche); (2) UX-139 y UX-140 (tocar la cinta y "· Correr" al arrastrar); (3) UX-141 (el detalle de la comida), los estados de `scripts/ux-screens/` (y arreglar `glucosa-comidas-juntas`) y la verificación con capturas. **Parte 1 hecha** (2026-12-07, #182 a #184): tokens `activity-*`, la lectura de `workouts` de las últimas 24 h y el telón y la cinta en el gráfico de Hoy y `/glucose`. **Parte 2 hecha** (2026-12-07, #187 a #190): el globo al tocar la cinta (nombres en castellano en `src/lib/workoutText.ts`, horas, duración, calorías y distancia en km), las cintas cercanas agrupadas en un botón, "· Correr" al arrastrar y el ejercicio en lo que lee VoiceOver; revisada por el reviewer sin hallazgos. **Parte 3 hecha** (2026-12-07, #191): el telón, la cinta y el renglón "Ejercicio: **Caminar** de 22:30 a 23:15" en el detalle de una comida (de cualquier día), revisada sin hallazgos; los estados del ejercicio en `scripts/ux-screens/` y `glucosa-comidas-juntas` arreglado. El `ux-designer` verificó la tanda con capturas: UX-138 a UX-143 cumplidas (revisión 6, §7), con dos detalles de pulido ya corregidos. **Tanda 3 hecha**; falta probarla en el iPhone (el violeta en modo oscuro, tocar la cinta en 24 h).
4. **Instrucciones**: los pasos para configurar el atajo, en Configuración. El usuario eligió (2026-12-07) un **link de iCloud** al atajo ya armado, que pide la clave al instalarlo; los pasos para armarlo, en [docs/notas/atajo-ejercicio.md](notas/atajo-ejercicio.md). Propuestas en [docs/ux/revision-8.md](ux/revision-8.md): **eligió el concepto C** (el más fácil para el usuario), UX-153 a UX-156. **Implementada** (2026-12-07, #192): el renglón "Ejercicio" en Configuración con el último recibido, la pantalla `/settings/exercise` con los cinco pasos, el aviso "Llegó.", la confirmación de "Generar otra clave" y "Ratio"; revisada por el reviewer. Link de iCloud puesto en `WORKOUT_SHORTCUT_URL` (2026-12-08; el atajo, probado en el iPhone del usuario). Verificada con capturas por el `ux-designer` (revisión 8, §7), con sus observaciones arregladas en `scripts/ux-screens/` (2026-12-08). Falta confirmar en un iPhone en español los nombres de Atajos (revisión 8, §5).

Terminada cuando:
- [x] Un entrenamiento terminado en el Apple Watch aparece solo en el gráfico de Hoy, en `prod`, sin abrir el atajo a mano (probado el 2026-12-08, con el iPhone desbloqueado y bloqueado + WhatsApp).
- [x] Otro usuario no ve ni puede mandar ejercicios de otro (`scripts/rls-check/`).
- [x] El cálculo de la dosis no cambia.
- [x] Las instrucciones del atajo están en Configuración y se probaron siguiéndolas en el iPhone.

Resultado: terminada y probada en el iPhone (confirmado por el usuario el 2026-12-08). Último PR: #80.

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
     4. **Hecha**: tus insulinas: la hoja con la lista de marcas y el nombre en todas las pantallas (UX-160; la marca reemplaza a "Insulina rápida"/"Insulina lenta"). Parte 4a **hecha** (#198): el grupo "Tus insulinas" de Configuración con su hoja, guardada al tocar; las listas y el nombre a mostrar en `src/lib/insulins.ts`. Parte 4b **hecha** (#199): la marca en el historial, el detalle, el aviso al guardar y la marca del gráfico; la hoja "Anotar" sigue con "Rápida" y "Lenta". Faltan el reviewer y la verificación con capturas.
     Al final, el reviewer sobre el conjunto y la verificación del `ux-designer` con capturas. **Hechos** (2026-12-07): el reviewer, sin hallazgos importantes (un menor arreglado y otro anotado en #198); la verificación (revisión 9, sección 8, `out/m19-t3/`) pide dos arreglos obligatorios (las alertas del bloque de la dosis en tres renglones y el "170" de "Tu rango" que baja solo) y deja tres opcionales para que elija el usuario. Esos arreglos los reemplaza la tanda 4.
4. **Nombres comunes** (pedido del usuario al ver las capturas, 2026-12-07): títulos y formas como en otras apps, nada personalizado. Revisión 10 de UX; el usuario eligió el camino B y los nombres en toda la app (UX-173 a UX-178, #200). En cuatro partes, una por sesión: (1) Configuración como lista del iPhone con los nombres comunes (UX-173, UX-174): **hecha** (2026-12-07; los tres renglones de "Dosis" abren por ahora una sola hoja con los tres campos, #201); (2) el ratio y las alertas en una hoja con "Guardar" (UX-175): **hecha** (2026-12-08; una hoja por renglón, que guarda solo su valor, #202); (3) las hojas del rango y de la insulina (UX-176, UX-177): **hecha** (2026-12-08; dos hojas, "Rango objetivo" y "Glucosa baja", cada una guarda solo sus números, sin "Volver a…", #203; la hoja de la insulina con tilde, título fijo y "Otra…" en la misma hoja, #204); (4) los nombres del resto de la app (UX-178): **hecha** (2026-12-08; "Hoy", "Alimentos", "Comida", "Insulina", "Sin contar hidratos" y "Dosis calculada", #205). El reviewer sobre la tanda: sin hallazgos importantes (los menores, arreglados). La verificación (revisión 10, sección 8): cumplidas UX-173, UX-174, UX-176 a UX-178, y UX-175 parcial. Los cuatro arreglos obligatorios, **hechos** (2026-12-08): el campo de las hojas de gramos más angosto, así "Gramos de HC por unidad" entra en un renglón; el error de las hojas de "Dosis" dentro de la tarjeta, debajo del campo, como en el rango; el valor de cada renglón pasa a un segundo renglón en lugar de cortarse con "…"; y en el script, `configuracion-insulinas` con la hoja "Otra insulina" y los estados nuevos `configuracion-insulinas-lista`, `configuracion-alerta-dosis`, `configuracion-alerta-alimento` y `configuracion-ratio-error` (capturas en `out/m19-t4-arreglos/`). Los opcionales: el usuario eligió los tres recomendados y dejar "Otra insulina" como está (2026-12-08); **hechos**: la nota de las alertas repartida en dos renglones, el ratio como "1 unidad cada 15 g de HC" en todos lados y, en el ejemplo de "Glucosa baja", solo el número de la línea roja (capturas en `out/m19-t4-opcionales/`). Falta probar la tanda en el iPhone (revisión 10, sección 8).
5. **La glucosa baja fija en 70** (pedido del usuario, 2026-12-08, #206): **hecha**. Sale el renglón "Glucosa baja" de Configuración y su hoja; la línea roja es 70 para todos y el mínimo del "Rango objetivo" no puede ser menor que 70. La columna `low_line_mgdl` queda en la base (sin migración) y al guardar el rango se manda en 70. En el script, `configuracion-rango-error` pasa a la hoja "Rango objetivo" con el mínimo en 60.

No incluye: la cuenta de LibreLink (M9).

**Terminada cuando**:
- [x] El usuario eligió las propuestas de la revisión.
- [x] La migración está en `dev` y en `prod`, con `rls-check` al día.
- [x] El gráfico abre en el período elegido, respeta lo del máximo y el mínimo y usa el rango del usuario.
- [x] El nombre de cada insulina se ve en todas las pantallas.
- [x] Probada en el iPhone con la versión de prueba de la rama.

Resultado: terminada y probada en el iPhone (confirmado por el usuario el 2026-12-08). Último PR: #81 y #82.

### M9 — Cada usuario conecta su LibreLink

**Objetivo**: que cualquier usuario de la app vea su propia glucosa, cargando su cuenta de LibreLink en Configuración, sin que nadie toque los secrets de Supabase. Es lo que falta para abrir el registro. El alcance lo acordó el usuario al pedir M8 (2026-11-27) y M9 (2026-12-15, sin consultas: lo abierto se resuelve con la opción más simple y va al PR).

Incluye:
1. ✅ **La cuenta guardada cifrada**: tabla `libre_accounts` (una fila por usuario: el email y la contraseña cifrados con AES-GCM en la función, con una key que está solo en los secrets de Supabase, `LIBRE_CREDENTIALS_KEY`). RLS sin políticas, como `libre_sessions`: solo la función la lee y la escribe.
2. ✅ **`glucose-latest` por usuario**: cada usuario entra con su cuenta; sin cuenta, `GLUCOSE_NOT_CONFIGURED`. Dos acciones nuevas en el mismo `POST`, con cuerpo: **conectar** (prueba el email y la contraseña con un login y, si entra, los guarda; si no, no guarda nada) y **desconectar** (borra la cuenta y su sesión). Sin cuerpo, lo de siempre (la versión publicada sigue andando). La tarea programada pasa por todos los usuarios con cuenta. Mientras tanto, el usuario de los secrets de M8 sigue andando: la primera vez, la función copia esa cuenta a la tabla; después se borran los secrets.
3. ✅ **Configuración**: un grupo para conectar, ver y desconectar el sensor; y en Hoy, "Todavía no conectaste tu sensor." lleva a conectarlo. La pantalla la diseña el `ux-designer` (revisión 14 de UX, UX-197 a UX-203, elegidas por la sesión por pedido del usuario; verificada con capturas, con un retoque).

Avance (2026-12-15): todo implementado, revisado (la base y la función con Opus) y en `dev`: la tarea copió la cuenta de los secrets de M8 a `libre_accounts`, los secrets de `dev` se borraron y la función sigue leyendo con la cuenta de la tabla. En `prod` (2026-12-16): key, migración y función; la cuenta se copió a la tabla, se borraron los secrets y la tarea sigue guardando lecturas.

No incluye: otros sensores (M27; la tabla y la acción quedan solo para LibreLink, sin impedir sumar otras), ni guardar la glucosa con la comida (regla 7).

**Terminada cuando**:
- [x] Un usuario sin cuenta conecta la suya en Configuración y ve su glucosa en Hoy; otro usuario no la ve (otro usuario: probado con `rls-check`).
- [x] La contraseña no está en claro en la base ni llega nunca a la app; `rls-check` prueba que nadie lee `libre_accounts`.
- [x] La tarea programada guarda las lecturas de cada usuario con cuenta.
- [x] Migración, función y key en `dev` y en `prod`; los secrets de M8 borrados (2026-12-16; `rls-check` en verde contra `prod`).
- [x] Probada en el iPhone: el usuario la mergeó y pidió no hacer más pruebas (2026-12-17).

Resultado: terminada, en `prod` y mergeada (PR #93, 2026-12-16). La pantalla del sensor se reescribió después en M29 (PR #95).

### M29 — Textos del sensor

**Objetivo**: que la pantalla "Sensor de glucosa" se entienda: textos comunes, ni genéricos ni personalizados, y los datos a la vista. Propuestas UX-204 a UX-209 de [revision-15.md](ux/revision-15.md), elegidas por el usuario (camino B).

Incluye: los textos y los renglones de la pantalla y del renglón de Configuración, y el email de la cuenta, que devuelve `glucose-latest` (campo opcional, compatible con la versión publicada; decisiones #227 y #228).

**Terminada cuando**:
- [x] Implementada y revisada.
- [x] `glucose-latest` desplegada en `prod` (2026-12-17; PR #95 mergeado).
- [x] Probada en el iPhone (confirmado por el usuario el 2026-12-17).

Resultado: terminada y probada en el iPhone (confirmado por el usuario el 2026-12-17). PR #95.

### M28 — Más tablas para elegir

**Objetivo**: sumar al buscador, para quien las prenda en Configuración, las otras cuatro tablas de uso libre del relevamiento de M26 (`analisis-m26.md` §11): platos de Estados Unidos (FNDDS), Reino Unido (CoFID), Canadá (CNF) y Alemania (BLS), cada una con los HC en gramos y sin fibra. Decisiones #218.

Incluye, en tandas:
1. **FNDDS y CoFID** (datos ya bajados): selección traducida de cada una, sus scripts `scripts/fndds-seed/` y `scripts/cofid-seed/`, la migración que amplía los CHECK con las cuatro tablas, y la app (nombres, cita y un interruptor por tabla). FNDDS resta la fibra como el seed USDA; CoFID pasa sus HC de monosacáridos equivalentes a gramos con una función de `src/domain/dose/`.
2. **CNF y BLS**: sus sitios rechazan las descargas automáticas, así que el usuario baja los archivos desde un navegador: CNF de https://open.canada.ca/data/dataset/1b6139bd-ed7e-4043-bc28-ff00e10f3109 (el zip "all files" en CSV) a `scripts/cnf-seed/data/`, y BLS 4.0 de https://www.openagrar.de/receive/openagrar_mods_00112643 a `scripts/bls-seed/data/`. Después, su selección, su script y su seed (la migración de esquema ya las acepta).

No incluye: prender las tablas nuevas por defecto (arrancan apagadas para todos).

**Terminada cuando**:
- [x] FNDDS y CoFID se pueden prender en Configuración y sus platos aparecen en el buscador (tanda 1).
- [x] ~~CNF y BLS~~: descartadas por el usuario (2026-12-17): ningún usuario bajaría los archivos a mano.
- [x] Probada en el iPhone (confirmado por el usuario el 2026-12-17).

Resultado: terminada y probada en el iPhone (confirmado por el usuario el 2026-12-17). PR #92.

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
- [x] Probada en el iPhone (confirmado por el usuario el 2026-12-17).

Resultado: terminada y probada en el iPhone (confirmado por el usuario el 2026-12-17). PR #91.

### M25 — Historial de la misma familia

**Objetivo**: que el Historial se vea como Configuración y Alimentos, y que sus textos no queden apretados.

Incluye (revisión 13 de UX, camino A, elegido por el usuario el 2026-12-12): los días en tarjetas por semana (UX-189); cada día en su pantalla (UX-190); un solo número de insulina por fila y filas en dos columnas (UX-191); "Ver días anteriores" como renglón (UX-192); el texto de cuando no hay nada (UX-193); cargando y error con la misma forma (UX-194); la comida y su rápida en una fila (UX-195); después de borrar, volver al día (UX-196).

Avance: parte 1 de 3 (la lista: semanas en tarjetas, "Ver días anteriores", texto vacío y forma de carga; UX-189, UX-192 a UX-194) hecha 2026-12-12. Los renglones de día ya enlazan a `/history/day/AAAA-MM-DD`, que todavía no existe: la pantalla del día es la parte 2. Parte 2 de 3 (la pantalla de cada día y la vuelta desde el detalle y al borrar; UX-190, UX-196, #211) hecha 2026-12-12; la pantalla del día reusa la fila de anotación de antes. En `scripts/ux-screens/capture.ts`, `historial-hoy-ayer` pasa a `historial-dia` (la pantalla de ayer) y los detalles entran por la pantalla del día. Parte 3 de 3 (las filas de la pantalla del día: un solo número de insulina, dos columnas y la comida con su rápida en una fila; UX-191, UX-195, #212) hecha 2026-12-12. Las tres partes están hechas.

**Terminada cuando**:
- [x] El usuario eligió el camino de la revisión.
- [x] El Historial muestra los días en tarjetas por semana, cada día abre su pantalla y las filas tienen dos columnas.
- [x] Verificada por el `ux-designer` con capturas (2026-12-12, sin retoques).
- [x] Probada en el iPhone (confirmado por el usuario el 2026-12-17).

Resultado: terminada y probada en el iPhone (confirmado por el usuario el 2026-12-17). PR #86.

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
- [x] Probada en el iPhone (confirmado por el usuario el 2026-12-17).

Resultado: terminada y probada en el iPhone (confirmado por el usuario el 2026-12-17). PR #85.

### M14 — Rediseño de la app

**Objetivo**: revisar todo el producto (diseño, UX y UI) y decidir si hay cosas para corregir, mejorar o cambiar, o si no hay nada.

Incluye, en sesiones chicas (elegido por el usuario el 2026-12-20):
1. **Diagnóstico** (una sesión): el `ux-designer` recorre toda la app y entrega qué hay para corregir, mejorar o cambiar, por prioridad, sin bocetos. El usuario elige qué se trabaja y en qué orden.
2. **Diseño**: cada pantalla o grupo elegido, en su propia sesión, con ideas y bocetos.
3. **Implementación**: lo elegido, en tandas, con el ciclo que corresponda a lo que toca.

**Terminada cuando**:
- [x] El usuario eligió el camino: diagnóstico primero y después una pantalla o grupo por sesión (2026-12-20).
- [x] El diagnóstico está en `docs/ux/` y el usuario eligió qué se trabaja (las sesiones 1 a 4).
- [x] Lo elegido está diseñado, implementado y verificado con capturas (PR #107 a #117).
- [ ] Probado en el iPhone: no quedó anotado al cerrarla.

**Diagnóstico** (2026-12-20, [revision-18.md](ux/revision-18.md)): once propuestas, UX-233 a UX-243 (tres de seguridad: la cuenta de "Anotar" chica y sin el ratio, el detalle con la dosis calculada más grande que la aplicada, y rápida y lenta casi iguales). Orden recomendado de sesiones (§3 del informe): 1, "Anotar" y la dosis; 2, historial y detalle; 3, "una sola app" (piezas que se ven distintas en cada pantalla); 4, Hoy sin sensor; 5, alimentos y la foto de la etiqueta. Antes de las sesiones 2 y 5 hay que sumar estados al script de capturas (la comida con su rápida guardada aparte; la confirmación de la foto). El usuario eligió arrancar por la sesión 1 («Sí, por Anotar», 2026-12-20; anotado en la tabla de §9 del informe); las demás, después. Cada sesión de diseño arranca en una sesión nueva.

**Sesión 1: "Anotar" y la dosis** (2026-12-20, [revision-19.md](ux/revision-19.md)): ocho propuestas. Las cinco del diagnóstico (UX-233, UX-235, UX-236, UX-237 y UX-240), con tres ideas y sus bocetos para la carga de la comida, para la rápida y la lenta, y para el número que importa en toda la app; y tres nuevas que aparecieron al diseñar: UX-244 (la alerta de dosis también avisa cuando la cuenta la pasa), UX-245 (la dosis sin ceros de más) y UX-246 (la cuenta de un alimento sin cortes en el medio). El diseñador recomienda la cuenta fija arriba, en un visor oscuro con el ratio, que queda a la vista con el teclado abierto (hay que confirmarlo en el iPhone). Doce bocetos en `docs/ux/bocetos/rev19-*`. El usuario eligió la idea A para la carga (UX-233 y UX-236, la cuenta fija arriba) y lo recomendado para lo demás (2026-12-20, decisiones #237; tabla de §8 del informe): las ocho propuestas se hacen. Sigue: la implementación, en tandas y en otra sesión; el spec (§6.6 y §8.5) se actualiza ahí. Antes de cerrar, probar en el iPhone que el visor queda a la vista con el teclado abierto (§6 del informe).

**Implementación de la sesión 1, en tres tandas** (2026-12-20). Cada tanda va en una sesión nueva, en su propia rama desde `main` y con su PR, y sigue el ciclo de CLAUDE.md: implementers chicos (una propuesta o un grupo que toca los mismos archivos, con el texto de la propuesta pegado en el pedido), el reviewer al final y el `ux-designer` en modo verificación, con capturas de antes y después. Cada tanda actualiza el spec (§6.6 y, en la 1, §8.5) y `docs/decisiones.md` con lo que cambia. Ninguna toca `src/domain/` ni la base. Van en orden, porque tocan la misma hoja; la siguiente arranca después del merge y la prueba en el iPhone de la anterior.

- **Tanda 1, el visor y la hoja alta** (`mejora-rediseno-visor`): UX-240 (el visor como pieza compartida, `DoseDisplay`, y su azul en modo oscuro), UX-233 y UX-236 en la hoja (alta, sin manija, el encabezado en un renglón, el visor fijo arriba con los mensajes de la comida, sale la línea "la cuenta da…", el foco que no queda debajo del visor, el ajuste con el teclado), UX-244 (la alerta en el visor) y UX-245 (la dosis de la cuenta sin ceros de más). Al mergear, el usuario prueba en el iPhone el visor con el teclado (§6, punto 1 del informe): si se va de la vista y el ajuste no alcanza, se decide qué hacer antes de la tanda 2.
  - **Hecha** (2026-12-20, PR #107; decisiones #238): la hoja alta en "Anotar", "Editar" y el buscador (sin manija, el título en el renglón de la ✕, la hora fija debajo y el ajuste a lo visible con el teclado, `useVisualViewportFit`), el visor (`DoseDisplay` y `MealDoseDisplay`) fijo arriba con el mensaje de la comida y la alerta de la cuenta, sin la línea de debajo de "Rápida", y la dosis de la cuenta con `formatDoseCompact` en toda la app. Reviewer sin hallazgos importantes; verificación del `ux-designer` hecha (§9 del informe: bien para mergear). Spec §6.6, §8.2 y §8.5 al día. Dos estados nuevos en las capturas (`anotar-visor-foco-rapida`, `anotar-visor-alerta`). **Falta**: probar en el iPhone el visor con el teclado abierto (§6, punto 1, y lo que lista §9 del informe). El usuario eligió seguir con la tanda 2 sin probarlo todavía (2026-12-20): se prueba junto con la tanda 2.
  - **Para la tanda 2**, además: el encabezado de "Editar" igual al de "Anotar" ("Editar" a la izquierda y "Cancelar" a la derecha, en el lugar de la ✕), que recomendó el `ux-designer` en la verificación (§9, punto 2); cambia #209 en ese punto.
- **Tanda 2, los alimentos** (`mejora-rediseno-alimentos`): UX-233 y UX-236 en cada alimento (dos renglones, los hidratos en columna, la unidad pegada al número con su globo, "1 unidad") y UX-246 (la cuenta de un alimento sin cortes en el medio). En el iPhone: el globo de la unidad con una mano (§6, punto 3).
  - **Hecha** (2026-12-20, PR #108; decisiones #239): cada alimento en dos renglones, con los HC a la derecha en el color del texto; la unidad dentro del campo como botón (`UnitPicker`, con la prop `suffixButton` de `NumberInput`) con su globo de "Unidades" y "Gramos"; la cuenta sin cortes en la operación (`unbrokenCalculationLine`); "Editar" con el encabezado de "Anotar"; y la lista de alimentos sin el aire de más arriba del primero. Reviewer sin hallazgos importantes; verificación del `ux-designer` hecha (§10 del informe: bien para mergear; sus dos puntos menores, corregidos). Spec §6.6 al día. Un estado nuevo en las capturas (`anotar-unidad-globo`). **Falta**: probar en el iPhone, después del merge, lo de la tanda 1 (el visor con el teclado) y lo que lista §10 del informe (el globo de la unidad con una mano y con el teclado abierto, letra grande con un nombre largo, VoiceOver en el botón de la unidad), antes de arrancar la tanda 3.
- **Tanda 3, la insulina y la glucosa** (`mejora-rediseno-insulina`; el usuario eligió arrancarla sin probar antes las tandas 1 y 2 en el iPhone, 2026-12-20: se prueban las tres juntas): UX-235 (rápida y lenta en dos bloques, con el nombre de la lapicera) y UX-237 (la glucosa en el renglón de la hora). En el iPhone: lo que quede de §6 (letra grande, el visor de noche y al sol, nombres de lapicera largos). Con esta tanda probada, la sesión 1 de M14 queda terminada.
  - **Hecha** (2026-12-20, decisiones #240): la rápida y la lenta en dos tarjetas, cada una con su lapicera debajo del tipo, chica y en gris; la glucosa del sensor en el renglón de la hora de "Anotar" (no en "Editar"), chica y neutra, y con una lectura vieja en gris y sin flecha ("puede no ser la actual" solo para VoiceOver, para que entre al lado de la hora; lo decidió el `ux-designer` en la verificación). Reviewer sin hallazgos importantes; verificación del `ux-designer` hecha (§11 del informe: bien para mergear). Spec §6.6, §6.7 y §6.9 al día. Dos estados nuevos en las capturas (`anotar-glucosa`, `anotar-glucosa-vieja`, este con un nombre de lapicera de 24 letras). **Falta**: probar en el iPhone, después del merge, las tres tandas juntas (lo que listan §6, §9, §10 y §11 del informe); con eso, la sesión 1 de M14 queda terminada.

**Sesión 2: historial y detalle** (2026-12-20, `mejora-rediseno-historial`, [revision-20.md](ux/revision-20.md); el usuario la arrancó sin probar todavía la sesión 1 en el iPhone). Antes, tres estados nuevos en las capturas con comidas guardadas como desde M18 (`historial-dia-rapida`, `comida-detalle-rapida`, `comida-detalle-sin-rapida`). Cuatro propuestas: UX-234 (en el detalle, el visor de "Anotar" con la rápida que se puso en grande y lo que daba la cuenta en chico; sin rápida, "No anotada"), la parte de los días de UX-243 ("Hoy" y "Ayer" en todo el historial, con la fecha al lado; cambia #186), y dos nuevas: UX-247 (el detalle con las piezas de "Anotar") y UX-248 ("8 unidades" en un renglón en la lista del día). Siete bocetos en `docs/ux/bocetos/rev20-*`. El usuario eligió las cuatro, con la idea A para UX-234 («Sí», 2026-12-20, decisiones #241; tabla de §8 del informe). **Sigue**: la implementación, en otra sesión, en una tanda con su rama desde `main` y su PR, en dos partes que tocan archivos distintos (como dice el informe, al final de UX-248): primero UX-243 y UX-248 (la lista y el día), después UX-234 y UX-247 (el detalle). Ninguna toca `src/domain/` ni la base: implementers chicos, el reviewer al final y la verificación del `ux-designer` con capturas. Antes de verificar, sumar a las capturas una comida con su rápida y una lenta a la misma hora (§6 del informe). El spec §6.7 se actualiza en la tanda.
  - **Hecha** (2026-12-20, `mejora-rediseno-detalle`; decisiones #242): "Hoy" y "Ayer" en la lista, el título del día y el link de volver; "8 unidades" en un renglón en la lista del día; en el detalle, el visor de "Anotar" con la rápida que se puso (o "No anotada") y, abajo, lo que daba la cuenta y el ratio, con una sola regla para la lista y el detalle (`joinedRapid` en `history.ts`); los alimentos y cada insulina, como en "Anotar". Reviewer sin hallazgos importantes en el código. Un estado nuevo en las capturas (`comida-detalle-rapida-lenta`). Spec §6.7 al día. Verificación del `ux-designer` hecha (§9 del informe: bien para mergear; los títulos "Comida" e "Insulina" del detalle quedan para UX-242, en la sesión 3). **Falta**: después del merge, probar en el iPhone lo que lista §6 del informe (letra grande en el detalle y en el día, "‹ Hoy" desde el historial y desde el gráfico, VoiceOver en el visor del detalle, el azul de noche).

**Sesión 3: "una sola app"** (2026-12-21, `mejora-rediseno-una-app`, [revision-21.md](ux/revision-21.md); el usuario la arrancó sin probar todavía las sesiones 1 y 2 en el iPhone). Cuatro propuestas, una idea por detalle: UX-243 (cada cosa con un solo nombre: la insulina siempre con su tipo en la lista del día y el gráfico, "Nuevo alimento" para crear uno y "‹ Anotar" para volver a la hoja), UX-241 (todo lo que borra se confirma con la hoja de abajo de "Editar", y los formularios de alimentos se dejan solo por "‹" y preguntan antes de perder lo cargado), UX-239 (las hojas sin la rayita, con el mismo encabezado y que se cierran deslizando hacia abajo) y UX-242 (títulos de sección y botones de texto parejos, y un solo estilo para "agregar"). Nueve bocetos en `docs/ux/bocetos/rev21-*`. El usuario eligió las cuatro, como las recomendó el diseñador («Las cuatro», 2026-12-21, decisiones #243; tabla de §9 del informe). **Sigue**: la implementación en tres tandas, en este orden, cada una en una sesión nueva, con su rama desde `main` y su PR (§4 del informe, con las partes de cada una para los implementers): 1, nombres y estilos (UX-243 y UX-242, sin los botones rojos); 2, confirmar y salir (UX-241 y los botones rojos de UX-242); 3, las hojas (UX-239; deslizar para cerrar se prueba en el iPhone antes de cerrar la tanda). Ninguna toca `src/domain/` ni la base: implementers chicos, el reviewer al final de cada tanda y la verificación del `ux-designer` con capturas (antes de la tanda 2, sumar a las capturas las preguntas de "Descartar cambios" en un alimento, "Desconectar" y "Generar otra clave"). El spec se actualiza en cada tanda con lo suyo.
  - **Tanda 1, nombres y estilos** (`mejora-rediseno-nombres`; UX-243 y UX-242 sin los botones rojos): **hecha** (2026-12-21, decisiones #244). La insulina siempre con su tipo en la lista del día, el gráfico y VoiceOver; "Nuevo alimento", "Con foto" y "A mano" iguales en Alimentos y en el buscador, y "‹ Anotar"; un solo título de sección, un botón de texto sin subrayado y un solo estilo para "agregar". Reviewer sin hallazgos en el código; verificación del `ux-designer` en §10 del informe. Spec al día (§6.1, §6.3 y §6.5 a §6.10). **Falta**: probarla en el iPhone después del merge (§7, puntos 5 y 6, y §10 del informe). Las hojas cortas de Configuración siguen con su título propio hasta la tanda 3 (`sheetTitle` ya existe).
  - **Tanda 2, confirmar y salir** (`mejora-rediseno-confirmar`; UX-241 y los botones rojos de UX-242): **hecha** (2026-12-21, decisiones #245). Todo lo que borra o corta algo se confirma con la misma hoja de abajo (`ConfirmSheet`), y los formularios de alimentos se dejan solo por "‹" y preguntan antes de perder lo cargado. Reviewer sin hallazgos importantes; verificación del `ux-designer` en §11 del informe. Spec al día (§6.1, §6.3, §6.5 a §6.8 y §9.4). Tres estados nuevos en las capturas (`sensor-desconectar`, `ejercicio-otra-clave`, `alimento-editar-descartar`). **Falta**: probarla en el iPhone después del merge (§7, puntos 3, 4, 6 y 7, y §11 del informe).
  - **Tanda 3, las hojas** (`mejora-rediseno-hojas`; UX-239): **hecha** (2026-12-21, decisiones #246). Todas las hojas con el encabezado de "Anotar", sin la rayita, y se cierran deslizando ese encabezado hacia abajo. Reviewer sin hallazgos; verificación del `ux-designer` en §12 del informe. Spec al día (§6.6 y §6.8). Dos estados nuevos en las capturas (`sensor-conectar`, `sensor-conectar-paso-2`). **Falta**: probarla en el iPhone después del merge (§7, puntos 1, 2 y 6, y §12 del informe); si el gesto cierra hojas sin querer, se saca (`useSwipeToClose`) y queda el encabezado.

**Sesión 4: Hoy sin sensor** (2026-12-22, `mejora-rediseno-hoy`, [revision-22.md](ux/revision-22.md); el usuario la arrancó sin probar todavía las sesiones 1, 2 y 3 en el iPhone). Antes, tres estados nuevos en las capturas (`hoy-sin-sensor`, `hoy-sin-sensor-vacio` y `hoy-sin-lecturas`). Dos propuestas: UX-238 (sin glucosa para mostrar, Hoy es la lista de lo anotado hoy, con el sensor en un renglón al final), con tres ideas, y una nueva, UX-249 (con el sensor conectado y sin lecturas en 24 horas, la misma lista con una línea que lo dice; un valor de más de 24 horas no se muestra). Con sensor y lecturas, Hoy no cambia. Seis bocetos en `docs/ux/bocetos/rev22-*`. El usuario eligió las dos, con la idea A para UX-238 («Sí», 2026-12-22, decisiones #247; tabla de §9 del informe). **Sigue**: la implementación, en otra sesión, en una tanda con su rama desde `main` y su PR, con dos implementers seguidos (§4 del informe): 1, las piezas compartidas (la lista del día, el "volver" de cada fila y el renglón del sensor); 2, Hoy (cuándo va la lista, el encabezado, "Anotar" fijo, los textos y UX-249). No toca `src/domain/` ni la base: el reviewer al final y la verificación del `ux-designer` con capturas (ajustar los estados que esperan textos que se van y sumar dos: un día largo desplazado hasta el final y un sensor con un valor de más de 24 horas). El spec (§6.7, §6.10 y §6.11) se actualiza en la tanda. En el iPhone, lo que lista §7 del informe.
  - **Hecha** (2026-12-22, `mejora-rediseno-hoy-lista`; decisiones #248): sin lecturas en las últimas 24 horas, Hoy es la lista de lo anotado hoy, con "Anotar" fijo abajo; sin sensor, su renglón al final; con sensor, la línea que dice que no hay lecturas. Con lecturas, Hoy no cambia. Reviewer sin hallazgos importantes; verificación del `ux-designer` en §10 del informe. Spec al día (§6.7, §6.10 y §6.11). Dos estados nuevos en las capturas (`hoy-sin-sensor-largo` y `hoy-lectura-vieja`). **Falta**: probarla en el iPhone después del merge (§7 y §10 del informe).

Resultado: el usuario la dio por terminada el 2026-12-22, con las sesiones 1 a 4 en la app publicada. La sesión 5 (alimentos y la foto de la etiqueta) no se hizo: si se retoma, entra a la tabla como mejora nueva ([revision-18.md](ux/revision-18.md) §3).
