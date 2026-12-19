import { describe, expect, it } from 'vitest'
import {
  COVER_MS,
  FUTURE_MS,
  GRAPH_SYNC_MS,
  HISTORY_OVERLAP_MS,
  LATEST_SAVE_MS,
  KEEP_MS,
  SLOT_MS,
  coveredByGraph,
  cutoffIso,
  historySince,
  isGraphDue,
  isTaskRequest,
  latestToKeep,
  oneEvery5Min,
  readingsToKeep,
  shouldSaveLatest,
  shouldSyncGraph,
} from './sync.ts'

// Invented data only.

const NOW = Date.UTC(2026, 10, 27, 15, 0, 0)
const at = (ms: number) => new Date(ms).toISOString()

describe('shouldSyncGraph', () => {
  const SESSION = {
    apiUrl: 'https://api.example.test',
    token: 'token-inventado',
    accountIdHash: 'abc123',
    expiresAt: NOW + 60 * 60_000,
  }
  const STATE = { session: SESSION, loginAfter: null, loginError: null }
  const OK = { ok: true as const, reading: null, patientId: 'paciente-1' }
  const DUE = NOW - GRAPH_SYNC_MS

  it('lectura buena, sin login y vencido: lee con la sesión y la conexión', () => {
    expect(
      shouldSyncGraph({ result: OK, state: STATE, loggedIn: false }, DUE, NOW),
    ).toEqual({ patientId: 'paciente-1', session: SESSION })
  })

  it('nunca guardado: lee', () => {
    expect(
      shouldSyncGraph({ result: OK, state: STATE, loggedIn: false }, null, NOW),
    ).not.toBeNull()
  })

  it('si la llamada hizo login, no lee', () => {
    expect(
      shouldSyncGraph({ result: OK, state: STATE, loggedIn: true }, DUE, NOW),
    ).toBeNull()
  })

  it('sin conexión (patientId null), no lee', () => {
    const result = { ...OK, patientId: null }
    expect(
      shouldSyncGraph({ result, state: STATE, loggedIn: false }, DUE, NOW),
    ).toBeNull()
  })

  it('si la lectura falló, no lee', () => {
    const result = { ok: false as const, code: 'GLUCOSE_UNAVAILABLE' as const }
    expect(
      shouldSyncGraph({ result, state: STATE, loggedIn: false }, DUE, NOW),
    ).toBeNull()
  })

  it('sin sesión, no lee', () => {
    const state = { ...STATE, session: null }
    expect(
      shouldSyncGraph({ result: OK, state, loggedIn: false }, DUE, NOW),
    ).toBeNull()
  })

  it('a menos de 15 min del último guardado, no lee', () => {
    expect(
      shouldSyncGraph(
        { result: OK, state: STATE, loggedIn: false },
        DUE + 1000,
        NOW,
      ),
    ).toBeNull()
  })
})

describe('isGraphDue', () => {
  it('sin un guardado anterior, toca', () => {
    expect(isGraphDue(null, NOW)).toBe(true)
  })

  it('a los 14:59 min no toca; a los 15:00, sí', () => {
    expect(isGraphDue(NOW - GRAPH_SYNC_MS + 1000, NOW)).toBe(false)
    expect(isGraphDue(NOW - GRAPH_SYNC_MS, NOW)).toBe(true)
    expect(isGraphDue(NOW - 2 * GRAPH_SYNC_MS, NOW)).toBe(true)
  })

  it('recién guardado no toca', () => {
    expect(isGraphDue(NOW, NOW)).toBe(false)
  })

  it('un guardado en el futuro (reloj corrido) toca', () => {
    expect(isGraphDue(NOW + 1, NOW)).toBe(true)
  })
})

