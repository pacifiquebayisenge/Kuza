import type { Expense, MonthBudget, MonthKey, Transaction } from '../types/budget'
import { defaultEssential } from './categories'

/**
 * Eenvoudige modus aan: wat je bij Uitgaves noteerde, wordt een eenmalige kost in dezelfde maand.
 * Betalingen van vaste kosten blijven staan: die kost bestaat al.
 */
export function logsToCosts(months: Record<MonthKey, MonthBudget>): Record<MonthKey, MonthBudget> {
  const result: Record<MonthKey, MonthBudget> = {}

  for (const [key, month] of Object.entries(months)) {
    const moving = (month.transactions ?? []).filter(tx => !tx.expenseId)

    if (moving.length === 0) {
      result[key] = month
      continue
    }

    const costs: Expense[] = moving.map(tx => ({
      id: `exp-${tx.id}`,
      name: tx.description,
      amount: tx.amount,
      frequency: 'eenmalig',
      category: tx.category,
      essential: defaultEssential(tx.category),
      ...(tx.note ? { note: tx.note } : {}),
      fromLog: { id: tx.id, date: tx.date },
    }))

    result[key] = {
      ...month,
      expenses: [...month.expenses, ...costs],
      transactions: (month.transactions ?? []).filter(tx => tx.expenseId),
    }
  }

  return result
}

/** Eenvoudige modus uit: die kosten gaan terug naar Uitgaves, met wat je er intussen aan wijzigde. */
export function costsToLogs(months: Record<MonthKey, MonthBudget>): Record<MonthKey, MonthBudget> {
  const result: Record<MonthKey, MonthBudget> = {}

  for (const [key, month] of Object.entries(months)) {
    const moved = month.expenses.filter(expense => expense.fromLog)

    if (moved.length === 0) {
      result[key] = month
      continue
    }

    const logs: Transaction[] = moved.map(expense => ({
      id: expense.fromLog!.id,
      date: expense.fromLog!.date,
      amount: expense.amount,
      description: expense.name,
      category: expense.category,
      ...(expense.note ? { note: expense.note } : {}),
    }))

    result[key] = {
      ...month,
      expenses: month.expenses.filter(expense => !expense.fromLog),
      transactions: [...(month.transactions ?? []), ...logs].sort((a, b) => a.date.localeCompare(b.date)),
    }
  }

  return result
}
