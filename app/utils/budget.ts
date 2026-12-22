import type { Deposit, Expense, ExpenseCategory, Frequency, Income, MonthKey, RuleTargets, SavingsGoal } from '../types/budget'
import { categoryLabel } from './categories'
import { defaultRule } from './settings'

/** Rondt af op centen zodat optellingen geen 0,30000000004 opleveren. */
export function roundCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

/** Hoe vaak een wekelijkse bron in een maand valt, vanaf de eerste dag `firstDay`. */
export function weeklyCount(month: string, firstDay = 1): number {
  const [year, monthNumber] = month.split('-').map(Number)
  const last = new Date(year!, monthNumber!, 0).getDate()
  const start = Math.min(Math.max(1, firstDay), last)

  return Math.floor((last - start) / 7) + 1
}

/**
 * Wat een bron in een maand oplevert of kost. Het volledige bedrag telt telkens:
 * wekelijks = bedrag × aantal keer in die maand, de rest = één keer het bedrag.
 * Zonder maand rekenen we een wekelijkse bron als gemiddeld 52/12 keer.
 */
export function toMonthly(amount: number, frequency: Frequency, month?: string, dueDay?: number): number {
  if (frequency !== 'wekelijks') return roundCents(amount)

  return roundCents(month ? amount * weeklyCount(month, dueDay) : (amount * 52) / 12)
}

export function monthlyTotal(items: Array<Pick<Income, 'amount' | 'frequency'>>): number {
  return roundCents(items.reduce((sum, item) => sum + toMonthly(item.amount, item.frequency), 0))
}

export function monthlySavings(goals: SavingsGoal[]): number {
  return roundCents(goals.reduce((sum, goal) => sum + goal.monthly, 0))
}

/**
 * Wat je in een maand echt opzijzet, per spaarpot: je geplande maandbedrag, of meer als je al meer
 * stortte. Geld dat je die maand uit een pot haalde, komt terug bij je vrij te besteden geld.
 * Zonder stortingen (bv. een maand die nog moet komen) is dit gewoon je plan.
 */
export function savingsInMonth(goals: SavingsGoal[], deposits: Deposit[], month: MonthKey): number {
  return roundCents(goals.reduce((sum, goal) => {
    const own = deposits.filter(d => d.goalId === goal.id && d.month === month)
    const added = own.reduce((total, d) => total + Math.max(0, d.amount), 0)
    const taken = own.reduce((total, d) => total + Math.max(0, -d.amount), 0)

    return sum + Math.max(goal.monthly, added) - taken
  }, 0))
}

export interface MonthSummary {
  income: number
  expenses: number
  savings: number

  /** Wat overblijft na kosten en sparen (met het overschot van vorige maand). */
  free: number

  /** Overschot van vorige maand dat in `free` zit (zie carryOver.ts). */
  carried?: number

  /** Deel van het inkomen dat naar sparen gaat (0–100). */
  savingsRate: number
}

/** `savings`: wat je die maand opzijzet (zie savingsInMonth); standaard je geplande maandbedragen. */
export function summarize(incomes: Income[], expenses: Expense[], goals: SavingsGoal[], savings = monthlySavings(goals)): MonthSummary {
  const income = monthlyTotal(incomes)
  const costs = monthlyTotal(expenses)

  return {
    income,
    expenses: costs,
    savings,
    free: roundCents(income - costs - savings),
    savingsRate: income > 0 ? roundCents((savings / income) * 100) : 0,
  }
}

export interface CategoryTotal {
  category: ExpenseCategory
  label: string
  amount: number
  share: number
}

/** Kosten per categorie, grootste eerst, met hun aandeel in procent. */
export function totalsByCategory(expenses: Expense[]): CategoryTotal[] {
  const totals = new Map<ExpenseCategory, number>()

  for (const expense of expenses) {
    const current = totals.get(expense.category) ?? 0

    totals.set(expense.category, current + toMonthly(expense.amount, expense.frequency))
  }

  const all = [...totals.values()].reduce((a, b) => a + b, 0)

  return [...totals.entries()]
    .map(([category, amount]) => ({
      category,
      label: categoryLabel(category),
      amount: roundCents(amount),
      share: all > 0 ? roundCents((amount / all) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount)
}

export interface RuleSplit {

  /** Jouw gekozen verdeling, standaard 50/30/20. */
  targets: RuleTargets
  needs: number
  wants: number
  savings: number

  /** Percentages van het inkomen. */
  needsPct: number
  wantsPct: number
  savingsPct: number
}

/** Vergelijkt je budget met je verdeling (standaard de 50/30/20-vuistregel). */
export function ruleSplit(incomes: Income[], expenses: Expense[], goals: SavingsGoal[], targets: RuleTargets = defaultRule, savings = monthlySavings(goals)): RuleSplit {
  const income = monthlyTotal(incomes)
  const needs = monthlyTotal(expenses.filter(e => e.essential))
  const wants = monthlyTotal(expenses.filter(e => !e.essential))
  const pct = (value: number) => (income > 0 ? roundCents((value / income) * 100) : 0)

  return { targets, needs, wants, savings, needsPct: pct(needs), wantsPct: pct(wants), savingsPct: pct(savings) }
}
