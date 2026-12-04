import type { BudgetState, ExpenseCategory } from '../types/budget'
import { monthlyTotal, roundCents, toMonthly } from './budget'
import { categoryLabel } from './categories'
import { effectiveMonth } from './extras'
import { depositedIn } from './game'
import { spentTotal } from './transactions'

export interface YearMonth {
  month: string
  income: number
  planned: number

  /** Echt uitgegeven volgens je logboek; valt terug op het geplande bedrag als je niets logde. */
  spent: number
  logged: boolean
  saved: number
  hasData: boolean
}

export interface CategoryTrend {
  category: ExpenseCategory
  label: string

  /** Bedrag per maand (jan → dec). */
  values: number[]
  total: number
}

export interface YearOverview {
  year: number
  months: YearMonth[]
  income: number
  spent: number
  saved: number

  /** Inkomen min uitgaven min sparen. */
  rest: number
  savingsRate: number
  activeMonths: number
  priciest: YearMonth | null
  cheapest: YearMonth | null
  categories: CategoryTrend[]
}

/**
 * Alle cijfers van één kalenderjaar. De lopende maand (`currentMonth`) telt mee in de totalen,
 * maar niet voor "duurste" en "zuinigste" maand, want die is nog niet voorbij.
 */
export function yearOverview(state: BudgetState, year: number, currentMonth = '', ignoreLogs = false): YearOverview {
  const trends = new Map<ExpenseCategory, number[]>()

  const months: YearMonth[] = Array.from({ length: 12 }, (_, index) => {
    const key = `${year}-${String(index + 1).padStart(2, '0')}`
    const data = effectiveMonth(state, key)
    const transactions = ignoreLogs ? [] : data?.transactions ?? []
    const logged = transactions.length > 0
    const planned = data ? monthlyTotal(data.expenses) : 0

    // Per categorie: echt uitgegeven als er gelogd werd, anders gepland.
    const add = (category: ExpenseCategory, amount: number) => {
      const values = trends.get(category) ?? Array.from({ length: 12 }, () => 0)

      values[index] = roundCents(values[index]! + amount)
      trends.set(category, values)
    }

    if (logged) transactions.forEach(t => add(t.category, t.amount))
    else data?.expenses.forEach(e => add(e.category, toMonthly(e.amount, e.frequency)))

    return {
      month: key,
      income: data ? monthlyTotal(data.incomes) : 0,
      planned,
      spent: logged ? spentTotal(transactions) : planned,
      logged,
      saved: depositedIn(state, key),
      hasData: Boolean(data && data.incomes.length + data.expenses.length > 0),
    }
  })

  const active = months.filter(m => m.hasData)
  const sum = (pick: (m: YearMonth) => number) => roundCents(months.reduce((total, m) => total + pick(m), 0))
  const income = sum(m => m.income)
  const spent = sum(m => m.spent)
  const saved = sum(m => m.saved)
  const finished = active.filter(m => !currentMonth || m.month < currentMonth)
  const bySpent = [...finished].sort((a, b) => b.spent - a.spent)

  return {
    year,
    months,
    income,
    spent,
    saved,
    rest: roundCents(income - spent - saved),
    savingsRate: income > 0 ? roundCents((saved / income) * 100) : 0,
    activeMonths: active.length,
    priciest: bySpent[0] ?? null,
    cheapest: bySpent.length > 1 ? bySpent.at(-1)! : null,
    categories: [...trends.entries()]
      .map(([category, values]) => ({ category, label: categoryLabel(category), values, total: roundCents(values.reduce((a, b) => a + b, 0)) }))
      .sort((a, b) => b.total - a.total),
  }
}

/** Jaren waarvoor er gegevens zijn, nieuwste eerst. */
export function availableYears(state: BudgetState, currentYear: number): number[] {
  const years = new Set<number>([currentYear, ...Object.keys(state.months).map(key => Number(key.slice(0, 4)))])

  return [...years].sort((a, b) => b - a)
}
