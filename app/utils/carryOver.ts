import type { BudgetState, MonthKey } from '~/types/budget'
import { roundCents, savingsInMonth, summarize } from './budget'
import { effectiveMonth } from './extras'
import { shiftMonth } from './months'
import { categoryBudgets } from './transactions'

/**
 * Overschot van vorige maand. Aan het begin van een nieuwe maand vraagt Kuza wat je doet
 * met wat er eind vorige maand nog vrij te besteden was (alleen als dat positief is):
 *
 * - meenemen: het komt bij je vrij te besteden geld van deze maand;
 * - sparen: het gaat meteen in een spaarpot (het komt erbij én gaat er als storting af);
 * - niet meenemen: het is al op of staat ergens anders.
 *
 * Het telt nooit als inkomen, zodat je inkomensgrafieken en "dit jaar verdiend" niet dubbel
 * tellen. Je keuze staat op de maand waar het geld overbleef (MonthBudget.carry). Omdat je
 * elke maand zelf bevestigt, stapelt er niets op zonder dat je het ziet.
 */

type CarryState = Pick<BudgetState, 'months' | 'extras' | 'goals' | 'deposits' | 'settings'>

/** Per toestand onthouden, want elke maand vraagt (via de vorige) alle maanden ervoor op. */
const cache = new WeakMap<object, Map<string, number>>()

/** Wat er op het einde van een maand nog vrij te besteden was (met het overschot dat zij zelf meekreeg). */
export function leftAtEnd(state: CarryState, month: MonthKey, today: MonthKey): number {
  let memo = cache.get(state)

  if (!memo) {
    memo = new Map()
    cache.set(state, memo)
  }

  const key = `${month}|${today}`
  const known = memo.get(key)

  if (known !== undefined) return known

  const effective = effectiveMonth(state, month)
  let left = 0

  if (effective) {
    const summary = summarize(effective.incomes, effective.expenses, state.goals, savingsInMonth(state.goals, state.deposits, month))

    const outsidePlan = state.settings?.simple
      ? 0
      : categoryBudgets(effective).reduce((sum, b) => sum + Math.max(0, b.spent - b.budget), 0)

    left = roundCents(summary.free + carriedInto(state, month, today) - outsidePlan)
  }

  memo.set(key, left)

  return left
}

/** Hoeveel er van vorige maand naar `month` meeging: wat je koos (meenemen of sparen), anders niets. */
export function carriedInto(state: CarryState, month: MonthKey, today: MonthKey): number {
  const previous = shiftMonth(month, -1)
  const decision = state.months[previous]?.carry

  // Vorige maand moet voorbij zijn (dus niet de lopende maand).
  if (previous >= today || !decision || decision.choice === 'nee') return 0

  return Math.max(0, decision.amount)
}

/**
 * Moet Kuza nu vragen wat je doet met het overschot van vorige maand? Geeft het bedrag dat
 * overbleef, of 0 als er niets te vragen valt (al gekozen, niets over, niets ingevuld).
 */
export function pendingCarry(state: CarryState, today: MonthKey): number {
  if (state.settings?.carryOver === false) return 0
  const previous = shiftMonth(today, -1)
  const month = state.months[previous]

  if (!month || month.carry) return 0

  return Math.max(0, leftAtEnd(state, previous, today))
}
