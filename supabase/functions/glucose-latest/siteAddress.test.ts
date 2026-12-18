import { describe, expect, it } from 'vitest'
import {
  checkResolved,
  dnsErrorKind,
  isPrivateAddress,
  parseSiteAddress,
  type DnsAnswer,
} from './siteAddress.ts'

// Invented addresses only.

describe('parseSiteAddress', () => {
  it('sin esquema le agrega https', () => {
    expect(parseSiteAddress('mi-sitio.example.com')).toEqual({
      ok: true,
      base: 'https://mi-sitio.example.com',
      host: 'mi-sitio.example.com',
    })
  })

  it('recorta los espacios y pasa a minúsculas el esquema y el nombre', () => {
    expect(parseSiteAddress('  HTTPS://Mi-Sitio.Example.COM  ')).toEqual({
      ok: true,
      base: 'https://mi-sitio.example.com',
      host: 'mi-sitio.example.com',
    })
  })

  it('saca la barra final de la ruta', () => {
    expect(parseSiteAddress('https://mi-sitio.example.com/')).toMatchObject({
      base: 'https://mi-sitio.example.com',
    })
    expect(parseSiteAddress('https://mi-sitio.example.com/ns/')).toMatchObject({
      base: 'https://mi-sitio.example.com/ns',
    })
  })

  it('descarta la query y el #', () => {
    expect(
      parseSiteAddress('https://mi-sitio.example.com/ns?token=abc#arriba'),
    ).toEqual({
      ok: true,
      base: 'https://mi-sitio.example.com/ns',
      host: 'mi-sitio.example.com',
    })
  })

  it('acepta el puerto 443 y lo saca', () => {
    expect(parseSiteAddress('https://mi-sitio.example.com:443/ns')).toEqual({
      ok: true,
      base: 'https://mi-sitio.example.com/ns',
      host: 'mi-sitio.example.com',
    })
    expect(parseSiteAddress('mi-sitio.example.com:443')).toMatchObject({
      ok: true,
    })
  })

  it('vacío o solo espacios: REQUIRED', () => {
    expect(parseSiteAddress('')).toEqual({ ok: false, error: 'REQUIRED' })
    expect(parseSiteAddress('   ')).toEqual({ ok: false, error: 'REQUIRED' })
  })

  it.each(['http://mi-sitio.example.com', 'ftp://mi-sitio.example.com'])(
    '%s: NOT_HTTPS',
    (text) => {
      expect(parseSiteAddress(text)).toEqual({ ok: false, error: 'NOT_HTTPS' })
    },
  )

  it.each([
    ['con usuario y contraseña', 'https://yo:clave@mi-sitio.example.com'],
    ['con usuario', 'https://yo@mi-sitio.example.com'],
    ['otro puerto', 'https://mi-sitio.example.com:8080'],
    ['otro puerto, sin esquema', 'mi-sitio.example.com:8080'],
    ['localhost', 'localhost'],
    ['localhost con punto final', 'https://localhost.'],
    ['un nombre .localhost', 'app.localhost'],
    ['una IPv4', '127.0.0.1'],
    ['una IPv4 pública', 'https://8.8.8.8'],
    ['una IPv4 en hex', 'https://0x7f.1'],
    ['una IPv6', '[::1]'],
    ['una IPv6 pública', 'https://[2001:db8::1]/ns'],
    ['un nombre .local', 'foo.local'],
    ['un nombre .local con punto final', 'foo.local.'],
    ['un nombre .internal', 'foo.internal'],
    ['un nombre .lan', 'router.lan'],
    ['un nombre .home.arpa', 'nas.home.arpa'],
    ['un nombre sin punto', 'nightscout'],
    ['con un espacio en el nombre', 'https://mi sitio.example.com'],
  ])('%s: INVALID', (_case, text) => {
    expect(parseSiteAddress(text)).toEqual({ ok: false, error: 'INVALID' })
  })

  it('hasta 2048 caracteres; uno más es INVALID', () => {
    const prefix = 'https://mi-sitio.example.com/'
    const limit = prefix + 'a'.repeat(2048 - prefix.length)
    expect(limit).toHaveLength(2048)
    expect(parseSiteAddress(limit)).toMatchObject({ ok: true })
    expect(parseSiteAddress(`${limit}a`)).toEqual({
      ok: false,
      error: 'INVALID',
    })
  })
})

