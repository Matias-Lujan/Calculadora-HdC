import { describe, expect, it } from 'vitest'
import { REFERENCE_TABLES } from './referenceTables.ts'
import { searchFoods } from './search.ts'

// The foods people search every day, against the real names of the tables
// (the seeds of supabase/migrations). To cover a new one, add a row to
// SEARCHES: what is written, and the names that have to be among the first
// results.

const seeds = import.meta.glob<string>('/supabase/migrations/*_seed.sql', {
  query: '?raw',
  import: 'default',
  eager: true,
})

// A row of a seed: ('table', 'code', 'original name', 'name', 'state', …
const TEXT = "'((?:[^']|'')*)'"
const ROW = new RegExp(
  `^\\s*\\(${TEXT}, ${TEXT}, ${TEXT}, ${TEXT}, 'as_eaten'`,
  'gm',
)

const foods = Object.values(seeds)
  .flatMap((sql) => [...sql.matchAll(ROW)])
  .map(([, db = '', , , name = '']) => ({
    name: name.replaceAll("''", "'"),
    brand: null,
    reference_db: db,
  }))

const first = (query: string, count: number) =>
  searchFoods(foods, query)
    .slice(0, count)
    .map((food) => food.name)

/** What is written (each way), in how many results, and what has to be. */
const SEARCHES: [queries: string[], within: number, expected: string[]][] = [
  [['banana', 'bananas', 'plátano'], 1, ['Banana']],
  [['manzana', 'manzanas'], 3, ['Manzana con cáscara', 'Manzana sin cáscara']],
  [['naranja', 'naranjas'], 1, ['Naranja']],
  [['frutilla', 'fresa', 'fresas'], 1, ['Frutillas']],
  [['durazno', 'melocotón'], 1, ['Durazno']],
  [['ananá', 'piña'], 1, ['Ananá']],
  [['palta', 'paltas', 'aguacate'], 1, ['Palta']],
  [
    ['papa', 'papas', 'patata'],
    5,
    ['Papa hervida sin cáscara', 'Papa al horno con cáscara', 'Papas fritas'],
  ],
  [
    ['papa al horno', 'papas al horno', 'papa horno'],
    3,
    ['Papa al horno con cáscara', 'Papa al horno sin cáscara'],
  ],
  [
    ['papa hervida', 'papas hervidas'],
    3,
    ['Papa hervida con cáscara', 'Papa hervida sin cáscara'],
  ],
  [
    ['puré de papa', 'puré de papas', 'pure papa', 'puré de patatas'],
    1,
    ['Puré de papas'],
  ],
  [['pan', 'panes'], 3, ['Pan francés', 'Pan árabe']],
  [['pan lactal', 'pan de molde'], 1, ['Pan lactal blanco']],
  [['arroz'], 3, ['Arroz blanco hervido', 'Arroz integral hervido']],
  [['fideo', 'fideos'], 1, ['Fideos hervidos']],
  [['huevo', 'huevos'], 3, ['Huevo duro', 'Huevo frito', 'Huevo revuelto']],
  [
    ['milanesa', 'milanesas'],
    5,
    ['Milanesa de carne, frita', 'Milanesa de pollo'],
  ],
  [
    ['empanada', 'empanadas'],
    3,
    ['Empanada (promedio)', 'Empanada de carne', 'Empanada de pollo'],
  ],
  [
    ['raviol', 'ravioles'],
    5,
    ['Ravioles de carne, sin salsa', 'Ravioles de ricota, sin salsa'],
  ],
  [['ñoqui', 'ñoquis', 'noquis'], 1, ['Ñoquis de papa']],
  [['pizza', 'pizzas'], 1, ['Pizza (promedio)']],
  [
    ['zapallo', 'zapallos', 'calabaza', 'calabazas'],
    3,
    ['Zapallo hervido', 'Zapallo al horno'],
  ],
  [['tomate', 'tomates'], 1, ['Tomate']],
  [['zanahoria', 'zanahorias'], 3, ['Zanahoria cruda', 'Zanahoria hervida']],
  [['lenteja', 'lentejas'], 1, ['Lentejas hervidas']],
  [['choclo', 'choclos'], 1, ['Choclo hervido']],
  [['nuez', 'nueces'], 1, ['Nueces']],
  [['café con leche', 'cafe leche'], 1, ['Café con leche']],
  [
    ['galletita de agua', 'galletitas de agua'],
    1,
    ['Galletitas de agua (crackers)'],
  ],
  [['coca', 'coca cola'], 1, ['Gaseosa cola']],
  [['pochoclo', 'palomitas'], 1, ['Pochoclo']],
  [
    ['leche', 'leches'],
    5,
    [
      'Leche entera',
      'Leche descremada',
      'Leche parcialmente descremada',
      'Leche de soja común',
    ],
  ],
  [['leche descremada'], 1, ['Leche descremada']],
  [['leche chocolatada'], 1, ['Leche chocolatada entera']],
  [['queso', 'quesos'], 5, ['Queso crema']],
  [['queso crema'], 1, ['Queso crema']],
  [['yogur', 'yogurt'], 1, ['Yogur natural']],
  [['crema'], 1, ['Crema de leche']],
  [['manteca'], 1, ['Manteca']],
  [['jamón', 'jamon', 'jamones'], 2, ['Jamón cocido', 'Jamón crudo']],
  [['salame', 'salames'], 1, ['Salame']],
  [['panceta', 'bacon'], 1, ['Panceta cocida']],
  [
    ['pollo', 'pollos'],
    3,
    [
      'Pollo al horno sin piel',
      'Pollo al horno con piel',
      'Pollo hervido sin piel',
    ],
  ],
  [
    ['pechuga', 'pechugas de pollo'],
    2,
    ['Pechuga de pollo a la plancha', 'Pechuga de pollo al horno sin piel'],
  ],
  [['asado', 'asado de tira'], 1, ['Asado de tira']],
  [['lomo'], 1, ['Lomo de vaca a la parrilla']],
  [['atún', 'atun'], 2, ['Atún al natural', 'Atún en aceite']],
  [['café', 'cafe', 'cafés'], 2, ['Café solo', 'Café expreso']],
  [['té'], 1, ['Té solo']],
  [['cerveza', 'cervezas'], 1, ['Cerveza']],
  [['vino', 'vinos'], 3, ['Vino tinto', 'Vino blanco']],
  [
    ['coca light', 'coca cero', 'coca zero'],
    1,
    ['Gaseosa cola sin azúcar (light o cero)'],
  ],
  // The one with sugar goes first.
  [['gaseosa', 'gaseosas'], 1, ['Gaseosa cola']],
  [['aceite', 'aceites'], 2, ['Aceite de girasol', 'Aceite de oliva']],
  [['harina', 'harinas'], 3, ['Harina de trigo']],
  [['maicena'], 1, ['Maicena (almidón de maíz)']],
  [['mostaza'], 1, ['Mostaza']],
  [
    ['puré de zapallo', 'puré de calabaza', 'pure zapallo'],
    1,
    ['Puré de zapallo'],
  ],
  [['fideos con tuco'], 1, ['Fideos con salsa de tomate, caseros']],
  [['tuco'], 3, ['Salsa de tomate para fideos']],
  [['tallarines'], 1, ['Fideos hervidos']],
  [['espaguetis'], 1, ['Spaghetti hervidos']],
  [
    ['raviolis'],
    5,
    ['Ravioles de carne, sin salsa', 'Ravioles de ricota, sin salsa'],
  ],
  [['mozzarella'], 1, ['Muzzarella (mozzarella)']],
  [['pizza de mozzarella'], 3, ['Pizza de muzzarella, de pizzería']],
]

