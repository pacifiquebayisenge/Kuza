import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useBudgetStore } from '../app/stores/budget'
import { TODAY } from './helpers'

describe('stortingen aanpassen', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(TODAY)
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  function setup() {
    const store = useBudgetStore()
    const goal = store.goals[0]!
    const before = goal.saved

    store.deposit(goal.id, 100, 'Kerstgeld')
    const entry = store.deposits.at(-1)!

    return { store, goal, before, entry }
  }

  it('past het bedrag aan en zet het saldo van de spaarpot mee', () => {
    const { store, goal, before, entry } = setup()

    store.updateDeposit(entry.id, 60, 'Toch maar 60')
    expect(goal.saved).toBe(before + 60)
    expect(store.deposits.find(d => d.id === entry.id)).toMatchObject({ amount: 60, note: 'Toch maar 60' })
  })

  it('maakt van een storting een opname, maar het saldo zakt nooit onder nul', () => {
    const { store, goal, entry } = setup()

    store.updateDeposit(entry.id, -1_000_000)
    expect(goal.saved).toBe(0)
    expect(store.deposits.find(d => d.id === entry.id)!.amount).toBeLessThan(0)
  })

  it('verwijdert een storting en draait ze terug', () => {
    const { store, goal, before, entry } = setup()

    store.removeDeposit(entry.id)
    expect(goal.saved).toBe(before)
    expect(store.deposits.some(d => d.id === entry.id)).toBe(false)
  })

  it('een bedrag van 0 verwijdert de storting', () => {
    const { store, goal, before, entry } = setup()

    store.updateDeposit(entry.id, 0)
    expect(goal.saved).toBe(before)
    expect(store.deposits.some(d => d.id === entry.id)).toBe(false)
  })

  it('een lege notitie wordt weggehaald', () => {
    const { store, entry } = setup()

    store.updateDeposit(entry.id, 100, '   ')
    expect(store.deposits.find(d => d.id === entry.id)?.note).toBeUndefined()
  })
})
