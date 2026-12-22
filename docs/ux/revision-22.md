# Revisión 22: Hoy sin sensor (M14, sesión 4)

Pedido del usuario, tal cual: «Seguí con M14». Es la sesión 4 del orden recomendado en [revision-18.md](revision-18.md) (§3): UX-238, "Hoy sin sensor es una pantalla vacía".

Capturas (WebKit, iPhone 15, datos inventados): `scripts/ux-screens/out/rev22-claro/` y `rev22-oscuro/`. Se citan por su número, por ejemplo `88`. Lo que no muestran se leyó en `src/` y se dice cuando es así.

---

## 1. Resumen

**El problema de producto.** Hoy es la pantalla con la que abre la app, y sin sensor no le sirve a nadie: dice "Todavía no conectaste tu sensor." y nada más. Se ve igual con el día vacío (`89`) que con dos comidas y dos insulinas anotadas (`88`). Al guardar una comida, la persona vuelve ahí, ve "Guardado" unos segundos (`10`) y lo que anotó desaparece. Para la pregunta más común, "¿ya me puse la insulina?, ¿qué comí hoy?", tiene que ir a Historial y abrir el día.

**Lo que propongo:**

1. **UX-238 · Hoy muestra lo anotado hoy.** Sin glucosa para mostrar, Hoy es la lista del día, la misma del Historial. Lo que se guarda aparece arriba de todo, en la misma pantalla. El sensor pasa a ser un renglón al final.
2. **UX-249 · Con sensor pero sin lecturas, una línea que dice qué pasa.** La misma lista, con "Glucosa: sin lecturas en las últimas 24 horas." arriba. Y un valor de hace más de un día deja de mostrarse como si fuera la glucosa.

**Con sensor y lecturas, Hoy no cambia en nada.**

Por prioridad: **Uso diario** 2.

---

## 2. Qué cambia en el resto de la app

Nada nuevo de color, letra ni componentes: todo sale de piezas que ya están.

| Parte | Hoy | Qué cambia | Dónde más |
|---|---|---|---|
| **La lista de un día** | Solo en Historial. | La misma pieza en Hoy y en Historial, con sus mismos estados (cargando, vacía, con error). | La pantalla del día: sin nada anotado, el texto pasa a ir dentro de la caja blanca, como en Hoy. |
| **El título de una pestaña** | "Historial" y "Alimentos", grandes y sobre el fondo de la app (`25`); "Hoy", más chico y sobre una franja gris (`88`). | "Hoy", igual a los otros dos. La franja de color queda para cuando hay gráfico: es de la glucosa. | — |
| **El renglón del sensor** | "Sensor de glucosa · No conectado ›" en Configuración; un botón "Conectar sensor" en Hoy. | El renglón de Configuración, en los dos lugares. | — |
| **"Anotar"** | Fijo abajo, porque el gráfico ocupa justo la pantalla. | En el mismo lugar; con la lista, queda fijo mientras se desplaza. | — |

---

## 3. Propuestas

### UX-238 · Hoy muestra lo anotado hoy

- **Prioridad**: Uso diario. **Esfuerzo**: M. **Depende de**: nada (usa las filas de UX-191, UX-243 y UX-248, ya hechas).

**El problema** (`88`, `89`, `10`): tres momentos en los que Hoy no responde.
- *Recién guardé*: "Guardado" se va solo y no queda rastro de lo guardado. La duda lleva a mirar el Historial o a anotar dos veces.
- *¿Ya me puse la lenta?*: la respuesta está a dos pantallas.
- *Abro la app a la mañana*: el centro de la pantalla lo ocupa algo que no se puede hacer sin un sensor.

**Una corrección al diagnóstico.** Decía que esto también pasa "mientras se cambia el sensor". Es cierto solo a partir de las 24 horas sin lecturas: antes, el gráfico sigue con la curva que había y las comidas marcadas. Ese caso está bien como está.

