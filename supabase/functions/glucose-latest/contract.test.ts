import { describe, expect, it } from 'vitest'
import {
  glucoseSuccessSchema,
  libreActionSuccessSchema,
  parseGlucoseRequest,
} from './contract.ts'

// Invented data only.

const EMAIL = 'prueba@example.test'
const PASSWORD = 'clave-falsa'

function connect(fields: Record<string, unknown>): string {
  return JSON.stringify({ action: 'connect', ...fields })
}

describe('parseGlucoseRequest', () => {
  it.each(['', '   ', '\n\t'])('un cuerpo vacío (%j) lee', (text) => {
    expect(parseGlucoseRequest(text)).toEqual({ kind: 'read' })
  })

  it.each(['{}', '{"otro":1}'])('un objeto sin action (%s) lee', (text) => {
    expect(parseGlucoseRequest(text)).toEqual({ kind: 'read' })
  })

  it.each(['no json', '[]', 'null', '42', '"connect"', 'true', '{'])(
    '%j no es un pedido válido',
    (text) => {
      expect(parseGlucoseRequest(text)).toBeNull()
    },
  )

  it('connect devuelve la cuenta e ignora los campos de más', () => {
    expect(
      parseGlucoseRequest(connect({ email: EMAIL, password: PASSWORD, x: 1 })),
    ).toEqual({
      kind: 'connect',
      credentials: { email: EMAIL, password: PASSWORD },
    })
  })

  it('recorta los espacios del email y conserva los de la contraseña', () => {
    expect(
      parseGlucoseRequest(
        connect({ email: `  ${EMAIL} `, password: ' clave con espacios ' }),
      ),
    ).toEqual({
      kind: 'connect',
      credentials: { email: EMAIL, password: ' clave con espacios ' },
    })
  })

  it('acepta un email de 254 y una contraseña de 256 caracteres', () => {
    const email = `${'a'.repeat(241)}@example.test`
    const password = 'p'.repeat(256)
    expect(email).toHaveLength(254)
    expect(parseGlucoseRequest(connect({ email, password }))).toEqual({
      kind: 'connect',
      credentials: { email, password },
    })
  })

  it.each([
    ['un email de 255', { email: `${'a'.repeat(242)}@example.test` }],
    ['un email vacío', { email: '' }],
    ['un email de solo espacios', { email: '   ' }],
    ['una contraseña vacía', { password: '' }],
    ['una contraseña de 257', { password: 'p'.repeat(257) }],
    ['sin email', { email: undefined }],
    ['sin contraseña', { password: undefined }],
    ['un email que no es texto', { email: 42 }],
    ['una contraseña que no es texto', { password: null }],
  ])('connect con %s no es válido', (_label, change) => {
    expect(
      parseGlucoseRequest(
        connect({ email: EMAIL, password: PASSWORD, ...change }),
      ),
    ).toBeNull()
  })

  it('disconnect, aun con campos de más', () => {
    expect(parseGlucoseRequest('{"action":"disconnect"}')).toEqual({
      kind: 'disconnect',
    })
    expect(parseGlucoseRequest('{"action":"disconnect","email":"x"}')).toEqual({
      kind: 'disconnect',
    })
  })

  it.each([null, 'read', 'CONNECT', '', 1, {}])(
    'otra action (%j) no es válida',
    (action) => {
      expect(parseGlucoseRequest(JSON.stringify({ action }))).toBeNull()
    },
  )
})

describe('libreActionSuccessSchema', () => {
  it('acepta { ok: true } y nada más', () => {
    expect(libreActionSuccessSchema.safeParse({ ok: true }).success).toBe(true)
    expect(libreActionSuccessSchema.safeParse({ ok: false }).success).toBe(
      false,
    )
    expect(libreActionSuccessSchema.safeParse({}).success).toBe(false)
  })
})

describe('glucoseSuccessSchema', () => {
  it('acepta la respuesta con el email de la cuenta y sin él (la versión anterior)', () => {
    expect(
      glucoseSuccessSchema.parse({ ok: true, reading: null, email: EMAIL }),
    ).toEqual({ ok: true, reading: null, email: EMAIL })
    expect(glucoseSuccessSchema.parse({ ok: true, reading: null })).toEqual({
      ok: true,
      reading: null,
    })
  })

  it('un email inválido se descarta sin romper la lectura', () => {
    expect(
      glucoseSuccessSchema.parse({ ok: true, reading: null, email: '' }),
    ).toEqual({ ok: true, reading: null, email: undefined })
  })
})
