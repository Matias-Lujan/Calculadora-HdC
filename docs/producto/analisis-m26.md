# M26 — Tablas de alimentos propias: análisis

Análisis previo a escribir código (2026-12-14). Sale del pedido: que **cualquier usuario común** pueda sumar una tabla de alimentos de la fuente que quiera (un PDF, una foto, una planilla, un link), y que **se haga bien**: los HC tienen que quedar bien leídos y sin fibra, porque de ellos sale la dosis.

## 1. El problema

Hoy hay tres formas de tener un alimento (decisiones #41): la foto de la etiqueta (lo que tiene paquete), la tabla de alimentos (185 alimentos simples de USDA, sin platos armados, #50) y la carga a mano. Lo que falta son los **platos y comidas sin paquete**: ravioles, ñoquis, pizza, tartas, empanadas. Hoy se cargan a mano, uno por uno, buscando el dato en otro lado.

Ese dato casi siempre existe en una tabla que el usuario ya tiene o consigue: el material que da cada equipo de diabetes (en Argentina no hay una tabla oficial única, spec §5.1), una tabla de raciones impresa, un PDF de una nutricionista, ARGENFOODS, o una tabla de otro país.

Hay dos caminos, y se complementan:

- **A. Tablas listas para sumar con un toque**: tablas públicas, con licencia abierta, que la app ya trae revisadas. No hay nada que leer ni que pueda salir mal leído. Cubren lo común.
- **B. Tabla propia**: el usuario sube la suya y la app la lee. Cubre lo local y lo de su equipo de salud, que ninguna tabla pública tiene (empanadas, milanesas, el material de su médico).

## 2. Qué formatos sirven de verdad

| Formato | ¿Lo tiene un usuario común? | Qué tan exacto queda | Costo de hacerlo | Veredicto |
|---|---|---|---|---|
| **Foto** de una hoja impresa | Sí, es lo más común: el material del médico suele estar en papel | Depende de la foto; mismo riesgo que una etiqueta, multiplicado por muchas filas | Bajo: es el camino de la etiqueta | **Sí** |
| **PDF** | Sí: lo que se descarga o llega por WhatsApp o mail | Si el PDF es una foto escaneada, igual que la foto; si tiene texto, mejor | Medio: hay que partirlo en páginas | **Sí** |
| **Planilla** (Excel, CSV) | Poco: la tiene quien ya armó su tabla o un profesional | Exacta: los números se leen sin adivinar | Medio: cada planilla tiene sus columnas | **Después**, si alguien la pide |
| **Link** a una página | A veces, pero casi siempre lleva a un PDF o a una página que se arma con código | Variable: cada sitio es distinto, y muchos no se dejan leer | Alto y riesgoso: que el servidor abra direcciones que manda el usuario es un agujero de seguridad conocido | **No**: si el link lleva a un PDF, se baja y se sube como PDF |

**Foto y PDF son lo mismo para la app**: un PDF se parte en páginas en el teléfono, cada página se convierte en una imagen, y cada imagen se lee como una foto. Así hay un solo camino de lectura y la pantalla de revisión siempre muestra la página al lado de lo leído. Para un PDF hace falta una librería que dibuje sus páginas (pdf.js), que pesa y se carga solo al usarla.

## 3. Cómo se asegura que los HC queden bien

Leer una tabla es más difícil que leer una etiqueta: la etiqueta tiene un número que importa; una tabla tiene cientos, en filas apretadas. Los errores típicos, en orden de gravedad:

1. **Fila corrida**: el número de una fila queda en la de al lado (ravioles con los HC de los ñoquis). Es el peor, porque el número es real y parece correcto.
2. **HC con fibra**: cada tabla mide distinto (ver abajo). Si no se resta la fibra, la dosis da de más.
3. **Por porción y no cada 100 g**: las tablas de raciones dicen "1 porción de pan (30 g) = 15 g de HC".
4. **Crudo y cocido**: "arroz crudo" y "arroz cocido" en la misma tabla; si se elige el crudo y se pesa el plato, la cuenta da casi el triple.
5. Un dígito o una coma mal leídos, como en las etiquetas.

### 3.1 Reglas de la lectura (las mismas de la etiqueta, spec §9.5)

- El modelo **solo transcribe** lo impreso, como texto, fila por fila: el nombre, cada número con el encabezado de su columna y la unidad que dice la tabla. **Nunca** hace cuentas, convierte, completa ni corrige. Un número dudoso es ilegible.
- **Las cuentas las hace el código** en `src/domain/label/` y `src/domain/dose/`: el texto a número (`parseLabelNumber`), la resta de la fibra (`carbsWithoutFiber`) y el paso de porción a 100 g (la misma cuenta de la etiqueta).
- Una página por pedido. Si una fila se corta entre dos páginas, queda marcada.

### 3.2 Sin fibra: una pregunta por tabla, no por fila

Las tablas no dicen lo mismo con "hidratos de carbono":

| Tabla | Qué informa | Qué hace la app |
|---|---|---|
| Ciqual (Francia) | "Glucides": ya sin fibra | Lo usa tal cual |
| USDA | "Carbohydrate, by difference": **con** fibra | Resta la fibra (ya lo hace el seed, #50) |
| ARGENFOODS | "Asimilables" (sin fibra) y "totales" (con fibra) | Toma "asimilables" |
| Tablas de raciones argentinas | Casi siempre sin fibra, pero no siempre lo dicen | Pregunta |
| CoFID (Reino Unido) | "Available carbohydrate", medido como monosacáridos: da algo más alto | No se ofrece como tabla lista |

Cómo se resuelve:
- El modelo copia el **encabezado** de cada columna tal cual. El código lo clasifica, como hoy hace con el rótulo de la etiqueta (`isMercosurCarbsLabel`): "asimilables", "disponibles" o "glucides" → sin fibra; "totales", "total carbohydrate", "by difference" → con fibra.
- Si es **con fibra** y la tabla trae la fibra, la app la resta en cada fila. Si no la trae, esa tabla **no se puede usar** tal cual: se avisa y no se importa (es la misma regla del seed USDA: sin fibra informada, no entra).
- Si **no se sabe**, la app hace **una sola pregunta para toda la tabla**, en palabras simples, antes de importar: "¿Los hidratos de esta tabla incluyen la fibra?", con un ⓘ que explica cómo darse cuenta y "No sé" como opción. "No sé" no importa nada y sugiere preguntarle a quien le dio la tabla. Es la decisión más importante del alta y no tiene valor por defecto.

### 3.3 Controles automáticos por fila

Sin cuentas en la pantalla ni en el modelo; los hace `src/domain/`:
- HC entre 0 y 100 cada 100 g; fibra menor que los HC.
- Si la tabla trae calorías, el mismo control de la etiqueta: los HC no pueden dar más calorías que el total (#56). Detecta comas perdidas y muchas filas corridas.
- Si trae proteínas y grasas, que HC + proteínas + grasas + fibra no pase de 100 g cada 100 g. Es el mejor control contra la fila corrida.
- Por porción sin gramos ("1 taza", "1 cucharada") no se puede pasar a 100 g: la fila queda afuera, a la vista, con "Le faltan los gramos de la porción".
- Nombres con "crudo", "seco" o "sin cocinar" quedan marcados para que el usuario diga si se come así o se cocina (en ese caso entra como un alimento que se cocina, con "Falta cuánto rinde", como ya existe).

## 4. Cómo revisa el usuario lo que se cargó

Revisar 300 filas una por una no es realista, pero aceptarlas sin mirar no es "hacerlo bien". La propuesta:

1. **Página por página**, con la imagen de la página arriba (fija y ampliable, como la foto de la etiqueta) y debajo la lista leída: nombre y "HC cada 100 g". Cada página se confirma con un botón.
2. **Las filas con problemas van primero y en ámbar**: ilegibles, con un control que no cierra, marcadas como crudas, o sin gramos. No se pueden confirmar sin corregirlas o sacarlas.
3. **Control por muestra**: al confirmar cada página, la app elige tres filas al azar y pide compararlas con el papel ("¿Coinciden con la hoja?"). Si alguna no coincide, la página vuelve a revisión completa. Es poco trabajo y detecta la fila corrida, que ningún control automático atrapa siempre.
4. Las filas confirmadas se pueden editar o sacar después, y una tabla entera se puede borrar.
5. Cada fila guarda el texto original y la página de donde salió, para ver de dónde vino el número (como `label_transcription`).

## 5. Dónde se guarda y cómo se busca

### 5.1 Tablas propias

Dos tablas nuevas, con RLS y por usuario (regla 1):
- `food_tables`: las tablas del usuario (nombre que le pone, de dónde la sacó, si los HC vienen con fibra, fecha).
- `food_table_rows`: cada alimento de esa tabla (nombre, HC cada 100 g ya sin fibra, si se cocina, y el texto original con su página). Con `user_id` y la clave compuesta para que una fila no pueda apuntar a una tabla ajena.

Los archivos (el PDF o las fotos) van a un bucket privado, por usuario, como `food-photos`, y **se borran al terminar de importar**: no hace falta guardarlos y tienen el material de otro.

### 5.2 Tablas listas

Van en `reference_foods`, la tabla pública que ya existe, con otro `reference_db` (por ejemplo `ciqual`), cargadas por migración como el seed USDA (#50). Son públicas, no por usuario. Cada usuario elige en Configuración cuáles aparecen en su buscador, para que 3000 platos franceses no ensucien la búsqueda de quien no los quiere.

### 5.3 En el buscador de la comida

Hoy el buscador de la comida busca a la vez en "Tus alimentos" y en "Tabla de alimentos" (§6.2), y elegir uno de la tabla crea la copia en "Tus alimentos" recién al guardar la comida. **Se reusa ese mismo camino**: las filas de las tablas propias y de las tablas listas aparecen como un grupo más, con el nombre de la tabla de donde salen, y al guardar la comida se copian al catálogo igual que hoy. El ⓘ que hoy dice "De la tabla de alimentos" dice de qué tabla.

La búsqueda sigue en el teléfono, sobre la lista ya cargada: 3000 filas de Ciqual más unas cientos propias entran sin problema. Si algún día no alcanza, se pasa la búsqueda al servidor.

## 6. Licencias

- **Tablas propias**: lo que sube cada usuario queda **solo en su base**, no se comparte ni se publica (el mismo criterio que ARGENFOODS, decisiones #48 y spec §5.2). La app no redistribuye nada. La pantalla de carga dice, en una línea, que sube una tabla para su uso personal.
- **Ojo con Gemini**: en la capa gratuita, Google puede usar lo que se le manda (spec §9.1). Una etiqueta no tiene datos personales; **una tabla del médico sí puede tenerlos** (el nombre del paciente en un plan de alimentación). La pantalla avisa que no suba hojas con sus datos, la lectura ignora lo que no sea la tabla y el archivo se borra al terminar.
- **Tablas listas**: solo las de licencia abierta. Ciqual (Licence Ouverte / Etalab 2.0: se puede usar y modificar citando la fuente; la cita va en el ⓘ y en el README) y USDA (dominio público). CoFID tiene licencia abierta, pero mide los HC distinto y no trae ñoquis. BEDCA (España), la BDA italiana, ARGENFOODS y la tabla de Novo Nordisk no se pueden copiar: el usuario las puede subir como tabla propia, si tiene la hoja.

## 7. Qué se reusa de la lectura con Gemini

De `transcribe-label` (spec §9):

| Parte | ¿Se reusa? |
|---|---|
| `provider.ts` (llamar a Gemini, errores, timeout) | Sí, tal cual: ya manda una imagen con instrucciones y un esquema |
| `readLabel.ts` (reintento una vez y validación con zod) | Sí, el mismo patrón |
| `dailyCap.ts` y `vision_requests` (tope diario) | Sí, con un tope aparte para páginas de tabla: una tabla de 40 páginas no puede gastar las lecturas de etiquetas del día |
| La subida al bucket, el JPEG achicado y la limpieza de sueltas | Sí |
| `prompt.ts` y `schema.ts` | **No**: una tabla tiene filas y columnas; van una función y un esquema nuevos (`transcribe-table`) |
| La pantalla de confirmación | No: la revisión de una tabla es otra (§4) |

**Lo que no se sabe todavía** y hay que medir antes de construir la pantalla: si Flash-Lite lee bien una página densa de tabla (40 o 50 filas) sin correr filas y en el tiempo de espera, y cuántas páginas por día permite la capa gratuita. Se mide con una prueba como la de la etapa 1b (`scripts/gemini-probe/`), con tablas reales: una hoja de raciones fotografiada, un PDF de ARGENFOODS y una página de Ciqual impresa (que sirve de control, porque se conocen los valores).

## 8. Alcance propuesto

Por tandas, cada una en su sesión:

1. **Prueba de lectura** (sin cambios en la app): el script mide, con 3 o 4 tablas reales, cuántas filas lee bien, cuántas corre y cuánto tarda. **Si corre filas seguido, la tabla propia se replantea** antes de construir nada.
2. **Ciqual como tabla lista**: una selección traducida al español (platos, pastas, pizzas, tartas, panes, postres; del orden de 300 a 600), por migración como el seed USDA, con la opción de activarla en Configuración y su cita. Da valor enseguida y no depende de la prueba.
3. **Tabla propia, carga y revisión**: base, función `transcribe-table`, foto y PDF, la pregunta de la fibra, los controles y la revisión por página con la muestra.
4. **Tabla propia, uso**: en el buscador de la comida, el ⓘ con el nombre de la tabla, y la pantalla para ver, editar o borrar cada tabla.

**Afuera** (se suman si alguien los pide): planillas, links, compartir una tabla con otro usuario, actualizar una tabla ya cargada y la búsqueda en el servidor.

## 9. Decisiones que necesita el usuario

1. ¿Va el alcance por tandas de §8, con la prueba primero y Ciqual antes que la tabla propia?
2. ¿Foto y PDF alcanzan para empezar, dejando afuera planillas y links?
3. ¿Ciqual como una selección traducida (de 300 a 600 platos) en lugar de las 3000 entradas en francés?

## 10. Lo que se decidió (2026-12-14)

El usuario **descartó la tabla propia** (§2 a §4 y §5.1): subir y revisar una tabla es demasiado a medida y complicado para un usuario común, y tiene el riesgo de los números mal leídos. Quien quiera un alimento que no está en ninguna tabla ya lo puede cargar a mano en "Alimentos" (spec §6.3): nombre y HC cada 100 g.

Queda el camino A, ampliado: **la app trae todas las tablas de uso libre** que sirvan, cada una una selección traducida al español y con los HC sin fibra (§3.2), y **cada usuario elige en Configuración cuáles usa su buscador** (§5.2 y §5.3). Lo que sigue es relevar qué tablas cumplen (licencia, cómo informan los HC, idioma y qué platos traen) y que el usuario elija. Decisiones #215.

## 11. Relevamiento de tablas (2026-12-14)

Licencias confirmadas en la página oficial de cada tabla. "HC disp." son los HC disponibles, ya sin fibra; "HC dif." son por diferencia, con la fibra adentro (hay que restarla).

| Tabla | Licencia | HC | Idioma | Alimentos | ¿Platos de la lista? |
|---|---|---|---|---|---|
| **Ciqual 2025** (Francia) | Etalab 2.0 (Licence Ouverte), libre citando la fuente | HC disp. + fibra | FR, EN | 3484 | Sí: ravioles, ñoquis, pizza, quiche, lasaña, milanesa, flan |
| BLS 4.0 (Alemania) | CC BY 4.0 | HC disp. + fibra | DE | 7140 | Sí; la descarga no se pudo abrir de forma automática |
| CoFID 2021 (Reino Unido) | OGL v3.0 | HC en monosacáridos (el almidón da ~10 % más) + fibra | EN | ~2900 | Sí: lasaña, canelones, ravioles |
| CNF 2026 (Canadá) | Open Government Licence – Canada | HC dif. + fibra | EN, FR | ~6000 | Sí: pizza, lasaña, ravioles |
| USDA FNDDS 2021-23 | Datos del gobierno de EE. UU. | HC dif. + fibra | EN | ~5400 | Ñoquis y ravioles |
| Fineli, NEVO, suiza, TACO | Abiertas o casi | Varía | FI, NL, DE, PT | — | Poca cocina argentina |
| AFCD (Australia), NZ FOODfiles, TBCA (Brasil), Open Food Facts | Compartir igual, no modificar o no reproducir | — | — | — | No entran |
| México, Chile, LATINFOODS | Sin licencia ni descarga en datos | — | ES | — | No entran |

**Elección** (la hace la sesión, por pedido del usuario de no consultarle; decisiones #216): entra **Ciqual 2025**, la única que cumple todo sin ajustes: licencia libre, HC ya sin fibra y la mayoría de los platos buscados. Las otras quedan como candidatas para una mejora siguiente, cada una con su arreglo: BLS (bajar los datos a mano), CoFID (pasar los HC de monosacáridos a gramos), CNF y FNDDS (restar la fibra, como el seed USDA). De Ciqual entra una selección: platos y comidas preparadas que no tiene USDA, traducidos al español; no entra lo crudo que se cocina antes de comer.
