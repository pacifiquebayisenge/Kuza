import type { BudgetView, Expense } from '../types/budget'
import { monthlyTotal, roundCents, ruleSplit, summarize, toMonthly } from './budget'
import { goalStatus } from './goals'
import { categoryBudgets } from './transactions'
import { formatEuro, formatPercent } from './format'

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
export function buildInsights(state: BudgetView, today = new Date()): Insight[] {
  const list: Insight[] = []
  const summary = summarize(state.incomes, state.expenses, state.goals)
  const split = ruleSplit(state.incomes, state.expenses, state.goals)

  if (summary.free < 0) {
    list.push({
      id: 'tekort',
      tone: 'probleem',
      title: 'Je budget sluit niet',
      text: `Je komt elke maand ${formatEuro(-summary.free)} tekort. Verlaag een kost of je spaarbedrag.`,
    })
  }

  const buffer = state.goals.find(g => g.emergency)
  const advised = recommendedBuffer(state)
  if (!buffer) {
    list.push({
      id: 'buffer-ontbreekt',
      tone: 'let-op',
      title: 'Nog geen noodfonds',
      text: `Een buffer van ${formatEuro(advised)} (${state.profile.bufferMonths} maanden vaste kosten) vangt onverwachte uitgaven op.`,
    })
  } else if (buffer.target > 0 && buffer.target < advised) {
    list.push({
      id: 'buffer-te-klein',
      tone: 'tip',
      title: 'Noodfonds mag groter',
      text: `Voor ${state.profile.bufferMonths} maanden vaste kosten is ${formatEuro(advised)} aangeraden.`,
    })
  }

  for (const goal of state.goals) {
    if (goalStatus(goal, today) === 'achter') {
      list.push({
        id: `achter-${goal.id}`,
        tone: 'let-op',
        title: `${goal.name} loopt achter`,
        text: 'Met je huidige maandbedrag haal je de einddatum niet.',
      })
    }
  }

  if (split.needsPct > split.targets.needs) {
    list.push({
      id: 'behoeften',
      tone: 'tip',
      title: 'Vaste kosten wegen zwaar',
      text: `${formatPercent(split.needsPct)} van je inkomen gaat naar noodzakelijke kosten (richtlijn: ${formatPercent(split.targets.needs)}).`,
    })
  }

  const subscriptions = state.expenses.filter(e => e.category === 'abonnementen')
  if (subscriptions.length > 0) {
    list.push({
      id: 'abonnementen',
      tone: 'tip',
      title: 'Abonnementen per jaar',
      text: `Je ${subscriptions.length} abonnementen kosten samen ${formatEuro(yearlyCost(subscriptions))} per jaar.`,
    })
  }

  if (summary.income > 0 && summary.savingsRate >= 10 && summary.free >= 0) {
    list.push({
      id: 'spaarquote',
      tone: 'goed',
      title: 'Mooie spaarquote',
      text: `Je spaart ${formatPercent(summary.savingsRate)} van je inkomen. Goed bezig!`,
    })
  } else if (summary.income > 0 && summary.free > 0) {
    list.push({
      id: 'spaarquote-laag',
      tone: 'tip',
      title: 'Spaar wat meer',
      text: `Je houdt ${formatEuro(summary.free)} vrij over. Zet een deel ervan opzij voor een doel.`,
    })
  }

  const budgets = categoryBudgets({ expenses: state.expenses, transactions: state.transactions })
  for (const item of budgets.filter(b => b.status === 'over')) {
    list.push({
      id: `over-${item.category}`,
      tone: 'probleem',
      title: `${item.label}: over budget`,
      text: `Je gaf ${formatEuro(item.spent)} uit, ${formatEuro(-item.remaining)} meer dan gepland.`,
    })
  }
  for (const item of budgets.filter(b => b.status === 'bijna')) {
    list.push({
      id: `bijna-${item.category}`,
      tone: 'let-op',
      title: `${item.label}: bijna op`,
      text: `Nog ${formatEuro(item.remaining)} over van ${formatEuro(item.budget)}.`,
    })
  }

  const pending = [...state.incomes, ...state.expenses].filter(item => item.pending).length
  if (pending > 0) {
    list.push({
      id: 'te-bevestigen',
      tone: 'let-op',
      title: `Nog ${pending} ${pending === 1 ? 'bron' : 'bronnen'} te bevestigen`,
      text: 'Kijk de bedragen van deze maand na en bevestig ze. Elke bevestigde maand levert XP op.',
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
