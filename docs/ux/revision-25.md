# Revisión 25: un solo buscador de alimentos

Revisión acotada a buscar un alimento, en Alimentos y en "Anotar" (M32, punto 3). La búsqueda nueva ya está hecha; acá se define cómo se ve y qué pasa al tocar un resultado. Capturas: `scripts/ux-screens/out/rev25-antes/`, con datos inventados. Los nombres y valores de los bocetos salen de las tablas de la app, salvo los que dicen "Ejemplo" y la torta de la idea B.

## 1. Resumen

**El problema.** La app separa los alimentos en dos clases, los guardados y los de las tablas, y le hace pagar esa separación a la persona. Alimentos dice que no hay milanesa cuando sí la hay. En "Anotar", cada resultado nombra un país en vez de ayudar a elegir. Quien busca una banana quiere saber si está y cuántos hidratos tiene.

**La idea: un alimento es un alimento.** Se busca, se ve y se usa igual, esté guardado o no.

1. **UX-256 · Un alimento se ve igual en las dos pantallas.** Nombre a la izquierda, hidratos a la derecha, sin nombres de tablas. Se compara de un vistazo.
2. **UX-257 · Alimentos encuentra todo.** Lo mismo que "Anotar". Al tocar un resultado se abre su ficha, para mirarlo, usarlo o corregirlo.
3. **UX-258 · Lo que se llama igual a lo escrito va primero, y no hay dos iguales.** "Banana" nunca queda debajo de una torta de banana guardada.
4. **UX-259 · "Con foto" y "A mano", siempre arriba.** Hoy en "Anotar" quedan al final: buscando "papa" hay unos cien resultados antes.

## 2. Las tres ideas

| | Idea | Boceto | Gana | Arriesga |
|---|---|---|---|---|
| **A** (recomendada) | Una sola lista, igual en las dos pantallas | `rev25-buscador-a-anotar`, `rev25-buscador-a-oscuro`, `rev25-alimentos-a-busqueda`, `rev25-alimentos-a-detalle` | Se mira un solo lugar y lo más parecido está arriba. Nada que aprender. | No se ve en la lista cuáles están guardados. |
| **B** | Dos grupos: "Guardados" y "Otros alimentos" | `rev25-alimentos-b-grupos` | Se distingue lo guardado. | La banana sola queda debajo de cualquier torta guardada. Vuelve a mostrar las dos clases. |
| **C** | Sacar la pestaña Alimentos y dejar solo el buscador de "Anotar" | Sin boceto | Una pantalla menos. | No queda dónde corregir un alimento guardado, ni cómo mirar uno sin empezar una comida. |

**Recomiendo la A.** De dónde salen:

