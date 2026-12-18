// The address of a Nightscout site (M27): what the user pastes, checked
// before glucose-latest calls it, and the check of the IPs its name resolves
// to. Pure: no Deno, no fetch, so the app imports it too (like contract.ts).

export type SiteAddressError =
  | 'REQUIRED' // nothing was typed
  | 'NOT_HTTPS' // http or another scheme
  | 'INVALID' // not an address of a public site

export type SiteAddressResult =
  | { ok: true; base: string; host: string }
  | { ok: false; error: SiteAddressError }

const MAX_LENGTH = 2048

/** Names that only exist inside a network, never a public site. */
const INTERNAL_SUFFIXES = [
  '.localhost',
  '.local',
  '.internal',
  '.lan',
  '.home.arpa',
]

/** "scheme://" at the start: anything else gets "https://" in front. */
const SCHEME = /^[a-z][a-z0-9+.-]*:\/\//i

function failed(error: SiteAddressError): SiteAddressResult {
  return { ok: false, error }
}

/**
 * Reads the address the user pasted. Only https on port 443, without user
 * or password, with a public name (not an IP, not localhost nor a name of an
 * inner network). The query and the "#" are dropped. `base` is the origin
 * and the path, without the last "/"; `host` is the name of the site.
 */
export function parseSiteAddress(text: string): SiteAddressResult {
  const trimmed = text.trim()
  if (trimmed === '') return failed('REQUIRED')
  if (trimmed.length > MAX_LENGTH) return failed('INVALID')

  let url: URL
  try {
    url = new URL(SCHEME.test(trimmed) ? trimmed : `https://${trimmed}`)
  } catch {
    return failed('INVALID')
  }
  if (url.protocol !== 'https:') return failed('NOT_HTTPS')
  if (url.username !== '' || url.password !== '') return failed('INVALID')
  // URL drops the default port (443), so anything left is another port.
  if (url.port !== '') return failed('INVALID')

  const host = url.hostname
  // URL writes an IPv4 in its usual form (0x7f.1 is 127.0.0.1) and an IPv6
  // between brackets.
  if (host.startsWith('[') || /^[0-9.]+$/.test(host)) return failed('INVALID')
  // "localhost." is localhost: the final dot does not change the name.
  const name = host.endsWith('.') ? host.slice(0, -1) : host
  if (
    !name.includes('.') ||
    name === 'localhost' ||
    INTERNAL_SUFFIXES.some((suffix) => name.endsWith(suffix))
  ) {
    return failed('INVALID')
  }

  const path = url.pathname.replace(/\/+$/, '')
  return { ok: true, base: `${url.origin}${path}`, host }
}

/** An IPv4 in its usual form (four numbers from 0 to 255), as 32 bits. */
function parseIpv4(text: string): number | null {
  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(text)
  if (match === null) return null
  let value = 0
  for (const part of match.slice(1)) {
    // A leading zero is ambiguous (octal for some readers): not accepted.
    if (part.length > 1 && part.startsWith('0')) return null
    const byte = Number(part)
    if (byte > 255) return null
    value = value * 256 + byte
  }
  return value
}

/** The ranges that are not a public site, as [first address, prefix]. */
const PRIVATE_IPV4: ReadonlyArray<readonly [string, number]> = [
  ['0.0.0.0', 8], // "this network"
  ['10.0.0.0', 8], // private
  ['100.64.0.0', 10], // carrier-grade NAT
  ['127.0.0.0', 8], // loopback
  ['169.254.0.0', 16], // link-local (cloud metadata)
  ['172.16.0.0', 12], // private
  ['192.0.0.0', 24], // IETF protocol assignments
  ['192.168.0.0', 16], // private
  ['198.18.0.0', 15], // benchmarking
  ['224.0.0.0', 4], // multicast
  ['240.0.0.0', 4], // reserved, with 255.255.255.255 (broadcast)
]

const PRIVATE_IPV4_RANGES = PRIVATE_IPV4.map(([first, prefix]) => {
  const value = parseIpv4(first)
  if (value === null) throw new Error('Invalid IPv4 range')
  return { first: value, prefix }
})

function isPrivateIpv4(value: number): boolean {
  return PRIVATE_IPV4_RANGES.some(
    ({ first, prefix }) =>
      Math.floor(value / 2 ** (32 - prefix)) ===
      Math.floor(first / 2 ** (32 - prefix)),
  )
}

/** Groups of hex written between colons ("fe80:0:1"); "" is none. */
function hexGroups(text: string): number[] | null {
  if (text === '') return []
  const groups: number[] = []
  for (const group of text.split(':')) {
    if (!/^[0-9a-f]{1,4}$/i.test(group)) return null
    groups.push(parseInt(group, 16))
  }
  return groups
}

