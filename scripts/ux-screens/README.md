# Capturas de pantalla para revisar la UX

`capture.ts` saca capturas de cada pantalla y estado de la app, para que un agente de diseño la revise (mejora M1). No es parte de la app.

**No se conecta a ningún proyecto de Supabase** (decisiones #235): desde que no se usa `dev` (#229) y en `prod` no se cargan datos de prueba, la app corre contra un Supabase inventado, con datos inventados, dentro del navegador. Nada sale a la red.

Qué hace, en orden:

1. Levanta la app con Vite en `http://127.0.0.1:5180` (o usa la de `--url`) con `VITE_SUPABASE_URL=http://localhost:54321` y una key inventada. Lo que digan el entorno o `.env.local` no cuenta: el script pone esos dos valores siempre.
2. Abre Playwright WebKit emulando un iPhone 15 y responde en el navegador **todos** los pedidos a esa dirección con `fakeSupabase.ts`: el inicio de sesión, las tablas, las funciones de la base (`create_entry`, `regenerate_workout_key`), las Edge Functions `glucose-latest` y `transcribe-label` y Storage, con los datos de `demoData.ts` en memoria. Si llega un pedido que no tiene respuesta inventada (una tabla, columna, filtro, función o acción nueva), ese estado falla y el error dice cuál; un pedido a otro servidor se bloquea y también lo hace fallar; uno al proyecto de prod se bloquea y la corrida termina con error.
3. Los datos inventados vuelven a empezar antes de cada estado: cada estado se puede sacar solo (`--solo`) y lo que guarda uno (la comida de «Guardado», un cambio de la configuración) no llega a los siguientes. Son:
   - 8 alimentos: manuales con y sin marca, uno con peso por unidad, uno que se cocina con cuánto rinde, otro sin cuánto rinde y dos copias de la tabla de alimentos, más unas filas de la tabla de alimentos para el buscador;
   - comidas de hoy, de ayer y de otros 3 días (hora de Buenos Aires), con las cuentas del módulo de cálculo (`src/domain/dose/`); ayer, también insulina rápida sola, lenta y una comida sin conteo;
   - la configuración con la alerta de dosis máxima en 15 unidades (para que se vean las advertencias) y el aviso de uso ya aceptado;
   - sin sensor, lecturas, entrenamientos ni clave del atajo de ejercicio: los estados que los muestran los cargan.
4. Inicia sesión por la pantalla de login (el Supabase inventado acepta cualquier email y contraseña). De cada estado guarda lo que se ve en pantalla y, si la página es más larga, otra captura de la página completa.
5. Deja todo en `scripts/ux-screens/out/<fecha-hora>/` (no se commitea): `NN-pantalla-estado.png`, `NN-pantalla-estado-full.png` y `index.json`, con la ruta y la descripción de cada captura, los estados que fallaron y los que se omitieron. Si falla algún estado, sigue con los demás y termina con código de salida 1.

## Variables

Ninguna: no hace falta `.env.local` ni `--env-file` (si se pasa, se ignora para la app). Solo hay que tener WebKit de Playwright (`npx playwright install webkit`, una vez por máquina).

## Cómo se corre

```bash
node scripts/ux-screens/capture.ts [--device "<nombre>"] [--url <url>] [--out <carpeta>] [--sin-alerta] [--oscuro] [--solo <estado,estado>]
```

- `--device`: un dispositivo de Playwright (por defecto, `"iPhone 15"`). Siempre con WebKit.
- `--url`: captura otra versión de la app, sin levantar Vite. Tiene que estar compilada con `VITE_SUPABASE_URL=http://localhost:54321` (por ejemplo, un `npm run build` con esa variable y `npx vite preview`): si usa otra dirección, sus pedidos se bloquean y los estados fallan. Nunca la app de prod: el script frena antes de empezar.
- `--out`: la carpeta de salida, por ejemplo `--out scripts/ux-screens/out/antes` y después `--out scripts/ux-screens/out/despues`, para comparar.
- `--solo`: saca solo los estados nombrados, separados por coma y sin su número (por ejemplo, `--solo inicio-items,historial`). Los demás quedan como omitidos, así los números no cambian.
- `--sin-alerta`: suma, al final, Inicio y Configuración sin la alerta de dosis máxima (se la sacan a los datos inventados de esos dos estados).
- `--oscuro`: saca todas las capturas en modo oscuro (emula `prefers-color-scheme: dark`, como el iPhone en modo oscuro). Conviene con `--out`, por ejemplo `--out scripts/ux-screens/out/oscuro`, para no mezclarlas con las claras.

Los números de las capturas no cambian entre corridas (un estado omitido o que falló no corre a los demás), así que se pueden comparar carpeta contra carpeta. Los estados nuevos se suman al final, después de los de `--sin-alerta`, para no correr los números de los que ya estaban. Desde la tanda 2 de M1 son tres, y ninguno guarda nada: Configuración con la confirmación de un ratio nuevo, Inicio con la dosis por encima de la alerta (el aviso en el visor) y un alimento que se cocina con un rinde fuera de lo habitual, con su confirmación abierta.

Desde M10, los cuatro últimos son de la glucosa: `inicio-glucosa` (el recuadro de Inicio), `glucosa` (el gráfico de 24 horas) y `glucosa-toque` (el gráfico en 6 horas después de tocar la línea, revisión 2) cargan un sensor con lecturas inventadas; `glucosa-sin-lecturas` queda sin sensor, como los estados que no cargan uno (desde UX-238, es la lista de hoy).

Desde la tanda 3 de M11 (UX-56 y UX-57), los cinco últimos son de "Glucosa antes y después" y de las marcas de comida: `comida-glucosa-reciente`, `comida-glucosa-completa`, `comida-glucosa-hueco` y `comida-glucosa-sin-lecturas` abren la comida más reciente de hoy con la hora cambiada (hace 1 h 40 min o hace 6 horas) y lecturas inventadas en su ventana; `glucosa-comidas-juntas` cambia las comidas de las últimas 24 horas por tres (dos a 20 minutos, agrupadas) y abre el globo de las agrupadas.

Desde la tanda 4 de M11 (UX-53 a UX-55), la app arranca en Hoy (`/`) y la comida está en Comida (`/meal`): los estados `inicio-*` siguen con su nombre (para comparar con las corridas de antes), pero son de Comida. `inicio-glucosa` es el renglón de la glucosa arriba de Comida; `hoy-comida-guardada` (antes `inicio-comida-guardada`) guarda una comida y queda en Hoy con el aviso; `hoy-glucosa-info` (antes `inicio-glucosa-info`) abre el ⓘ de la tarjeta de Hoy. Los dos últimos son `hoy` (con lecturas inventadas) y `hoy-sin-glucosa` (sin sensor: sin tarjeta). `configuracion` muestra el ratio en un renglón y "‹ Hoy". Con los arreglos de la verificación de la tanda 4 se suman, al final, `comida-glucosa-items` y `comida-glucosa-items-desplazada` (Comida con alimentos y el renglón de la glucosa, sin desplazar y desplazada: la regla 7 en pantalla), `hoy-guardada-glucosa` (guarda una comida y muestra el aviso con la tarjeta) y `hoy-sin-guardar` ("Seguir" y el punto en Comida). Los estados de Hoy suben arriba de todo antes de la captura, porque `ScrollRestoration` puede devolver la posición de un estado anterior.

Desde la tanda 3 de M19 (UX-162, UX-163, UX-165), el último es `configuracion-grafico`: elige "Día" en "Abre en" y apaga "Máximo y mínimo". Cada cambio se guarda en los datos inventados, que vuelven a empezar en el estado siguiente. "✓ Guardado" se va a los 2 segundos, así que puede no salir en la captura.

Desde la parte 3 de esa tanda (UX-164), al final, `configuracion-rango` (la hoja "Tu rango" abierta, con el gráfico de ejemplo) y `configuracion-rango-error` (la línea roja en 90, arriba del comienzo de la franja, con el error al salir del campo). Desde UX-176 (tanda 4), `configuracion-rango` abre la hoja "Rango objetivo" (Mínimo y Máximo) y `configuracion-rango-error` abre "Rango objetivo" con el mínimo en 60, con el error "No puede ser menor que 70" (desde que la glucosa baja quedó fija en 70, decisiones #206). Ninguno guarda nada.

Desde la tanda 4 de M19 (revisión 10, verificación), siguen `configuracion-insulinas-lista`, `configuracion-alerta-dosis`, `configuracion-alerta-alimento` y `configuracion-ratio-error`, sin guardar nada; `configuracion-insulinas` pasó a mostrar la hoja "Otra insulina".

Desde la tanda 3 de M22 (UX-138 a UX-141), los cuatro últimos son del ejercicio, con entrenamientos inventados (tipos en inglés, como los manda HealthKit, para que se vea la traducción) y las comidas de los datos inventados: `glucosa-ejercicio` (el gráfico en 6 horas con la cinta de "Running" tocada y su globo abierto), `glucosa-ejercicio-24h` (el gráfico de 24 horas con una caminata que empezó antes del período y dos entrenamientos a 10 minutos, juntos en un botón), `glucosa-ejercicio-toque` (en 6 horas, el dedo apoyado sobre la línea durante la carrera: "· Correr" junto al valor) y `comida-glucosa-ejercicio` (el detalle de una comida de hace 6 horas con una caminata dentro de su ventana y su renglón en el resumen).

Desde la tanda 1 de M14 (UX-233, UX-244), los dos últimos son del visor de la dosis de "Anotar": `anotar-visor-foco-rapida` (tres alimentos, la hoja desplazada hasta "Rápida" con el foco en ella: el visor fijo arriba y "Rápida" justo debajo) y `anotar-visor-alerta` (la cuenta por encima de la alerta de 15 unidades, con "Rápida" vacía: el aviso dentro del visor). Ninguno guarda nada.

Desde la tanda 2 de M14 (UX-233, UX-236), el último es `anotar-unidad-globo`: tres alimentos y el globo de la unidad del alimento en unidades abierto ("Unidades" con su tilde y cuánto pesa una, y "Gramos"). No guarda nada.

Desde la tanda 3 de M14 (UX-235), el último es `anotar-lenta-nombre-largo`: "Anotar" con la lenta con un nombre de 24 letras, que baja a dos renglones. No guarda nada.

Desde la sesión 2 de diseño de M14 (UX-234), los tres últimos muestran comidas guardadas como desde M18 (la comida sin la dosis adentro y su rápida aparte, a la misma hora): las comidas inventadas son de antes, con la dosis adentro, así que cada estado cambia la cena y el desayuno de ayer. `historial-dia-rapida` es la pantalla de ayer (la cena con su rápida de 8 unidades, en una fila; el desayuno sin rápida); `comida-detalle-rapida` y `comida-detalle-sin-rapida`, el detalle de cada una. Ninguno guarda nada.

Desde la sesión 4 de diseño de M14 (UX-238, UX-249), los cinco últimos son de Hoy sin lecturas, que es la lista de lo anotado hoy: `hoy-sin-sensor` (sin sensor conectado, con el día anotado como desde M18: una comida sin rápida, otra con su rápida y una lenta), `hoy-sin-sensor-vacio` (sin sensor y sin nada anotado hoy), `hoy-sin-lecturas` (con el sensor conectado, sin ninguna lectura en 24 horas, y el mismo día anotado), `hoy-sin-sensor-largo` (sin sensor y con 14 comidas inventadas, desplazado hasta el final) y `hoy-lectura-vieja` (el último valor del sensor, de hace 30 horas, que no se muestra). Ninguno guarda nada.

Desde M30, los últimos son de la foto de la etiqueta (`foto-*`), con las etiquetas inventadas de `demoLabels.ts`: una imagen dibujada, que el script elige como si fuera una foto, y lo que contesta la lectura. Ninguno guarda nada:
- la espera: `foto-leyendo`;
- "Revisá los números", la primera pantalla: `foto-porcion` (todo leído), `foto-columnas` y `foto-columnas-elegida`, `foto-no-se-lee` (la porción tapada), `foto-fibra`, `foto-calorias` y `foto-calorias-confirmar` (una coma mal leída: la foto dice 12,5 g y se leyó 125 g), `foto-sin-base` (no dice si es por porción o cada 100 g), `foto-errores`, `foto-entera` (la foto agrandada), `foto-salir` y `foto-a-mano`;
- "Nuevo alimento", la segunda: `foto-porcion-unidad` (ofrece guardar el peso de una unidad), `foto-porcion-desplazada` (hasta "Guardar", con "Más opciones" abierto), `foto-100g-se-cocina` y, al final de todo, `foto-alimento` (como abre) y `foto-alimento-errores` (sin el nombre);
- lo que falla: `foto-limite`, `foto-no-responde`, `foto-no-es-etiqueta` y `foto-no-sube`.

`alimento-con-foto` es el detalle de un alimento guardado con su foto.

Desde M31 (UX-255), los cuatro últimos son de cocido o crudo, sin guardar nada: `anotar-crudo` (un alimento pesado crudo, con número), `anotar-crudo-globo` (las dos opciones abiertas), `anotar-solo-crudo` (un alimento sin cuánto rinde) y `anotar-crudo-cuenta` (la cuenta en crudo). `inicio-falta-rinde` pasó a mostrar que ese alimento se puede elegir. `inicio-cantidad-larga` muestra «1.250,5» en cocido, con la flecha.

Desde M32 (UX-257), los cuatro últimos son del buscador, igual en Alimentos y en «Anotar», sin guardar nada: `alimentos-busqueda-sin-guardar` (solo hay resultados de las tablas), `alimentos-vacio` (sin nada guardado) y `alimentos-busqueda-error` e `inicio-buscador-error` (las tablas no se pudieron cargar; tardan unos segundos, porque la app reintenta antes de mostrar el error). `alimentos-sin-resultados` pasó a buscar «locro».

## Lo que no puede imitar

- **Es WebKit, no Safari de iOS**: cambian algunos detalles de dibujo y las fuentes pueden no ser las del iPhone.
- **La app agregada a la pantalla de inicio**: las capturas tienen el alto de Safari con sus barras; instalada, la pantalla es más alta.
- **El teclado de iOS**: en los estados con un campo enfocado (el buscador, una cantidad) en el iPhone estaría abierto y taparía la mitad de abajo.
- **Las safe areas reales** (notch, barra de inicio): el navegador no las tiene, así que los márgenes con `env(safe-area-inset-*)` quedan en 0.
