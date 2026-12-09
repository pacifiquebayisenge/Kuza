import type { BudgetState, ExpenseCategory, MonthKey } from '../types/budget'
import { monthlySavings, monthlyTotal, roundCents, savingsInMonth } from './budget'
import { categoryLabel } from './categories'
import { effectiveMonth } from './extras'
import { categoryChanges } from './changes'
import { personalRecords } from './records'
import { formatEuro, formatPercent } from './format'
import { BUDGET_CATEGORIES } from './autopay'
import { t } from './i18n'
import { depositedIn, monthQuests } from './game'
import { monthKey, shiftMonth } from './months'
import { categoryBudgets, spentTotal } from './transactions'

export interface ReportLine {
  tone: 'goed' | 'let-op'
  text: string
}

export interface MonthReport {
  month: MonthKey
  hasData: boolean
  closed: boolean
  income: number
  planned: number

  /** Echt uitgegeven als je uitgaven noteerde, anders je planning. */
  spent: number
  logged: boolean
  saved: number
  plannedSavings: number

  /** Inkomen − uitgegeven − gespaard */
  rest: number
  savingsRate: number
  topCategory: { category: ExpenseCategory, label: string, amount: number } | null

  /** Verschil met vorige maand (null als die er niet is). */
  previous: { income: number, spent: number, saved: number } | null
  questsDone: number
  questsTotal: number
  questXp: number
  lines: ReportLine[]
}

function figures(state: BudgetState, key: MonthKey) {
  const month = effectiveMonth(state, key)
  const transactions = month?.transactions ?? []
  const logged = transactions.length > 0
  const planned = month ? monthlyTotal(month.expenses) : 0
  const spent = logged ? spentTotal(transactions) : planned

  return {
    month,
    income: month ? monthlyTotal(month.incomes) : 0,
    planned,
    spent,
    logged,
    saved: depositedIn(state, key),
  }
}

/** Alles wat je over één maand wilt weten, in gewone taal. */
export function monthReport(state: BudgetState, key: MonthKey, today?: Date): MonthReport {
  const now = figures(state, key)
  const before = figures(state, shiftMonth(key, -1))
  const quests = monthQuests(state, key)
  const budgets = now.month ? categoryBudgets(now.month) : []
  const plannedSavings = monthlySavings(state.goals)

  // Grootste kostenpost: echt uitgegeven als er genoteerd werd, anders gepland.
  const byCategory = budgets
    .map(b => ({ category: b.category, label: categoryLabel(b.category), amount: now.logged ? b.spent : b.budget }))
    .sort((a, b) => b.amount - a.amount)

  const top = byCategory[0] && byCategory[0].amount > 0 ? byCategory[0] : null

  const lines: ReportLine[] = []
  const rest = roundCents(now.income - now.spent - now.saved)
  const rate = now.income > 0 ? roundCents((now.saved / now.income) * 100) : 0

  if (now.income > 0) {
    lines.push(rest >= 0
      ? { tone: 'goed', text: t('Je bleef binnen je inkomen en hield {bedrag} over.', { bedrag: formatEuro(rest) }) }
      : { tone: 'let-op', text: t('Je gaf {bedrag} meer uit dan er binnenkwam.', { bedrag: formatEuro(-rest) }) })
  }

  if (plannedSavings > 0) {
    lines.push(now.saved + 0.005 >= plannedSavings
      ? { tone: 'goed', text: t('Je stortte je volledige spaarbedrag ({pct} van je inkomen).', { pct: formatPercent(rate) }) }
      : { tone: 'let-op', text: t('Je stortte {gestort} van de geplande {gepland} in je spaarpotten.', { gestort: formatEuro(now.saved), gepland: formatEuro(plannedSavings) }) })
  }

  if (now.logged && now.month) {
    // Vaste kosten zitten in je plan, losse uitgaves gaan van je vrij te besteden geld af.
    // Alleen een budget dat je zelf opmaakte (boodschappen, vrije tijd, vervoer) kan je overschrijden.
    const over = budgets.filter(b => b.status === 'over' && BUDGET_CATEGORIES.includes(b.category))
    const variable = spentTotal((now.month.transactions ?? []).filter(tx => !tx.expenseId))

    // Extra stortingen bovenop je plan gaan ook van je vrij te besteden geld af.
    const free = roundCents(now.income - now.planned - savingsInMonth(state.goals, state.deposits, key))

    if (variable > 0) {
      lines.push(variable <= free + 0.005
        ? { tone: 'goed', text: t('Je gaf {bedrag} uit vrij te besteden, binnen de {vrij} die je vrij had.', { bedrag: formatEuro(variable), vrij: formatEuro(Math.max(0, free)) }) }
        : { tone: 'let-op', text: t('Je gaf {bedrag} meer uit dan je vrij te besteden had.', { bedrag: formatEuro(variable - free) }) })
    }

    for (const b of over) {
      lines.push({ tone: 'let-op', text: t('{categorie}: {bedrag} meer uitgegeven dan gepland.', { categorie: b.label, bedrag: formatEuro(b.spent - b.budget) }) })
    }
  }

  if (before.month && now.month && before.spent > 0) {
    const diff = roundCents(now.spent - before.spent)

    if (Math.abs(diff) >= 1) {
      lines.push(diff < 0
        ? { tone: 'goed', text: t('Je gaf {bedrag} minder uit dan vorige maand.', { bedrag: formatEuro(-diff) }) }
        : { tone: 'let-op', text: t('Je gaf {bedrag} meer uit dan vorige maand.', { bedrag: formatEuro(diff) }) })
    }
  }

  // Records die je deze maand brak; een lopende maand is nog niet af, dus daar nog geen records.
  const finished = Boolean(state.months[key]?.closedAt) || today === undefined || key < monthKey(today)

  for (const record of finished ? personalRecords(state, shiftMonth(key, 1)).filter(r => r.month === key && r.isNew) : []) {
    lines.unshift({ tone: 'goed', text: t('🏆 Nieuw record: {record} ({waarde}).', { record: record.title.toLowerCase(), waarde: record.value }) })
  }

  // Wat opviel tegenover vorige maanden (maximaal 3 zinnen).
  for (const change of categoryChanges(state.months, key, today).slice(0, 3)) lines.push({ tone: change.tone, text: change.text })

  return {
    month: key,
    hasData: Boolean(now.month),
    closed: Boolean(state.months[key]?.closedAt),
    income: now.income,
    planned: now.planned,
    spent: now.spent,
    logged: now.logged,
    saved: now.saved,
    plannedSavings,
    rest,
    savingsRate: rate,
    topCategory: top,
    previous: before.month ? {
      income: roundCents(now.income - before.income),
      spent: roundCents(now.spent - before.spent),
      saved: roundCents(now.saved - before.saved),
    } : null,
    questsDone: quests.filter(q => q.done).length,
    questsTotal: quests.length,
    questXp: quests.filter(q => q.done).reduce((sum, q) => sum + q.xp, 0),
    lines: now.month ? lines : [],
  }
}

/**
 * Verhalen die een nieuwe gebruiker niet meer moet krijgen: het maandverhaal van vorige maand
 * en, in januari, het jaarverhaal van vorig jaar. Zelfde sleutels als MonthStoryAuto.
 */
export function storiesSoFar(today: string): string[] {
  const year = Number(today.slice(0, 4))
  const month = Number(today.slice(5, 7))
  const previous = month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, '0')}`

  return [`verhaal:${previous}`, `jaarverhaal:${year - 1}`]
}
