import type { BudgetState, ExpenseCategory } from '../types/budget'
import { roundCents, toMonthly } from './budget'
import { categoryLabel } from './categories'
import { effectiveMonth } from './extras'
import { monthSucceeded, spendCalendar } from './game'
import { monthReport } from './report'
import { isoDay } from './transactions'

/** Je jaar in cijfers, voor het jaarverhaal. */
export interface YearReport {
  year: number

  /** Maanden met gegevens. */
  months: string[]
  income: number
  saved: number
  rest: number
  savingsRate: number
  questXp: number

  /** De maand waarin je het meeste overhield. */
  bestMonth: { month: string, rest: number } | null
  topCategory: { category: ExpenseCategory, label: string, amount: number } | null

  /** Dagen zonder uitgaves buiten je vaste kosten, en de langste reeks daarvan. */
  quietDays: number
  longestQuiet: number
  successfulMonths: number
}

export function yearReport(state: BudgetState, year: number, now = new Date()): YearReport {
  const day = isoDay(now)
  const months = Object.keys(state.months).filter(key => key.startsWith(`${year}-`)).sort()
  const reports = months.map(key => monthReport(state, key, now))
  const sum = (pick: (r: typeof reports[number]) => number) => roundCents(reports.reduce((total, r) => total + pick(r), 0))

  const income = sum(r => r.income)
  const saved = sum(r => r.saved)

  // Een lopende maand is nog niet af: die kan nog geen beste maand zijn.
  const best = reports.filter(r => r.month < day.slice(0, 7)).sort((a, b) => b.rest - a.rest)[0]

  // Waar ging het meeste naartoe: wat je echt uitgaf, of je plan als je die maand niets noteerde.
  const byCategory = new Map<ExpenseCategory, number>()

  for (const key of months) {
    const month = effectiveMonth(state, key)

    if (!month) continue
    const logged = (month.transactions ?? []).length > 0

    if (logged) for (const tx of month.transactions ?? []) byCategory.set(tx.category, (byCategory.get(tx.category) ?? 0) + tx.amount)
    else for (const e of month.expenses) byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + toMonthly(e.amount, e.frequency, key, e.dueDay))
  }

  const [topId, topAmount] = [...byCategory.entries()].sort((a, b) => b[1] - a[1])[0] ?? []

  // Stille dagen, dag na dag doorheen het jaar.
  const days = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`).flatMap(key => spendCalendar(state, key, day))
  let run = 0
  let longestQuiet = 0

  for (const d of days) {
    run = d.state === 'vrij' ? run + 1 : 0
    longestQuiet = Math.max(longestQuiet, run)
  }

  return {
    year,
    months,
    income,
    saved,
    rest: sum(r => r.rest),
    savingsRate: income > 0 ? Math.round((saved / income) * 100) : 0,
    questXp: sum(r => r.questXp),
    bestMonth: best && best.rest > 0 ? { month: best.month, rest: best.rest } : null,
    topCategory: topId ? { category: topId, label: categoryLabel(topId), amount: roundCents(topAmount!) } : null,
    quietDays: days.filter(d => d.state === 'vrij').length,
    longestQuiet,
    successfulMonths: months.filter(key => monthSucceeded(state, key)).length,
  }
}
