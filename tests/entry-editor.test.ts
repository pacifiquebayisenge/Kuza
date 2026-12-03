import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Expense, MonthBudget } from '../app/types/budget'
import { useEntryEditor } from '../app/composables/useEntryEditor'
import { useBudgetStore } from '../app/stores/budget'
import { startMonth } from '../app/utils/months'
import { TODAY } from './helpers'

describe('einddatum', () => {
  it('neemt een bron niet meer over na haar laatste maand', () => {
    const template: MonthBudget = {
      month: '2026-12',
      incomes: [{ id: 'i', name: 'Loon', amount: 2000, frequency: 'maandelijks' }],
      expenses: [
        { id: 'a', name: 'Netflix', amount: 15, frequency: 'maandelijks', category: 'abonnementen', essential: false, until: '2026-12' },
        { id: 'b', name: 'Huur', amount: 800, frequency: 'maandelijks', category: 'wonen', essential: true, until: '2027-06' },
      ],
    }

    const next = startMonth('2027-01', template)

    expect(next.expenses.map(e => e.name)).toEqual(['Huur'])
    expect(next.incomes).toHaveLength(1)
  })
})

describe('useEntryEditor', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(TODAY)
    setActivePinia(createPinia())
  })

  afterEach(() => vi.useRealTimers())

  const base = { name: 'Orthodontist', amount: 90, category: 'gezondheid', essential: true }

  it('zet een gewone kost in de maand', () => {
    const store = useBudgetStore()
    const editor = useEntryEditor<Expense>('uitgave')

    editor.openNew()
    editor.save({ target: 'maand', draft: { ...base, frequency: 'maandelijks' } })
    expect(store.expenses.some(e => e.name === 'Orthodontist')).toBe(true)
    expect(editor.modalOpen.value).toBe(false)
  })

  it('plant een kost in een andere maand in', () => {
    const store = useBudgetStore()
    const editor = useEntryEditor<Expense>('uitgave')

    editor.openNew()
    editor.save({ target: 'ingepland', draft: { ...base, kind: 'uitgave', date: '2027-03-12', repeat: 'eenmalig' } })
    expect(store.extras.find(e => e.name === 'Orthodontist')).toMatchObject({ date: '2027-03-12', kind: 'uitgave' })
    expect(store.expenses.some(e => e.name === 'Orthodontist')).toBe(false)
  })

  it('verplaatst een bestaande kost naar een latere maand, en terug', () => {
    const store = useBudgetStore()
    const editor = useEntryEditor<Expense>('uitgave')
    const gym = store.expenses.find(e => e.name === 'Gym')!

    editor.openEdit(gym)
    editor.save({ target: 'ingepland', draft: { ...base, name: 'Gym', kind: 'uitgave', date: '2027-02-01', repeat: 'maandelijks' } })
    expect(store.expenses.some(e => e.name === 'Gym')).toBe(false)
    const planned = store.extras.find(e => e.name === 'Gym')!

    editor.openPlanned(planned)
    editor.save({ target: 'maand', draft: { ...base, name: 'Gym', frequency: 'maandelijks' } })
    expect(store.extras.some(e => e.name === 'Gym')).toBe(false)
    expect(store.expenses.some(e => e.name === 'Gym')).toBe(true)
  })
})