describe('readingsToKeep', () => {
  it('deja el borde exacto de 24 h y saca 1 ms más viejo', () => {
    const edge = { measured_at: at(NOW - KEEP_MS), mgdl: 100 }
    const older = { measured_at: at(NOW - KEEP_MS - 1), mgdl: 101 }
    expect(readingsToKeep([older, edge], NOW)).toEqual([edge])
  })

  it('deja hasta 5 min en el futuro y saca lo que pasa de ahí', () => {
    const ahead = { measured_at: at(NOW + FUTURE_MS), mgdl: 110 }
    const tooFar = { measured_at: at(NOW + FUTURE_MS + 1), mgdl: 111 }
    expect(readingsToKeep([ahead, tooFar], NOW)).toEqual([ahead])
  })

  it('una hora repetida queda una sola vez (la primera)', () => {
    const first = { measured_at: at(NOW - 60_000), mgdl: 120 }
    const repeated = { measured_at: at(NOW - 60_000), mgdl: 121 }
    const other = { measured_at: at(NOW - 120_000), mgdl: 122 }
    expect(readingsToKeep([first, repeated, other], NOW)).toEqual([
      first,
      other,
    ])
  })

  it('una hora que no es una fecha se saca', () => {
    expect(readingsToKeep([{ measured_at: 'x', mgdl: 100 }], NOW)).toEqual([])
  })

  it('un gráfico de 12 h (cada 15 min) queda entero y en orden', () => {
    const points = Array.from({ length: 49 }, (_, index) => ({
      measured_at: at(NOW - (48 - index) * 15 * 60_000),
      mgdl: 100 + index,
    }))
    expect(readingsToKeep(points, NOW)).toEqual(points)
  })

  it('con el reloj muy atrasado o adelantado no guarda lo que queda afuera', () => {
    const point = { measured_at: at(NOW), mgdl: 100 }
    expect(readingsToKeep([point], NOW - FUTURE_MS - 1)).toEqual([])
    expect(readingsToKeep([point], NOW + KEEP_MS + 1)).toEqual([])
  })

  it('sin lecturas da una lista vacía', () => {
    expect(readingsToKeep([], NOW)).toEqual([])
  })
})

describe('cutoffIso', () => {
  it('es 24 h antes de ahora', () => {
    expect(cutoffIso(NOW)).toBe('2026-11-26T15:00:00.000Z')
  })
})

describe('isTaskRequest', () => {
  const SECRET = 'sb_secret_inventada_123'

  it('la key secreta exacta es la tarea', () => {
    expect(isTaskRequest(SECRET, SECRET)).toBe(true)
  })

  it.each([
    null,
    '',
    'sb_publishable_inventada',
    'sb_secret_inventada_12',
    'sb_secret_inventada_1234',
    'sb_secret_inventada_124',
    'SB_SECRET_INVENTADA_123',
  ])('otro apikey (%j) no es la tarea', (apikey) => {
    expect(isTaskRequest(apikey, SECRET)).toBe(false)
  })

  it('sin key secreta nunca es la tarea', () => {
    expect(isTaskRequest('', '')).toBe(false)
  })
})

describe('shouldSaveLatest', () => {
  const MIN = 60_000

  it('sin lecturas guardadas: guarda', () => {
    expect(shouldSaveLatest(NOW, null)).toBe(true)
  })

  it('la más nueva guardada, exactamente 5 min antes: guarda', () => {
    expect(shouldSaveLatest(NOW, NOW - 5 * MIN)).toBe(true)
  })

  it('la más nueva guardada, a menos de 5 min: no guarda', () => {
    expect(shouldSaveLatest(NOW, NOW - 5 * MIN + 1)).toBe(false)
    expect(shouldSaveLatest(NOW, NOW - MIN)).toBe(false)
  })

  it('la misma hora ya guardada: no guarda', () => {
    expect(shouldSaveLatest(NOW, NOW)).toBe(false)
  })

  it('una guardada más nueva que la lectura: no guarda', () => {
    expect(shouldSaveLatest(NOW, NOW + 20 * MIN)).toBe(false)
  })

  it('el historial atrasado 27 min: guarda', () => {
    expect(shouldSaveLatest(NOW, NOW - 27 * MIN)).toBe(true)
  })
})

