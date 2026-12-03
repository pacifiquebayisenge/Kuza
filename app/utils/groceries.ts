import type { MonthBudget, MonthKey } from '../types/budget'

/** Boodschappen zijn geen kost meer: je noteert ze als uitgave, van je vrij te besteden geld. */
export const GROCERIES = 'boodschappen'

/**
 * Haalt boodschappen uit de kosten van maanden die nog open staan.
 * Afgesloten maanden blijven zoals ze waren, zodat je geschiedenis klopt.
 */
export function dropGroceryCosts(months: Record<MonthKey, MonthBudget>): Record<MonthKey, MonthBudget> {
  for (const month of Object.values(months)) {
    if (month.closedAt) continue

    if (month.expenses.some(e => e.category === GROCERIES)) {
      month.expenses = month.expenses.filter(e => e.category !== GROCERIES)
    }
  }

  return months
}

/** Of er deze maand al boodschappen genoteerd zijn. */
export function hasGroceries(month: Pick<MonthBudget, 'transactions'> | undefined): boolean {
  return (month?.transactions ?? []).some(tx => tx.category === GROCERIES)
}
