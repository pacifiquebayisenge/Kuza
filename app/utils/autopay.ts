import type { Expense, ExpenseCategory, MonthBudget, Transaction } from '../types/budget'

/**
 * Categorieën die meestal een budget zijn dat je zelf opmaakt (kastickets, tanken, uitjes),
 * en dus niet vanzelf van je rekening gaan.
 */
const BUDGET_CATEGORIES: ExpenseCategory[] = ['boodschappen', 'vrije-tijd', 'vervoer', 'overig']

/** Standaard: vaste lasten (wonen, energie, abonnementen, …) en kredieten gaan vanzelf; budgetten niet. */
export function defaultAutoPay(category: ExpenseCategory): boolean {
  return !BUDGET_CATEGORIES.includes(category) && !category.startsWith('eigen-')
}

/** Gaat deze kost vanzelf van je rekening? Je eigen keuze, anders de standaard van de categorie. Kredieten altijd. */
export function isAutoPay(expense: Expense): boolean {
  if (expense.credit) return true
  return expense.autoPay ?? defaultAutoPay(expense.category)
}

/** Een automatische betaling staat op de 1e van de maand. */
export function autoPayDate(month: MonthBudget): string {
  return `${month.month}-01`
}

/**
 * Vaste kosten die vanzelf van je rekening gaan: bevestigd, niet wekelijks
 * (wekelijkse kosten noteer je zelf), niet door jou uitgevinkt.
 */
export function autoPayable(month: MonthBudget): Expense[] {
  const skipped = new Set(month.notPaid ?? [])
  return month.expenses.filter(e => isAutoPay(e) && !e.pending && e.frequency !== 'wekelijks' && e.amount > 0 && !skipped.has(e.id))
}

/**
 * Zet de automatische betalingen van een maand gelijk met je vaste kosten:
 * - een bevestigde vaste kost die vanzelf afgaat, krijgt een automatische uitgave op de 1e;
 * - zo'n uitgave volgt de kost (bedrag, naam, categorie) zolang je ze zelf niet aanpaste;
 * - de uitgave van een verwijderde of uitgevinkte kost verdwijnt.
 * Geeft `null` als er niets verandert, zodat er geen onnodige opslag gebeurt.
 */
export function syncAutoPayments(month: MonthBudget): Transaction[] | null {
  if (month.closedAt) return null
  const current = month.transactions ?? []
  const payable = new Map(autoPayable(month).map(e => [e.id, e]))
  const date = autoPayDate(month)
  const next: Transaction[] = []

  for (const tx of current) {
    if (!tx.auto) {
      next.push(tx)
      continue
    }
    const expense = tx.expenseId ? payable.get(tx.expenseId) : undefined
    if (expense) next.push({ ...tx, date, amount: expense.amount, description: expense.name, category: expense.category })
  }

  const linked = new Set(next.map(tx => tx.expenseId).filter(Boolean))
  for (const expense of payable.values()) {
    if (linked.has(expense.id)) continue
    next.push({ id: `auto-${month.month}-${expense.id}`, date, amount: expense.amount, description: expense.name, category: expense.category, expenseId: expense.id, auto: true })
  }

  return JSON.stringify(next) === JSON.stringify(current) ? null : next
}
