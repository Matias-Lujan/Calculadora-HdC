# Capturas de pantalla para revisar la UX

`capture.ts` saca capturas de cada pantalla y estado de la app, para que un agente de diseño la revise (mejora M1). No es parte de la app.

Qué hace, en orden:

1. Inicia sesión con un **usuario de demo de dev** y se asegura de que tenga datos inventados, por la misma API que usa la app (con RLS, nunca con la `service_role`):
   - si no tiene alimentos, le carga 8: manuales con y sin marca, uno con peso por unidad, uno que se cocina con cuánto rinde, otro sin cuánto rinde y dos copias de la tabla de alimentos;
   - si el historial no tiene comidas de hoy, de ayer y de al menos otros 3 días (hora de Buenos Aires), agrega de 1 a 3 comidas en los días que faltan; si ya están, no agrega nada. Las cuentas salen del módulo de cálculo (`src/domain/dose/`) y se guardan con `create_meal`, como en la app;
   - si no tiene la alerta de dosis máxima, le pone 15 unidades, para que se vean las advertencias.
2. Levanta la app con Vite en `http://127.0.0.1:5180` (o usa la de `--url`) y la cierra al terminar.
3. Saca las capturas con Playwright WebKit, emulando un iPhone 15. Inicia sesión por la pantalla de login. De cada estado guarda lo que se ve en pantalla y, si la página es más larga, otra captura de la página completa. No borra ni archiva nada: solo guarda de verdad la comida de la captura de «Listo, guardada.».
4. Deja todo en `scripts/ux-screens/out/<fecha-hora>/` (no se commitea): `NN-pantalla-estado.png`, `NN-pantalla-estado-full.png` y `index.json`, con la ruta y la descripción de cada captura, los estados que fallaron y los que se omitieron. Si falla algún estado, sigue con los demás y termina con código de salida 1.

## Variables

En `.env.local` (ver `.env.example`):

- `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`, de dev;
- `UX_DEMO_EMAIL` y `UX_DEMO_PASSWORD`: un usuario descartable de dev, aparte de los de `rls-check`, creado a mano en el panel (Auto Confirm User). Nunca la cuenta real.

**Nunca corre contra prod**: si `VITE_SUPABASE_URL` es la de prod, o `--url` es la app de prod, frena antes de hacer nada, y el navegador bloquea cualquier pedido al proyecto de prod.

## Cómo se corre

```bash
node --env-file=.env.local scripts/ux-screens/capture.ts [--device "<nombre>"] [--url <url>] [--out <carpeta>] [--sin-alerta] [--oscuro] [--solo <estado,estado>]
```

- `--device`: un dispositivo de Playwright (por defecto, `"iPhone 15"`). Siempre con WebKit.
- `--url`: captura otra versión de la app, por ejemplo un *preview* de Vercel (que usa dev), sin levantar Vite.
- `--out`: la carpeta de salida, por ejemplo `--out scripts/ux-screens/out/antes` y después `--out scripts/ux-screens/out/despues`, para comparar.
- `--solo`: saca solo los estados nombrados, separados por coma y sin su número (por ejemplo, `--solo inicio-items,historial`). Los demás quedan como omitidos, así los números no cambian. Si un estado necesita uno anterior y falla solo, se corre sin `--solo`.
- `--sin-alerta`: suma, al final, Inicio y Configuración sin la alerta de dosis máxima. Le saca la alerta al usuario de demo y la vuelve a poner al terminar.
- `--oscuro`: saca todas las capturas en modo oscuro (emula `prefers-color-scheme: dark`, como el iPhone en modo oscuro). Conviene con `--out`, por ejemplo `--out scripts/ux-screens/out/oscuro`, para no mezclarlas con las claras.

Los números de las capturas no cambian entre corridas (un estado omitido o que falló no corre a los demás), así que se pueden comparar carpeta contra carpeta. Los estados nuevos se suman al final, después de los de `--sin-alerta`, para no correr los números de los que ya estaban. Desde la tanda 2 de M1 son tres, y ninguno guarda nada: Configuración con la confirmación de un ratio nuevo, Inicio con la dosis por encima de la alerta (el aviso en el visor) y un alimento que se cocina con un rinde fuera de lo habitual, con su confirmación abierta. Si se corrió con `--sin-alerta`, antes de esos tres le vuelve a poner la alerta al usuario de demo.

Desde M10, los cuatro últimos son de la glucosa: `inicio-glucosa` (el recuadro de Inicio), `glucosa` (el gráfico de 24 horas) y `glucosa-toque` (el gráfico en 6 horas después de tocar la línea, revisión 2) responden la glucosa **en el navegador** con lecturas inventadas, porque el usuario de demo no tiene sensor (nada llega a la base); `glucosa-sin-lecturas` usa la respuesta real, sin lecturas.

