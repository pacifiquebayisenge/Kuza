import { describe, expect, it } from 'vitest'
import { createDemoState } from '../app/utils/demo'
import { gardenPlots, seasonOf } from '../app/utils/garden'
import { yearReport } from '../app/utils/yearStory'
import { THIS_MONTH, TODAY } from './helpers'

describe('jaarverhaal', () => {
  it('telt het jaar op uit de maanden', () => {
    const state = createDemoState(TODAY)
    const report = yearReport(state, 2026, TODAY)

    expect(report.months.length).toBeGreaterThan(1)
    expect(report.income).toBeGreaterThan(0)
    expect(report.saved).toBeGreaterThan(0)
    expect(report.savingsRate).toBe(Math.round((report.saved / report.income) * 100))
    expect(report.topCategory?.amount).toBeGreaterThan(0)
    expect(report.longestQuiet).toBeLessThanOrEqual(report.quietDays)
  })

  it('geeft een leeg jaar zonder fouten', () => {
    const report = yearReport(createDemoState(TODAY), 2019, TODAY)

    expect(report).toMatchObject({ months: [], income: 0, saved: 0, bestMonth: null, topCategory: null, quietDays: 0 })
  })
})

describe('tuin', () => {
  it('plant een bloem per geslaagde maand en een kiemplantje voor de lopende maand', () => {
    const state = createDemoState(TODAY)
    const first = Object.keys(state.months).sort()[0]!
    const plots = gardenPlots(state, first, THIS_MONTH, THIS_MONTH)

    expect(plots.at(-1)?.state).toBe('open')
    expect(plots.some(p => p.state === 'ok')).toBe(true)

    // Elke maand ziet er altijd hetzelfde uit.
    expect(gardenPlots(state, first, THIS_MONTH, THIS_MONTH)).toEqual(plots)
  })

  it('kent de seizoenen', () => {
    expect(['2026-01', '2026-04', '2026-07', '2026-10', '2026-12'].map(seasonOf)).toEqual(['winter', 'lente', 'zomer', 'herfst', 'winter'])
  })
})
