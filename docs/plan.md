# Calculadora de HdC — Plan de implementación

Este documento lleva las **mejoras** de la app, después del MVP descrito en [spec.md](spec.md). El spec define **qué** hace la app; este plan define **en qué orden** se hace y **cómo se sabe que cada parte está terminada**. Se actualiza a medida que se avanza.

Lo ya hecho (los criterios y las etapas del MVP, y las subsecciones de las mejoras terminadas) está en [historia.md](historia.md), que se lee solo cuando hace falta ese detalle. Este archivo se lee en cada sesión: tiene que quedar corto.

**Estado: MVP terminado y publicado sobre `prod`; se trabaja por mejoras (tabla de abajo). Todas las mejoras empezadas están terminadas y probadas en el iPhone (2026-12-17); sus subsecciones están en `historia.md`. El diseño y la UX quedan en pausa: el foco pasa a funcionalidades (2026-12-14). Próxima: M27 (otros sensores). Pendiente: M14.** Última actualización: 2026-12-17.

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
| M24 | Editar sin trabalenguas: "Editar" siempre a la vista, una hoja para editar la comida y su insulina juntas, y un solo detalle por anotación | Pedido del usuario (2026-12-09); revisión 12 de UX | ✅ PR #85 |
| M25 | Historial de la misma familia que las demás pantallas: los días en tarjetas por semana, cada día en su pantalla y filas con aire | Pedido del usuario con captura del iPhone (2026-12-12); revisión 13 de UX | ✅ PR #86 |
| M26 | Tablas de alimentos para elegir: la app trae las tablas de uso libre (empezando por la francesa, Ciqual: tiene ñoquis, ravioles y pizza) y cada usuario elige cuáles usa su buscador. Subir una tabla propia se descartó tras el análisis | Pedido del usuario (2026-12-14), para que la app sea de uso real; la comparación de tablas se hizo el 2026-11-28 (Ciqual, la mejor; la española y la italiana no se pueden copiar; la británica no tiene ñoquis) | ✅ PR #91 |
| M27 | Otros sensores: cada usuario conecta el suyo, de otras marcas y versiones (por ejemplo, Dexcom, y los que se leen por Nightscout) | Pedido del usuario (2026-12-14), a continuación de M9 | Próxima |
| M28 | Más tablas para elegir: las de Alemania (BLS), Reino Unido (CoFID), Canadá (CNF) y los platos de Estados Unidos (FNDDS), cada una con su ajuste para que los HC queden sin fibra y en gramos | Pedido del usuario al cerrar M26 (2026-12-15); relevamiento en `analisis-m26.md` §11 | ✅ PR #92 |
| M29 | Textos del sensor: la pantalla "Sensor de glucosa" con textos comunes y los datos en renglones, como Ajustes del iPhone (hora de la última lectura y email de la cuenta) | Pedido del usuario con captura del iPhone (2026-12-15); revisión 15 de UX | ✅ PR #95 |

