import type { BudgetView } from '../app/types/budget'
import { createDemoState } from '../app/utils/demo'
import { monthKey } from '../app/utils/months'

/** Vaste datum zodat de tests elke dag hetzelfde resultaat geven: 10 december 2026. */
export const TODAY = new Date(2026, 11, 10)

export const THIS_MONTH = monthKey(TODAY)

/** Bedragen gebruiken een vaste spatie; voor leesbare tests maken we er een gewone spatie van. */
export function plain(text: string): string {
  return text.replace(/ /g, ' ')
}

/** De demo voor één maand, zoals de rekenfuncties ze krijgen. */
export function demoView(month = THIS_MONTH): BudgetView {
  const state = createDemoState(TODAY)
  const data = state.months[month]!

  return { profile: state.profile, incomes: data.incomes, expenses: data.expenses, goals: state.goals }
}

/** Dezelfde vaste dag als JJJJ-MM-DD. */
export const DAY = '2026-12-10'
