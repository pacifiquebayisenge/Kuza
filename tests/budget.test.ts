import { describe, expect, it } from 'vitest'
import { monthlyTotal, roundCents, ruleSplit, summarize, toMonthly, totalsByCategory, weeklyCount } from '../app/utils/budget'
import { demoView } from './helpers'

describe('toMonthly', () => {
  it('verdeelt niets over het jaar: het volledige bedrag telt in de maand', () => {
    expect(toMonthly(100, 'maandelijks')).toBe(100)
    expect(toMonthly(1200, 'jaarlijks')).toBe(1200)
    expect(toMonthly(85, 'eenmalig')).toBe(85)
  })

  it('telt een wekelijks bedrag zo vaak als het in de maand valt', () => {
    // december 2026 vanaf dag 5: 5, 12, 19, 26 → 4 keer; vanaf dag 1: 1, 8, 15, 22, 29 → 5 keer
    expect(toMonthly(25, 'wekelijks', '2026-12', 5)).toBe(100)
    expect(toMonthly(25, 'wekelijks', '2026-12', 1)).toBe(125)
    expect(toMonthly(25, 'wekelijks', '2027-02')).toBe(100)
  })

  it('rekent wekelijks zonder maand als gemiddeld 52/12 keer', () => {
    expect(toMonthly(30, 'wekelijks')).toBe(130)
  })
})

describe('weeklyCount', () => {
  it('telt de weken vanaf de eerste dag', () => {
    expect(weeklyCount('2026-12', 1)).toBe(5)
    expect(weeklyCount('2026-12', 4)).toBe(4)
    expect(weeklyCount('2027-02', 1)).toBe(4)
    expect(weeklyCount('2028-02', 1)).toBe(5)
    expect(weeklyCount('2026-11', 31)).toBe(1)
  })
})

describe('roundCents', () => {
  it('voorkomt zwevendekommafouten', () => {
    expect(roundCents(0.1 + 0.2)).toBe(0.3)
  })
})

describe('demo-budget', () => {
  const demo = demoView()

  it('heeft het juiste maandinkomen', () => {
    expect(monthlyTotal(demo.incomes)).toBe(2563.23)
  })

  it('telt alle kosten correct op', () => {
    // 1200,53 + 60 + 15 + 90 + 15 + 15 + 15 (boodschappen zijn uitgaven, geen kost)
    expect(monthlyTotal(demo.expenses)).toBe(1410.53)
  })

  it('maakt een sluitende maandsamenvatting', () => {
    const summary = summarize(demo.incomes, demo.expenses, demo.goals)

    expect(summary.income).toBe(2563.23)
    expect(summary.expenses).toBe(1410.53)
    expect(summary.savings).toBe(380)
    expect(summary.free).toBe(772.7)
    expect(summary.savingsRate).toBeCloseTo(14.83, 2)
  })
})

describe('summarize', () => {
  it('geeft een spaarquote van 0 zonder inkomen', () => {
    expect(summarize([], [], []).savingsRate).toBe(0)
  })

  it('geeft een negatief vrij bedrag bij een tekort', () => {
    const summary = summarize(
      [{ id: 'i', name: 'Loon', amount: 1000, frequency: 'maandelijks' }],
      [{ id: 'e', name: 'Huur', amount: 1200, frequency: 'maandelijks', category: 'wonen', essential: true }],
      [],
    )

    expect(summary.free).toBe(-200)
  })
})

describe('totalsByCategory', () => {
  it('groepeert per categorie, grootste eerst', () => {
    const totals = totalsByCategory(demoView().expenses)

    expect(totals[0]?.category).toBe('wonen')
    expect(totals.find(t => t.category === 'nutsvoorzieningen')?.amount).toBe(165)
    expect(totals.find(t => t.category === 'abonnementen')?.amount).toBe(30)
  })

  it('heeft aandelen die samen 100 % maken', () => {
    const totals = totalsByCategory(demoView().expenses)
    const sum = totals.reduce((s, t) => s + t.share, 0)

    expect(sum).toBeCloseTo(100, 0)
  })
})

describe('ruleSplit', () => {
  it('splitst in behoeften, wensen en sparen', () => {
    const demo = demoView()
    const split = ruleSplit(demo.incomes, demo.expenses, demo.goals)

    expect(split.needs).toBe(1365.53)
    expect(split.wants).toBe(45)
    expect(split.savings).toBe(380)
    expect(split.needsPct).toBeGreaterThan(50)
  })
})
