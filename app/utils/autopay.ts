import type { Expense, MonthBudget, Transaction } from '../types/budget'

/** Betaaldag van een vaste kost in deze maand (JJJJ-MM-DD). */
export function dueDate(month: MonthBudget, expense: Expense): string {
  const [y, m] = month.month.split('-').map(Number)
  const lastDay = new Date(y!, m!, 0).getDate()
  const day = Math.min(Math.max(1, expense.dueDay ?? 1), lastDay)
  return `${month.month}-${String(day).padStart(2, '0')}`
}

/**
 * Vaste kosten die vanzelf van je rekening gaan: met een betaaldag, bevestigd en niet door jou uitgevinkt.
 * Een kost zonder betaaldag (zoals "Boodschappen € 300") is een budget dat je zelf opmaakt, geen afschrijving.
 * Wekelijkse kosten noteer je ook zelf.
 */
export function autoPayable(month: MonthBudget): Expense[] {
  const skipped = new Set(month.notPaid ?? [])
  return month.expenses.filter(e => e.dueDay && !e.pending && e.frequency !== 'wekelijks' && e.amount > 0 && !skipped.has(e.id))
}

/**
 * Zet de automatische betalingen van een maand gelijk met je vaste kosten, tot en met `today` (JJJJ-MM-DD):
 * - een vaste kost waarvan de betaaldag gekomen is, krijgt een automatische uitgave;
 * - een automatische uitgave volgt de kost (bedrag, naam, categorie, dag) zolang je ze zelf niet aanpaste;
 * - een automatische uitgave van een verwijderde, uitgevinkte of nog niet vervallen kost verdwijnt.
 * Geeft `null` als er niets verandert, zodat er geen onnodige opslag gebeurt.
 */
export function syncAutoPayments(month: MonthBudget, today: string): Transaction[] | null {
  if (month.closedAt) return null
  const current = month.transactions ?? []
  const payable = new Map(autoPayable(month).map(e => [e.id, e]))
  const next: Transaction[] = []

  for (const tx of current) {
    if (!tx.auto) {
      next.push(tx)
      continue
    }
    const expense = tx.expenseId ? payable.get(tx.expenseId) : undefined
    if (!expense) continue
    const date = dueDate(month, expense)
    if (date > today) continue
    next.push({ ...tx, date, amount: expense.amount, description: expense.name, category: expense.category })
  }

  const linked = new Set(next.map(tx => tx.expenseId).filter(Boolean))
  for (const expense of payable.values()) {
    const date = dueDate(month, expense)
    if (linked.has(expense.id) || date > today) continue
    next.push({ id: `auto-${month.month}-${expense.id}`, date, amount: expense.amount, description: expense.name, category: expense.category, expenseId: expense.id, auto: true })
  }

  return JSON.stringify(next) === JSON.stringify(current) ? null : next
}
