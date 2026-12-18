# Cambios que llegan a prod

Lo lee la sesión principal antes de llevar algo a `prod` (migraciones, Edge Function, secrets). Los agentes nunca tocan `prod`. Está fuera de `CLAUDE.md` porque ese archivo se carga en cada llamada de cada agente y tiene que ser corto.

`prod` tiene los datos de los usuarios y la app instalada apunta ahí. Vercel despliega `main` en producción (sobre `prod`) apenas se mergea un PR; las versiones de prueba de las ramas usan `dev`, que no se usa más (pausado desde el 2026-12-17, decisiones #229).

- **Sin `dev` ni versión de prueba.** `prod` recibe lo que pasó los chequeos y el reviewer, con el OK del usuario en cada paso; el usuario prueba en el iPhone después del merge.
- **Orden con migraciones**: (1) pasan los chequeos y el reviewer; (2) con el PR aprobado y **antes de mergear**, la sesión principal las aplica en `prod` (vincular `prod`, `db push --remote`, desvincular; ver Comandos); (3) si la migración crea una tabla o cambia RLS, corre `scripts/rls-check/` contra `prod` (con `.env.prod.local` y dos usuarios descartables creados en `prod` y borrados al terminar); (4) el usuario mergea.
- **Toda migración tiene que ser compatible con la versión publicada**, porque entre el paso (2) y el (4) la app de producción corre el código viejo contra la base nueva. Agregar (columnas que aceptan `null` o tienen default, funciones, tablas) está bien. Renombrar, borrar o volver obligatorio algo que la versión publicada usa se hace en dos PR: primero el código deja de usarlo, después la migración.
- **Edge Function y secrets**: antes de mergear, se despliegan en `prod` (también compatibles con la versión publicada). Un secret nuevo se carga en `prod`; si es una key, el comando lo corre el usuario.
- **Si algo se rompe en producción**: el frontend se vuelve a la versión anterior desde Vercel (*Instant Rollback* del deploy anterior) mientras se arregla. La base no se toca desde el panel: un arreglo es una migración nueva.
- **Nunca** se usan cuentas ni datos reales para probar, se cargan datos de prueba (salvo `rls-check`, con usuarios descartables) ni se borran datos en `prod`. La única excepción es una cuenta real de LibreLink conectada en `dev`, para probar la glucosa en vivo (decisiones #89; desde M9 la conecta cada usuario en Configuración y queda cifrada en `libre_accounts`). Después del merge, se confirma en el iPhone que todo sigue andando.
- **`LIBRE_CREDENTIALS_KEY`** (M9): la key que cifra las cuentas de LibreLink, distinta en cada proyecto. Se genera y se carga en un solo comando, sin que el valor quede escrito, y no se cambia (las cuentas guardadas dejarían de descifrarse):
  `npx supabase secrets set "LIBRE_CREDENTIALS_KEY=$(node -e \"process.stdout.write(require('crypto').randomBytes(32).toString('base64'))\")" --project-ref <ref> --yes`
- **Paso a M9, una sola vez por proyecto** (#223), en este orden, para que la versión publicada no pierda la glucosa: (1) cargar `LIBRE_CREDENTIALS_KEY`; (2) aplicar la migración; (3) desplegar `glucose-latest`; (4) confirmar que hay una fila en `libre_accounts` (después de una lectura de la app o de la tarea; la tarea se puede disparar a mano con el `net.http_post` de su migración); (5) recién ahí, `npx supabase secrets unset LIBRE_EMAIL LIBRE_PASSWORD LIBRE_APP_USER_ID`.
- Un usuario nuevo se crea siempre **después** de las migraciones: el trigger `on_auth_user_created` crea su configuración.

## Comandos

En `prod` (solo la sesión principal, con el OK del usuario, antes de mergear; al terminar, siempre desvincular):

```bash
npx supabase link --project-ref zoxlvutjqolwfjcsbtog        # vincular prod (si está pausado, se reactiva desde el panel)
npx supabase migration list --remote                        # confirmar el proyecto y qué falta aplicar
npx supabase db push --remote
npx supabase functions deploy transcribe-label --use-api   # solo si cambió la función
npx supabase functions deploy glucose-latest --use-api --no-verify-jwt   # solo si cambió la función
npx supabase unlink                                          # desvincular
node --env-file=.env.prod.local scripts/rls-check/check.ts  # si cambió una tabla o RLS; usuarios descartables de prod
```
