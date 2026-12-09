import { describe, expect, it } from 'vitest'
import type { Deposit, SavingsGoal } from '../app/types/budget'
import { savingsInMonth, summarize } from '../app/utils/budget'
import { expectedDate, monthsToGoal, savedAfter, savingsProjection } from '../app/utils/goals'

const goal = (over: Partial<SavingsGoal> = {}): SavingsGoal => ({ id: 'pot', name: 'Pot', target: 1000, saved: 200, monthly: 100, color: 'mint', ...over } as SavingsGoal)
const dep = (amount: number, month = '2026-12', goalId = 'pot'): Deposit => ({ id: `d${amount}${month}`, goalId, amount, month, date: `${month}-05` })

describe('wat je in een maand opzijzet', () => {
  it('is je plan zolang je niet meer stortte', () => {
    expect(savingsInMonth([goal()], [], '2026-12')).toBe(100)
    expect(savingsInMonth([goal()], [dep(60)], '2026-12')).toBe(100)
  })

  it('telt extra stortingen bovenop je plan mee', () => {
    expect(savingsInMonth([goal()], [dep(100), dep(250)], '2026-12')).toBe(350)
  })

  it('kijkt enkel naar die maand en die pot', () => {
    expect(savingsInMonth([goal(), goal({ id: 'b', monthly: 50 })], [dep(500, '2026-11'), dep(300, '2026-12', 'b')], '2026-12')).toBe(400)
  })

  it('geeft geld dat je uit een pot haalde terug aan je vrij te besteden', () => {
    expect(savingsInMonth([goal()], [dep(100), dep(-400)], '2026-12')).toBe(-300)
  })

  it('verlaagt je vrij te besteden geld na een extra storting', () => {
    const incomes = [{ id: 'i', name: 'Loon', amount: 2000, frequency: 'maandelijks' }] as never
    const plan = summarize(incomes, [], [goal()])
    const extra = summarize(incomes, [], [goal()], savingsInMonth([goal()], [dep(600)], '2026-12'))

    expect(plan.free).toBe(1900)
    expect(extra.free).toBe(1400)
    expect(extra.savings).toBe(600)
  })
})

describe('vooruitblik zonder dubbele storting', () => {
  it('telt je maandbedrag deze maand niet opnieuw als je het al stortte', () => {
    // 200 erin, 100 per maand; deze maand al gestort (zit in saved).
    expect(savedAfter(goal({ target: 0 }), 12, 100)).toBe(200 + 11 * 100)
    expect(savedAfter(goal({ target: 0 }), 12, 0)).toBe(200 + 12 * 100)
    expect(savedAfter(goal({ target: 0 }), 12)).toBe(200 + 12 * 100)
  })

  it('rekent met de rest van deze maand als je maar een deel stortte', () => {
    expect(savedAfter(goal({ target: 0 }), 1, 40)).toBe(260)
  })

  it('projectie per maand houdt rekening met wat al gestort is', () => {
    expect(savingsProjection([goal({ target: 0 })], 2, { pot: 100 })).toEqual([200, 200, 300])
  })

  it('verschuift de einddatum niet door een storting die al gebeurde', () => {
    // Nog 800 nodig, 100 per maand. Al gestort deze maand → 8 maanden na deze maand.
    expect(monthsToGoal(goal(), 100)).toBe(8)

    // Nog niet gestort → deze maand telt mee: 7 maanden na deze maand.
    expect(monthsToGoal(goal(), 0)).toBe(7)
    expect(expectedDate(goal(), new Date(2026, 11, 9), 0)).toBe('2027-07')
    expect(expectedDate(goal(), new Date(2026, 11, 9), 100)).toBe('2027-08')
  })

  it('een extra storting brengt je doel echt dichterbij', () => {
    // Je stortte deze maand 300 in plaats van 100: saved werd 400.
    expect(monthsToGoal(goal({ saved: 400 }), 300)).toBe(6)
  })
})

describe('hele procenten die samen 100 zijn', () => {
  it('rondt zo af dat het totaal klopt', async () => {
    const { wholeShares } = await import('../app/utils/incomeInsights')
    const parts = wholeShares([1410.53, 380, 111, 786.70], 2688.23)

    expect(parts.reduce((a, b) => a + b, 0)).toBe(100)
    expect(parts).toEqual([53, 14, 4, 29])
  })

  it('rondt gewoon af bij een tekort', async () => {
    const { wholeShares } = await import('../app/utils/incomeInsights')

    expect(wholeShares([800, 300, -100], 1000)).toEqual([80, 30, -10])
  })
})
