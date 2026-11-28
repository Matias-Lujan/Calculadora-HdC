# Análisis de producto: la app antes y después de la glucosa (M11)

- **Fecha**: 2026-11-28. **Mejora**: M11 (`docs/plan.md`).
- **Fuentes**: spec, plan, `docs/decisiones.md` (#1 a #119), `docs/ux/revision-1.md` y `revision-2.md`, y la estructura actual de la app. Las otras apps se citan de memoria, como tipos de referencia, sin verificar a la fecha.
- **Decidido por el usuario (2026-11-28)**: camino **B, "comida y respuesta"** (sección 4); de la glucosa se guardan las ventanas de cada comida (sección 5.1); por ahora la usa un solo usuario, pero se diseña para abrirla después. Decisiones #120 a #122.

---

## 1. Quiénes éramos: la calculadora

**El problema de origen** (spec §1): contar los hidratos de carbono (HC) y calcular la dosis a mano en cada comida. **El objetivo**: cargar cada alimento una sola vez y después solo elegirlo y pesarlo.

| Aspecto | Cómo era |
|---|---|
| Pregunta que responde | **"¿Cuánto me pongo para esto que voy a comer?"** Mira hacia adelante y termina en una acción. |
| Momento de uso | Puntual: antes de cada comida, en la cocina, varias veces por día. Se abre, se carga, se ve la dosis, se guarda y se cierra. |
| De dónde salen los datos | Todo lo carga el usuario: sus alimentos, sus comidas y su ratio. La app no depende de nadie más (Gemini solo ayuda a cargar). |
| Valor | Precisión (el valor exacto, con la cuenta completa), rapidez (recientes, "Repetir") y confianza (historial que no se edita, con los valores de ese momento). |
| Identidad (revisión UX 1) | **"La balanza de cocina que además calcula la dosis"**: casera, precisa, al grano. El visor oscuro con números grandes es su elemento propio. |
| Navegación | Inicio (la comida), Alimentos, Historial y Configuración. **Las cuatro pestañas sirven a lo mismo, la comida.** Era un producto muy coherente. |

**Lo que la hacía fuerte**: hacía una sola cosa, la más delicada (la dosis), y la hacía mejor que las alternativas. Ninguna app comercial combina un catálogo propio con factor de cocción, la foto de la etiqueta, la cuenta exacta y el castellano rioplatense.

## 2. Qué cambió con la glucosa (M8 y M10)

| Aspecto | Antes | Ahora |
|---|---|---|
| Preguntas | "¿Cuánto me pongo?" | Esa, y además **"¿Cómo vengo?"** y **"¿Cómo me fue?"**, que miran hacia atrás y son para observar, no para actuar |
| Momento de uso | Puntual, en las comidas | **Continuo**: se abre para mirar, aunque no se vaya a comer |
| Datos | Los carga el usuario | **Llegan solos** del sensor, a través de una API no oficial de Abbott |
| Dependencias | Ninguna crítica | LibreLinkUp, que puede cambiar o cortarse sin aviso |
| Colores | Rojo, ámbar y verde solo para error, advertencia y guardado | Ya hay excepciones: la franja verde (#106) y la línea roja debajo de 70 (#119) |

**En la práctica, el centro de gravedad ya se movió**: de las decisiones del proyecto, unas 30 (de la #87 a la #119) son sobre la glucosa y se tomaron en dos días.

### El hallazgo central: la glucosa está al lado de la comida, no integrada con ella

La app es hoy **el único lugar donde conviven lo que comiste, cuánto te pusiste y cómo te respondió el cuerpo**. Pero no los conecta:

- El gráfico marca las comidas **sin HC ni dosis** (#102), y la marca no se puede tocar para ver la comida (UX-33).
- El detalle de una comida en el Historial no muestra qué pasó con la glucosa después.
- **Las lecturas se guardan solo 24 h** (#98), así que no se puede ver cómo fue una comida de hace unos días.

Hay además señales en la estructura de que la glucosa se **agregó encima** del diseño, en lugar de tener un lugar propio:

- El gráfico cuelga de Inicio: la pestaña marcada es Inicio y el link de vuelta dice "‹ Inicio" (UX-40).
- El recuadro de glucosa **desaparece** apenas se carga un alimento (#118, anotada "a revisar en el rediseño").
- En el código, todo lo de la glucosa vive dentro de `features/meals/`, sin un lugar propio.
- El nombre ("Calculadora de HdC"), la metáfora de la balanza y el objetivo del spec (§1) no mencionan la glucosa. En el spec es el punto 9 del alcance, "después del MVP".

### ¿Cambia la identidad?

**Sí, en parte.** El trabajo principal sigue siendo la dosis: es lo de más riesgo y lo que nadie más resuelve igual. Lo que cambia es la relación con la app: **antes era una herramienta que se usa y se cierra; ahora es una compañera que se mira durante el día.** El diseño todavía responde a la primera idea.

## 3. Dónde estamos frente a las otras apps

| Tipo de app | Ejemplos | Qué hacen bien | Qué les falta (y es lo nuestro) |
|---|---|---|---|
| Apps del sensor | LibreLink, Dexcom | Glucosa en vivo, alarmas, informes, aprobadas como dispositivo médico | La comida es un número que se tipea: no hay alimentos ni cuenta |
| Diarios con calculadora | mySugr, SocialDiabetes, Diabetes:M | Registran todo, calculan la dosis con corrección e insulina activa, tienen informes | Bases de alimentos genéricas y poca precisión con lo que se pesa y se cocina. Sus calculadoras suelen estar certificadas |
| Apps de comida con foto | SNAQ, Undermyfork | **Muestran cómo cayó cada comida en la glucosa** | Estiman los HC por la foto del plato, sin balanza ni catálogo propio |
| Herramientas abiertas | Nightscout, xDrip+ | Muy completas y flexibles | Complejas, pensadas para gente técnica |

**Nuestro lugar**: la precisión de la balanza, la etiqueta y el cocido es algo que las demás no tienen. Undermyfork y SNAQ muestran que se valora ver la comida junto con su efecto en la glucosa. Las apps del sensor y los diarios ya cubren muy bien las alarmas, los informes y la corrección por glucemia, con una aprobación que esta app no tiene ni conviene buscar.

## 4. Tres caminos posibles

| | A. Calculadora con referencia | **B. Comida y respuesta** (elegido) | C. Todo en uno de diabetes |
|---|---|---|---|
| Idea | La comida es el centro y la glucosa es un dato al costado (como hoy, más ordenado) | "Qué comiste, cuánto te pusiste y cómo te fue", en un solo lugar | Diario completo: glucosa, todas las dosis, informes, quizás alarmas |
| Diferencia frente a las otras | Media | **Alta**: nadie combina la precisión de la comida con la respuesta de la glucosa | Baja: compite con apps grandes y aprobadas |
| Esfuerzo | Bajo | Medio | Alto, y sigue creciendo |
| Riesgo de la API no oficial | Bajo | Medio: si se corta, la app pierde algo extra, pero sigue siendo útil | **Alto**: si se corta, el producto se cae |
| Límite de "no es dispositivo médico" | Cómodo | Cómodo si solo se muestra lo que ya pasó | Se acerca o se cruza (corrección, alarmas) |

**Por qué B** (es la forma de llegar a la "todo en uno" del plan: **todo lo de comer y su efecto, en un solo lugar**):

1. **Aprovecha lo único que la app tiene**: datos de comida exactos. La "respuesta" de una comida solo tiene sentido si se sabe bien qué se comió.
2. **No apoya el producto sobre la API no oficial.** La glucosa suma, pero la calculadora sigue andando sola.
3. **Respeta la regla 7.** Mirar lo que ya pasó no dice cuánto ponerse: el cálculo sigue sin recibir la glucemia.
4. **Evita lo que no conviene de C**: alarmas (las del sensor son confiables; las de una consulta por minuto a una API no oficial, no) y corrección por glucemia (convierte la app en un dispositivo médico).

## 5. Qué hay que cambiar

### 5.1 Decisiones previas (tomadas)

1. **Qué se guarda de la glucosa** (#121): de cada comida, desde 1 h antes hasta 4 h después, sin límite de días; el resto, solo 24 h, como hoy. Es lo mínimo para ver "cómo te fue" (plan, "Hacia dónde va": lo de salud, guardado solo cuando hace falta).
2. **Para quién** (#122): por ahora, un solo usuario; después se abre. El diseño no cierra esa puerta: datos por usuario, y la carga de la cuenta de LibreLink de cada uno (M9) se tiene en cuenta aunque se haga después. Abrirla es un cambio más grande que la glucosa (pasa de herramienta personal a producto): pide M9, un aviso de uso más sólido, borrar la cuenta y los datos, y pensar la responsabilidad de una calculadora de dosis usada por otros.

### 5.2 Navegación (propuesta, a revisar en la revisión 3 de UX)

Hoy Inicio cumple dos funciones que chocan: es el formulario de la comida y, a la vez, el lugar de la glucosa, que se esconde al cargar algo.

| Pestaña | Qué tiene |
|---|---|
| **Hoy** (al abrir) | La glucosa actual, el gráfico del día con las comidas marcadas (que se puedan tocar), las comidas de hoy y un botón grande para cargar una comida, con las sugerencias ("A esta hora comiste…") |
| **Comida** | El formulario de siempre, con su visor, a un toque desde cualquier pantalla. La comida a medio cargar sigue marcada con el punto |
| **Historial** | Igual que hoy, y cada comida con su curva de "cómo te fue" |
| **Alimentos** | Igual que hoy |
| Configuración | Sale de la barra y pasa a un ícono arriba en Hoy: se usa poco |

La alternativa menor es una quinta pestaña "Glucosa" sin tocar Inicio: más barata, pero deja separadas dos cosas que el producto quiere unir.

### 5.3 Funcionalidades, en orden

1. **"Cómo te fue" en el detalle de cada comida**: la curva de antes y después de comer, sin sacar conclusiones ni dar sugerencias. Es la funcionalidad que define B.
2. **Marcas de comida que se pueden tocar** en el gráfico, para abrir la comida (cambia UX-33).
3. **La glucosa a la vista mientras se carga la comida** (revisar #118): chica, arriba, de solo lectura, y **nunca dentro del visor de la dosis**, para que no parezca que entra en la cuenta.
4. **M12 (rango configurable)**: después de M11, porque los colores de la glucosa se ordenan acá.
5. **M9**: antes de abrir el registro.

**Qué no se hace**: alarmas, sugerencias de corrección, insulina activa, informes de tiempo en rango (las apps del sensor ya los dan y no diferencian) ni predicciones.

### 5.4 Identidad visual

- **Dos familias de colores**: los de la app (error, advertencia y guardado) y los de la glucosa (la franja, lo bajo y lo alto), cada una con sus tokens. Ya empezó con `range` (#106) y la línea roja (#119).
- **Ampliar la metáfora, no cambiarla**: "la balanza de la cocina que además te muestra cómo te cayó lo que comiste". El visor sigue siendo propio de la dosis; la glucosa tiene otro lenguaje visual (la curva), para que no se confundan.
- **El nombre**: "Calculadora de HdC" queda corto, pero no se cambia ahora.

## 6. Resumen

- **Antes**: una calculadora de dosis precisa y coherente, que se usaba en el momento de comer.
- **Ahora**: además muestra la glucosa todo el día, pero agregada al costado de la comida. El producto cambió más rápido que su diseño.
- **La oportunidad (camino B)**: conectar la comida con su efecto, algo que nadie más puede hacer con esta precisión, sin cruzar la regla 7.
- **El riesgo que se evita**: un "todo en uno" completo que compite con apps aprobadas y se apoya en una API no oficial.
- **Lo que sigue**: la revisión 3 de UX de toda la app, con este análisis como base, y las tandas que el usuario elija.
