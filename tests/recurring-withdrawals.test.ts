import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MonthBudget, Transaction } from '../app/types/budget'
import { useBudgetStore } from '../app/stores/budget'
import { applyCategories } from '../app/utils/categories'
import { createDemoState } from '../app/utils/demo'
import { recurringSuggestions } from '../app/utils/recurring'
import { withdrawalsIn } from '../app/utils/withdrawals'
import { TODAY } from './helpers'

const tx = (date: string, description: string, amount: number, extra: Partial<Transaction> = {}): Transaction =>
  ({ id: `${date}-${description}`, date, description, amount, category: 'abonnementen', ...extra })

function monthsWith(list: Transaction[]): Record<string, MonthBudget> {
  const months: Record<string, MonthBudget> = {}

  for (const t of list) {
    const key = t.date.slice(0, 7)

    months[key] ??= { month: key, incomes: [], expenses: [], transactions: [] }
    months[key]!.transactions!.push(t)
  }

  months['2026-12'] ??= { month: '2026-12', incomes: [], expenses: [], transactions: [] }

  return months
}

describe('recurringSuggestions', () => {
  it('stelt een vaste kost voor als iets 3 maanden na elkaar terugkomt', () => {
    const months = monthsWith([tx('2026-10-06', 'Netflix', 15.99), tx('2026-11-06', 'netflix ', 15.99), tx('2026-12-06', 'Netflix', 17.99)])

    expect(recurringSuggestions(months, '2026-12')).toEqual([
      { key: 'netflix', description: 'Netflix', category: 'abonnementen', amount: 17.99, months: ['2026-10', '2026-11', '2026-12'] },
    ])
  })

  it('aanvaardt één gemiste maand in de laatste vier', () => {
    const months = monthsWith([tx('2026-09-06', 'Spotify', 11.99), tx('2026-10-06', 'Spotify', 11.99), tx('2026-12-06', 'Spotify', 11.99)])

    expect(recurringSuggestions(months, '2026-12')).toHaveLength(1)
  })

  it('negeert wat meerdere keren per maand terugkomt, zoals boodschappen', () => {
    const months = monthsWith(['10', '11', '12'].flatMap(m => [tx(`2026-${m}-03`, 'Colruyt', 60), tx(`2026-${m}-17`, 'Colruyt', 55)]))

    expect(recurringSuggestions(months, '2026-12')).toEqual([])
  })

  it('negeert sterk wisselende bedragen', () => {
    const months = monthsWith([tx('2026-10-06', 'Resto', 30), tx('2026-11-06', 'Resto', 80), tx('2026-12-06', 'Resto', 45)])

    expect(recurringSuggestions(months, '2026-12')).toEqual([])
  })

  it('negeert al geplande en weggeklikte uitgaven en betaalde vaste kosten', () => {
    const months = monthsWith([
      ...['10', '11', '12'].map(m => tx(`2026-${m}-06`, 'Netflix', 15.99)),
      ...['10', '11', '12'].map(m => tx(`2026-${m}-07`, 'Gym', 15, { expenseId: 'gym' })),
      ...['10', '11', '12'].map(m => tx(`2026-${m}-08`, 'Disney+', 8.99)),
    ])

    months['2026-12']!.expenses.push({ id: 'n', name: 'Netflix', amount: 15.99, frequency: 'maandelijks', category: 'abonnementen', essential: false })
    expect(recurringSuggestions(months, '2026-12', ['disney+'])).toEqual([])
  })
})

describe('withdrawalsIn', () => {
  it('telt opnames per reden, grootste eerst', () => {
    const state = createDemoState(TODAY)

    state.deposits.push(
      { id: 'a', goalId: 'goal-portugal', amount: -50, month: '2026-11', date: '2026-11-20T10:00:00Z', note: 'autopech' },
      { id: 'b', goalId: 'goal-laptop', amount: -30, month: '2026-12', date: '2026-12-01T10:00:00Z' },
    )

    const summary = withdrawalsIn(state.deposits, state.goals, 2026)

    expect(summary.total).toBe(360)

    expect(summary.byReason).toEqual([
      { reason: 'Autopech', amount: 330, count: 2 },
      { reason: '', amount: 30, count: 1 },
    ])

    expect(summary.items[0]).toMatchObject({ goalName: 'Nieuwe laptop', amount: 30, note: '' })
    expect(withdrawalsIn(state.deposits, state.goals, 2025).items).toEqual([])
  })
})

describe('in de store', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(TODAY)
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.useRealTimers()
    applyCategories()
  })

  it('maakt van Disney+ in de demo een vaste kost en telt deze maand als betaald', () => {
    const store = useBudgetStore()

    expect(store.recurring.map(r => r.description)).toEqual(['Disney+'])
    store.addTransaction({ date: '2026-12-06', amount: 8.99, description: 'Disney+', category: 'abonnementen' })
    store.acceptRecurring(store.recurring[0]!)
    const expense = store.expenses.find(e => e.name === 'Disney+')!

    expect(expense).toMatchObject({ amount: 8.99, frequency: 'maandelijks', category: 'abonnementen' })
    expect(store.transactions.find(t => t.description === 'Disney+')?.expenseId).toBe(expense.id)
    expect(store.recurring).toEqual([])
  })

  it('onthoudt een weggeklikt voorstel', () => {
    const store = useBudgetStore()

    store.dismissRecurring('disney+')
    expect(store.recurring).toEqual([])
    expect(store.settings.dismissedRecurring).toEqual(['disney+'])
  })

  it('bewaart een notitie bij opnames en stortingen, zonder lege notities', () => {
    const store = useBudgetStore()

    store.deposit('goal-portugal', -40, '  Vakantie ')
    store.deposit('goal-portugal', 20, 'Kerstgeld')
    store.deposit('goal-portugal', 10, '   ')
    expect(store.deposits.at(-3)).toMatchObject({ amount: -40, note: 'Vakantie' })
    expect(store.deposits.at(-2)).toMatchObject({ amount: 20, note: 'Kerstgeld' })
    expect(store.deposits.at(-1)?.note).toBeUndefined()
  })

  it('zet standaardcategorieën terug en laat eigen categorieën staan', () => {
    const store = useBudgetStore()

    store.updateCategory('boodschappen', { hidden: true, label: 'Eten' })
    store.addCategory('Huisdieren')
    expect(store.builtinsChanged).toBe(true)
    store.restoreCategories()
    expect(store.builtinsChanged).toBe(false)
    expect(store.categoryDefs.find(c => c.id === 'boodschappen')).toMatchObject({ label: 'Boodschappen' })
    expect(store.categoryDefs.find(c => c.id === 'boodschappen')?.hidden).toBeFalsy()
    expect(store.categoryDefs.some(c => c.label === 'Huisdieren')).toBe(true)
  })
})
