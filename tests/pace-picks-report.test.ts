import { describe, expect, it } from 'vitest'
import type { MonthBudget } from '../app/types/budget'
import { createDemoState } from '../app/utils/demo'
import { monthPace } from '../app/utils/pace'
import { monthReport } from '../app/utils/report'
import { quickPicks } from '../app/utils/transactions'
import { plain, TODAY } from './helpers'

describe('monthPace', () => {
  // Donderdag 10 december 2026: de week begon maandag 7 december (25 dagen tot het einde van de maand),
  // nog 4 dagen tot en met zondag, 7 dagen in de week.
  it('maakt bij het begin van de week een weekbudget', () => {
    const pace = monthPace(750, 0, TODAY)

    expect(pace).toMatchObject({ daysLeft: 22, daysLeftInWeek: 4, daysFromWeekStart: 25, daysInWeek: 7, weekBudget: 210, thisWeek: 210, lastDay: 31 })
    expect(pace.perDay).toBe(52.5)
    expect(pace.forecast).toBe(750)
  })

  it('een uitgave deze week gaat volledig van je weekbudget af', () => {
    const before = monthPace(750, 0, TODAY, 'maandag', 0)
    const after = monthPace(750, 40, TODAY, 'maandag', 0)

    expect(before.thisWeek - after.thisWeek).toBe(40)
    expect(after.spentThisWeek).toBe(40)
  })

  it('wat je vóór deze week uitgaf, verkleint het weekbudget', () => {
    // € 250 uitgegeven vorige week: nog € 500 vrij bij het begin, over 25 dagen → € 140 voor 7 dagen.
    const pace = monthPace(750, 250, TODAY, 'maandag', 250)

    expect(pace).toMatchObject({ leftAtWeekStart: 500, weekBudget: 140, thisWeek: 140, spentThisWeek: 0, forecast: 500 })
  })

  it('kan deze week onder nul gaan; de maand blijft kloppen', () => {
    const pace = monthPace(750, 300, TODAY, 'maandag', 0)

    expect(pace.thisWeek).toBe(-90)
    expect(pace.perDay).toBe(0)
    expect(pace.forecast).toBe(450)
  })

  it('de eerste week van de maand begint op de 1e', () => {
    // Dinsdag 1 december 2026: week loopt van 1 tot en met zondag 6 december (6 dagen), 31 dagen in de maand.
    const pace = monthPace(310, 0, new Date(2026, 11, 1))

    expect(pace).toMatchObject({ daysFromWeekStart: 31, daysInWeek: 6, weekBudget: 60 })
  })

  it('een dag zonder uitgaven geeft meer per dag voor de rest van de maand', () => {
    const today = monthPace(440, 0, TODAY)
    const tomorrow = monthPace(440, 0, new Date(2026, 11, 11))

    expect(tomorrow.perDay).toBeGreaterThan(today.perDay)
  })

  it('stopt de week aan het einde van de maand', () => {
    expect(monthPace(100, 0, new Date(2026, 11, 30)).daysLeftInWeek).toBe(2)
  })

  it('geeft geen negatief weekbudget', () => {
    expect(monthPace(50, 200, TODAY)).toMatchObject({ perDay: 0, thisWeek: 0 })
  })
})

describe('quickPicks', () => {
  const months: MonthBudget[] = [
    {
      month: '2026-11', incomes: [], expenses: [],
      transactions: [
        { id: '1', date: '2026-11-03', amount: 62.4, description: 'Colruyt', category: 'boodschappen' },
        { id: '2', date: '2026-11-10', amount: 45, description: 'Tanken', category: 'vervoer' },
        { id: '3', date: '2026-11-20', amount: 800, description: 'Huur', category: 'wonen', expenseId: 'huur' },
      ],
    },
    {
      month: '2026-12', incomes: [], expenses: [],
      transactions: [
        { id: '4', date: '2026-12-02', amount: 71.1, description: 'colruyt ', category: 'boodschappen' },
        { id: '5', date: '2026-12-04', amount: 12, description: 'Bakker', category: 'boodschappen' },
      ],
    },
  ]

  it('zet de vaakst genoteerde uitgaven eerst, met het laatste bedrag', () => {
    const picks = quickPicks(months)

    expect(picks[0]).toMatchObject({ description: 'Colruyt', count: 2, amount: 71.1, category: 'boodschappen' })
    expect(picks.map(p => p.description)).toEqual(['Colruyt', 'Bakker', 'Tanken'])
  })

  it('laat betaalde vaste kosten weg', () => {
    expect(quickPicks(months).some(p => p.description === 'Huur')).toBe(false)
  })

  it('haalt snelkeuzes uit de demo', () => {
    expect(quickPicks(Object.values(createDemoState(TODAY).months))[0]?.description).toBe('Colruyt')
  })
})

describe('monthReport', () => {
  const state = createDemoState(TODAY)

  it('vat een afgesloten maand samen', () => {
    const report = monthReport(state, '2026-11')

    expect(report).toMatchObject({ hasData: true, closed: true, logged: true, saved: 380, questsDone: 4, questsTotal: 4, questXp: 150 })
    expect(report.income).toBe(2663.23)
    expect(report.rest).toBe(Math.round((report.income - report.spent - report.saved) * 100) / 100)
    expect(report.topCategory?.category).toBe('wonen')
  })

  it('vergelijkt met vorige maand', () => {
    const report = monthReport(state, '2026-11')

    expect(report.previous).not.toBeNull()
    expect(report.previous!.saved).toBe(0)
  })

  it('schrijft wat goed ging en waar je op moet letten, met spaties als duizendtalscheiding', () => {
    const october = monthReport(state, '2026-10')
    const texts = october.lines.map(l => plain(l.text))

    // Vaste kosten zijn geen budget: wat je daar extra uitgaf, komt uit vrij te besteden en is geen waarschuwing.
    expect(texts.some(t => t.startsWith('Abonnementen:'))).toBe(false)
    expect(texts.some(t => t.startsWith('Boodschappen:'))).toBe(false)
    expect(texts.some(t => t.includes('uit vrij te besteden') || t.includes('meer uit dan je vrij te besteden had'))).toBe(true)
    expect(texts.some(t => t.includes('volledige spaarbedrag'))).toBe(true)
    expect(october.lines.find(l => l.text.includes('binnen je inkomen'))?.tone).toBe('goed')
  })

  it('heeft niets voor een maand zonder gegevens', () => {
    expect(monthReport(state, '2025-01')).toMatchObject({ hasData: false, income: 0, lines: [] })
  })
})
