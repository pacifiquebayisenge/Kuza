import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useBudgetStore } from '../app/stores/budget'
import { TODAY } from './helpers'

describe('budget store', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(TODAY)
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('start met de demogebruiker in de huidige maand', () => {
    const store = useBudgetStore()
    expect(store.fullName).toBe('Elise Vandenbroucke')
    expect(store.selectedMonth).toBe('2026-12')
    expect(store.summary.income).toBe(2563.23)
    expect(store.confirmation).toMatchObject({ total: 9, pending: 7 })
  })

  it('bevestigt bronnen één voor één of allemaal tegelijk', () => {
    const store = useBudgetStore()
    store.confirmExpense(store.expenses[1]!.id)
    expect(store.confirmation.pending).toBe(6)
    store.confirmAll()
    expect(store.confirmation.pending).toBe(0)
  })

  it('bevestigt een bron ook als je ze bewerkt', () => {
    const store = useBudgetStore()
    const groceries = store.expenses.find(e => e.name === 'Boodschappen')!
    store.updateExpense(groceries.id, { amount: 342.1 })
    const updated = store.expenses.find(e => e.id === groceries.id)!
    expect(updated.amount).toBe(342.1)
    expect(updated.pending).toBe(false)
  })

  it('sluit een maand pas af als alles bevestigd is', () => {
    const store = useBudgetStore()
    store.closeMonth()
    expect(store.isClosed).toBe(false)
    store.confirmAll()
    store.closeMonth()
    expect(store.isClosed).toBe(true)
  })

  it('blokkeert wijzigingen in een afgesloten maand tot je ze heropent', () => {
    const store = useBudgetStore()
    store.selectMonth('2026-11')
    const count = store.expenses.length
    store.addExpense({ name: 'Extra', amount: 10, frequency: 'maandelijks', category: 'overig', essential: false })
    expect(store.expenses).toHaveLength(count)

    store.reopenMonth()
    store.addExpense({ name: 'Extra', amount: 10, frequency: 'maandelijks', category: 'overig', essential: false })
    expect(store.expenses).toHaveLength(count + 1)
  })

  it('laat een nieuwe maand starten vanuit de vorige', () => {
    const store = useBudgetStore()
    store.selectMonth('2027-01')
    expect(store.started).toBe(false)
    expect(store.template?.month).toBe('2026-12')

    store.startMonth(true)
    expect(store.started).toBe(true)
    expect(store.confirmation).toMatchObject({ total: 9, pending: 9 })
  })

  it('kan een nieuwe maand ook leeg beginnen', () => {
    const store = useBudgetStore()
    store.selectMonth('2027-01')
    store.startMonth(false)
    expect(store.incomes).toHaveLength(0)
    store.addIncome({ name: 'Loon', amount: 2600, frequency: 'maandelijks' })
    expect(store.summary.income).toBe(2600)
    expect(store.incomes[0]!.pending).toBeUndefined()
  })

  it('kan niet verder dan volgende maand vooruit plannen', () => {
    const store = useBudgetStore()
    store.selectMonth('2027-01')
    expect(store.canGoForward).toBe(false)
    store.selectMonth('2027-02')
    expect(store.selectedMonth).toBe('2027-01')
  })

  it('logt stortingen en haalt nooit meer uit een pot dan erin zit', () => {
    const store = useBudgetStore()
    const goal = store.goals[1]!
    store.deposit(goal.id, 80.5)
    expect(store.goals[1]!.saved).toBe(500.5)
    expect(store.depositedThisMonth).toBe(230.5)

    store.deposit(goal.id, -10_000)
    expect(store.goals[1]!.saved).toBe(0)
    expect(store.deposits.at(-1)!.amount).toBe(-500.5)
  })

  it('geeft XP en een felicitatie bij een nieuwe badge', () => {
    const store = useBudgetStore()
    const before = store.progress.xp
    expect(store.toCelebrate).toEqual([])

    store.deposit(store.goals[0]!.id, 700)
    expect(store.progress.badges).toContain('buffer-half')
    expect(store.progress.xp).toBeGreaterThan(before)
    expect(store.toCelebrate).toContain('badge:buffer-half')

    store.markCelebrated(store.toCelebrate)
    expect(store.toCelebrate).toEqual([])
  })

  it('houdt maar één noodfonds', () => {
    const store = useBudgetStore()
    store.addGoal({ name: 'Nieuwe buffer', target: 3000, saved: 0, monthly: 50, color: 'sand', emergency: true })
    expect(store.goals.filter(g => g.emergency).map(g => g.name)).toEqual(['Nieuwe buffer'])
  })

  it('verwijdert ook de stortingen van een verwijderd doel', () => {
    const store = useBudgetStore()
    store.removeGoal('goal-laptop')
    expect(store.deposits.some(d => d.goalId === 'goal-laptop')).toBe(false)
  })

  it('maakt alles leeg en zet de demo terug', () => {
    const store = useBudgetStore()
    store.clearAll()
    expect(store.started).toBe(false)
    expect(store.goals).toHaveLength(0)
    expect(store.progress.xp).toBe(0)
    expect(store.fullName).toBe('Elise Vandenbroucke')

    store.resetToDemo()
    expect(store.goals).toHaveLength(3)
    expect(Object.keys(store.months)).toHaveLength(6)
  })
})
