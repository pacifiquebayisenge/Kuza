import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MonthBudget } from '../app/types/budget'
import { useBudgetStore } from '../app/stores/budget'
import { dueDate, syncAutoPayments } from '../app/utils/autopay'
import { TODAY } from './helpers'

function month(): MonthBudget {
  return {
    month: '2026-12',
    incomes: [],
    expenses: [
      { id: 'huur', name: 'Huur', amount: 800, frequency: 'maandelijks', category: 'wonen', essential: true, dueDay: 1 },
      { id: 'netflix', name: 'Netflix', amount: 15.99, frequency: 'maandelijks', category: 'abonnementen', essential: false, dueDay: 20 },
      { id: 'eten', name: 'Boodschappen', amount: 300, frequency: 'maandelijks', category: 'boodschappen', essential: true },
      { id: 'poets', name: 'Poetshulp', amount: 40, frequency: 'wekelijks', category: 'wonen', essential: false, dueDay: 2 },
      { id: 'nieuw', name: 'Gym', amount: 15, frequency: 'maandelijks', category: 'gezondheid', essential: false, dueDay: 3, pending: true },
    ],
    transactions: [],
  }
}

describe('syncAutoPayments', () => {
  it('noteert vervallen vaste kosten met een betaaldag, en niets anders', () => {
    const next = syncAutoPayments(month(), '2026-12-10')!
    expect(next.map(t => [t.description, t.date, t.amount, t.auto])).toEqual([['Huur', '2026-12-01', 800, true]])
  })

  it('wacht tot de betaaldag', () => {
    expect(syncAutoPayments(month(), '2026-12-19')!.some(t => t.description === 'Netflix')).toBe(false)
    expect(syncAutoPayments(month(), '2026-12-20')!.some(t => t.description === 'Netflix')).toBe(true)
  })

  it('geeft null als er niets verandert', () => {
    const data = month()
    data.transactions = syncAutoPayments(data, '2026-12-10')!
    expect(syncAutoPayments(data, '2026-12-10')).toBeNull()
  })

  it('volgt een gewijzigd bedrag, maar niet als je de uitgave zelf aanpaste', () => {
    const data = month()
    data.transactions = syncAutoPayments(data, '2026-12-10')!
    data.expenses[0]!.amount = 825
    expect(syncAutoPayments(data, '2026-12-10')![0]!.amount).toBe(825)
    data.transactions = [{ ...data.transactions[0]!, amount: 790, auto: undefined }]
    expect(syncAutoPayments(data, '2026-12-10')).toBeNull()
  })

  it('slaat uitgevinkte kosten en afgesloten maanden over', () => {
    expect(syncAutoPayments({ ...month(), notPaid: ['huur'] }, '2026-12-10')).toBeNull()
    expect(syncAutoPayments({ ...month(), closedAt: '2026-12-31' }, '2026-12-31')).toBeNull()
  })

  it('haalt de automatische betaling weg als de kost verdwijnt', () => {
    const data = month()
    data.transactions = syncAutoPayments(data, '2026-12-10')!
    data.expenses = data.expenses.filter(e => e.id !== 'huur')
    expect(syncAutoPayments(data, '2026-12-10')).toEqual([])
  })

  it('zet dag 31 op de laatste dag van een kortere maand', () => {
    expect(dueDate({ ...month(), month: '2027-02' }, { ...month().expenses[0]!, dueDay: 31 })).toBe('2027-02-28')
  })
})

describe('in de store', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(TODAY)
    setActivePinia(createPinia())
  })

  afterEach(() => vi.useRealTimers())

  it('zet een nieuwe vaste kost met een vervallen betaaldag meteen bij Uitgegeven', () => {
    const store = useBudgetStore()
    store.addExpense({ name: 'Parking', amount: 45, frequency: 'maandelijks', category: 'vervoer', essential: true, dueDay: 2 })
    store.syncAuto(TODAY)
    expect(store.transactions.find(t => t.description === 'Parking')).toMatchObject({ amount: 45, auto: true, date: '2026-12-02' })
  })

  it('laat een uitgevinkte kost niet terugkomen, tot je hem weer aanvinkt', () => {
    const store = useBudgetStore()
    const paid = store.payments.find(p => p.paid)!
    store.unmarkPaid(paid.expense.id)
    store.syncAuto(TODAY)
    expect(store.payments.find(p => p.expense.id === paid.expense.id)).toMatchObject({ paid: false, skipped: true })
    store.markPaid(paid.expense.id)
    expect(store.payments.find(p => p.expense.id === paid.expense.id)).toMatchObject({ paid: true, skipped: false })
  })
})
