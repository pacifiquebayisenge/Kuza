import type { OverviewCardId, OverviewCards, RuleTargets, Settings } from '../types/budget'
import { isLocale } from './i18n'

export const defaultRule: RuleTargets = { needs: 50, wants: 30, savings: 20 }

/** Kaarten op het overzicht, in de volgorde waarin ze verschijnen. "Budget per categorie" staat standaard uit. */
export const overviewCardIds: OverviewCardId[] = ['pace', 'checkin', 'groceries', 'cash', 'history', 'level', 'budget', 'donut', 'rule', 'projection', 'upcoming', 'insights']

export function defaultOverview(): OverviewCards {
  return Object.fromEntries(overviewCardIds.map(id => [id, id !== 'budget'])) as OverviewCards
}

export function defaultSettings(): Settings {
  return { rule: { ...defaultRule }, weekStart: 'maandag', hideAmounts: false, language: 'nl', dismissedRecurring: [], dismissedChanges: [], haptics: true, sound: false, categories: [], overview: defaultOverview(), hiddenTiles: [], simple: false, tileOrder: {}, carryOver: true }
}

function normalizeOverview(input: unknown): OverviewCards {
  const base = defaultOverview()

  if (!input || typeof input !== 'object') return base

  for (const id of overviewCardIds) {
    const value = (input as Record<string, unknown>)[id]

    if (typeof value === 'boolean') base[id] = value
  }

  return base
}

/** Vult ontbrekende of ongeldige waarden aan, bv. uit een oudere back-up. */
export function normalizeSettings(input?: Partial<Settings> | null): Settings {
  const base = defaultSettings()

  if (!input || typeof input !== 'object') return base
  const rule = input.rule && validRule(input.rule) ? { ...input.rule } : base.rule

  return {
    rule,
    weekStart: input.weekStart === 'zondag' ? 'zondag' : 'maandag',
    hideAmounts: input.hideAmounts === true,
    language: isLocale(input.language) ? input.language : 'nl',
    dismissedRecurring: Array.isArray(input.dismissedRecurring) ? input.dismissedRecurring.filter(k => typeof k === 'string') : [],
    dismissedChanges: Array.isArray(input.dismissedChanges) ? input.dismissedChanges.filter(k => typeof k === 'string') : [],
    haptics: input.haptics !== false,
    sound: input.sound === true,
    categories: Array.isArray(input.categories) ? input.categories.filter(c => c && typeof c.id === 'string') : [],
    overview: normalizeOverview(input.overview),
    hiddenTiles: Array.isArray(input.hiddenTiles) ? [...new Set(input.hiddenTiles.filter(k => typeof k === 'string' && k.includes(':')))] : [],
    simple: input.simple === true,
    tileOrder: normalizeTileOrder(input.tileOrder),
    carryOver: input.carryOver !== false,
  }
}

function normalizeTileOrder(input: unknown): Record<string, string[]> {
  if (!input || typeof input !== 'object') return {}

  return Object.fromEntries(Object.entries(input as Record<string, unknown>)
    .filter(([, ids]) => Array.isArray(ids))
    .map(([page, ids]) => [page, [...new Set((ids as unknown[]).filter((id): id is string => typeof id === 'string'))]]))
}

/** Een verdeling is geldig als elk deel tussen 0 en 100 ligt en alles samen 100 % is. */
export function validRule(rule: RuleTargets): boolean {
  const parts = [rule.needs, rule.wants, rule.savings]

  return parts.every(p => Number.isFinite(p) && p >= 0 && p <= 100) && Math.round(parts.reduce((a, b) => a + b, 0)) === 100
}

export function ruleName(rule: RuleTargets): string {
  return `${rule.needs}/${rule.wants}/${rule.savings}`
}

/** Bekende verdelingen om snel uit te kiezen. */
export const rulePresets: RuleTargets[] = [
  { needs: 50, wants: 30, savings: 20 },
  { needs: 60, wants: 20, savings: 20 },
  { needs: 70, wants: 20, savings: 10 },
  { needs: 50, wants: 20, savings: 30 },
]
