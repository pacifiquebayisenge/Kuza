import { describe, expect, it } from 'vitest'
import type { SavingsGoal } from '../app/types/budget'
import { createDemoState } from '../app/utils/demo'
import { simulateSavings, splitExtra } from '../app/utils/simulator'
import { earlyThemeScript, resolveTheme } from '../app/utils/theme'
import { availableYears, yearOverview } from '../app/utils/year'
import { TODAY } from './helpers'

const goals: SavingsGoal[] = [
  { id: 'a', name: 'Reis', target: 1200, saved: 200, monthly: 100, color: 'peach' },
  { id: 'b', name: 'Fiets', target: 600, saved: 100, monthly: 0, color: 'sky' },
  { id: 'c', name: 'Klaar', target: 300, saved: 300, monthly: 0, color: 'mint' },
]

describe('spaarsimulator', () => {
  it('verdeelt extra geld evenredig met wat er nog nodig is', () => {
    const split = splitExtra(goals, 60, 'evenredig')

    expect(split.get('a')).toBe(40)
    expect(split.get('b')).toBe(20)
    expect(split.has('c')).toBe(false)
  })

  it('kan alles naar één doel sturen', () => {
    expect([...splitExtra(goals, 50, 'b')]).toEqual([['b', 50]])
  })

  it('toont nieuwe einddata en hoeveel sneller het gaat', () => {
    const [reis, fiets] = simulateSavings(goals, 100, 'a', TODAY)

    expect(reis).toMatchObject({ newMonthly: 200, currentDate: '2027-10', newDate: '2027-05', monthsFaster: 5 })
    expect(fiets).toMatchObject({ extra: 0, newDate: null, monthsFaster: null })
  })

  it('maakt een doel zonder inleg haalbaar', () => {
    const fiets = simulateSavings(goals, 50, 'b', TODAY)[1]!

    expect(fiets.becomesReachable).toBe(true)
    expect(fiets.newDate).toBe('2027-10')
  })
})

describe('jaaroverzicht', () => {
  const overview = yearOverview(createDemoState(TODAY), 2026)

  it('telt inkomen, uitgaven en sparen op voor het jaar', () => {
    expect(overview.activeMonths).toBe(6)

    // 6 × loon + bijles: okt 4×, nov 4×, dec 5× € 25
    expect(overview.income).toBe(15704.38)

    // 1 860 gestort, min 280 opgenomen voor autopech
    expect(overview.saved).toBe(1580)
    expect(overview.rest).toBe(Math.round((overview.income - overview.spent - overview.saved) * 100) / 100)
  })

  it('gebruikt echte uitgaven waar je logde', () => {
    const october = overview.months[9]!

    expect(october.logged).toBe(true)
    expect(october.spent).toBeGreaterThan(october.planned)
  })

  it('vindt de duurste maand en de grootste kostenpost', () => {
    expect(overview.priciest?.month).toBe('2026-10')
    expect(overview.cheapest?.month).toBe('2026-12')

    // De lopende maand is nog niet voorbij, dus telt niet als zuinigste maand.
    expect(yearOverview(createDemoState(TODAY), 2026, '2026-12').cheapest?.month).not.toBe('2026-12')
    expect(overview.categories[0]?.category).toBe('wonen')
    expect(overview.categories[0]?.values).toHaveLength(12)
  })

  it('lijst de jaren met gegevens', () => {
    expect(availableYears(createDemoState(TODAY), 2027)).toEqual([2027, 2026])
  })
})

describe('thema', () => {
  it('volgt de keuze of het systeem', () => {
    expect(resolveTheme('donker', false)).toBe('kuza-dark')
    expect(resolveTheme('licht', true)).toBe('kuza')
    expect(resolveTheme('systeem', true)).toBe('kuza-dark')
    expect(resolveTheme('systeem', false)).toBe('kuza')
  })

  it('heeft een geldig vroeg script tegen een witte flits', () => {
    expect(() => new Function(earlyThemeScript)).not.toThrow()
  })
})

describe('simulator met spaarpotten zonder doelbedrag', () => {
  const buffer = { id: 'buffer', name: 'Noodbuffer', target: 0, saved: 1000, monthly: 100, color: 'lavender' as const }
  const trip = { id: 'reis', name: 'Reis', target: 2000, saved: 500, monthly: 100, color: 'sky' as const }

  it('verdeelt gelijk als er enkel potten zonder doelbedrag zijn', () => {
    const [row] = simulateSavings([buffer], 50, 'evenredig', TODAY)

    expect(row).toMatchObject({ extra: 50, withoutTarget: true, inYearNow: 2200, inYearNew: 2800, becomesReachable: false })
  })

  it('geeft een pot zonder doelbedrag niets bij evenredig verdelen als er echte doelen zijn', () => {
    const rows = simulateSavings([buffer, trip], 50, 'evenredig', TODAY)

    expect(rows.map(r => r.extra)).toEqual([0, 50])
  })

  it('laat je een pot zonder doelbedrag kiezen', () => {
    const rows = simulateSavings([buffer, trip], 50, 'buffer', TODAY)

    expect(rows.map(r => r.extra)).toEqual([50, 0])
  })
})
