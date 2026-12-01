import { describe, expect, it } from 'vitest'
import type { MonthBudget } from '../app/types/budget'
import {
  confirmationProgress, emptyMonth, monthDiff, monthKey, monthStart, previousFilledMonth, shiftMonth, startMonth,
} from '../app/utils/months'

describe('maandsleutels', () => {
  it('maakt JJJJ-MM met voorloopnul', () => {
    expect(monthKey(new Date(2026, 2, 15))).toBe('2026-03')
  })

  it('schuift over de jaargrens', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2026-01', -1)).toBe('2025-12')
    expect(shiftMonth('2026-06', -18)).toBe('2024-12')
  })

  it('telt maanden tussen twee sleutels', () => {
    expect(monthDiff('2026-11', '2027-02')).toBe(3)
  })

  it('geeft de eerste dag van de maand', () => {
    expect(monthStart('2027-02').getDate()).toBe(1)
    expect(monthStart('2027-02').getMonth()).toBe(1)
  })
})

const november: MonthBudget = {
  month: '2026-11',
  incomes: [{ id: 'i1', name: 'Loon', amount: 2500, frequency: 'maandelijks' }],
  expenses: [{ id: 'e1', name: 'Huur', amount: 900, frequency: 'maandelijks', category: 'wonen', essential: true }],
  closedAt: '2026-11-30T18:00:00.000Z',
}

describe('previousFilledMonth', () => {
  it('vindt de laatste maand met gegevens vóór de gevraagde maand', () => {
    const months = { '2026-09': november, '2026-11': november, '2026-10': emptyMonth('2026-10') }
    expect(previousFilledMonth(months, '2026-12')).toBe(november)
    expect(previousFilledMonth(months, '2026-09')).toBeNull()
  })

  it('slaat lege maanden over', () => {
    const months = { '2026-10': november, '2026-11': emptyMonth('2026-11') }
    expect(previousFilledMonth(months, '2026-12')?.month).toBe('2026-11')
  })
})

describe('startMonth', () => {
  it('begint leeg zonder sjabloon', () => {
    expect(startMonth('2026-12', null)).toEqual({ month: '2026-12', incomes: [], expenses: [] })
  })

  it('neemt bronnen over als voorstel dat je opnieuw moet bevestigen', () => {
    const month = startMonth('2026-12', november)
    expect(month.closedAt).toBeUndefined()
    expect(month.incomes[0]).toMatchObject({ name: 'Loon', amount: 2500, pending: true })
    expect(month.expenses[0]).toMatchObject({ name: 'Huur', pending: true })
    expect(month.incomes[0]!.id).not.toBe('i1')
  })

  it('laat de vorige maand ongemoeid', () => {
    startMonth('2026-12', november)
    expect(november.incomes[0]!.pending).toBeUndefined()
  })
})

describe('confirmationProgress', () => {
  it('telt bevestigde en open bronnen', () => {
    const month = startMonth('2026-12', november)
    month.incomes[0]!.pending = false
    expect(confirmationProgress(month)).toEqual({ total: 2, confirmed: 1, pending: 1, percent: 50 })
  })

  it('werkt ook zonder maand', () => {
    expect(confirmationProgress(undefined).total).toBe(0)
  })
})
