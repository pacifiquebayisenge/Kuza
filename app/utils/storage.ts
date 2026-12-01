import type { BudgetState, BudgetView } from '../types/budget'
import { monthKey } from './months'

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function hasProfile(data: Record<string, unknown>): boolean {
  const profile = data.profile
  return isObject(profile) && typeof profile.firstName === 'string' && typeof profile.lastName === 'string'
}

/** Controleert of geïmporteerde of opgeslagen data bruikbaar is (huidige versie). */
export function isBudgetState(value: unknown): value is BudgetState {
  if (!isObject(value)) return false
  return value.version === 2
    && hasProfile(value)
    && isObject(value.months)
    && Array.isArray(value.goals)
    && Array.isArray(value.deposits)
}

/** Formaat van de eerste versie, zonder maanden. */
export function isLegacyState(value: unknown): value is BudgetView {
  if (!isObject(value)) return false
  return hasProfile(value) && Array.isArray(value.incomes) && Array.isArray(value.expenses) && Array.isArray(value.goals)
}

/** Zet een oude back-up om: de bronnen worden de bronnen van de huidige maand. */
export function migrateLegacy(legacy: BudgetView, today = new Date()): BudgetState {
  const month = monthKey(today)
  return {
    version: 2,
    profile: { ...legacy.profile, bufferMonths: legacy.profile.bufferMonths ?? 3 },
    months: { [month]: { month, incomes: legacy.incomes, expenses: legacy.expenses } },
    goals: legacy.goals,
    deposits: [],
    loans: [],
    extras: [],
    game: { celebrated: [] },
  }
}

export function parseBudget(json: string, today = new Date()): BudgetState | null {
  try {
    const data: unknown = JSON.parse(json)
    if (isBudgetState(data)) {
      return {
        ...data,
        loans: Array.isArray(data.loans) ? data.loans : [],
        extras: Array.isArray(data.extras) ? data.extras : [],
        game: isObject(data.game) ? data.game : { celebrated: [] },
      }
    }
    if (isLegacyState(data)) return migrateLegacy(data, today)
    return null
  }
  catch {
    return null
  }
}

export function serializeBudget(state: BudgetState): string {
  return JSON.stringify(state, null, 2)
}
