import { describe, expect, it } from 'vitest'
import {
  CHART_PERIODS,
  CHART_PERIOD_SETTINGS,
  chartPeriodFromSetting,
  chartPeriodSetting,
} from './chartPeriod.ts'

describe('the period of the chart in the settings (UX-162)', () => {
  it('goes to the column and back without changing', () => {
    for (const period of CHART_PERIODS) {
      expect(chartPeriodFromSetting(chartPeriodSetting(period))).toBe(period)
    }
  })

  it('has one value of the column for each period, in the same order', () => {
    expect(CHART_PERIODS.map(chartPeriodSetting)).toEqual([
      ...CHART_PERIOD_SETTINGS,
    ])
  })
})