**Por qué importa.** La app tiene que mostrar siempre en qué quedó lo que uno hizo, y no obligar a recordarlo ([Nielsen, heurísticas 1 y 6](https://www.nngroup.com/articles/ten-usability-heuristics/)). Una pantalla vacía deja la duda de si la app funcionó ([NN/g, Empty States](https://www.nngroup.com/articles/empty-state-interface-design/)).

**Los conceptos**

| | Concepto | Boceto | Gana | Arriesga |
|---|---|---|---|---|
| **A** | **La lista del día** (seguro) | `rev22-hoy-a-dia`, `rev22-hoy-a-vacio`, `rev22-hoy-a-oscuro` | Todo el día de un vistazo, con cada dosis escrita con su nombre y su hora. No hay nada que aprender: es la pantalla del Historial. Lo recién guardado queda a la vista. | Es la idea menos llamativa. Hoy y el día de hoy del Historial muestran lo mismo (para quien no tiene sensor). |
| **B** | **El día como un recorrido** (audaz) | `rev22-hoy-b-recorrido` | Cada cosa a la altura de su hora: se ve cuánto pasó entre una y otra. Es lo más parecido al gráfico. | Una tercera forma de mostrar los mismos datos. En el boceto, con cinco anotaciones, el desayuno ya no entra y un nombre se corta; dos cosas a 20 minutos se pisan y hay que correrlas de su hora, con lo que se pierde la gracia. |
| **C** | **La última rápida, en grande** (rompe la forma) | `rev22-hoy-c-ultima-rapida` | Contesta "¿ya me puse?" sin leer nada más. | Un número grande de insulina al abrir la app se puede leer como la dosis de ahora. Es el mismo cuadro donde "Anotar" muestra la dosis de lo que se está por comer. Ya pasó algo así al diseñar el detalle (decisión #241): la dosis de la cuenta, sola, se leía como la aplicada. |

De dónde salen: A, de [mySugr](https://mysugr.com/blog/use-mysugr-logbook-to-tame-your-diabetes) (después de guardar, se vuelve al inicio y "tu anotación aparece en tu lista") y de la lista "Hoy" de [Things](https://culturedcode.com/things/features/), el lugar al que se vuelve durante el día. B, de [Structured](https://apps.apple.com/app/id1499198946), que dibuja el día entero en una línea de tiempo. C, de las apps que ponen la última dosis y hace cuánto fue en la pantalla de inicio (InPen, según los resultados de búsqueda; su página no se pudo leer).

**Recomendación: A.** La pregunta es "qué anoté hoy" y la respuesta es una lista. B y C le suman forma a algo que ya se entiende, y C le suma un riesgo con la dosis.

**Cómo queda**
- **Arriba**, "Hoy", igual que "Historial" y "Alimentos", y el engranaje.
- **La lista**: lo último arriba; cada fila, igual a la del Historial. Tocarla abre el detalle, que vuelve con "‹ Hoy" al mismo lugar de la lista.
- **Sin nada anotado**: la caja de la lista con "Todavía no hay nada anotado hoy.". Sin instrucciones: "Anotar" está abajo, con la misma palabra.
- **El sensor**: "Sensor de glucosa · No conectado ›", al final. Informa y no insiste: no explica, no promete y no hay que cerrarlo. Lo que da conectarlo ya lo cuenta la pantalla que abre. Queda siempre en el mismo lugar, tenga el día anotaciones o no.
- **A medianoche** la lista arranca de cero, porque dice "Hoy". Lo de anoche está en "Ayer", en Historial, y "Anotar" sigue diciendo cuándo fue la última lenta.
- **Al abrir la app**: la lista aparece sin esperar a que conteste el sensor. Quien tiene sensor con lecturas nunca la ve pasar.

**Cambia**: #139 en parte ("Comidas de hoy" vuelve a Hoy, solo cuando no hay gráfico; su motivo, darle toda la pantalla al gráfico, no aplica si no hay gráfico); UX-84 y UX-202 (el mensaje y el botón "Conectar sensor" en el centro); spec §6.10 ("Sin lecturas") y §6.11 ("Sin la glucosa configurada", el encabezado y la barra de anotar) y §6.7 (el día sin nada anotado).

**Para implementar**
- **Cuándo**: `day.data !== undefined` y `chartPoints(withLatest(day.data, latest.data, now), now, CHART_WINDOW_MS).length === 0`, la condición que hoy lleva a `EmptyChart`. No esperar a `latest`: mientras está pendiente, se ve la lista con el título "Hoy", sin mensaje y sin el renglón del sensor. Si `latest` trae una lectura, pasa al gráfico. Si `day` falla y `latest` dice `GLUCOSE_NOT_CONFIGURED`, también la lista. `marks` no hace falta para la lista: que falle no la bloquea. Con lecturas en las 24 h, todo sigue igual, también el caso de `chartPeriodEmptyText`.
- **La lista**: sacar de `DayPage.tsx` a un componente propio (por ejemplo `components/DayEntries.tsx`) la lista, la carga, el error y el vacío, y usarlo en las dos pantallas. Datos: `useDayMeals(eatenDay(new Date(now).toISOString()))`, montado solo cuando se ve la lista (con sensor no se suma un pedido). La clave cuelga de `mealsKeys`, así que guardar y borrar ya la refrescan. El vacío: la misma tarjeta (`rounded-card border border-line bg-surface px-4`), `min-h-19`, `text-ink-soft`; en el día, "No hay nada anotado este día.".
- **El detalle**: `MealListItem` recibe un `DetailBack` en lugar de un `DayBack`; desde Hoy, `{ back: 'glucose' }`, que ya dice "‹ Hoy", marca la pestaña Hoy y vuelve ahí después de borrar. No hace falta un estado nuevo. Comprobar que al volver se recupera el desplazamiento.
- **El encabezado** (`LatestGlucose.tsx`): sin gráfico, sin `bg-sunken` (el fondo de la página) y el título con `pageTitle`, a la misma altura que en `HistoryPage` y `FoodsPage` (el engranaje de 44 px no debe bajarlo: centrado sobre los 34 px del título, con margen negativo). Debajo, 16 px hasta la lista (`gap-4`). Si hay gráfico pero no valor (sensor desconectado con lecturas guardadas), la franja neutra queda, también con `pageTitle`. El `id` del foco (`TOP_ROW_ID`) se conserva.
- **"Anotar"**: con la lista, la barra es `sticky`, pegada arriba de la de pestañas (`bottom` de 64 px más la zona segura), con `border-t border-line bg-surface`; en el mismo lugar exacto que con el gráfico, también con la lista corta. Sin `data-fixed-screen` en este caso. `scroll-padding-bottom` tiene que sumar el alto de esta barra (77 px), para que una fila con foco no quede tapada. La píldora "Guardado" no cambia.
- **El renglón del sensor**: la forma de `SensorRow` (Configuración) con "No conectado". Un feature no importa de otro: pasar la parte visual (nombre, segunda línea, destino, `state`) a `src/components/` y usarla en los dos. Desde Hoy, `SENSOR_SETTINGS_PATH` con `SENSOR_FROM_TODAY`. VoiceOver: "Sensor de glucosa, no conectado". Aparece solo con `GLUCOSE_NOT_CONFIGURED`.
- **Sale**: `GLUCOSE_NOT_CONNECTED_TEXT`, `GLUCOSE_CONNECT_HINT`, `GLUCOSE_CONNECT_ACTION` y la parte de `EmptyChart` que lleva botón.
- Sin cuentas nuevas: los números salen de `history.ts` y `src/domain/dose/`, como en el día. Sin base ni backend.

### UX-249 · Con sensor pero sin lecturas, decir qué pasa

- **Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: UX-238 (va en la misma tanda). Es un detalle: una sola propuesta.

**El problema** (`90` y el código):
- El centro de la pantalla dice "Todavía no hay lecturas guardadas. Se guardan solas, aunque la app esté cerrada. Volvé en un rato.". Tres frases, y ninguna dice desde cuándo falta la glucosa. "Volvé en un rato" manda a la persona afuera de una app que igual le sirve para anotar.
- Si el sensor sí contesta, pero con un valor de hace más de un día, arriba se ve ese número a tamaño completo, en gris, con "Hace más de una hora · puede no ser la actual" (leído en `LatestGlucose.tsx` y `glucose.ts`; las capturas no lo muestran). Decir "más de una hora" de algo de ayer es cierto, pero engaña.

**Por qué importa.** Decir en qué está el sistema ([Nielsen, heurística 1](https://www.nngroup.com/articles/ten-usability-heuristics/)); y un valor de ayer no informa nada sobre ahora.

**Recomendación** (`rev22-hoy-a-sin-lecturas`): debajo de "Hoy", una línea en gris, "Glucosa: sin lecturas en las últimas 24 horas.", y la lista del día. Empieza como la de "Anotar" ("Glucosa: sin lecturas por ahora."). Un valor de más de 24 horas cuenta como sin lecturas: no se muestra. Si hay un problema con la cuenta, va ese mensaje con su link ("Volver a conectar ›"), como hoy, en lugar de esta línea. Sin el renglón "Sensor de glucosa": ya está conectado.

**Cambia**: UX-36 y UX-203 (los textos de sin lecturas en las 24 horas); spec §6.10 ("Sin lecturas" y "Lectura vieja").

**Para implementar**: en `GlucoseChartPage.tsx`, la misma condición de UX-238 decide el encabezado: sin puntos en las 24 h, `LatestGlucose` no recibe valor aunque `latest.data` traiga uno viejo. La línea nueva, solo con `latest` contestado, sin error y sin lectura de las 24 h; `text-sm text-ink-soft`, 4 px debajo del título, en el lugar de los mensajes de error. Salen `GLUCOSE_CHART_EMPTY_TEXT`, `GLUCOSE_CHART_EMPTY_HINT` e `isGlucoseAccountError`, si nadie más los usa. No toca la hoja "Anotar".

---

## 4. Cómo se implementa

Una tanda, con dos implementers seguidos y el reviewer al final. Sin planner (está todo decidido si se elige) y sin tester (no toca el cálculo ni la base).

| Parte | Qué | Archivos |
|---|---|---|
| **1 · Las piezas** | La lista del día compartida y su vacío, el "volver" de la fila y el renglón del sensor compartido. Hoy no cambia todavía. | `DayPage.tsx`, `DayEntries.tsx` (nuevo), `MealListItem.tsx`, `SensorRow.tsx` y su pieza en `src/components/` |
| **2 · Hoy** | Cuándo va la lista, el encabezado, "Anotar" fijo, los textos y UX-249. | `GlucoseChartPage.tsx`, `LatestGlucose.tsx`, `glucose.ts` y sus tests, `index.css` si hace falta por `scroll-padding` |

**Tests**: la regla que decide entre gráfico y lista conviene como función pura (sin lecturas; con lecturas; solo con la del sensor; con una del sensor de más de 24 horas; con el sensor sin contestar).

**Capturas**: los estados `hoy-sin-sensor`, `hoy-sin-sensor-vacio`, `hoy-sin-lecturas`, `glucosa-sin-lecturas` y otros esperan textos que cambian. Sumar dos: un día largo desplazado hasta el final (se ve el renglón del sensor y nada queda tapado) y un sensor con un valor de más de 24 horas.

**Docs**: spec §6.7, §6.10 y §6.11; una fila en `docs/decisiones.md`.

---

## 5. Descartado

- **Dejar el gráfico con las marcas de las comidas y sin curva**: conserva la forma, pero la insulina y los hidratos no se leen sin tocar cada marca, y un gráfico sin curva parece roto.
- **La lista también con sensor, debajo del gráfico**: el usuario la sacó de Hoy para darle toda la pantalla al gráfico (#139), y las marcas ya muestran lo anotado.
- **Un total del día (hidratos o insulina)**: nadie lo pidió, y ya se rechazó sumar cantidades a la lista de días por ruido (revisión 7, M23). Sumar rápida y lenta, además, daría un número que no sirve.
- **La fecha al lado de "Hoy"**: en Historial sirve para distinguir un día de otro; acá hay uno solo.
- **Mostrar las últimas 24 horas en lugar de hoy**: el título mentiría, o habría que partir la lista en dos días.
- **Una tarjeta que explique para qué conectar el sensor, con una ✕ para cerrarla**: es un aviso dentro de la pantalla de todos los días, y cerrarlo es una tarea más. El renglón alcanza.
- **Sacar el sensor de Hoy y dejarlo solo en Configuración**: quien recién empieza no tendría cómo saber que la app muestra la glucosa.
- **Cambiar "Probá con un período más largo."** (hay lecturas en las 24 horas, pero no en el período elegido): los períodos están a la vista y la curva está a un toque. Está bien así.

## 6. Ideas de producto

Ninguna nueva. "La última rápida, como la última lenta" en "Anotar" (revisión 18, §6) sigue siendo la mejor respuesta a "¿ya me puse?" en el momento de decidir, y evita el riesgo de la idea C.

## 7. A probar en el iPhone

1. **Sin sensor, guardar una comida**: aparece arriba de la lista sin tocar nada. Si "Guardado" tapa una fila que se quiere leer, se acorta su tiempo antes que moverlo.
2. **Un día largo**: "Anotar" no se mueve al desplazar ni con el rebote del final, y el renglón del sensor se llega a ver entero. Si la barra tiembla con las barras de Safari, se pasa a fija, como la de pestañas.
3. **Volver del detalle** con "‹ Hoy" y con el gesto: la lista queda donde estaba.
4. **Con sensor**: al abrir la app no se ve pasar la lista antes del gráfico.
5. **Letra agrandada**: "unidades" baja entera a su renglón, como en el Historial.

**Lo que no se pudo ver desde acá**: la app instalada, el rebote y las zonas seguras; un valor del sensor de más de 24 horas y los errores de la cuenta en Hoy, que se leyeron en el código.

## 8. Fuentes consultadas

- Nielsen Norman Group, [10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) y [Designing Empty States](https://www.nngroup.com/articles/empty-state-interface-design/).
- mySugr, [Use mySugr Logbook to tame your diabetes](https://mysugr.com/blog/use-mysugr-logbook-to-tame-your-diabetes).
- Cultured Code, [Things: Features](https://culturedcode.com/things/features/).
- Structured, [App Store](https://apps.apple.com/app/id1499198946).
- InPen y Cronometer: sus páginas de ayuda no se pudieron leer; InPen se cita solo por los resultados de búsqueda.

## 9. Decisiones del usuario

| Propuesta | ¿Se hace? | Concepto | Nota |
|---|---|---|---|
| UX-238 · Hoy muestra lo anotado hoy | Sí | A, la lista del día | «Sí» (2026-12-22): como lo recomendado. |
| UX-249 · Con sensor pero sin lecturas, decir qué pasa | Sí | — | «Sí» (2026-12-22): como lo recomendado, en la misma tanda. |

## 10. Verificación (2026-12-22)

**Está bien para mergear, con un arreglo de una línea antes** (la raya entre "Anotar" y las pestañas, abajo).

Capturas de después: `scripts/ux-screens/out/rev22-despues-claro/` y `rev22-despues-oscuro/`; Configuración, en `rev22-despues-claro-conf/` y `rev22-despues-oscuro-conf/`. Se compararon con las de antes y con los bocetos `rev22-hoy-a-*`.

| Qué | Resultado | Dónde se ve |
|---|---|---|
| **UX-238** · La lista de hoy, igual a la del Historial | Cumplida | `88`, `52` |
| UX-238 · Lo recién guardado, arriba de todo; "Guardado" no tapa filas con el día corto | Cumplida | `10` |
| UX-238 · Sin nada anotado | Cumplida | `89` |
| UX-238 · Un día largo: el sensor se ve entero al final y "Anotar" queda en su lugar | Cumplida | `91` |
| UX-238 · "Hoy" como "Historial" y "Alimentos" | Cumplida: mismo tamaño y altura | `88`, `25` |
| UX-238 · "Anotar" en el mismo lugar que con el gráfico | Parcial: el botón sí, pero falta la raya de abajo | `88`, `46` |
| **UX-249** · Sin lecturas en 24 horas | Cumplida | `90` |
| UX-249 · Un valor de hace 30 horas no se muestra | Cumplida: queda igual que sin lecturas | `92` |
| UX-249 · Un problema con la cuenta, en lugar de esa línea | Cumplida en el código; ningún estado de las capturas lo muestra | `LatestGlucose.tsx` |
| Hoy con sensor, con la lectura al día y con una vieja | Sin cambios de diseño (solo cambian la hora y las comidas inventadas) | `46`, `50`, `61` |
| Un día del Historial | Sin cambios; el día vacío, dentro de la caja, se leyó en el código | `79` |
| El renglón del sensor en Configuración | Sin cambios con "No conectado"; "Conectado" y "Revisar" se leyeron en el código | `62` |

### A corregir en esta tanda

**Falta la raya entre "Anotar" y las pestañas.** Con la lista, la barra de "Anotar" tapa el borde de arriba de la de pestañas: en `88` los dos bloques se ven pegados y en `46` no. Está en los bocetos y es la misma barra en toda la app.

Para implementar: en `GlucoseChartPage.tsx`, sacar `z-10` de la barra de "Anotar". La de pestañas viene después en el documento, así que queda por encima y su borde se vuelve a ver; las filas de la lista siguen pasando por debajo. El botón no se mueve. Volver a sacar `88` y `91`.

**Corregido** (2026-12-22): sin `z-10`, la raya se ve en `88` y `91`, sacadas de nuevo en `rev22-raya/`.

### El fondo que salta al abrir "Anotar"

**Se deja como está.** La hoja ocupa casi toda la pantalla: del fondo se ve solo una franja angosta arriba, detrás del velo, y ahí queda el margen vacío de la página (`11`). Al cerrar, la lista vuelve a su lugar, que es lo que importa. "Editar", sobre el detalle, abre de la misma forma. Al guardar, además, conviene que Hoy quede arriba de todo, donde aparece lo nuevo, y así funciona hoy.

El salto se podría notar solo al bajar la hoja con el dedo, porque ahí se descubre más fondo. Si en el iPhone molesta, se abre la hoja sin mover la página (`preventScrollReset` en el `navigate('/meal')` de Hoy, y lo mismo en "Editar"). No se hace ahora porque deja la página desplazada debajo de la hoja con el teclado abierto, y eso solo se puede probar en el teléfono.

### A probar en el iPhone

Sigue valiendo la lista del §7. Se suman:

1. **Con la lista desplazada, abrir "Anotar" y cerrarla bajándola con el dedo**: si el fondo que salta llama la atención, el cambio de arriba.
2. **Sin sensor, abrir la app cerrada del todo**: mientras cargan los datos se ve un momento la forma del gráfico (la franja gris y los períodos) y después la lista. Con buena señal debería ser un instante; si se nota, se corrige aparte.
3. **Un problema con la cuenta del sensor**, si llega a pasar: el mensaje y su link van debajo de "Hoy", y la lista sigue abajo.