describe('latestToKeep', () => {
  const reading = (measuredAt: number) => ({
    mgdl: 123,
    trend: 'steady' as const,
    measured_at: at(measuredAt),
  })
  const ok = (measuredAt: number) => ({
    ok: true as const,
    reading: reading(measuredAt),
    patientId: 'paciente-1',
  })

  it('lectura buena: la hora y el valor, sin la flecha', () => {
    expect(latestToKeep(ok(NOW - 60_000), NOW)).toEqual({
      measured_at: at(NOW - 60_000),
      mgdl: 123,
    })
  })

  it('sin lectura o con error: nada', () => {
    expect(
      latestToKeep({ ok: true, reading: null, patientId: null }, NOW),
    ).toBeNull()
    expect(
      latestToKeep({ ok: false, code: 'GLUCOSE_UNAVAILABLE' }, NOW),
    ).toBeNull()
  })

  it('fuera de las 24 h o más de 5 min en el futuro: nada', () => {
    expect(latestToKeep(ok(NOW - KEEP_MS - 1), NOW)).toBeNull()
    expect(latestToKeep(ok(NOW + FUTURE_MS + 1), NOW)).toBeNull()
    expect(latestToKeep(ok(NOW + FUTURE_MS), NOW)).not.toBeNull()
  })
})

describe('lectura actual con la app consultando cada minuto', () => {
  const MIN = 60_000

  // Simulates what index.ts does in each call: the graph (when due, with
  // points 27 min late) and then the live reading, against an in-memory
  // table. Returns the times of the live readings saved.
  function simulate(
    minutes: number,
    liveAt: (minute: number, now: number) => number,
  ): number[] {
    const saved = new Set<number>()
    const live: number[] = []
    let graphSyncedAt: number | null = null
    for (let minute = 0; minute < minutes; minute += 1) {
      const now = NOW + minute * MIN
      if (isGraphDue(graphSyncedAt, now)) {
        const points = [0, 15, 30].map((back) => ({
          measured_at: at(now - (27 + back) * MIN),
          mgdl: 100,
        }))
        for (const point of readingsToKeep(points, now)) {
          saved.add(Date.parse(point.measured_at))
        }
        graphSyncedAt = now
      }
      const reading = latestToKeep(
        {
          ok: true,
          reading: {
            mgdl: 100,
            trend: 'steady',
            measured_at: at(liveAt(minute, now)),
          },
          patientId: 'paciente-1',
        },
        now,
      )
      if (reading === null) continue
      const ms = Date.parse(reading.measured_at)
      const newest = saved.size === 0 ? null : Math.max(...saved)
      if (shouldSaveLatest(ms, newest)) {
        saved.add(ms)
        live.push(ms)
      }
    }
    return live
  }

  it('3 horas de lecturas nuevas: una cada 5 min como mucho', () => {
    const live = simulate(180, (_minute, now) => now - MIN)
    expect(live.length).toBeGreaterThan(0)
    expect(live.length).toBeLessThanOrEqual(180 / 5 + 1)
    for (let i = 1; i < live.length; i += 1) {
      expect(live[i]! - live[i - 1]!).toBeGreaterThanOrEqual(LATEST_SAVE_MS)
    }
  })

  it('el sensor no actualiza (misma hora en cada llamada): una sola vez', () => {
    const live = simulate(60, () => NOW - 2 * MIN)
    expect(live).toEqual([NOW - 2 * MIN])
  })
})

