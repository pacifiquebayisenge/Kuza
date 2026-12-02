import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MonthBudget } from '../app/types/budget'
import { useBudgetStore } from '../app/stores/budget'
import { defaultAutoPay, isAutoPay, syncAutoPayments } from '../app/utils/autopay'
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
      { id: 'tank', name: 'Tankkaart', amount: 60, frequency: 'maandelijks', category: 'vervoer', essential: true, autoPay: true },
    ],
    transactions: [],
  }
}

describe('isAutoPay', () => {
  it('kiest per categorie een standaard', () => {
    expect(defaultAutoPay('wonen')).toBe(true)
    expect(defaultAutoPay('abonnementen')).toBe(true)
    expect(defaultAutoPay('boodschappen')).toBe(false)
    expect(defaultAutoPay('vrije-tijd')).toBe(false)
    expect(defaultAutoPay('eigen-huisdieren')).toBe(false)
  })

  it('volgt je eigen keuze en ziet kredieten altijd als automatisch', () => {
    const [huur, , eten] = month().expenses
    expect(isAutoPay({ ...huur!, autoPay: false })).toBe(false)
    expect(isAutoPay({ ...eten!, credit: { principal: 1, annualRate: 1, termMonths: 1, start: '2026-01' } })).toBe(true)
  })
})

describe('syncAutoPayments', () => {
  it('noteert bevestigde automatische kosten op de 1e, en geen budgetten of wekelijkse kosten', () => {
    const next = syncAutoPayments(month())!
    expect(next.map(t => [t.description, t.date, t.amount, t.auto])).toEqual([
      ['Huur', '2026-12-01', 800, true],
      ['Netflix', '2026-12-01', 15.99, true],
      ['Tankkaart', '2026-12-01', 60, true],
    ])
  })

  it('geeft null als er niets verandert', () => {
    const data = month()
    data.transactions = syncAutoPayments(data)!
    expect(syncAutoPayments(data)).toBeNull()
  })

  it('volgt een gewijzigd bedrag, maar niet als je de uitgave zelf aanpaste', () => {
    const data = month()
    data.transactions = syncAutoPayments(data)!
    data.expenses[0]!.amount = 825
    expect(syncAutoPayments(data)![0]!.amount).toBe(825)
    data.transactions = [{ ...data.transactions[0]!, amount: 790, auto: undefined }, ...data.transactions.slice(1)]
    expect(syncAutoPayments(data)).toBeNull()
  })

  it('slaat uitgevinkte kosten en afgesloten maanden over', () => {
    expect(syncAutoPayments({ ...month(), notPaid: ['huur'] })!.some(t => t.description === 'Huur')).toBe(false)
    expect(syncAutoPayments({ ...month(), closedAt: '2026-12-31' })).toBeNull()
  })

  it('haalt de automatische betaling weg als de kost verdwijnt of niet meer automatisch is', () => {
    const data = month()
    data.transactions = syncAutoPayments(data)!
    data.expenses = data.expenses.filter(e => e.id !== 'huur')
    data.expenses.find(e => e.id === 'netflix')!.autoPay = false
    expect(syncAutoPayments(data)!.map(t => t.description)).toEqual(['Tankkaart'])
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
