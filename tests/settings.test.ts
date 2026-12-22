import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useBudgetStore } from '../app/stores/budget'
import { applyCategories, categoryChoices, categoryLabel, categoryLabels, mergeCategories, newCategoryId } from '../app/utils/categories'
import { formatAxis, formatEuro, NBSP, privacy } from '../app/utils/format'
import { monthPace } from '../app/utils/pace'
import { dropGroceryCosts, hasGroceries } from '../app/utils/groceries'
import { defaultOverview, normalizeSettings, ruleName, validRule } from '../app/utils/settings'
import { parseBudget, serializeBudget } from '../app/utils/storage'
import { TODAY } from './helpers'

describe('instellingen', () => {
  it('vult ontbrekende instellingen aan met de standaard', () => {
    expect(normalizeSettings(undefined)).toEqual({ rule: { needs: 50, wants: 30, savings: 20 }, weekStart: 'maandag', hideAmounts: false, language: 'nl', dismissedRecurring: [], dismissedChanges: [], haptics: true, sound: false, categories: [], overview: defaultOverview(), hiddenTiles: [], simple: false, tileOrder: {}, carryOver: true })
    expect(normalizeSettings({ rule: { needs: 80, wants: 30, savings: 20 } }).rule).toEqual({ needs: 50, wants: 30, savings: 20 })
    expect(normalizeSettings({ weekStart: 'zondag', hideAmounts: true }).weekStart).toBe('zondag')
  })

  it('aanvaardt alleen een verdeling van samen 100 %', () => {
    expect(validRule({ needs: 60, wants: 20, savings: 20 })).toBe(true)
    expect(validRule({ needs: 60, wants: 30, savings: 20 })).toBe(false)
    expect(validRule({ needs: -10, wants: 90, savings: 20 })).toBe(false)
    expect(ruleName({ needs: 60, wants: 20, savings: 20 })).toBe('60/20/20')
  })

  it('leest een oude back-up zonder instellingen', () => {
    const store = (setActivePinia(createPinia()), useBudgetStore())
    const json = serializeBudget({ ...store.state, settings: undefined })

    expect(parseBudget(json)?.settings?.rule.needs).toBe(50)
  })
})

describe('weekstart', () => {
  // Donderdag 10 december 2026
  it('telt tot zondag bij een maandagstart en tot zaterdag bij een zondagstart', () => {
    expect(monthPace(100, 0, TODAY, 'maandag').daysLeftInWeek).toBe(4)
    expect(monthPace(100, 0, TODAY, 'zondag').daysLeftInWeek).toBe(3)
  })

  it('begint op zondag een nieuwe week bij een zondagstart', () => {
    const sunday = new Date(2026, 11, 13)

    expect(monthPace(100, 0, sunday, 'zondag').daysLeftInWeek).toBe(7)
    expect(monthPace(100, 0, sunday, 'maandag').daysLeftInWeek).toBe(1)
  })
})

describe('bedragen verbergen', () => {
  afterEach(() => (privacy.hidden = false))

  it('vervangt bedragen en as-labels', () => {
    privacy.hidden = true
    expect(formatEuro(2563.23)).toBe(`€${NBSP}•••`)
    expect(formatAxis(8000)).toBe('•••')
    privacy.hidden = false
    expect(formatEuro(2563.23)).toBe(`€${NBSP}2${NBSP}563,23`)
  })
})

describe('categorieën', () => {
  afterEach(() => applyCategories())

  it('legt jouw aanpassingen over de standaard en zet eigen categorieën achteraan', () => {
    const all = mergeCategories([
      { id: 'vervoer', label: 'Auto', color: '#000000' },
      { id: 'eigen-huisdieren', label: 'Huisdieren', color: '#b5e3e0', custom: true },
    ])

    expect(all.find(c => c.id === 'vervoer')).toMatchObject({ label: 'Auto', color: '#000000', custom: false })
    expect(all.at(-1)).toMatchObject({ id: 'eigen-huisdieren', custom: true })
  })

  it('maakt leesbare, unieke ids', () => {
    expect(newCategoryId('Café & resto', [])).toBe('eigen-cafe-resto')
    expect(newCategoryId('Huisdieren', ['eigen-huisdieren'])).toBe('eigen-huisdieren-2')
  })

  it('verbergt verborgen categorieën in keuzelijsten, behalve de huidige', () => {
    applyCategories([{ id: 'vervoer', label: 'Vervoer', color: '#f2d88a', hidden: true }])
    expect(categoryChoices().some(c => c.value === 'vervoer')).toBe(false)
    expect(categoryChoices('vervoer').some(c => c.value === 'vervoer')).toBe(true)
  })

  it('valt terug op Overig voor een onbekende categorie', () => {
    expect(categoryLabel('bestaat-niet')).toBe('Overig')
  })
})