describe('coveredByGraph', () => {
  const MIN = 60_000
  const point = (ms: number) => ({ measured_at: at(ms), mgdl: 120 })
  const graph = [point(NOW), point(NOW + 15 * MIN), point(NOW + 30 * MIN)]

  it('deletes the live readings between close graph points', () => {
    const saved = [at(NOW + 5 * MIN), at(NOW + 10 * MIN), at(NOW + 20 * MIN)]
    expect(coveredByGraph(saved, graph)).toEqual(saved)
  })

  it('keeps a reading at the time of a graph point', () => {
    // Another format of the same time, as the database gives it.
    const saved = [at(NOW + 15 * MIN), at(NOW).replace('.000Z', '+00:00')]
    expect(coveredByGraph(saved, graph)).toEqual([])
  })

  it('returns the strings as given', () => {
    const saved = [at(NOW + 5 * MIN).replace('.000Z', '+00:00')]
    expect(coveredByGraph(saved, graph)).toEqual(saved)
  })

  it('deletes between points exactly COVER_MS apart', () => {
    const wide = [point(NOW), point(NOW + COVER_MS)]
    expect(coveredByGraph([at(NOW + 5 * MIN)], wide)).toEqual([
      at(NOW + 5 * MIN),
    ])
  })

  it('keeps the readings of a gap of COVER_MS + 1 ms', () => {
    const gap = [point(NOW), point(NOW + COVER_MS + 1)]
    expect(coveredByGraph([at(NOW + 5 * MIN)], gap)).toEqual([])
  })

  it('keeps the readings after the last point and before the first', () => {
    const saved = [at(NOW + 31 * MIN), at(NOW - 1)]
    expect(coveredByGraph(saved, graph)).toEqual([])
  })

  it('judges by consecutive points, in any order', () => {
    const unordered = [point(NOW + 60 * MIN), point(NOW), point(NOW + 15 * MIN)]
    const saved = [at(NOW + 5 * MIN), at(NOW + 40 * MIN)]
    expect(coveredByGraph(saved, unordered)).toEqual([at(NOW + 5 * MIN)])
  })

  it('keeps everything with empty lists or bad times', () => {
    expect(coveredByGraph([], graph)).toEqual([])
    expect(coveredByGraph([at(NOW + 5 * MIN)], [])).toEqual([])
    expect(coveredByGraph(['no-es-hora'], graph)).toEqual([])
  })
})

describe('oneEvery5Min', () => {
  const MIN = 60_000
  const point = (ms: number, mgdl = 100) => ({ measured_at: at(ms), mgdl })
  /** One reading a minute, from `from` (included), `count` of them. */
  const everyMinute = (from: number, count: number) =>
    Array.from({ length: count }, (_, index) =>
      point(from + index * MIN, 100 + index),
    )

  it('de una lectura por minuto deja la primera de cada tramo de 5 min', () => {
    expect(SLOT_MS).toBe(5 * MIN)
    // 15:00 to 15:14: the slots of 15:00, 15:05 and 15:10.
    expect(oneEvery5Min(everyMinute(NOW, 15))).toEqual([
      point(NOW, 100),
      point(NOW + 5 * MIN, 105),
      point(NOW + 10 * MIN, 110),
    ])
  })

  it('los tramos son fijos: empezar a mitad de tramo deja la primera de ese tramo', () => {
    // 15:02 to 15:12.
    expect(oneEvery5Min(everyMinute(NOW + 2 * MIN, 11))).toEqual([
      point(NOW + 2 * MIN, 100),
      point(NOW + 5 * MIN, 103),
      point(NOW + 10 * MIN, 108),
    ])
  })

  it('en el borde exacto: 15:05:00 empieza un tramo y 15:04:59.999 es del anterior', () => {
    const before = point(NOW + 5 * MIN - 1)
    const border = point(NOW + 5 * MIN)
    const endOfSlot = point(NOW + 10 * MIN - 1)
    expect(oneEvery5Min([before, border, endOfSlot])).toEqual([before, border])
  })

  it('sin ordenar: deja la más vieja de cada tramo y las devuelve de la más vieja a la más nueva', () => {
    const readings = everyMinute(NOW, 15)
    const shuffled = [
      readings[13]!,
      readings[6]!,
      readings[0]!,
      readings[11]!,
      readings[4]!,
      readings[10]!,
      readings[5]!,
      readings[2]!,
      readings[14]!,
      readings[1]!,
      readings[12]!,
      readings[8]!,
      readings[3]!,
      readings[9]!,
      readings[7]!,
    ]
    expect(oneEvery5Min(shuffled)).toEqual(oneEvery5Min(readings))
  })

  it('dos lecturas a la misma hora: queda la primera que llega', () => {
    const first = point(NOW, 100)
    const second = point(NOW, 200)
    expect(oneEvery5Min([first, second])).toEqual([first])
  })

  it('saltea una hora inválida', () => {
    expect(
      oneEvery5Min([{ measured_at: 'no es hora', mgdl: 90 }, point(NOW + MIN)]),
    ).toEqual([point(NOW + MIN)])
  })

  it('sin lecturas da una lista vacía', () => {
    expect(oneEvery5Min([])).toEqual([])
  })

  it('dos llamadas que se pisan (pedidas con historySince) dan los mismos puntos en lo que comparten', () => {
    // One reading a minute for the whole day, as a Nightscout site gives.
    const all = everyMinute(NOW - KEEP_MS, 24 * 60 + 60)
    const asked = (since: number, until: number) =>
      all.filter((reading) => {
        const ms = Date.parse(reading.measured_at)
        return ms >= since && ms <= until
      })
    // The first call, never saved, at 15:03; the next one, at 15:21.
    const firstNow = NOW + 3 * MIN
    const secondNow = NOW + 21 * MIN
    const first = oneEvery5Min(asked(historySince(null, firstNow), firstNow))
    const secondSince = historySince(at(firstNow), secondNow)
    const second = oneEvery5Min(asked(secondSince, secondNow))
    const shared = first.filter(
      (reading) => Date.parse(reading.measured_at) >= secondSince,
    )
    expect(shared.length).toBeGreaterThan(0)
    expect(second.slice(0, shared.length)).toEqual(shared)
  })
})