describe('isPrivateAddress', () => {
  it.each([
    // Each range with its borders: the address before, the first, the last
    // and the one after.
    ['0.0.0.0', true],
    ['0.255.255.255', true],
    ['1.0.0.0', false],
    ['9.255.255.255', false],
    ['10.0.0.0', true],
    ['10.255.255.255', true],
    ['11.0.0.0', false],
    ['100.63.255.255', false],
    ['100.64.0.0', true],
    ['100.127.255.255', true],
    ['100.128.0.0', false],
    ['126.255.255.255', false],
    ['127.0.0.1', true],
    ['127.255.255.255', true],
    ['128.0.0.0', false],
    ['169.253.255.255', false],
    ['169.254.0.0', true],
    ['169.254.169.254', true],
    ['169.254.255.255', true],
    ['169.255.0.0', false],
    ['172.15.255.255', false],
    ['172.16.0.0', true],
    ['172.31.255.255', true],
    ['172.32.0.0', false],
    ['191.255.255.255', false],
    ['192.0.0.0', true],
    ['192.0.0.255', true],
    ['192.0.1.0', false],
    ['192.167.255.255', false],
    ['192.168.0.0', true],
    ['192.168.255.255', true],
    ['192.169.0.0', false],
    ['198.17.255.255', false],
    ['198.18.0.0', true],
    ['198.19.255.255', true],
    ['198.20.0.0', false],
    ['223.255.255.255', false],
    ['224.0.0.0', true],
    ['239.255.255.255', true],
    ['240.0.0.0', true],
    ['255.255.255.255', true],
    ['8.8.8.8', false],
  ])('IPv4 %s → %s', (ip, expected) => {
    expect(isPrivateAddress(ip)).toBe(expected)
  })

  it.each([
    ['::', true],
    ['::1', true],
    ['0:0:0:0:0:0:0:1', true],
    ['fbff::1', false],
    ['fc00::1', true],
    ['fdff:ffff::1', true],
    ['fe00::1', false],
    ['fe7f::1', false],
    ['fe80::1', true],
    ['febf::1', true],
    ['fec0::1', false],
    ['ff02::1', true],
    ['::ffff:10.0.0.1', true],
    ['::ffff:a00:1', true],
    ['::FFFF:127.0.0.1', true],
    ['::ffff:172.15.255.255', false],
    ['::ffff:8.8.8.8', false],
    ['::ffff:808:808', false],
    ['2001:4860:4860::8888', false],
    ['2606:4700:4700:0:0:0:0:1111', false],
    // NAT64 (64:ff9b::/96): judged by the IPv4 in its last two groups.
    ['64:ff9b::a00:1', true],
    ['64:ff9b::10.0.0.1', true],
    ['64:ff9b::169.254.169.254', true],
    ['64:ff9b::7f00:1', true],
    ['64:ff9b::808:808', false],
    ['64:ff9b::8.8.8.8', false],
    ['64:ff9a::a00:1', false],
    // NAT64 for local use (64:ff9b:1::/48): blocked whole.
    ['64:ff9b:1::1', true],
    ['64:ff9b:1:ffff::808:808', true],
    ['64:ff9b:2::1', false],
    // 6to4 (2002::/16): judged by the IPv4 after the prefix.
    ['2002:0a00:0001::1', true],
    ['2002:7f00:1::1', true],
    ['2002:a9fe:a9fe::1', true],
    ['2002::1', true],
    ['2002:0808:0808::1', false],
    ['2003::1', false],
    // Teredo (2001::/32): blocked whole.
    ['2001::1', true],
    ['2001:0:4136:e378:8000:63bf:3fff:fdd2', true],
    ['2001:0:ffff:ffff:ffff:ffff:ffff:ffff', true],
  ])('IPv6 %s → %s', (ip, expected) => {
    expect(isPrivateAddress(ip)).toBe(expected)
  })

  it.each([
    '',
    'mi-sitio.example.com',
    '256.0.0.1',
    '1.2.3',
    '1.2.3.4.5',
    '01.2.3.4',
    ' 8.8.8.8',
    '[::1]',
    'fe80::1%eth0',
    '1::2::3',
    '12345::1',
    '1:2:3:4:5:6:7:8:9',
    '1:2:3:4:5:6:7',
    '1:2:3:4::5:6:7:8',
    '::ffff:300.0.0.1',
  ])('lo que no es una IP se bloquea: "%s"', (text) => {
    expect(isPrivateAddress(text)).toBe(true)
  })
})

