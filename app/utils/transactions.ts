import type { Expense, ExpenseCategory, MonthBudget, Transaction } from '../types/budget'
import { roundCents, toMonthly } from './budget'
import { categoryLabel } from './categories'
import { formatDayMonth, weekdayName } from './format'
import { isAutoPay } from './autopay'

export function spentTotal(transactions: Transaction[]): number {
  return roundCents(transactions.reduce((sum, t) => sum + t.amount, 0))
}

export type BudgetStatus = 'ok' | 'bijna' | 'over' | 'geen-budget'

export interface CategoryBudget {
  category: ExpenseCategory
  label: string

  /** Gepland voor deze maand (uit je kosten). */
  budget: number
  spent: number
  remaining: number

  /** 0–… procent van het budget dat op is. */
  percent: number
  status: BudgetStatus
}

function statusFor(budget: number, spent: number): BudgetStatus {
  if (budget <= 0) return spent > 0 ? 'geen-budget' : 'ok'
  if (spent > budget + 0.005) return 'over'

  // Precies op (bv. een betaalde vaste kost) is geen waarschuwing waard.
  if (Math.abs(budget - spent) < 0.01) return 'ok'
  if (spent >= budget * 0.8) return 'bijna'

  return 'ok'
}

/**
 * Vergelijkt per categorie wat je plande met wat je echt uitgaf.
 * Volgorde: eerst wat over budget is, daarna wat bijna op is.
 */
export function categoryBudgets(month: Pick<MonthBudget, 'expenses' | 'transactions'> | undefined): CategoryBudget[] {
  if (!month) return []
  const budgets = new Map<ExpenseCategory, number>()

  for (const expense of month.expenses) {
    budgets.set(expense.category, (budgets.get(expense.category) ?? 0) + toMonthly(expense.amount, expense.frequency))
  }

  const spent = new Map<ExpenseCategory, number>()

  for (const t of month.transactions ?? []) {
    spent.set(t.category, (spent.get(t.category) ?? 0) + t.amount)
  }

  const categories = new Set<ExpenseCategory>([...budgets.keys(), ...spent.keys()])
  const order: BudgetStatus[] = ['over', 'geen-budget', 'bijna', 'ok']

  return [...categories]
    .map((category) => {
      const budget = roundCents(budgets.get(category) ?? 0)
      const used = roundCents(spent.get(category) ?? 0)

      return {
        category,
        label: categoryLabel(category),
        budget,
        spent: used,
        remaining: roundCents(budget - used),
        percent: budget > 0 ? Math.round((used / budget) * 100) : used > 0 ? 100 : 0,
        status: statusFor(budget, used),
      }
    })
    .sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status) || b.budget - a.budget)
}

/** Vaste kosten (met een betaaldag) en of ze deze maand al betaald zijn. */
export interface FixedPayment {
  expense: Expense
  paid: boolean

  /** Vanzelf als betaald genoteerd op de betaaldag. */
  auto: boolean

  /** Door jou uitgevinkt: wordt niet vanzelf betaald. */
  skipped: boolean

  /** Nog niet bevestigd voor deze maand: komt bij Uitgaves zodra je bevestigt. */
  pending: boolean
}

/** Kosten die vanzelf als uitgegeven tellen (geen budgetten, niet wekelijks), grootste eerst. */
export function fixedPayments(month: MonthBudget | undefined, extras: Expense[] = []): FixedPayment[] {
  if (!month) return []
  const linked = new Map((month.transactions ?? []).filter(t => t.expenseId).map(t => [t.expenseId!, t]))
  const skipped = new Set(month.notPaid ?? [])

  return [...month.expenses, ...extras.filter(e => e.dueDay)]
    .filter(e => isAutoPay(e) && e.frequency !== 'wekelijks')
    .sort((a, b) => b.amount - a.amount)
    .map(expense => ({ expense, paid: linked.has(expense.id), auto: linked.get(expense.id)?.auto === true, skipped: skipped.has(expense.id), pending: expense.pending === true }))
}

export interface DayGroup {
  date: string
  total: number
  items: Transaction[]
}

/** Transacties per dag, nieuwste dag eerst. */
export function groupByDay(transactions: Transaction[]): DayGroup[] {
  const groups = new Map<string, Transaction[]>()

  for (const t of transactions) groups.set(t.date, [...(groups.get(t.date) ?? []), t])

  return [...groups.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, items]) => ({ date, total: spentTotal(items), items }))
}

/** "2026-12-04" → "vrijdag 4 december" */
export function formatDay(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  const day = new Date(y!, m! - 1, d!)

  return `${weekdayName(day.getDay())} ${formatDayMonth(d!, m! - 1)}`
}

/** Vandaag als JJJJ-MM-DD (lokale tijd). */
export function isoDay(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export interface QuickPick {
  description: string
  category: ExpenseCategory

  /** Laatst betaalde bedrag, als voorstel. */
  amount: number
  count: number
}

/**
 * Je meest genoteerde uitgaven (zonder vaste kosten), als snelkeuze:
 * één tik vult omschrijving, categorie en het laatste bedrag in.
 */
export function quickPicks(months: MonthBudget[], limit = 6): QuickPick[] {
  const picks = new Map<string, QuickPick & { last: string }>()

  for (const month of months) {
    for (const t of month.transactions ?? []) {
      if (t.expenseId) continue
      const key = t.description.trim().toLowerCase()

      if (!key) continue
      const existing = picks.get(key)

      if (!existing) {
        picks.set(key, { description: t.description.trim(), category: t.category, amount: t.amount, count: 1, last: t.date })
        continue
      }

      existing.count++

      if (t.date >= existing.last) {
        existing.last = t.date
        existing.amount = t.amount
        existing.category = t.category
      }
    }
  }

  return [...picks.values()]
    .sort((a, b) => b.count - a.count || b.last.localeCompare(a.last))
    .slice(0, limit)
    .map(({ last: _last, ...pick }) => pick)
}
