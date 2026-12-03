import type { BudgetState, MonthKey } from '../types/budget'
import { monthlyTotal, roundCents } from './budget'
import { depositedIn } from './game'
import { effectiveMonth } from './extras'
import { shiftMonth } from './months'

export interface MonthPoint {
  month: MonthKey
  income: number
  expenses: number

  /** Effectief gestort in spaarpotten. */
  saved: number

  /** Inkomen min kosten min wat je stortte. */
  rest: number
  hasData: boolean
}

/** Cijfers van de laatste `count` maanden tot en met `until`, oudste eerst. */
export function monthHistory(state: BudgetState, until: MonthKey, count = 6): MonthPoint[] {
  const points: MonthPoint[] = []

  for (let offset = count - 1; offset >= 0; offset--) {
    const key = shiftMonth(until, -offset)
    const month = effectiveMonth(state, key)
    const income = month ? monthlyTotal(month.incomes) : 0
    const expenses = month ? monthlyTotal(month.expenses) : 0
    const saved = depositedIn(state, key)

    points.push({
      month: key,
      income,
      expenses,
      saved,
      rest: roundCents(income - expenses - saved),
      hasData: Boolean(month && month.incomes.length + month.expenses.length > 0),
    })
  }

  return points
}
