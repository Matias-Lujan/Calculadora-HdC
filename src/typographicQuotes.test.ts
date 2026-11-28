import { parseSync, Visitor } from 'vite'
import { describe, expect, it } from 'vitest'

// The texts of the app quote with typographic quotes, “así” (UX-73): no
// straight quotes ("así") nor angular ones («así»). It reads every source
// file of src (not the tests nor the generated types of the base) and checks
// its strings, template literals and JSX text. Comments are not checked:
// they are code, in English. A string without any space is not a text the
// user reads (a CSS selector like '[aria-invalid="true"]'), so it is left
// out; the pieces of a template literal are always checked.

const sources = import.meta.glob<string>(
  ['./**/*.{ts,tsx}', '!./**/*.test.{ts,tsx}', '!./lib/database.types.ts'],
  { query: '?raw', import: 'default', eager: true },
)

const WRONG_QUOTES = /["«»]/

/** The texts of a source file with a straight or angular quote. */
function textsWithWrongQuotes(path: string, source: string): string[] {
  const { program, errors } = parseSync(path, source)
  expect(errors, path).toEqual([])
  const found: string[] = []
  const check = (text: string) => {
    if (/\s/.test(text) && WRONG_QUOTES.test(text)) found.push(text)
  }
  new Visitor({
    Literal(node) {
      if (typeof node.value === 'string') check(node.value)
    },
    TemplateElement(node) {
      // A piece of a template is checked even without spaces: in
      // `"${name}"`, the quotes are pieces of their own.
      const text = node.value.cooked ?? node.value.raw
      if (WRONG_QUOTES.test(text)) found.push(text)
    },
    JSXText(node) {
      check(node.value)
    },
  }).visit(program)
  return found
}

describe('typographic quotes in the texts of the app', () => {
  it('reads the source files', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(50)
  })

  it('no text has straight or angular quotes', () => {
    const found = Object.entries(sources).flatMap(([path, source]) =>
      textsWithWrongQuotes(path, source).map((text) => `${path}: ${text}`),
    )
    expect(found).toEqual([])
  })

  it('the check itself finds them', () => {
    const source = [
      `const a = 'Revisalo en "Mis alimentos".'`,
      'const b = `Guardaste "${name}".`',
      'const f = items.map((item) => `"${item}"`)',
      `const c = <p>Tocá «Editar» arriba</p>`,
      `const d = 'Revisalo en “Mis alimentos”.'`,
      `const e = '[aria-invalid="true"]'`,
      `// A comment with "quotes"`,
    ].join('\n')
    expect(textsWithWrongQuotes('probe.tsx', source)).toHaveLength(6)
  })
})
