import { describe, expect, it } from 'vitest'
import type { BudgetState, MonthBudget } from '../app/types/budget'
import { createDemoState } from '../app/utils/demo'
import { gameProgress, uncelebrated } from '../app/utils/game'
import { monthReport } from '../app/utils/report'
import { newRecordIds, personalRecords } from '../app/utils/records'
import { DAY, plain, TODAY } from './helpers'

function stateWith(spent: Record<string, number>): BudgetState {
  const months: Record<string, MonthBudget> = {}

  for (const [key, amount] of Object.entries(spent)) {
    months[key] = {
      month: key,
      incomes: [{ id: 'i', name: 'Loon', amount: 2000, frequency: 'maandelijks' }],
      expenses: [],
      transactions: [{ id: `t-${key}`, date: `${key}-10`, amount, description: 'Colruyt', category: 'boodschappen' }],
    }
  }

  return { version: 2, profile: { firstName: 'A', lastName: 'B', bufferMonths: 3 }, months, goals: [], deposits: [], loans: [], extras: [], game: { celebrated: [] } }
}

describe('personalRecords', () => {
  it('wacht tot er 3 afgeronde maanden zijn', () => {
    expect(personalRecords(stateWith({ '2026-09': 300, '2026-10': 280 }), '2026-12')).toEqual([])
  })

  it('vindt de zuinigste maand en markeert een record van vorige maand als nieuw', () => {
    const records = personalRecords(stateWith({ '2026-08': 320, '2026-09': 300, '2026-10': 310, '2026-11': 250 }), '2026-12')
    const cheapest = records.find(r => r.id === 'zuinigste-maand')!

    expect(cheapest).toMatchObject({ month: '2026-11', isNew: true })
    expect(plain(cheapest.value)).toBe('€ 250,00')
    expect(records.find(r => r.id === 'boodschappen')).toMatchObject({ month: '2026-11', isNew: true })
  })

  it('telt de lopende maand niet mee en een gelijk record niet als nieuw', () => {
    const records = personalRecords(stateWith({ '2026-08': 250, '2026-09': 300, '2026-10': 250, '2026-12': 10 }), '2026-12')

    expect(records.find(r => r.id === 'zuinigste-maand')).toMatchObject({ month: '2026-08', isNew: false })
  })

  it('toont de langste reeks als die er is', () => {
    const records = personalRecords(stateWith({ '2026-08': 1, '2026-09': 2, '2026-10': 3 }), '2026-12', 4)

    expect(records.at(-1)).toMatchObject({ id: 'reeks', value: '4 maanden', month: null })
  })

  it('viert enkel nieuwe records, één keer', () => {
    const records = personalRecords(stateWith({ '2026-08': 320, '2026-09': 300, '2026-10': 310, '2026-11': 250 }), '2026-12')

    expect(newRecordIds(records)).toContain('record:zuinigste-maand:2026-11')
  })

  it('heeft records in de demo, zonder dat die bij de start gevierd worden', () => {
    const state = createDemoState(TODAY)
    const records = personalRecords(state, '2026-12', 2)

    expect(records.length).toBeGreaterThan(4)
    const open = uncelebrated(gameProgress(state, '2026-12', DAY), state.game.celebrated, state.goals, newRecordIds(records))

    expect(open.filter(id => id.startsWith('record:'))).toEqual([])
  })

  it('zet een gebroken record in het maandrapport', () => {
    const report = monthReport(stateWith({ '2026-08': 320, '2026-09': 300, '2026-10': 310, '2026-11': 250 }), '2026-11')

    expect(report.lines[0]!.text).toContain('🏆')
  })

  it('geeft nog geen records voor een maand die nog loopt', () => {
    const state = stateWith({ '2026-08': 320, '2026-09': 300, '2026-10': 310, '2026-11': 250 })

    expect(monthReport(state, '2026-11', new Date(2026, 10, 20)).lines.some(l => l.text.includes('🏆'))).toBe(false)
    expect(monthReport(state, '2026-11', new Date(2026, 11, 2)).lines[0]!.text).toContain('🏆')
  })
})
