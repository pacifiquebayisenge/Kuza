import type { BudgetState } from '../types/budget'

/** Controleert of geïmporteerde of opgeslagen data bruikbaar is. */
export function isBudgetState(value: unknown): value is BudgetState {
  if (!value || typeof value !== 'object') return false
  const data = value as Record<string, unknown>
  const profile = data.profile as Record<string, unknown> | undefined
  return Boolean(
    profile
    && typeof profile.firstName === 'string'
    && typeof profile.lastName === 'string'
    && Array.isArray(data.incomes)
    && Array.isArray(data.expenses)
    && Array.isArray(data.goals),
  )
}

export function parseBudget(json: string): BudgetState | null {
  try {
    const data: unknown = JSON.parse(json)
    return isBudgetState(data) ? data : null
  }
  catch {
    return null
  }
}

export function serializeBudget(state: BudgetState): string {
  return JSON.stringify(state, null, 2)
}