- **B** es lo que hace [MacrosFirst](https://help.macrosfirst.com/en/articles/63-core-foods-and-branded-foods-in-the-food-database): recientes, guardados, básicos y de marca, en ese orden.
- La marca de la tabla en cada resultado es lo que hace [Cronometer](https://cronometer.com/blog/food-search-updated), con una letra por base de datos. Sirve a quien compara fuentes, no a quien tiene el plato adelante.
- **A** sigue a Apple: ["Aim to make your app's content searchable through a single location"](https://developer.apple.com/design/human-interface-guidelines/searching). Y a Nielsen Norman: ["Every extra unit of information in an interface competes with the relevant units of information"](https://www.nngroup.com/articles/ten-usability-heuristics/).

## 3. Propuestas

### UX-256 · Un alimento se ve igual en las dos pantallas

- **Prioridad**: Uso diario. **Esfuerzo**: S. **Cambia**: spec §6.2 (1), §6.5 y §6.6; #217 (4).
- **El problema** (`03-inicio-buscador`, `15-alimentos-busqueda`): el mismo pan se ve de dos formas. En "Anotar", los guardados dicen "Propio" y no muestran sus hidratos; los demás empiezan por "Tabla de Francia" y el número queda en el medio de una frase chica.
- **Recomendación**:

| Dónde | A la izquierda | A la derecha |
|---|---|---|
| Resultados, en las dos pantallas | Nombre y, debajo, la marca si tiene | **20,2 g** de HC, y debajo "cada 100 g" o "cada 100 g crudos" |
| Lista de guardados, en Alimentos | Igual | Igual |
| Los de siempre, en "Anotar" sin texto | Nombre, marca y "Última vez: 180 g cocidos" | Nada: dos cantidades en gramos en un renglón se confunden |

  - Se van "Propio" y el nombre de la tabla. La fuente sigue en la ficha y en el ⓘ del alimento ya anotado, que además cumplen con citarla.
  - "de HC" se suma en Alimentos, que hoy muestra "58,0 g" sin decir de qué.
  - Un alimento que falta completar conserva sus avisos: "Solo en crudo" en "Anotar" (UX-255) y "Falta cuánto rinde" en Alimentos. En uno se elige; en el otro se arregla.
- **Para implementar**:
  - Un componente `src/components/FoodRow.tsx`, solo de presentación, que usan `FoodListItem` (link) y `PickRow` (botón). Base: el renglón actual de `FoodListItem`. Número con `figure.row`: `number` para "20,2 g" y `word` para "de HC". Debajo, `text-xs text-ink-soft`.
  - `foodKeyFigure` pasa a `src/lib/foodText.ts`: hoy está en `features/foods` y la necesitan los dos features.
  - La lista del buscador va en la misma tarjeta que Alimentos (`rounded-card border border-line bg-surface px-4`, con `divide-y`).
  - `ownFoodDetail` y `recentFoodDetail` pierden "Propio". Una reciente sin cantidad y sin aviso queda solo con el nombre.
  - Se borran `tableDetail` y el texto `pick` de `REFERENCE_TABLE_TEXTS`; `detail` e `info` quedan.
  - VoiceOver: "Banana, 20,2 g de HC cada 100 g".

### UX-257 · Alimentos encuentra todo

- **Prioridad**: Uso diario. **Esfuerzo**: M. **Depende de**: UX-256. **Cambia**: spec §6.2 (2 y 4) y §6.5; #51 en que la copia también se crea al editar.
- **El problema** (`16-alimentos-sin-resultados`): "No hay alimentos que coincidan con “milanesa”", cuando la app tiene más de diez. La persona cree que hay que cargarla a mano.
- **Recomendación**:

| Momento | Qué pasa |
|---|---|
| **Sin texto** | La lista de guardados, como hoy. |
| **Al escribir** | Los mismos resultados y en el mismo orden que "Anotar". El texto de ejemplo pasa de "Buscar" a "Buscar alimento", igual en las dos. |
| **Sin nada guardado** | El buscador también está. Debajo, "Todavía no guardaste alimentos." |
| **Al tocar un resultado** | Su ficha, la misma pantalla para todos. Si no está guardado, no tiene "Archivar alimento". |
| **"Usar en una comida"** | Lo agrega en "Anotar". Se guarda en Alimentos al guardar la comida, como hoy. |
| **"Editar"** | El formulario de siempre, con los datos puestos. Queda en Alimentos recién al tocar "Guardar". Mirar un alimento no guarda nada. |
| **"‹ Alimentos"** | Vuelve a la búsqueda con el texto y en el lugar donde estaba. Así se compara "con cáscara" con "sin cáscara" sin escribir de nuevo. |
| **Sin resultados** | "Sin resultados para “locro”.", el mismo texto en las dos pantallas. |
| **Todavía cargando** | Las formas grises de la lista. Nunca "Sin resultados" antes de haber buscado en todo. |
| **Si no se pudo cargar todo** | Los guardados que coinciden y, debajo, "No se pudieron buscar todos los alimentos. Revisá la conexión y reintentá.", con "Reintentar". |

- **Por qué "Editar" también en los no guardados**: es lo que permite decir cuánto pesa una banana y después anotar "1 unidad". Sin eso, habría que comerla una vez para poder corregirla, una regla que nadie adivina.
- **"Archivar" cambia de texto** en un alimento que vino de una tabla. Hoy promete "no vas a poder volver a usarlo", y no es cierto: el buscador lo vuelve a encontrar. Pasa a: "Deja de aparecer en la lista de Alimentos. Lo podés volver a encontrar con el buscador. Las comidas ya registradas no cambian." En los demás queda como está.
- **Para implementar**:
  - Mover a `src/lib/` lo que hoy es de `features/meals` y pasan a usar los dos: `useReferenceFoods` con su fetch y su key, `pickerResults`, `tableFoodAsMealFood`, `tableFoodCopy` y el tipo del alimento sin guardar. Un feature no importa de otro.
  - Rutas nuevas `/foods/table/:db/:code` y `/foods/table/:db/:code/edit`. La primera reusa `FoodDetail` sin `ArchiveFoodSection`. Si ya hay una copia sin archivar de ese alimento, redirige a `/foods/:foodId`.
  - Editar: `EditFoodPage` con los datos de la tabla; al guardar, `createFood` con `source = 'reference'`, `reference_db`, `reference_code` y `reference_description`, para que `findOrCreateTableFood` reuse esa copia. Buscar antes la copia en el servidor, por si se creó desde otra pantalla. Después, a su ficha.
  - `addToMealState` y `foodToAddToMeal` solo aceptan un alimento con `id`: tienen que aceptar uno de tabla (`id: null`), que entra a la comida igual que desde el buscador.
  - El texto de la búsqueda va en la URL (`/foods?q=`, con `replace` al tipear). "‹ Alimentos" vuelve a esa URL y restaura el desplazamiento; la pestaña abre `/foods` limpia.
  - `showSearch` deja de depender de que haya guardados.
  - Sin cuentas nuevas ni migraciones.

### UX-258 · Lo que se llama igual va primero, y no hay dos iguales

- **Prioridad**: Uso diario. **Esfuerzo**: S. **Cambia**: spec §6.2 (1), §6.5 y §6.6; #51 en el orden y en qué oculta a qué.
- **El problema**: los guardados van siempre primero. Con dos tortas de banana guardadas, "banana" muestra las tortas y después la banana. Y en `03-inicio-buscador` hay dos "Pan de campo", con 52,0 y 50,0 g: hoy los distingue la palabra "Propio"; sin ella, serían idénticos.
- **Recomendación**. El orden, en tres pasos:
  1. El que se llama igual a lo escrito.
  2. Los guardados.
  3. Los demás, del más simple al más compuesto, como ya está hecho.

  Un alimento guardado sin marca oculta al de la tabla con el mismo nombre: la persona ya eligió ese valor. Si el guardado tiene marca, se ven los dos, porque la marca los distingue.
- **Para implementar**: en `pickerResults`, que devuelve una sola lista en vez de `{ catalog, table }`. El paso 1 usa el mismo criterio de `EXACT_NAME` de `search.ts`. El guardado oculta solo si está entre los resultados, no tiene marca y es `as_eaten`: uno que se carga en crudo no reemplaza al de la tabla, que ya está cocido. Tests: "banana" con una torta guardada; el mismo nombre con marca, sin marca y crudo.

### UX-259 · "Con foto" y "A mano", siempre arriba

- **Prioridad**: Uso diario. **Esfuerzo**: S. **Cambia**: spec §6.6; UX-243 en el lugar y el título del par.
- **El problema**: en "Anotar" el par está debajo de los resultados. En la captura se ve porque hay siete. Con las tablas reales, unos cien alimentos tienen una palabra que empieza con "papa" y casi doscientos con "pan". Quien no encuentra el suyo tendría que recorrerlos todos para poder cargarlo.
- **Recomendación** (`rev25-buscador-a-anotar`): el par va debajo del campo, como en Alimentos, también antes de escribir, para que nada se corra al tipear la primera letra. Sale el título "Nuevo alimento", que en Alimentos tampoco está.
- **Lo que cuesta**: con el teclado abierto entra un resultado menos, unos cinco y medio en vez de seis y medio. Alcanza, porque lo buscado queda entre los primeros.
- **Para implementar**: en `FoodSearchSheet`, el par pasa a ser lo primero del área que se desplaza. Los `aria-label` ("Nuevo alimento con foto", "Nuevo alimento a mano") quedan. "A mano" sigue llevando lo escrito como nombre; sin texto, abre vacío.

## 4. Descartado

| Qué | Por qué no |
|---|---|
| Una marca de "Guardado" en cada resultado | No ayuda a elegir. En la ficha ya se nota, porque están "Archivar" y sus datos. |
| Un filtro "Todos / Guardados" | Es elegir dónde buscar, lo mismo que se acaba de sacar de Configuración. |
| Un botón "Guardar en Alimentos" en la ficha | Ya se guarda solo al usarlo o al editarlo. Sería un paso para explicar algo interno. |
| Agregar a la comida al tocar un resultado en Alimentos | Ahí también se entra a mirar o corregir. La persona elige en la ficha. |
| Mostrar todas las tablas en Alimentos sin escribir nada | Son más de dos mil: esconderían los guardados. |
| Cortar la lista con "Ver más" | Un control nuevo que esconde resultados. Con lo más parecido arriba, alcanza con escribir otra palabra. |
| Dejar "Con foto" y "A mano" fijos abajo, sobre el teclado | Ocupan lo mismo y quedan en un lugar distinto que en Alimentos, donde abajo están las pestañas. |
| Unir "con cáscara" y "sin cáscara" en un solo alimento | Tienen valores distintos: la app estaría eligiendo por la persona. |

## 5. A probar en el iPhone

- **Con el teclado abierto en "Anotar"**: que se vean al menos cinco resultados. Si se ven menos de cuatro, pasar "Con foto" y "A mano" al final y mostrar solo los primeros veinte resultados.
- **"Con foto" sin su título**: que no se entienda como "buscar con una foto". Si confunde, vuelve "Nuevo alimento" arriba del par, en las dos pantallas.
- **Con la letra del teléfono agrandada**: que un nombre largo pase a otro renglón y el número no se corte.
- **Volver de la ficha a los resultados**, también con el gesto desde el borde: mismo texto y mismo lugar.

## 6. Fuentes consultadas

- [Apple, Searching](https://developer.apple.com/design/human-interface-guidelines/searching): un solo lugar para buscar y un texto de ejemplo que diga en qué se busca. También admite una búsqueda propia en secciones distintas; acá no conviene, porque las dos buscan lo mismo.
- [Nielsen Norman Group, 10 heurísticas](https://www.nngroup.com/articles/ten-usability-heuristics/): hablar el idioma de la persona (2), consistencia (4) y diseño minimalista (8).
- [Cronometer, búsqueda de alimentos](https://cronometer.com/blog/food-search-updated) y [MacrosFirst, categorías de resultados](https://help.macrosfirst.com/en/articles/63-core-foods-and-branded-foods-in-the-food-database).
- Los nombres y la cantidad de resultados: contados en `supabase/migrations/*_seed.sql`.

## 7. Decisiones del usuario

| Propuesta | Recomendado | Decisión |
|---|---|---|
| UX-256 · Un alimento se ve igual en las dos pantallas | Idea A, sin nombres de tablas | Sí (2026-12-28) |
| UX-257 · Alimentos encuentra todo | Sí, con "Editar" también en los no guardados | Sí (2026-12-28) |
| UX-258 · El orden y los repetidos | Primero el que se llama igual, después los guardados | Sí (2026-12-28) |
| UX-259 · "Con foto" y "A mano" arriba | Sí | Sí (2026-12-28) |

## 8. Verificación (2026-12-28)

Capturas en `scripts/ux-screens/out/`: `rev25-despues` (claro), `rev25-despues-oscuro`, `rev25-despues-angosto` (320 de ancho) y `rev25-despues-resto` (lo que no debía cambiar).

| Propuesta | Resultado | Dónde se ve |
|---|---|---|
| UX-256 | Cumplida | `03-inicio-buscador`, `15-alimentos-busqueda`: mismo renglón en las dos. `46-inicio-buscador-pantalla-completa`: los de siempre, sin hidratos a la derecha. |
| UX-257 | Cumplida en lo que muestran las capturas | `18-alimento-sin-guardar`, `19-alimento-sin-guardar-editar`, `16`, `121`, `122`, `123`, `124`. Volver a la búsqueda, el guardado, la carga y el texto nuevo de "Archivar" se revisaron solo en el código. |
| UX-258 | Cumplida | `03`: un solo "Pan de campo", y los guardados primero. "Banana" antes que la torta guardada no tiene captura: está en el código y en `tableFoods.test.ts`. |
| UX-259 | Cumplida | `03`, `46`: el par está arriba, antes y después de escribir. |

**Antes de publicar**: nada que arreglar.

**Detalle**: en Alimentos, "Falta cuánto rinde" quedó pegado a la marca (`14-alimentos`, "Fideos tirabuzón"); antes tenía aire. Para implementar: en `FoodListItem`, envolver `MissingFactorBadge` en un `span` con `mt-1 block`, sin tocar "Solo en crudo" ni "Última vez". Corregido después de esta verificación.

**Sin cambios, como debía ser**: "Anotar", "Anotar" con alimentos y la ficha de un alimento guardado son idénticas a las de antes. En Configuración solo falta "Tablas de alimentos", que se sacó en esta mejora.

**Sin captura**: la carga, el texto de "Archivar" de un alimento de tabla, un nombre de tres renglones o más y la letra agrandada. Con 320 de ancho, los nombres de dos renglones no se cortan ni pisan el número. El resto queda para el iPhone (sección 5).
