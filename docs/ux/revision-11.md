# Revisión 11 de UX: las marcas juntas del gráfico de glucosa

Pedido (2026-12-08), del usuario mirando Hoy en el iPhone: "No me gusta que aparezca un número 2 arriba. Se tiene que saber qué pasó a simple vista, cambialo". El "2" era la marca de la fila de arriba del gráfico cuando dos comidas o insulinas quedan tan cerca que no entran por separado. La sesión principal ya lo cambió (commit `88bfa4e`): ahora muestra los íconos de cada tipo, encimados.

Capturas:
- Antes, del iPhone del usuario: `C:\Users\lujan\.claude\uploads\4df7346a-d47f-45f8-bb47-ebcf20638384\8a06e188-image.png`.
- Hoy (íconos encimados): `scripts/ux-screens/out/rev9/60-glucosa-comidas-juntas.png`.

Boceto: `docs/ux/bocetos/marcas-juntas.html` (sexta vuelta), en tres partes: qué marca se ve en cada caso, en grande; el gráfico de Hoy en 12 h, antes y después, con los mismos momentos que la captura del iPhone; y el globo al tocar la marca de comida e insulina. En tema oscuro.

Quinta vuelta: la marca de varias cosas juntas, igual a la de una sola. El usuario la aprobó ("BIEN!"), pero pidió que el boceto lo muestre más claro y que mejore el caso de una comida y una insulina juntas, que solo mostraba los cubiertos.

Vueltas descartadas por el usuario: una cápsula con un ícono por cosa ("No me gusta, más minimalista"); íconos sin marco, puntos o íconos en la punta de la línea ("Mejora, pero no"; pidió "simpleza, claridad y poco ruido"); un solo ícono por momento, sobre la curva o en el eje de las horas ("No está entendiendo el problema"); los gramos de HC, el nombre de la comida o los gramos con las unidades escritos en la marca ("Lo único que hizo es crear ruido").

Las propuestas siguen desde la última usada (UX-178, revisión 10).

## Lo que decidió el usuario (2026-12-09)

- **UX-179, aprobada** tal como está en la sexta vuelta: "Me gusta. Me gustaria que el diseño sea mas minimalista, pero si no se le ocurre algo que lo deje asi". Queda así. Las variantes más minimalistas del caso de comida e insulina vuelven a lo que ya se descartó: con íconos más chicos dentro del mismo cuadradito no se distinguen; con una jeringa chiquita en la esquina de los cubiertos, no se lee en el teléfono; y sin marco, esa marca se ve distinta de todas las demás. La propuesta final para implementar es la de la sección UX-179 ("Propuesta" y "Para implementar"), y su boceto está en `docs/ux/bocetos/marcas-juntas.html`.
- **UX-180**: aprobada ("Ah si que no lo tape"). Implementada.

## 1. Resumen

- **UX-179** (sexta vuelta, aprobada): cuando varias cosas quedan juntas, la marca dice qué pasó con los dibujos de siempre, sin número. Dos comidas: una marca de comida. Dos insulinas: una marca de insulina. Una comida y una insulina: los dos dibujos en la misma marca.
- **UX-180**: el número del pico o del valle no queda pisado por la línea de la curva.

## 2. Cuál es el problema de verdad

En la captura del iPhone hay cuatro marcas. Dos se entienden solas: la jeringa dice "insulina". Las otras dos dicen "2", **que es un dato de cómo está armado el gráfico** (dos cosas cayeron demasiado cerca para dibujarlas por separado), no algo que le haya pasado a la persona. Por eso no se sabe qué pasó.

Las cuatro vueltas anteriores intentaron reemplazar ese "2" por **más información**: cuántas cosas, de qué tipo, cuántos gramos, qué comida. Cada una agregó algo que las marcas sueltas no tienen, y por eso el resultado se ve más cargado que el resto ("lo único que hizo es crear ruido"). El error de fondo fue tratar a la marca de varias cosas como un caso especial que necesita su propio dibujo.

**No lo es.** Para quien mira el gráfico, dos cosas a las 16:40 son "a las 16:40 comí", lo mismo que una sola. La marca no tiene que contar ni detallar: tiene que decir **qué pasó**, igual que las demás. El cuánto y el qué ya están a un toque, como en cualquier marca.