describe('historySince', () => {
  const MIN = 60_000

  it('sin guardado previo pide las últimas 24 horas', () => {
    expect(historySince(null, NOW)).toBe(NOW - KEEP_MS)
  })

  it('con un guardado reciente pide desde 30 min antes de él', () => {
    expect(HISTORY_OVERLAP_MS).toBe(30 * MIN)
    expect(historySince(at(NOW - 10 * MIN), NOW)).toBe(NOW - 40 * MIN)
    expect(historySince(at(NOW), NOW)).toBe(NOW - 30 * MIN)
  })

  it('con un guardado de hace 24 horas o más, no pide más de 24 horas', () => {
    expect(historySince(at(NOW - KEEP_MS), NOW)).toBe(NOW - KEEP_MS)
    expect(historySince(at(NOW - KEEP_MS + 20 * MIN), NOW)).toBe(NOW - KEEP_MS)
    expect(historySince(at(NOW - 3 * KEEP_MS), NOW)).toBe(NOW - KEEP_MS)
  })

  it('con un guardado en el futuro pide las últimas 24 horas', () => {
    expect(historySince(at(NOW + 1), NOW)).toBe(NOW - KEEP_MS)
    expect(historySince(at(NOW + 60 * MIN), NOW)).toBe(NOW - KEEP_MS)
  })

  it.each(['', 'no es fecha'])(
    'con un guardado inválido (%j) pide las últimas 24 horas',
    (syncedAt) => {
      expect(historySince(syncedAt, NOW)).toBe(NOW - KEEP_MS)
    },
  )

  it('redondea hacia atrás al comienzo de su tramo de 5 min', () => {
    // Saved at 14:48: 14:18, and its slot starts at 14:15.
    expect(historySince(at(NOW - 12 * MIN), NOW)).toBe(NOW - 45 * MIN)
    // Never saved, at 15:03: 24 hours back is 15:03 of the day before.
    expect(historySince(null, NOW + 3 * MIN)).toBe(NOW - KEEP_MS)
  })

  it('acepta la hora como la devuelve la base, con su zona', () => {
    expect(historySince('2026-11-27T14:50:00+00:00', NOW)).toBe(NOW - 40 * MIN)
  })
})