describe('dnsErrorKind', () => {
  it('NotFound: el nombre no tiene registros', () => {
    expect(dnsErrorKind('NotFound')).toBe('none')
  })

  it.each(['PermissionDenied', 'NotCapable', 'NotSupported'])(
    '%s: no se puede resolver acá',
    (name) => {
      expect(dnsErrorKind(name)).toBe('unsupported')
    },
  )

  it.each(['TimedOut', 'AbortError', 'Error', 'TypeError', ''])(
    '"%s": el DNS falló',
    (name) => {
      expect(dnsErrorKind(name)).toBe('failed')
    },
  )
})

describe('checkResolved', () => {
  const records = (...ips: string[]): DnsAnswer => ({ kind: 'records', ips })
  const NONE: DnsAnswer = { kind: 'none' }
  const UNSUPPORTED: DnsAnswer = { kind: 'unsupported' }
  const FAILED: DnsAnswer = { kind: 'failed' }

  it('solo IP públicas, en A y AAAA: se llama', () => {
    expect(
      checkResolved([records('203.0.114.7'), records('2001:db9::1')]),
    ).toBe('allowed')
  })

  it('con solo A o solo AAAA alcanza', () => {
    expect(checkResolved([records('203.0.114.7'), NONE])).toBe('allowed')
    expect(checkResolved([NONE, records('2001:db9::1')])).toBe('allowed')
  })

  it('una IP privada entre públicas: se bloquea', () => {
    expect(checkResolved([records('203.0.114.7', '10.0.0.5'), records()])).toBe(
      'blocked',
    )
    expect(checkResolved([records('203.0.114.7'), records('::1')])).toBe(
      'blocked',
    )
  })

  it('una IP privada bloquea aunque la otra consulta falle o no se pueda', () => {
    expect(checkResolved([records('169.254.169.254'), FAILED])).toBe('blocked')
    expect(checkResolved([UNSUPPORTED, records('fd00::1')])).toBe('blocked')
  })

  it('una consulta que falla: no se llama, aunque la otra dé IP públicas', () => {
    expect(checkResolved([records('203.0.114.7'), FAILED])).toBe('not_found')
    expect(checkResolved([FAILED, FAILED])).toBe('not_found')
  })

  it('sin registros en ninguna: el nombre no existe', () => {
    expect(checkResolved([NONE, NONE])).toBe('not_found')
    expect(checkResolved([records(), records()])).toBe('not_found')
    expect(checkResolved([])).toBe('not_found')
  })

  it('no se puede resolver acá: no se llama (falla cerrado)', () => {
    expect(checkResolved([UNSUPPORTED])).toBe('skipped')
    expect(checkResolved([UNSUPPORTED, UNSUPPORTED])).toBe('skipped')
    expect(checkResolved([records('203.0.114.7'), UNSUPPORTED])).toBe('skipped')
    expect(checkResolved([NONE, UNSUPPORTED])).toBe('skipped')
  })
})
