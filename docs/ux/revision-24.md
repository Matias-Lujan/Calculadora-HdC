# Revisión 24: elegir entre cocido y crudo al anotar

Revisión acotada al alimento que se cocina, en la hoja "Anotar". Se basa en una captura del iPhone del usuario y en el código; no se sacaron capturas nuevas.

## 1. Resumen

**El problema.** Quien pesa el arroz antes de cocinarlo hoy no puede anotarlo: el campo solo acepta "g cocidos". Tiene que hacer la cuenta aparte o pesar de nuevo.

**La propuesta, UX-255**: "g cocidos" pasa a ser un botón, adentro del mismo campo. Se toca y se elige **Cocido** o **Crudo**. Es el control que ya usan los alimentos que se anotan en unidades o en gramos: no se agrega nada a la pantalla ni hay algo nuevo que aprender.

## 2. UX-255 · Cocido o crudo, dentro del campo

- **Prioridad**: Uso diario, con efecto en la dosis. **Esfuerzo**: M (la pantalla es chica; cambian la cuenta y lo que se guarda). **Cambia**: spec §6.4, §6.6, §6.7, §7 y §8 ("siempre se pesa cocido").

**Por qué importa.** El error grave es poner el peso de uno con la palabra del otro. Con un arroz que rinde 260 g cada 100 g crudos, los hidratos dan 2,6 veces de más o de menos. Por eso la palabra "cocidos" o "crudos" se ve siempre al lado del número.

### Las dos ideas

| | Idea | Bocetos | Gana | Arriesga |
|---|---|---|---|---|
| **A** (recomendada) | La palabra del campo se toca y abre las dos opciones | `rev24-crudo-a-campo`, `rev24-crudo-a-eligiendo` | La hoja queda igual de limpia. Es el mismo gesto que Unidades / Gramos. | La opción "Crudo" no se ve hasta tocar. |
| **B** | Las dos opciones siempre a la vista, arriba del campo | `rev24-crudo-b-a-la-vista` | Se descubre sola. | Un renglón más por alimento, y dos formas distintas de elegir en la misma hoja. |

**Recomiendo la A**: es la más simple y mantiene una sola forma de elegir. El color y la flechita indican que se toca.

### Cómo funciona

| Momento | Qué pasa |
|---|---|
| **Al agregar el alimento** | Siempre viene en **cocido**, como hoy, aunque la última vez se haya pesado crudo. Arranca siempre igual, sin adivinar. |
| **Al cambiar con un número escrito** | **El número queda** y los hidratos se recalculan a la vista. Es lo que marcó la balanza: se corrige la palabra, no el peso. La app no lo convierte. (Entre unidades y gramos se sigue borrando: "2 unidades" no son 2 gramos.) |
| **Si falta cuánto rinde** | Se puede agregar, solo en crudo: "g crudos" fijo, sin flechita. Debajo, siempre a la vista: "Solo en crudo: falta cargar cuánto rinde." |
| **Al editar una comida o volver a cargar una anterior** | Se respeta lo que se había guardado. Las comidas ya guardadas siguen en cocido. |

### Cómo se lee después

| Dónde | Cocido (como hoy) | Crudo |
|---|---|---|
| **La cuenta del alimento** | 78,0 g de HC cada 100 g crudos<br>100 g crudos rinden 260 g cocidos<br>Cocido: 78,0 × 100 ÷ 260 = 30,0 g de HC cada 100 g<br>180 g cocidos × 30,0 ÷ 100 = 54,0 g de HC | 78,0 g de HC cada 100 g crudos<br>70 g crudos × 78,0 ÷ 100 = 54,6 g de HC |
| **El buscador** | última vez: 180 g cocidos | última vez: 70 g crudos |
| **El historial** | 180 g cocidos | 70 g crudos |

En crudo no aparece cuánto rinde, porque no se usa. En el buscador, un alimento sin ese dato se puede tocar como los demás y dice "Propio · solo en crudo".

### Para implementar

