import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MonthBudget } from '../app/types/budget'
import { useBudgetStore } from '../app/stores/budget'
import { isAutoPay, syncAutoPayments } from '../app/utils/autopay'
import { TODAY } from './helpers'

function month(): MonthBudget {
  return {
    month: '2026-12',
    incomes: [],
    expenses: [
      { id: 'huur', name: 'Huur', amount: 800, frequency: 'maandelijks', category: 'wonen', essential: true },
      { id: 'netflix', name: 'Netflix', amount: 15.99, frequency: 'maandelijks', category: 'abonnementen', essential: false },
      { id: 'eten', name: 'Boodschappen', amount: 300, frequency: 'maandelijks', category: 'boodschappen', essential: true },
      { id: 'poets', name: 'Poetshulp', amount: 40, frequency: 'wekelijks', category: 'wonen', essential: false, dueDay: 2 },
      { id: 'nieuw', name: 'Gym', amount: 15, frequency: 'maandelijks', category: 'gezondheid', essential: false, pending: true },
      { id: 'kinder', name: 'Kinderopvang', amount: 120, frequency: 'maandelijks', category: 'overig', essential: true },
      { id: 'tank', name: 'Tanken', amount: 60, frequency: 'maandelijks', category: 'vervoer', essential: true },
    ],
    transactions: [],
  }
}

describe('isAutoPay', () => {
  it('telt alles als betaald, behalve budgetten die je zelf opmaakt', () => {
    expect(isAutoPay({ category: 'wonen' })).toBe(true)
    expect(isAutoPay({ category: 'overig' })).toBe(true)
    expect(isAutoPay({ category: 'eigen-huisdieren' })).toBe(true)
    expect(isAutoPay({ category: 'boodschappen' })).toBe(false)
    expect(isAutoPay({ category: 'vrije-tijd' })).toBe(false)
    expect(isAutoPay({ category: 'vervoer' })).toBe(false)
  })

  it('ziet een krediet altijd als betaald', () => {
    expect(isAutoPay({ category: 'vervoer', credit: { principal: 1, annualRate: 1, termMonths: 1, start: '2026-01' } })).toBe(true)
  })
})

describe('syncAutoPayments', () => {
  it('noteert bevestigde kosten op de 1e, en geen budgetten of wekelijkse kosten', () => {
    const next = syncAutoPayments(month(), '2026-12-10')!

    expect(next.map(t => [t.description, t.date, t.amount, t.auto])).toEqual([
      ['Huur', '2026-12-01', 800, true],
      ['Netflix', '2026-12-01', 15.99, true],
      ['Kinderopvang', '2026-12-01', 120, true],
    ])
  })

  it('noteert een ingeplande extra pas op zijn eigen dag', () => {
    const tandarts = { id: 'extra-t-2026-12', name: 'Tandarts', amount: 90, frequency: 'maandelijks' as const, category: 'gezondheid', essential: true, dueDay: 20, extraId: 't' }

    expect(syncAutoPayments(month(), '2026-12-19', [tandarts])!.some(t => t.description === 'Tandarts')).toBe(false)
    expect(syncAutoPayments(month(), '2026-12-20', [tandarts])!.find(t => t.description === 'Tandarts')).toMatchObject({ date: '2026-12-20', amount: 90 })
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
    data.transactions = [{ ...data.transactions[0]!, amount: 790, auto: undefined }, ...data.transactions.slice(1)]
    expect(syncAutoPayments(data, '2026-12-10')).toBeNull()
  })

  it('slaat uitgevinkte kosten en afgesloten maanden over', () => {
    expect(syncAutoPayments({ ...month(), notPaid: ['huur'] }, '2026-12-10')!.some(t => t.description === 'Huur')).toBe(false)
    expect(syncAutoPayments({ ...month(), closedAt: '2026-12-31' }, '2026-12-31')).toBeNull()
  })

  it('haalt de automatische betaling weg als de kost verdwijnt of een budget wordt', () => {
    const data = month()

    data.transactions = syncAutoPayments(data, '2026-12-10')!
    data.expenses = data.expenses.filter(e => e.id !== 'huur')
    data.expenses.find(e => e.id === 'netflix')!.category = 'vrije-tijd'
    expect(syncAutoPayments(data, '2026-12-10')!.map(t => t.description)).toEqual(['Kinderopvang'])
  })
})

describe('in de store', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(TODAY)
    setActivePinia(createPinia())
  })

  afterEach(() => vi.useRealTimers())

  it('zet een nieuwe vaste kost meteen bij Uitgegeven', () => {
    const store = useBudgetStore()

    store.addExpense({ name: 'Parking', amount: 45, frequency: 'maandelijks', category: 'wonen', essential: true })
    expect(store.transactions.find(t => t.description === 'Parking')).toMatchObject({ amount: 45, auto: true, date: '2026-12-01' })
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