Desde la tanda 3 de M11 (UX-56 y UX-57), los cinco últimos son de "Glucosa antes y después" y de las marcas de comida: `comida-glucosa-reciente`, `comida-glucosa-completa`, `comida-glucosa-hueco` y `comida-glucosa-sin-lecturas` abren la comida más reciente de hoy y, **en el navegador**, le cambian la hora (hace 1 h 40 min o hace 6 horas), responden las comidas de su ventana y le inventan las lecturas; `glucosa-comidas-juntas` abre el gráfico de 24 horas con tres comidas inventadas (dos a 20 minutos, agrupadas) y abre el globo de las agrupadas. Nada llega a la base.

Desde la tanda 4 de M11 (UX-53 a UX-55), la app arranca en Hoy (`/`) y la comida está en Comida (`/meal`): los estados `inicio-*` siguen con su nombre (para comparar con las corridas de antes), pero son de Comida. `inicio-glucosa` es el renglón de la glucosa arriba de Comida; `hoy-comida-guardada` (antes `inicio-comida-guardada`) guarda una comida y queda en Hoy con el aviso; `hoy-glucosa-info` (antes `inicio-glucosa-info`) abre el ⓘ de la tarjeta de Hoy. Los dos últimos son `hoy` (con lecturas inventadas en el navegador) y `hoy-sin-glucosa` (la respuesta real: sin tarjeta). `configuracion` muestra el ratio en un renglón y "‹ Hoy". Con los arreglos de la verificación de la tanda 4 se suman, al final, `comida-glucosa-items` y `comida-glucosa-items-desplazada` (Comida con alimentos y el renglón de la glucosa, sin desplazar y desplazada: la regla 7 en pantalla), `hoy-guardada-glucosa` (guarda una comida de verdad y muestra el aviso con la tarjeta) y `hoy-sin-guardar` ("Seguir" y el punto en Comida). Los estados de Hoy suben arriba de todo antes de la captura, porque `ScrollRestoration` puede devolver la posición de un estado anterior.

Desde la tanda 3 de M19 (UX-162, UX-163, UX-165), el último es `configuracion-grafico`: elige "Día" en "Abre en" y apaga "Máximo y mínimo". **En el navegador**, cada guardado se responde con la fila guardada más el cambio: nada llega a la base. "✓ Guardado" se va a los 2 segundos, así que puede no salir en la captura.

Desde la parte 3 de esa tanda (UX-164), al final, `configuracion-rango` (la hoja "Tu rango" abierta, con el gráfico de ejemplo) y `configuracion-rango-error` (la línea roja en 90, arriba del comienzo de la franja, con el error al salir del campo). Desde UX-176 (tanda 4), `configuracion-rango` abre la hoja "Rango objetivo" (Mínimo y Máximo) y `configuracion-rango-error` abre "Rango objetivo" con el mínimo en 60, con el error "No puede ser menor que 70" (desde que la glucosa baja quedó fija en 70, decisiones #206). Ninguno guarda nada.

Desde la tanda 4 de M19 (revisión 10, verificación), siguen `configuracion-insulinas-lista`, `configuracion-alerta-dosis`, `configuracion-alerta-alimento` y `configuracion-ratio-error`, sin guardar nada; `configuracion-insulinas` pasó a mostrar la hoja "Otra insulina".

Desde la tanda 3 de M22 (UX-138 a UX-141), los cuatro últimos son del ejercicio, con entrenamientos inventados **en el navegador** (tipos en inglés, como los manda HealthKit, para que se vea la traducción; cada pedido recibe los que piden sus filtros) y las comidas reales del usuario de demo: `glucosa-ejercicio` (el gráfico en 6 horas con la cinta de "Running" tocada y su globo abierto), `glucosa-ejercicio-24h` (el gráfico de 24 horas con una caminata que empezó antes del período y dos entrenamientos a 10 minutos, juntos en un botón), `glucosa-ejercicio-toque` (en 6 horas, el dedo apoyado sobre la línea durante la carrera: "· Correr" junto al valor) y `comida-glucosa-ejercicio` (el detalle de una comida de hace 6 horas con una caminata dentro de su ventana y su renglón en el resumen). Nada llega a la base. En la misma tanda se arregló `glucosa-comidas-juntas`: el script no reconocía el pedido nuevo de las marcas (desde M17 lee todos los tipos de registro), así que no inventaba las comidas y aparecían las del usuario de demo, con dos marcas "2".

## Lo que no puede imitar

- **Es WebKit, no Safari de iOS**: cambian algunos detalles de dibujo y las fuentes pueden no ser las del iPhone.
- **La app agregada a la pantalla de inicio**: las capturas tienen el alto de Safari con sus barras; instalada, la pantalla es más alta.
- **El teclado de iOS**: en los estados con un campo enfocado (el buscador, una cantidad) en el iPhone estaría abierto y taparía la mitad de abajo.
- **Las safe areas reales** (notch, barra de inicio): el navegador no las tiene, así que los márgenes con `env(safe-area-inset-*)` quedan en 0.