Lo que hizo la sesión principal (`88bfa4e`, los íconos encimados) es una variante de lo mismo, con un problema más: el segundo ícono tapa la mitad del primero y parecen dos marcas chocadas. Se reemplaza por UX-179.

## 3. Propuestas

### UX-179 — La marca de varias cosas juntas dice qué pasó, sin número

**Pantallas**: Hoy, la pantalla de la glucosa (`/glucose`) y el gráfico del detalle de una comida: la fila de marcas de arriba del gráfico.

**Qué se observa**: ver la sección 2.

**Por qué importa**: lo mismo se tiene que ver igual en todos lados ([heurística "consistencia y estándares", NN/g](https://www.nngroup.com/articles/ten-usability-heuristics/)), y cada elemento se tiene que ganar su lugar ([heurística "diseño estético y minimalista"](https://www.nngroup.com/articles/ten-usability-heuristics/)). Un "2", un segundo ícono o un número de gramos no se lo ganan: la persona no los necesita para saber qué pasó.

**Propuesta** (texto final, aprobado por el usuario el 2026-12-09; boceto: `docs/ux/bocetos/marcas-juntas.html`): cuando varias cosas quedan juntas, la marca dice **qué pasó**, con los mismos dibujos de siempre y sin contar:

| Lo que pasó | Lo que se ve |
|---|---|
| Una comida | Cubiertos, como siempre. |
| Dos o más comidas juntas (milanesa y, enseguida, un flan) | **Una sola marca de cubiertos.** Para quien mira el gráfico, "a las 16:40 comí". Que fueron dos platos, al tocar. |
| Comida e insulina juntas (pizza y una corrección) | **Los dos dibujos, cubiertos y jeringa, en la misma marca**, un poco más ancha. Son dos cosas distintas y las dos importan para leer la curva: no se esconde ninguna. |
| Una insulina, o dos o más juntas | Una sola jeringa, como siempre (rellena si todas son insulina lenta). |

- La marca de comida e insulina es la única que cambia de forma, y lo hace con lo que la persona ya conoce: los mismos dos dibujos, en el mismo marco. No hay números ni dibujos repetidos (dos comidas nunca son dos cubiertos).
- Mismo marco y misma línea punteada que cualquier marca.
- Al tocarla, el mismo globo de hoy, con un renglón por cada cosa y su hora ("21:00 · Pizza", "21:06 · Insulina, 2 unidades"). Cada renglón abre su detalle.
- Para VoiceOver, que no ve el gráfico, la marca nombra todo: "Comida de las 16:40 y comida de las 16:45. Abrir."; "Comida de las 21:00 e insulina de las 21:06. Abrir."

**Por qué la comida y la insulina sí se muestran las dos**: dos comidas juntas son, a efectos de la curva, una comida más grande; no cambia lo que la persona entiende al mirar. Una insulina aparte sí cambia la lectura: explica por qué la glucosa bajó más de lo esperado después de cenar. Esconderla detrás de un toque haría que la persona se pregunte "¿por qué bajé?" sin verlo.

**Qué se pierde**: a simple vista no se sabe que a las 16:40 fueron dos platos y no uno. No cambia qué pasó (comiste), y el detalle está a un toque.

**Prioridad**: Uso diario. **Esfuerzo**: S. **Depende de**: nada. **Cambia**: deshace `88bfa4e` y saca el número de UX-57. No cambia decisiones ni el spec: la agrupación y el globo siguen siendo los de UX-57 y #111.

#### Para implementar

- `src/features/meals/components/glucoseChart/LaneMark.tsx`: se borra `groupIcons`. Para un grupo:
  - solo comidas: `markIcon` de la primera comida (igual que una suelta);
  - solo insulinas: `markIcon` de la primera, con `basal` solo si todas lo son;
  - comidas e insulinas: un solo marco con el estilo de `markCircle` (`rounded-md border border-accent bg-surface text-accent`), alto `h-7` y ancho `w-12` (48 px), con `Utensils` y `Syringe` (`size-4`) en `flex gap-1 justify-center`, en ese orden. Si alguna de las insulinas es lenta, la jeringa va igual (sin relleno): el relleno queda para la marca de insulina lenta sola.
- Área de toque: `markArea` (44 × 44 px). La marca de 48 px es más ancha: el botón pasa a `min-w-11` con el ancho de la marca, y en `chartLayout.ts` el chequeo de choque con la marca vecina tiene que usar ese ancho (si chocan, se suman al mismo grupo). Que no se salga del borde: si queda a menos de 24 px del borde, se corre hacia adentro (la línea punteada sigue en su hora).
- `mealGroupLabel` (`src/features/meals/glucose.ts`): hoy dice "2 comidas: 13:20 y 13:40. Elegir una." y cuenta la insulina sola como comida. Pasa a nombrar cada cosa con su tipo y su hora ("Comida de las 16:40 y comida de las 16:45. Abrir."; "Comida de las 21:00 e insulina de las 21:06. Abrir."), con la misma palabra para la insulina lenta que usa la hoja Anotar.
- El globo, la línea punteada y el umbral para agrupar quedan como están.

### UX-180 — El número del pico no queda pisado por la curva

**Pantalla**: Hoy, en la captura del iPhone del usuario: el "294" del máximo, arriba a la izquierda, queda cruzado por la línea de la glucosa (la curva baja justo por encima del número).

**Por qué importa**: un número cruzado por una línea se lee peor y parece un error; es el único número que la persona busca en esa zona.

**Propuesta**: el número del máximo va del lado de afuera de la curva: si la curva sigue bajando a la derecha del punto, el número se pone a la izquierda o arriba del punto, nunca en el camino de la línea. Si no hay lugar arriba (pico pegado al techo del gráfico), va al costado contrario a la pendiente.

**Prioridad**: Pulido. **Esfuerzo**: S. **Depende de**: nada. **Cambia**: nada.

#### Para implementar

- Donde se ubica la etiqueta del mínimo y el máximo (componente de la curva en `src/features/meals/components/glucoseChart/`): mirar la pendiente de los puntos vecinos y poner el texto del lado opuesto (`text-anchor="end"` a la izquierda del punto si la curva sigue hacia abajo a la derecha). Probar con el pico en el primer punto del gráfico, como en la captura.

## 4. Flujo

**Ver qué comí y cuánto me apliqué anoche, mirando el gráfico**: hoy, la persona ve una marca con dos íconos encimados y tiene que adivinar si son dos comidas o una comida y una insulina; para saberlo, la toca. Con UX-179 ve a las 21:00 los cubiertos y la jeringa en la misma marca: cenó y se aplicó una insulina aparte. Toca solo si quiere ver qué comió y cuánto se aplicó.

## 5. A probar en el iPhone

- Con una comida y su corrección juntas, que los dos dibujos se distingan bien dentro de la marca, a la distancia de uso, y que el globo muestre las dos.
- En la vista de 24 h, que la marca de comida e insulina, más ancha, no quede pegada a la marca vecina.
- Con VoiceOver, que la marca lea los tipos y las horas.

## 6. Fuentes consultadas

- [xDrip4iOS, tratamientos en el gráfico](https://xdrip4ios.readthedocs.io/en/latest/configure/treatments/)
- [Nightscout, la pantalla principal](https://nightscout.github.io/nightscout/discover/)
- [Laws of UX, ley de proximidad](https://lawsofux.com/law-of-proximity/)
- [NN/g, 10 heurísticas de usabilidad](https://www.nngroup.com/articles/ten-usability-heuristics/)
- [NN/g, divulgación progresiva](https://www.nngroup.com/articles/progressive-disclosure/)
- [IBM Design, línea de tiempo de eventos con agrupamiento](https://medium.com/design-ibm/creating-a-timeline-of-events-based-on-customer-feedback-79e6d3d50575)
- [Playfair Data, dos formas de mostrar eventos superpuestos en una línea de tiempo](https://playfairdata.com/video/two-ways-to-make-a-tableau-timeline-when-events-overlap/)
- [Eleken, diseño de líneas de tiempo](https://eleken.co/blog-posts/timeline-ui-design)