/** An IPv6 as its eight groups of 16 bits; it may end in an IPv4. */
function parseIpv6(text: string): number[] | null {
  let hex = text
  const lastColon = text.lastIndexOf(':')
  if (lastColon === -1) return null
  const tail = text.slice(lastColon + 1)
  if (tail.includes('.')) {
    // "::ffff:10.0.0.1": the IPv4 is the last two groups.
    const ipv4 = parseIpv4(tail)
    if (ipv4 === null) return null
    const high = Math.floor(ipv4 / 65536)
    const low = ipv4 % 65536
    hex = `${text.slice(0, lastColon + 1)}${high.toString(16)}:${low.toString(16)}`
  }

  const halves = hex.split('::')
  if (halves.length > 2) return null
  const left = hexGroups(halves[0] ?? '')
  if (left === null) return null
  if (halves.length === 1) return left.length === 8 ? left : null
  const right = hexGroups(halves[1] ?? '')
  if (right === null) return null
  // "::" stands for one group of zeros at least.
  const missing = 8 - left.length - right.length
  if (missing < 1) return null
  return [...left, ...Array<number>(missing).fill(0), ...right]
}

function isPrivateIpv6(groups: number[]): boolean {
  const at = (index: number) => groups[index] ?? 0
  const zeros = (from: number, to: number) =>
    groups.slice(from, to).every((group) => group === 0)
  // The IPv4 written in two groups, from `index` on.
  const ipv4At = (index: number) => at(index) * 65536 + at(index + 1)
  const first = at(0)
  // ::/96: "::" (unspecified), "::1" (loopback) and the old IPv4-compatible.
  if (zeros(0, 6)) return true
  // ::ffff:a.b.c.d: an IPv4 written as IPv6.
  if (zeros(0, 5) && at(5) === 0xffff) return isPrivateIpv4(ipv4At(6))
  // Ranges that carry an IPv4 inside: it is judged by that IPv4, or blocked
  // whole where it cannot be read.
  if (first === 0x64 && at(1) === 0xff9b) {
    // 64:ff9b::/96, NAT64: the IPv4 is the last two groups.
    if (zeros(2, 6)) return isPrivateIpv4(ipv4At(6))
    // 64:ff9b:1::/48, NAT64 for local use: only inside a network, and the
    // place of the IPv4 depends on the network.
    if (at(2) === 1) return true
  }
  // 2002::/16, 6to4: the IPv4 is the two groups after the prefix.
  if (first === 0x2002) return isPrivateIpv4(ipv4At(1))
  // 2001::/32, Teredo: the IPv4 goes inverted, so it is blocked whole.
  if (first === 0x2001 && at(1) === 0) return true
  return (
    (first & 0xfe00) === 0xfc00 || // fc00::/7, unique local
    (first & 0xffc0) === 0xfe80 || // fe80::/10, link-local
    (first & 0xff00) === 0xff00 // ff00::/8, multicast
  )
}

/**
 * Whether an IP (as the DNS gives it) is not a public site: private,
 * loopback, link-local, multicast or reserved, in IPv4 or IPv6. Anything that
 * is not an IP counts as private, so it is blocked.
 */
export function isPrivateAddress(ip: string): boolean {
  const ipv4 = parseIpv4(ip)
  if (ipv4 !== null) return isPrivateIpv4(ipv4)
  const ipv6 = parseIpv6(ip)
  if (ipv6 === null) return true
  return isPrivateIpv6(ipv6)
}

/** What the DNS gave for one type of record (A or AAAA) of a site's name. */
export type DnsAnswer =
  | { kind: 'records'; ips: readonly string[] }
  | { kind: 'none' } // the name has no record of that type, or does not exist
  | { kind: 'unsupported' } // names cannot be resolved where the code runs
  | { kind: 'failed' } // the DNS did not answer

/** What to do with a site after resolving its name. */
export type AddressCheck =
  | 'allowed' // only public IPs: the site is called
  | 'blocked' // some IP is private: the site is not called
  | 'skipped' // the name could not be checked: the site is not called
  | 'not_found' // the name does not resolve, or the DNS failed

/**
 * The answer of a failed lookup, from the name of its error (as Deno names
 * them): no records, not supported where the code runs (missing or without
 * permission), or any other failure.
 */
export function dnsErrorKind(
  errorName: string,
): 'none' | 'unsupported' | 'failed' {
  if (errorName === 'NotFound') return 'none'
  if (
    errorName === 'PermissionDenied' ||
    errorName === 'NotCapable' ||
    errorName === 'NotSupported'
  ) {
    return 'unsupported'
  }
  return 'failed'
}

/**
 * Whether a site may be called, from the answers of its name: only
 * 'allowed' lets the call through. A private IP blocks it, whatever the rest
 * says; a failed lookup means not every address was seen; a lookup that is
 * not supported means nothing was checked (it fails closed and is logged);
 * no IP at all is a name that does not resolve.
 */
export function checkResolved(answers: readonly DnsAnswer[]): AddressCheck {
  const ips = answers.flatMap((answer) =>
    answer.kind === 'records' ? answer.ips : [],
  )
  if (ips.some(isPrivateAddress)) return 'blocked'
  if (answers.some((answer) => answer.kind === 'failed')) return 'not_found'
  if (answers.some((answer) => answer.kind === 'unsupported')) return 'skipped'
  return ips.length > 0 ? 'allowed' : 'not_found'
}
