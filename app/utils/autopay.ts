import type { Expense, ExpenseCategory, MonthBudget, Transaction } from '../types/budget'

/**
 * Categorieën die een budget zijn dat je zelf opmaakt met kastickets (boodschappen, uitjes, tanken).
 * Die worden niet vanzelf als uitgegeven genoteerd, anders zouden ze dubbel tellen.
 */
export const BUDGET_CATEGORIES: ExpenseCategory[] = ['boodschappen', 'vrije-tijd', 'vervoer']

/** Gaat deze kost hoe dan ook van je rekening? Alles behalve budgetten; een krediet altijd. */
export function isAutoPay(expense: Pick<Expense, 'category' | 'credit'>): boolean {
  return Boolean(expense.credit) || !BUDGET_CATEGORIES.includes(expense.category)
}

/** Datum waarop een geplande kost als betaald telt: een extra op zijn eigen dag, een gewone kost op de 1e. */
export function payDate(month: MonthBudget, expense: Expense): string {
  const day = expense.extraId && expense.dueDay ? expense.dueDay : 1

  return `${month.month}-${String(day).padStart(2, '0')}`
}

/**
 * Kosten die vanzelf als uitgegeven tellen: bevestigd, niet wekelijks (die noteer je zelf),
 * geen budget, niet door jou uitgevinkt. Extra's enkel als ze één keer in de maand vallen.
 */
export function autoPayable(month: MonthBudget, extras: Expense[] = []): Expense[] {
  const skipped = new Set(month.notPaid ?? [])

  return [...month.expenses, ...extras.filter(e => e.dueDay)]
    .filter(e => isAutoPay(e) && !e.pending && e.frequency !== 'wekelijks' && e.amount > 0 && !skipped.has(e.id))
}

/**
 * Zet de automatische betalingen van een maand gelijk met je kosten (tot en met `today`, JJJJ-MM-DD):
 * - een bevestigde kost krijgt een automatische uitgave (op de 1e, een extra op zijn eigen dag);
 * - zo'n uitgave volgt de kost (bedrag, naam, categorie) zolang je ze zelf niet aanpaste;
 * - de uitgave van een verwijderde of uitgevinkte kost verdwijnt.
 * Geeft `null` als er niets verandert, zodat er geen onnodige opslag gebeurt.
 */
export function syncAutoPayments(month: MonthBudget, today: string, extras: Expense[] = []): Transaction[] | null {
  if (month.closedAt) return null
  const current = month.transactions ?? []
  const payable = new Map(autoPayable(month, extras).filter(e => payDate(month, e) <= today).map(e => [e.id, e]))
  const next: Transaction[] = []

  for (const tx of current) {
    if (!tx.auto) {
      next.push(tx)
      continue
    }

    const expense = tx.expenseId ? payable.get(tx.expenseId) : undefined

    if (expense) next.push({ ...tx, date: payDate(month, expense), amount: expense.amount, description: expense.name, category: expense.category })
  }

  const linked = new Set(next.map(tx => tx.expenseId).filter(Boolean))

  for (const expense of payable.values()) {
    if (linked.has(expense.id)) continue
    next.push({ id: `auto-${expense.id}`, date: payDate(month, expense), amount: expense.amount, description: expense.name, category: expense.category, expenseId: expense.id, auto: true })
  }

  return JSON.stringify(next) === JSON.stringify(current) ? null : next
}