describe('the real tables', () => {
  it('has the foods of every table', () => {
    for (const db of REFERENCE_TABLES) {
      const count = foods.filter((food) => food.reference_db === db).length
      expect(count).toBeGreaterThan(100)
    }
  })

  const cases = SEARCHES.flatMap(([queries, within, expected]) =>
    queries.map((query) => ({ query, within, expected })),
  )
  it('the tables keep the names the synonyms lead to', () => {
    // "plátano" is not only the banana.
    expect(first('plátano macho', 3)).toContain('Plátano macho hervido')
    expect(first('calabaza', 5)).toEqual(first('zapallo', 5))
  })

  it('finds a synonym while it is written, but not with a few letters', () => {
    expect(first('calab', 3)).toEqual(first('zapallo', 3))
    expect(first('aguac', 1)).toEqual(['Palta'])
    expect(first('agua', foods.length)).not.toContain('Palta')
  })

  it('while "papas al horno" is written, a potato is always first', () => {
    const query = 'papas al horno'
    for (let end = 3; end <= query.length; end++) {
      expect(first(query.slice(0, end), 1)[0]).toMatch(/^Papa/)
    }
  })

  it.each(cases)('"$query" → $expected', ({ query, within, expected }) => {
    expect(first(query, within)).toEqual(expect.arrayContaining(expected))
  })
})
