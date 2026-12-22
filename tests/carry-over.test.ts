import { describe, expect, it } from 'vitest'
import type { BudgetState } from '../app/types/budget'
import { carriedInto, leftAtEnd, pendingCarry } from '../app/utils/carryOver'
import { normalizeSettings } from '../app/utils/settings'

/** Een maand met loon en één vaste kost; `spent` is wat je bij Uitgaves noteerde (zonder budget). */
function month(key: string, income: number, cost: number, spent = 0) {
  return {
    month: key,
    incomes: [{ id: `i${key}`, name: 'Loon', amount: income, frequency: 'maandelijks' as const }],
    expenses: [{ id: `e${key}`, name: 'Huur', amount: cost, frequency: 'maandelijks' as const, category: 'wonen' as const, essential: true }],
    transactions: spent ? [{ id: `t${key}`, name: 'Uit eten', amount: spent, date: `${key}-10`, category: 'vrije-tijd' as const }] : [],
  }
}

function state(months: ReturnType<typeof month>[], settings = {}) {
  return {
    months: Object.fromEntries(months.map(m => [m.month, m])),
    extras: [],
    goals: [],
    deposits: [],
    settings: normalizeSettings(settings),
  } as unknown as BudgetState
}

/** Je keuze op de maand waar het geld overbleef. */
function decide(m: ReturnType<typeof month>, choice: 'meenemen' | 'sparen' | 'nee', amount: number) {
  return { ...m, carry: { choice, amount } }
}

describe('overschot van vorige maand', () => {
  it('vraagt aan het begin van de maand wat er overbleef', () => {
    const s = state([month('2026-11', 2000, 1500, 200), month('2026-12', 2000, 1500)])

    expect(pendingCarry(s, '2026-12')).toBe(300)

    // Nog niets gekozen: er gaat niets vanzelf mee.
    expect(carriedInto(s, '2026-12', '2026-12')).toBe(0)
  })

  it('alleen bij een positief bedrag', () => {
    const s = state([month('2026-11', 2000, 1500, 700), month('2026-12', 2000, 1500)])

    expect(leftAtEnd(s, '2026-11', '2026-12')).toBe(-200)
    expect(pendingCarry(s, '2026-12')).toBe(0)
  })

  it('meenemen of sparen telt mee, niet meenemen niet; daarna vraagt Kuza niets meer', () => {
    const take = state([decide(month('2026-11', 2000, 1500), 'meenemen', 450), month('2026-12', 2000, 1500)])
    const save = state([decide(month('2026-11', 2000, 1500), 'sparen', 500), month('2026-12', 2000, 1500)])
    const skip = state([decide(month('2026-11', 2000, 1500), 'nee', 500), month('2026-12', 2000, 1500)])

    expect(carriedInto(take, '2026-12', '2026-12')).toBe(450)
    expect(carriedInto(save, '2026-12', '2026-12')).toBe(500)
    expect(carriedInto(skip, '2026-12', '2026-12')).toBe(0)
    expect(pendingCarry(take, '2026-12')).toBe(0)
  })

  it('wat je meenam en niet uitgaf, zit in het overschot van de maand erna', () => {
    const s = state([decide(month('2026-10', 2000, 1500), 'meenemen', 500), month('2026-11', 2000, 1500, 400), month('2026-12', 2000, 1500)])

    // November: 500 eigen + 500 meegenomen − 400 uitgegeven = 600 over.
    expect(pendingCarry(s, '2026-12')).toBe(600)
  })

  it('niet voor een maand die nog loopt, zonder gegevens of als vragen uitstaat', () => {
    expect(pendingCarry(state([month('2026-12', 2000, 1500)]), '2026-12')).toBe(0)
    expect(pendingCarry(state([month('2026-11', 2000, 1500), month('2026-12', 2000, 1500)], { carryOver: false }), '2026-12')).toBe(0)
    expect(carriedInto(state([decide(month('2026-12', 2000, 1500), 'meenemen', 300)]), '2027-01', '2026-12')).toBe(0)
  })
})
