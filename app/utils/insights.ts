import type { BudgetView, Expense, RuleTargets } from '../types/budget'
import { monthlyTotal, roundCents, ruleSplit, summarize, toMonthly } from './budget'
import { goalStatus } from './goals'
import { categoryBudgets } from './transactions'
import { formatEuro, formatPercent } from './format'
import { t, tn } from './i18n'
import { defaultRule } from './settings'

export type InsightTone = 'goed' | 'tip' | 'let-op' | 'probleem'

export interface Insight {
  id: string
  tone: InsightTone
  title: string
  text: string
}

/** Aanbevolen noodfonds: X maanden noodzakelijke kosten. */
export function recommendedBuffer(state: BudgetView): number {
  const needs = monthlyTotal(state.expenses.filter(e => e.essential))
  return roundCents(needs * state.profile.bufferMonths)
}

export function yearlyCost(expenses: Expense[]): number {
  return roundCents(expenses.reduce((sum, e) => sum + toMonthly(e.amount, e.frequency) * 12, 0))
}

/** Wat je de rest van de maand per dag vrij kunt uitgeven. */
export function freePerDay(free: number, today = new Date()): number {
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()
  const daysLeft = lastDay - today.getDate() + 1
  return free > 0 ? roundCents(free / daysLeft) : 0
}

/** Slimme opmerkingen over het budget, het belangrijkste eerst. */
export function buildInsights(state: BudgetView, today = new Date(), targets: RuleTargets = defaultRule): Insight[] {
  const list: Insight[] = []
  const summary = summarize(state.incomes, state.expenses, state.goals)
  const split = ruleSplit(state.incomes, state.expenses, state.goals, targets)

  if (summary.free < 0) {
    list.push({
      id: 'tekort',
      tone: 'probleem',
      title: t('Je budget sluit niet'),
      text: t('Je komt elke maand {bedrag} tekort. Verlaag een kost of je spaarbedrag.', { bedrag: formatEuro(-summary.free) }),
    })
  }

  const buffer = state.goals.find(g => g.emergency)
  const advised = recommendedBuffer(state)
  if (!buffer) {
    list.push({
      id: 'buffer-ontbreekt',
      tone: 'let-op',
      title: t('Nog geen noodfonds'),
      text: t('Een buffer van {bedrag} ({n} maanden vaste kosten) vangt onverwachte uitgaven op.', { bedrag: formatEuro(advised), n: state.profile.bufferMonths }),
    })
  } else if (buffer.target > 0 && buffer.target < advised) {
    list.push({
      id: 'buffer-te-klein',
      tone: 'tip',
      title: t('Noodfonds mag groter'),
      text: t('Voor {n} maanden vaste kosten is {bedrag} aangeraden.', { n: state.profile.bufferMonths, bedrag: formatEuro(advised) }),
    })
  }

  for (const goal of state.goals) {
    if (goalStatus(goal, today) === 'achter') {
      list.push({
        id: `achter-${goal.id}`,
        tone: 'let-op',
        title: t('{naam} loopt achter', { naam: goal.name }),
        text: t('Met je huidige maandbedrag haal je de einddatum niet.'),
      })
    }
  }

  if (split.needsPct > split.targets.needs) {
    list.push({
      id: 'behoeften',
      tone: 'tip',
      title: t('Vaste kosten wegen zwaar'),
      text: t('{pct} van je inkomen gaat naar noodzakelijke kosten (richtlijn: {doel}).', { pct: formatPercent(split.needsPct), doel: formatPercent(split.targets.needs) }),
    })
  }

  const subscriptions = state.expenses.filter(e => e.category === 'abonnementen')
  if (subscriptions.length > 0) {
    list.push({
      id: 'abonnementen',
      tone: 'tip',
      title: t('Abonnementen per jaar'),
      text: tn(subscriptions.length, 'Je abonnement kost {bedrag} per jaar.', 'Je {n} abonnementen kosten samen {bedrag} per jaar.', { bedrag: formatEuro(yearlyCost(subscriptions)) }),
    })
  }

  if (summary.income > 0 && summary.savingsRate >= 10 && summary.free >= 0) {
    list.push({
      id: 'spaarquote',
      tone: 'goed',
      title: t('Mooie spaarquote'),
      text: t('Je spaart {pct} van je inkomen. Goed bezig!', { pct: formatPercent(summary.savingsRate) }),
    })
  } else if (summary.income > 0 && summary.free > 0) {
    list.push({
      id: 'spaarquote-laag',
      tone: 'tip',
      title: t('Spaar wat meer'),
      text: t('Je houdt {bedrag} vrij over. Zet een deel ervan opzij voor een doel.', { bedrag: formatEuro(summary.free) }),
    })
  }

  const budgets = categoryBudgets({ expenses: state.expenses, transactions: state.transactions })
  for (const item of budgets.filter(b => b.status === 'over')) {
    list.push({
      id: `over-${item.category}`,
      tone: 'probleem',
      title: t('{categorie}: over budget', { categorie: item.label }),
      text: t('Je gaf {uitgegeven} uit, {meer} meer dan gepland.', { uitgegeven: formatEuro(item.spent), meer: formatEuro(-item.remaining) }),
    })
  }
  for (const item of budgets.filter(b => b.status === 'bijna')) {
    list.push({
      id: `bijna-${item.category}`,
      tone: 'let-op',
      title: t('{categorie}: bijna op', { categorie: item.label }),
      text: t('Nog {over} over van {budget}.', { over: formatEuro(item.remaining), budget: formatEuro(item.budget) }),
    })
  }

  const pending = [...state.incomes, ...state.expenses].filter(item => item.pending).length
  if (pending > 0) {
    list.push({
      id: 'te-bevestigen',
      tone: 'let-op',
      title: tn(pending, 'Nog {n} bron te bevestigen', 'Nog {n} bronnen te bevestigen'),
      text: t('Kijk de bedragen van deze maand na en bevestig ze. Elke bevestigde maand levert XP op.'),
    })
  }

  const order: InsightTone[] = ['probleem', 'let-op', 'tip', 'goed']
  return list.sort((a, b) => order.indexOf(a.tone) - order.indexOf(b.tone))
}

export interface UpcomingPayment {
  id: string
  name: string
  amount: number
  date: Date
  inDays: number
}

/** Betalingen met een vaste dag in de komende `days` dagen, eerstvolgende eerst. */
export function upcomingPayments(expenses: Expense[], today = new Date(), days = 31): UpcomingPayment[] {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const result: UpcomingPayment[] = []
  for (const expense of expenses) {
    // Wekelijkse kosten (meerdere keren per maand) hebben geen vaste betaaldag.
    if (!expense.dueDay || expense.frequency === 'wekelijks') continue
    let date = dueDate(start.getFullYear(), start.getMonth(), expense.dueDay)
    if (date < start) date = dueDate(start.getFullYear(), start.getMonth() + 1, expense.dueDay)
    const inDays = Math.round((date.getTime() - start.getTime()) / 86_400_000)
    if (inDays <= days) result.push({ id: expense.id, name: expense.name, amount: expense.amount, date, inDays })
  }
  return result.sort((a, b) => a.inDays - b.inDays)
}

/** Dag 31 in een maand van 30 dagen wordt de laatste dag van die maand. */
function dueDate(year: number, month: number, day: number): Date {
  const last = new Date(year, month + 1, 0).getDate()
  return new Date(year, month, Math.min(day, last))
}
