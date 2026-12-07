import { describe, expect, it } from 'vitest'
import {
  INSULIN_BRANDS,
  insulinDisplayName,
  normalizeInsulinName,
} from './insulins.ts'

const none = { rapid_insulin_name: null, basal_insulin_name: null }

describe('the lists of brands (UX-140)', () => {
  it('are in alphabetical order, with names that fit the column', () => {
    for (const brands of Object.values(INSULIN_BRANDS)) {
      const names = brands.map((brand) => brand.name)
      expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'es')))
      for (const name of names) expect(name.length).toBeLessThanOrEqual(24)
    }
  })
})

describe('normalizeInsulinName ("Otra")', () => {
  it('trims the spaces around the name', () => {
    expect(normalizeInsulinName('rapid', '  Mi pluma  ')).toBe('Mi pluma')
  })

  it('saves nothing ("Sin nombre") when it is empty or only spaces', () => {
    expect(normalizeInsulinName('rapid', '')).toBeNull()
    expect(normalizeInsulinName('basal', '   ')).toBeNull()
  })

  it('uses the form of the list when it is one of its brands, in any case', () => {
    expect(normalizeInsulinName('rapid', ' fiasp ')).toBe('Fiasp')
    expect(normalizeInsulinName('rapid', 'NOVORAPID')).toBe('NovoRapid')
    expect(normalizeInsulinName('basal', 'nph')).toBe('NPH')
  })

  it('does not take the form of the other list', () => {
    expect(normalizeInsulinName('rapid', 'lantus')).toBe('lantus')
    expect(normalizeInsulinName('basal', 'humalog')).toBe('humalog')
  })
})

describe('insulinDisplayName (#174)', () => {
  it('shows the brand saved in place of the type', () => {
    const names = { rapid_insulin_name: 'Fiasp', basal_insulin_name: 'Tresiba' }
    expect(insulinDisplayName('rapid', names)).toBe('Fiasp')
    expect(insulinDisplayName('basal', names)).toBe('Tresiba')
  })

  it('without a brand, or while the settings load, shows the type', () => {
    expect(insulinDisplayName('rapid', none)).toBe('Insulina rápida')
    expect(insulinDisplayName('basal', none)).toBe('Insulina lenta')
    expect(insulinDisplayName('rapid', undefined)).toBe('Insulina rápida')
    expect(
      insulinDisplayName('basal', { ...none, rapid_insulin_name: 'Fiasp' }),
    ).toBe('Insulina lenta')
  })
})