- **Cuenta** (`src/domain/dose/`): `MealItemInput` suma cómo se pesó (por ejemplo, `weighedAs: 'cooked' | 'raw'`), que solo cuenta para `raw_cooked`. En crudo, los HC efectivos son `carbsPer100g`, y no se piden ni se validan el factor ni `COOKING_FACTOR_UNUSUAL`. Las unidades siguen sin permitirse. Subir `CALC_VERSION`. Tests: los dos modos, crudo sin factor, cocido sin factor (sigue el error) y `as_eaten` sin cambios.
- **Base**: columna nueva en `meal_items` con default `cooked`, para que la versión publicada siga guardando. Dos CHECK de `20261112041133_meals.sql` hoy lo impiden: el que exige `cooking_factor` en todo `raw_cooked` y el que divide los HC efectivos por ese factor. En crudo, `cooking_factor` va en `null`. También cambia la función que guarda la comida (y la que edita, si es otra). Revisar cómo lee la versión publicada un ítem crudo.
- **`UnitPicker`**: generalizarlo para recibir las opciones, sin duplicarlo. Acá, "Cocido" y "Crudo", en ese orden y sin segunda línea. Etiqueta para VoiceOver: "Cantidad en gramos crudos. Cambiar". El cambio no toca `quantityText`.
- **Ancho**: el campo de `MealItemCard` pasa de `w-46` a `w-52` en todos los alimentos, para que "1.250 g cocidos" entre con la flechita y los campos sigan parejos. Comprobar "1.250,5" y la letra grande.
- **Textos**: `itemCalculationLines`, `savedItemLines`, `savedItemQuantityText` y `lastQuantityText` miran cómo se pesó, no solo el tipo de alimento. `RecentFood.last` suma ese dato.
- **Sin cuánto rinde**: `FoodSearchSheet` y `recentFoods` dejan de excluirlo. Entra en crudo. El aviso va en `ink-soft` debajo del campo y unido por `aria-describedby`.
- **Borrador** (`mealDraftStorage`): uno guardado antes del cambio se lee como cocido.

## 3. Descartado

| Qué | Por qué no |
|---|---|
| Convertir el número al cambiar (70 crudos a 182 cocidos) | Mostraría un peso que nadie pesó. |
| Borrar el número al cambiar | Los dos son gramos de la misma balanza: obligaría a escribir lo mismo. |
| Recordar la última elección | El mismo alimento arrancaría a veces en crudo y a veces en cocido, y sin notarlo cambia la dosis. |
| No traer nada elegido | Suma una pregunta a cada alimento, también a quien siempre pesa cocido. |
| Agregar dos veces el alimento, "Arroz crudo" y "Arroz cocido" | Duplica la lista y la elección queda lejos del número. |
| Una explicación de cada opción | "Cocido" y "Crudo" se entienden solos. |

## 4. A probar en el iPhone

- **Con el teclado abierto**: que las dos opciones se vean enteras. Si no entran abajo, que se abran hacia arriba.
- **Que se note que se toca**: si pasa desapercibido, elegir la idea B.
- **Cuando se cocina para varios**: el peso crudo tiene que ser el de la porción propia, no el de toda la olla. Quien se sirve de una olla compartida sigue pesando cocido.

## 5. Fuentes consultadas

- [Carbon, Should I weigh foods raw or cooked](https://help.joincarbon.com/en/articles/6004880-should-i-weigh-foods-raw-or-cooked) y [Fitia, How to weigh food](https://fitia.app/learn/article/how-to-weigh-food-raw-or-cooked/): el peso y el dato del alimento tienen que ser los dos en crudo o los dos en cocido. Vistas solo en el resumen de la búsqueda.
- [Foro de Diabetes UK](https://forum.diabetes.org.uk/boards/threads/weigh-dry-or-cooked.597): hay gente que pesa de las dos formas. También, solo en el resumen de la búsqueda.
- [revision-1.md](revision-1.md): "cocidos" tiene que verse siempre. Se mantiene, y vale igual para "crudos".

## 6. Decisiones del usuario

| Propuesta | Recomendado | Decisión |
|---|---|---|
| UX-255 · Cómo se elige | Idea A | Sí, la A |
| UX-255 · Qué viene elegido | Siempre cocido | Sí |
| UX-255 · Alimentos sin cuánto rinde | Se pueden anotar, solo en crudo | Sí |
