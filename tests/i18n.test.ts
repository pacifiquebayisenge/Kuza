import { afterEach, describe, expect, it } from 'vitest'
import { collectKeys } from '../scripts/i18n-keys.mjs'
import { en } from '../app/i18n/en'
import { fr } from '../app/i18n/fr'
import { applyCategories, categoryLabel } from '../app/utils/categories'
import { formatDay } from '../app/utils/transactions'
import { formatEuro, formatMonth, NBSP, shortMonth } from '../app/utils/format'
import { locale, t, tn } from '../app/utils/i18n'
import { formatTerm } from '../app/utils/credit'

const placeholders = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(m => m[0]).sort()

describe('vertalingen', () => {
  const keys: string[] = collectKeys()

  it('vindt de zinnen in de app', () => {
    expect(keys.length).toBeGreaterThan(500)
    expect(keys).toContain('Uitgave noteren')
  })

  it.each([['fr', fr], ['en', en]] as const)('heeft elke zin in het %s', (_, dictionary) => {
    const missing = keys.filter(key => !(key in dictionary))

    expect(missing).toEqual([])
  })

  it.each([['fr', fr], ['en', en]] as const)('houdt de invulplekken gelijk in het %s', (_, dictionary) => {
    const wrong = Object.entries(dictionary).filter(([key, value]) => placeholders(key).join() !== placeholders(value).join())

    expect(wrong).toEqual([])
  })
})

describe('taal wisselen', () => {
  afterEach(() => {
    locale.value = 'nl'
    applyCategories()
  })

  it('vertaalt en vult waarden in', () => {
    expect(t('Uitgave noteren')).toBe('Uitgave noteren')
    locale.value = 'fr'
    expect(t('Uitgave noteren')).toBe('Noter une dépense')
    locale.value = 'en'
    expect(t('Nog {bedrag} te gaan.', { bedrag: '€5' })).toBe('€5 to go.')
    expect(tn(1, '{n} dag', '{n} dagen')).toBe('1 day')
    expect(tn(3, '{n} dag', '{n} dagen')).toBe('3 days')
  })

  it('valt terug op het Nederlands voor een onbekende zin', () => {
    locale.value = 'en'
    expect(t('Bestaat niet')).toBe('Bestaat niet')
  })

  it('schrijft bedragen zoals gebruikelijk in elke taal, altijd met spaties tussen duizendtallen', () => {
    expect(formatEuro(2563.23)).toBe(`€${NBSP}2${NBSP}563,23`)
    locale.value = 'fr'
    expect(formatEuro(2563.23)).toBe(`2${NBSP}563,23${NBSP}€`)
    expect(formatEuro(-15)).toBe(`-15,00${NBSP}€`)
    locale.value = 'en'
    expect(formatEuro(2563.23)).toBe(`€2${NBSP}563.23`)
  })

  it('vertaalt maanden, dagen en looptijden', () => {
    locale.value = 'fr'
    expect(formatMonth('2027-07')).toBe('juillet 2027')
    expect(shortMonth(5)).toBe('juin')
    expect(shortMonth(6)).toBe('juil.')
    expect(shortMonth(10)).toBe('nov.')
    expect(shortMonth(11)).toBe('déc.')
    expect(shortMonth(3)).toBe('avr.')
    expect(formatDay('2026-12-04')).toBe('vendredi 4 décembre')
    expect(formatTerm(300)).toBe('25 ans')
    locale.value = 'en'
    expect(formatMonth('2027-07')).toBe('July 2027')
    expect(formatTerm(15)).toBe('1 year and 3 months')
  })

  it('vertaalt standaardcategorieën, maar niet wat je zelf hernoemde', () => {
    locale.value = 'en'
    applyCategories([{ id: 'vervoer', label: 'Auto' }])
    expect(categoryLabel('boodschappen')).toBe('Groceries')
    expect(categoryLabel('vervoer')).toBe('Auto')
  })
})

describe('demo in de gekozen taal', () => {
  afterEach(() => {
    locale.value = 'nl'
  })

  it('vertaalt de demonamen, maar niet in het Nederlands', async () => {
    const { createDemoState } = await import('../app/utils/demo')
    const nl = createDemoState(new Date(2026, 11, 3))

    expect(nl.goals.map(g => g.name)).toContain('Noodfonds')

    locale.value = 'fr'
    const fr = createDemoState(new Date(2026, 11, 3))

    expect(fr.goals.map(g => g.name)).toContain('Fonds d\'urgence')
    expect(Object.values(fr.months).flatMap(m => m.expenses.map(e => e.name))).toContain('Prêt hypothécaire')
    expect(Object.values(fr.months).flatMap(m => m.expenses.map(e => e.name))).toContain('Netflix')
  })
})

describe('opgeslagen demo laden', () => {
  afterEach(() => {
    locale.value = 'nl'
  })

  it('toont een demo die in een andere taal bewaard werd in de huidige taal, ook als de taal niet wisselt', async () => {
    const { createPinia, setActivePinia } = await import('pinia')
    const { useBudgetStore } = await import('../app/stores/budget')
    const { createDemoState } = await import('../app/utils/demo')

    setActivePinia(createPinia())
    const store = useBudgetStore()

    locale.value = 'en'
    const saved = createDemoState(new Date(2026, 11, 3))

    // Bewaard in het Engels, maar de instellingen (en de huidige taal) staan al op Frans.
    locale.value = 'fr'
    store.updateSettings({ language: 'fr' })
    store.load({ ...saved, settings: { ...saved.settings, language: 'fr' } })

    expect(store.goals.map(g => g.name)).toContain('Fonds d\'urgence')
    expect(store.deposits.find(d => d.amount < 0)?.note).toBe('Panne de voiture')
  })
})
