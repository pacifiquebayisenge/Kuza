import { describe, expect, it } from 'vitest'
import type { MonthBudget } from '../app/types/budget'
import { createDemoState } from '../app/utils/demo'
import { categoryBudgets, fixedPayments, formatDay, groupByDay, isoDay, spentTotal } from '../app/utils/transactions'
import { THIS_MONTH, TODAY } from './helpers'

function month(): MonthBudget {
  return {
    month: '2026-12',
    incomes: [],
    expenses: [
      { id: 'huur', name: 'Huur', amount: 800, frequency: 'maandelijks', category: 'wonen', essential: true, dueDay: 1 },
      { id: 'eten', name: 'Boodschappen', amount: 300, frequency: 'maandelijks', category: 'boodschappen', essential: true },
      { id: 'auto', name: 'Verzekering', amount: 600, frequency: 'jaarlijks', category: 'verzekeringen', essential: true, dueDay: 15 },
    ],
    transactions: [
      { id: 't1', date: '2026-12-01', amount: 800, description: 'Huur', category: 'wonen', expenseId: 'huur' },
      { id: 't2', date: '2026-12-03', amount: 120.5, description: 'Colruyt', category: 'boodschappen' },
      { id: 't3', date: '2026-12-03', amount: 130, description: 'Delhaize', category: 'boodschappen' },
      { id: 't4', date: '2026-12-05', amount: 42, description: 'Cinema', category: 'vrije-tijd' },
    ],
  }
}

describe('categoryBudgets', () => {
  it('vergelijkt gepland met echt uitgegeven per categorie', () => {
    const groceries = categoryBudgets(month()).find(b => b.category === 'boodschappen')!

    expect(groceries).toMatchObject({ budget: 300, spent: 250.5, remaining: 49.5, percent: 84, status: 'bijna' })
  })

  it('telt een jaarlijkse kost volledig in de maand waarin ze staat', () => {
    expect(categoryBudgets(month()).find(b => b.category === 'verzekeringen')).toMatchObject({ budget: 600, spent: 0, status: 'ok' })
  })

  it('markeert uitgaven zonder budget en zet problemen bovenaan', () => {
    const list = categoryBudgets(month())

    expect(list[0]).toMatchObject({ category: 'vrije-tijd', status: 'geen-budget', budget: 0 })
  })

  it('ziet wanneer je over budget gaat', () => {
    const data = month()

    data.transactions!.push({ id: 't5', date: '2026-12-09', amount: 60, description: 'Aldi', category: 'boodschappen' })
    const groceries = categoryBudgets(data).find(b => b.category === 'boodschappen')!

    expect(groceries.status).toBe('over')
    expect(groceries.remaining).toBe(-10.5)
  })

  it('ziet een precies betaalde vaste kost niet als waarschuwing', () => {
    expect(categoryBudgets(month()).find(b => b.category === 'wonen')).toMatchObject({ status: 'ok', remaining: 0, percent: 100 })
  })

  it('geeft niets terug zonder maand', () => {
    expect(categoryBudgets(undefined)).toEqual([])
  })
})

describe('fixedPayments', () => {
  it('toont kosten met een betaaldag en of ze betaald zijn', () => {
    expect(fixedPayments(month()).map(p => [p.expense.name, p.paid])).toEqual([['Huur', true], ['Verzekering', false]])
  })

  it('slaat wekelijkse kosten over (geen vaste betaaldag)', () => {
    const data = month()

    data.expenses.push({ id: 'poets', name: 'Poetshulp', amount: 40, frequency: 'wekelijks', category: 'wonen', essential: false, dueDay: 2 })
    expect(fixedPayments(data).some(p => p.expense.id === 'poets')).toBe(false)
  })
})

describe('groepering en opmaak', () => {
  it('telt op en groepeert per dag, nieuwste eerst', () => {
    const data = month()

    expect(spentTotal(data.transactions!)).toBe(1092.5)
    const groups = groupByDay(data.transactions!)

    expect(groups.map(g => g.date)).toEqual(['2026-12-05', '2026-12-03', '2026-12-01'])
    expect(groups[1]!.total).toBe(250.5)
  })

  it('schrijft een dag voluit', () => {
    expect(formatDay('2026-12-04')).toBe('vrijdag 4 december')
    expect(isoDay(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})

describe('demo-logboek', () => {
  it('logt deze maand alleen wat al voorbij is', () => {
    const tx = createDemoState(TODAY).months[THIS_MONTH]!.transactions!

    expect(tx.every(t => t.date <= '2026-12-10')).toBe(true)
    expect(tx.map(t => t.description)).toContain('Woonkrediet')
    expect(tx.map(t => t.description)).not.toContain('Internet & telefoon')
  })

  it('noteert boodschappen als uitgaven, zonder kost', () => {
    const october = createDemoState(TODAY).months['2026-10']!

    expect(october.expenses.some(e => e.category === 'boodschappen')).toBe(false)
    expect(categoryBudgets(october).find(b => b.category === 'boodschappen')).toMatchObject({ status: 'geen-budget', spent: 320.44 })
  })
})