describe('instellingen in de store', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(TODAY)
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.useRealTimers()
    applyCategories()
    privacy.hidden = false
  })

  it('gebruikt je eigen verdeling in de check', () => {
    const store = useBudgetStore()

    store.updateSettings({ rule: { needs: 60, wants: 20, savings: 20 } })
    expect(store.rule.targets).toEqual({ needs: 60, wants: 20, savings: 20 })
    store.updateSettings({ rule: { needs: 90, wants: 20, savings: 20 } })
    expect(store.rule.targets.needs).toBe(60)
  })

  it('hernoemt een categorie overal meteen', () => {
    const store = useBudgetStore()

    store.addTransaction({ date: '2026-12-05', amount: 12, description: 'Bakker', category: 'boodschappen' })
    store.updateCategory('boodschappen', { label: 'Eten' })
    expect(categoryLabels.boodschappen).toBe('Eten')
    expect(store.budgets.find(c => c.category === 'boodschappen')?.label).toBe('Eten')
  })

  it('verplaatst bedragen naar Overig als je een eigen categorie verwijdert', () => {
    const store = useBudgetStore()
    const id = store.addCategory('Huisdieren')!

    expect(id).toBe('eigen-huisdieren')
    store.addTransaction({ date: '2026-12-05', amount: 24, description: 'Kattenvoer', category: id })
    expect(store.categoryUsage(id)).toBe(1)
    store.removeCategory(id)
    expect(store.transactions.find(t => t.description === 'Kattenvoer')?.category).toBe('overig')
    expect(store.categoryDefs.some(c => c.id === id)).toBe(false)
  })

  it('laat standaardcategorieën niet verwijderen', () => {
    const store = useBudgetStore()

    store.removeCategory('wonen')
    expect(store.categoryDefs.some(c => c.id === 'wonen')).toBe(true)
  })

  it('zet de privacystand via de store', () => {
    const store = useBudgetStore()

    store.toggleHideAmounts()
    expect(privacy.hidden).toBe(true)
    expect(store.state.settings?.hideAmounts).toBe(true)
  })

  it('houdt je instellingen bij "Demo terugzetten"', () => {
    const store = useBudgetStore()

    store.updateSettings({ weekStart: 'zondag' })
    store.resetToDemo()
    expect(store.settings.weekStart).toBe('zondag')
  })
})

describe('overzicht en boodschappen', () => {
  it('verbergt "Budget per categorie" standaard en bewaart je keuze', () => {
    expect(defaultOverview().budget).toBe(false)
    expect(defaultOverview().pace).toBe(true)
    expect(normalizeSettings({ overview: { budget: true, pace: 'ja' } as never }).overview).toMatchObject({ budget: true, pace: true })
  })

  it('haalt boodschappen uit de kosten van open maanden, niet uit afgesloten', () => {
    const groceries = { id: 'g', name: 'Boodschappen', amount: 300, frequency: 'maandelijks' as const, category: 'boodschappen', essential: true }

    const months = dropGroceryCosts({
      '2026-11': { month: '2026-11', incomes: [], expenses: [groceries], closedAt: '2026-11-30' },
      '2026-12': { month: '2026-12', incomes: [], expenses: [groceries] },
    })

    expect(months['2026-11']!.expenses).toHaveLength(1)
    expect(months['2026-12']!.expenses).toHaveLength(0)
    expect(hasGroceries({ transactions: [{ id: 't', date: '2026-12-01', amount: 5, description: 'Bakker', category: 'boodschappen' }] })).toBe(true)
    expect(hasGroceries({ transactions: [] })).toBe(false)
  })
})
