import { describe, expect, it } from 'vitest'
import { spendNote } from '~/utils/spendNote'
import { categoryBudgets } from '~/utils/transactions'
import type { Expense, Transaction } from '~/types/budget'

const expenses = [
  { id: 'e1', name: 'Boodschappen', amount: 300, frequency: 'maandelijks', category: 'boodschappen', essential: true },
] as Expense[]

function tx(category: Transaction['category'], amount: number): Transaction {
  return { id: `t${amount}`, date: '2026-12-02', amount, description: 'x', category }
}

describe('spendNote', () => {
  it('toont wat er nog over is in het budget', () => {
    const budgets = categoryBudgets({ expenses, transactions: [tx('boodschappen', 216)] })
    const note = spendNote(budgets, 500, 'boodschappen', 216)

    expect(note.source).toBe('budget')
    expect(note.detail).toContain('84,00')
    expect(note.percent).toBe(72)
  })

  it('meldt het deel boven budget als vrij te besteden', () => {
    const budgets = categoryBudgets({ expenses, transactions: [tx('boodschappen', 320)] })
    const note = spendNote(budgets, 480, 'boodschappen', 320)

    expect(note.source).toBe('budget-over')
    expect(note.title).toContain('20,00')
    expect(note.detail).toContain('480,00')
  })

  it('zonder budget gaat het van vrij te besteden af', () => {
    const budgets = categoryBudgets({ expenses, transactions: [tx('vrije-tijd', 32.8)] })
    const note = spendNote(budgets, 846.18, 'vrije-tijd', 32.8)

    expect(note.source).toBe('free')
    expect(note.title).toContain('32,80')
    expect(note.detail).toContain('846,18')
  })

  it('waarschuwt als het vrij te besteden geld op is', () => {
    const note = spendNote([], -12, 'vrije-tijd', 50)

    expect(note.source).toBe('free-over')
    expect(note.detail).toContain('12,00')
  })
})
