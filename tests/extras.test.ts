import { describe, expect, it } from 'vitest'
import type { ExtraItem } from '../app/types/budget'
import { createDemoState } from '../app/utils/demo'
import { effectiveMonth, extraSources, extraTotal, extrasInMonth, occurrencesIn, resolveSources } from '../app/utils/extras'
import { monthQuests } from '../app/utils/game'
import { TODAY } from './helpers'

function extra(overrides: Partial<ExtraItem>): ExtraItem {
  return { id: 'x', kind: 'inkomen', name: 'Premie', amount: 100, date: '2026-12-15', repeat: 'eenmalig', ...overrides }
}

describe('occurrencesIn', () => {
  it('eenmalig: alleen in de gekozen maand, ook in het verleden of de toekomst', () => {
    expect(occurrencesIn(extra({ date: '2025-03-10' }), '2025-03')).toEqual(['2025-03-10'])
    expect(occurrencesIn(extra({ date: '2027-06-01' }), '2027-06')).toEqual(['2027-06-01'])
    expect(occurrencesIn(extra({}), '2027-01')).toEqual([])
    expect(occurrencesIn(extra({}), '2026-11')).toEqual([])
  })

  it('wekelijks: elke week het volledige bedrag, 4 of 5 keer per maand', () => {
    const weekly = extra({ date: '2026-12-05', repeat: 'wekelijks' })

    expect(occurrencesIn(weekly, '2026-12')).toEqual(['2026-12-05', '2026-12-12', '2026-12-19', '2026-12-26'])
    expect(occurrencesIn(weekly, '2027-01')).toEqual(['2027-01-02', '2027-01-09', '2027-01-16', '2027-01-23', '2027-01-30'])
    expect(extraTotal(weekly, '2027-01')).toBe(500)
  })

  it('wekelijks werkt ook over de zomertijd en de jaargrens heen', () => {
    const weekly = extra({ date: '2027-03-22', repeat: 'wekelijks' })

    expect(occurrencesIn(weekly, '2027-04')).toEqual(['2027-04-05', '2027-04-12', '2027-04-19', '2027-04-26'])
  })

  it('maandelijks: elke maand het volledige bedrag, op dezelfde dag', () => {
    const monthly = extra({ date: '2026-10-31', repeat: 'maandelijks' })

    expect(occurrencesIn(monthly, '2026-09')).toEqual([])
    expect(occurrencesIn(monthly, '2026-11')).toEqual(['2026-11-30'])
    expect(occurrencesIn(monthly, '2027-02')).toEqual(['2027-02-28'])
    expect(extraTotal(monthly, '2027-02')).toBe(100)
  })

  it('jaarlijks: het volledige bedrag één keer per jaar in dezelfde maand', () => {
    const yearly = extra({ date: '2026-06-20', repeat: 'jaarlijks', amount: 540 })

    expect(extraTotal(yearly, '2027-06')).toBe(540)
    expect(extraTotal(yearly, '2027-07')).toBe(0)
    expect(extraTotal(yearly, '2025-06')).toBe(0)
  })

  it('stopt na de "tot en met"-maand', () => {
    const monthly = extra({ date: '2026-01-10', repeat: 'maandelijks', until: '2026-03' })

    expect(occurrencesIn(monthly, '2026-03')).toHaveLength(1)
    expect(occurrencesIn(monthly, '2026-04')).toHaveLength(0)
  })
})

describe('resolveSources', () => {
  it('maakt van een wekelijkse bron het volledige bedrag van die maand', () => {
    const [weekly, monthly] = resolveSources([
      { id: 'w', name: 'Poetshulp', amount: 40, frequency: 'wekelijks', category: 'wonen', essential: false, dueDay: 2 },
      { id: 'm', name: 'Huur', amount: 800, frequency: 'maandelijks', category: 'wonen', essential: true, dueDay: 1 },
    ], '2026-12')

    expect(weekly).toMatchObject({ id: 'w', amount: 200, frequency: 'maandelijks', dueDay: undefined })
    expect(monthly).toMatchObject({ amount: 800, dueDay: 1 })
  })
})

describe('extra\'s in de berekeningen', () => {
  it('worden gewone bronnen met het volledige maandtotaal', () => {
    const items = [
      extra({ id: 'les', date: '2026-12-05', repeat: 'wekelijks', amount: 25 }),
      extra({ id: 'tand', kind: 'uitgave', name: 'Tandarts', amount: 85, date: '2026-12-14', category: 'gezondheid', essential: true }),
    ]

    const { incomes, expenses } = extraSources(items, '2026-12')

    expect(incomes[0]).toMatchObject({ amount: 100, frequency: 'maandelijks', extraId: 'les' })
    expect(expenses[0]).toMatchObject({ amount: 85, category: 'gezondheid', essential: true, dueDay: 14 })
  })

  it('geven een herhaling binnen een maand geen vaste betaaldag', () => {
    const { expenses } = extraSources([extra({ kind: 'uitgave', repeat: 'wekelijks', date: '2026-12-01' })], '2026-12')

    expect(expenses[0]!.dueDay).toBeUndefined()
  })

  it('maken een maand met alleen extra\'s zichtbaar in de berekeningen', () => {
    const state = createDemoState(TODAY)
    const january = effectiveMonth(state, '2027-01')!

    expect(january.incomes.map(i => i.name)).toEqual(['Bijles wiskunde'])
    expect(january.expenses.map(e => e.name)).toEqual(['Tandarts'])
    expect(effectiveMonth({ months: {}, extras: [] }, '2027-01')).toBeUndefined()
  })

  it('zet extra\'s op volgorde van datum', () => {
    const list = extrasInMonth([extra({ id: 'b', date: '2026-12-20' }), extra({ id: 'a', date: '2026-12-02' })], '2026-12')

    expect(list.map(e => e.item.id)).toEqual(['a', 'b'])
  })

  it('tellen mee voor de quest "binnen budget"', () => {
    const state = createDemoState(TODAY)

    expect(monthQuests(state, '2026-12').find(q => q.id === 'positief')?.done).toBe(true)
    state.extras.push(extra({ id: 'groot', kind: 'uitgave', amount: 1500, date: '2026-12-20', category: 'overig' }))
    expect(monthQuests(state, '2026-12').find(q => q.id === 'positief')?.done).toBe(false)
  })
})
