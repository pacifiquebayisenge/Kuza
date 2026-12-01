import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { useBudgetStore } from '../app/stores/budget'
import { isBudgetState, parseBudget, serializeBudget } from '../app/utils/storage'

describe('budget store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('start met de demogebruiker', () => {
    const store = useBudgetStore()
    expect(store.fullName).toBe('Elise Vandenbroucke')
    expect(store.summary.income).toBe(2563.23)
    expect(store.expenses).toHaveLength(8)
  })

  it('voegt inkomsten toe, past ze aan en verwijdert ze', () => {
    const store = useBudgetStore()
    store.addIncome({ name: 'Bijberoep', amount: 1200, frequency: 'jaarlijks' })
    expect(store.summary.income).toBe(2663.23)

    const added = store.incomes.at(-1)!
    store.updateIncome(added.id, { amount: 2400 })
    expect(store.summary.income).toBe(2763.23)

    store.removeIncome(added.id)
    expect(store.summary.income).toBe(2563.23)
  })

  it('beheert kosten', () => {
    const store = useBudgetStore()
    store.addExpense({ name: 'Autoverzekering', amount: 480, frequency: 'jaarlijks', category: 'verzekeringen', essential: true })
    expect(store.summary.expenses).toBe(1750.53)
    store.removeExpense(store.expenses.at(-1)!.id)
    expect(store.summary.expenses).toBe(1710.53)
  })

  it('stort in en haalt uit een spaarpot zonder onder nul te gaan', () => {
    const store = useBudgetStore()
    const goal = store.goals[1]!
    store.deposit(goal.id, 80.5)
    expect(store.goals[1]!.saved).toBe(500.5)
    store.deposit(goal.id, -10_000)
    expect(store.goals[1]!.saved).toBe(0)
  })

  it('houdt maar één noodfonds', () => {
    const store = useBudgetStore()
    store.addGoal({ name: 'Nieuwe buffer', target: 3000, saved: 0, monthly: 50, color: 'sky', emergency: true })
    expect(store.goals.filter(g => g.emergency)).toHaveLength(1)
    expect(store.goals.find(g => g.emergency)?.name).toBe('Nieuwe buffer')

    store.updateGoal(store.goals[0]!.id, { emergency: true })
    expect(store.goals.filter(g => g.emergency).map(g => g.name)).toEqual(['Noodfonds'])
  })

  it('maakt alles leeg en zet de demo terug', () => {
    const store = useBudgetStore()
    store.clearAll()
    expect(store.summary.income).toBe(0)
    expect(store.goals).toHaveLength(0)
    expect(store.fullName).toBe('Elise Vandenbroucke')

    store.resetToDemo()
    expect(store.goals).toHaveLength(3)
  })

  it('berekent een spaarprojectie voor 12 maanden', () => {
    const store = useBudgetStore()
    expect(store.projection).toHaveLength(13)
    expect(store.projection[0]).toBe(store.saved)
    expect(store.projection[12]!).toBeGreaterThan(store.saved)
  })
})

describe('opslag', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('bewaart en laadt een budget ongewijzigd', () => {
    const store = useBudgetStore()
    const json = serializeBudget(store.state)
    const parsed = parseBudget(json)
    expect(parsed).toEqual(store.state)
  })

  it('weigert ongeldige back-ups', () => {
    expect(parseBudget('niet json')).toBeNull()
    expect(parseBudget('{"incomes": []}')).toBeNull()
    expect(isBudgetState(null)).toBe(false)
  })

  it('laadt een back-up in de store', () => {
    const store = useBudgetStore()
    store.load({
      profile: { firstName: 'Jan', lastName: 'Peeters', bufferMonths: 6 },
      incomes: [{ id: 'a', name: 'Loon', amount: 3000, frequency: 'maandelijks' }],
      expenses: [],
      goals: [],
    })
    expect(store.fullName).toBe('Jan Peeters')
    expect(store.summary.free).toBe(3000)
  })
})
