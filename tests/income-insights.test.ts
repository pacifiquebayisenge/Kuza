import { describe, expect, it } from 'vitest'
import type { BudgetState, Income } from '../app/types/budget'
import { incomeByMonth, incomeChanges, lastYear, nextPayday, perHundred, weatherFor, yearToDate } from '../app/utils/incomeInsights'

function income(name: string, amount: number, extra: Partial<Income> = {}): Income {
  return { id: `${name}-${amount}`, name, amount, frequency: 'maandelijks', ...extra }
}

function state(months: Record<string, Income[]>): Pick<BudgetState, 'months' | 'extras'> {
  return { extras: [], months: Object.fromEntries(Object.entries(months).map(([month, incomes]) => [month, { month, incomes, expenses: [] }])) }
}

describe('inkomsten per maand', () => {
  it('geeft per maand de bronnen, oudste eerst, en lege maanden zonder gegevens', () => {
    const s = state({ '2026-11': [income('Loon', 2500)], '2026-12': [income('Loon', 2500), income('Bonus', 300)] })
    const list = incomeByMonth(s, '2026-12', 3)

    expect(list.map(m => m.month)).toEqual(['2026-10', '2026-11', '2026-12'])
    expect(list[0]!.hasData).toBe(false)
    expect(list[2]!.total).toBe(2800)
  })
})

describe('tegenover vorige maand', () => {
  it('ziet gelijke, veranderde, nieuwe en verdwenen bronnen', () => {
    const s = state({
      '2026-11': [income('Loon', 2500), income('Bijles', 100), income('Huur garage', 80)],
      '2026-12': [income('Loon', 2500), income('Bijles', 125), income('Kindergeld', 170)],
    })

    const { rows, now, before } = incomeChanges(s, '2026-12')
    const by = (name: string) => rows.find(r => r.name === name)!

    expect(by('Loon').status).toBe('gelijk')
    expect(by('Bijles')).toMatchObject({ status: 'anders', diff: 25 })
    expect(by('Kindergeld').status).toBe('nieuw')
    expect(by('Huur garage')).toMatchObject({ status: 'weg', diff: -80 })
    expect(now - before).toBe(115)
  })
})

describe('van elke 100 euro', () => {
  it('telt altijd op tot 100', () => {
    expect(perHundred(2688.23, 1410.53, 380)).toEqual({ costs: 53, savings: 14, free: 33 })
    const r = perHundred(3000, 1000, 1000)!

    expect(r.costs + r.savings + r.free).toBe(100)
  })

  it('geeft niets bij geen inkomen of een tekort', () => {
    expect(perHundred(0, 10, 0)).toBeNull()
    expect(perHundred(1000, 900, 200)).toBeNull()
  })
})

describe('loondag', () => {
  const loon = income('Loon', 2500, { payDay: 27 })

  it('telt af tot de eerstvolgende betaaldag', () => {
    expect(nextPayday([loon], new Date(2026, 11, 4))).toMatchObject({ date: '2026-12-27', daysLeft: 23, periodDays: 30 })
  })

  it('op de betaaldag zelf telt het af naar de volgende maand', () => {
    expect(nextPayday([loon], new Date(2026, 11, 27))!.date).toBe('2027-01-27')
  })

  it('een 31e in februari wordt de laatste dag', () => {
    expect(nextPayday([income('Loon', 1, { payDay: 31 })], new Date(2027, 1, 2))!.date).toBe('2027-02-28')
  })

  it('zonder betaaldag geen aftelling', () => {
    expect(nextPayday([income('Loon', 2500)])).toBeNull()
  })
})

describe('het weer van je maand', () => {
  it.each([
    [2000, 600, 'zonnig'],
    [2000, 300, 'half'],
    [2000, 100, 'bewolkt'],
    [2000, -50, 'regen'],
  ] as const)('inkomen %d, vrij %d → %s', (inc, free, weather) => {
    expect(weatherFor(inc, free)).toBe(weather)
  })
})

describe('vorig jaar', () => {
  it('vergelijkt alleen als er een jaar eerder al inkomen was', () => {
    expect(lastYear(state({ '2026-12': [income('Loon', 2500)] }), '2026-12')).toBeNull()

    const r = lastYear(state({ '2025-12': [income('Loon', 2400)], '2026-12': [income('Loon', 2500), income('Bijles', 125)] }), '2026-12')!

    expect(r.diff).toBe(225)
    expect(r.newNames).toEqual(['Bijles'])
  })
})

describe('dit jaar tot nu', () => {
  it('telt wat je verdiende en verwacht de rest met je vaste inkomen', () => {
    const s = state({
      '2026-10': [income('Loon', 2500)],
      '2026-11': [income('Loon', 2500)],
      '2026-12': [income('Loon', 2500), income('Premie', 1000, { frequency: 'eenmalig' })],
    })

    expect(yearToDate(s, '2026-11')).toMatchObject({ year: 2026, earned: 5000, expectedRest: 3500, monthsWithData: 2 })
    expect(yearToDate(s, '2026-12').expectedRest).toBe(0)
  })

  it('verwacht niets meer van een bron die stopt', () => {
    const s = state({ '2026-10': [income('Loon', 2000, { until: '2026-11' })] })

    expect(yearToDate(s, '2026-10').expectedRest).toBe(2000)
  })
})
