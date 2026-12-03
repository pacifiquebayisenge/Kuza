import type { Deposit, SavingsGoal } from '../types/budget'
import { roundCents } from './budget'

export interface Withdrawal {
  id: string
  date: string
  goalName: string

  /** Altijd positief: hoeveel je eruit haalde. */
  amount: number
  note: string
}

export interface WithdrawalSummary {
  total: number
  items: Withdrawal[]

  /** Per reden, grootste eerst. Zonder reden komt onder "" terecht. */
  byReason: Array<{ reason: string, amount: number, count: number }>
}

/** Wat je uit je spaarpotten haalde in een jaar, en waarom. */
export function withdrawalsIn(deposits: Deposit[], goals: SavingsGoal[], year: number): WithdrawalSummary {
  const names = new Map(goals.map(g => [g.id, g.name]))

  const items = deposits
    .filter(d => d.amount < 0 && d.month.startsWith(`${year}-`))
    .map(d => ({ id: d.id, date: d.date, goalName: names.get(d.goalId) ?? '', amount: roundCents(-d.amount), note: d.note?.trim() ?? '' }))
    .sort((a, b) => b.date.localeCompare(a.date))

  const reasons = new Map<string, { reason: string, amount: number, count: number }>()

  // Oudste eerst, zodat een reden de schrijfwijze van de eerste keer houdt.
  for (const item of [...items].reverse()) {
    const key = item.note.toLowerCase()
    const entry = reasons.get(key) ?? { reason: item.note, amount: 0, count: 0 }

    entry.amount = roundCents(entry.amount + item.amount)
    entry.count++
    reasons.set(key, entry)
  }

  return {
    total: roundCents(items.reduce((sum, i) => sum + i.amount, 0)),
    items,
    byReason: [...reasons.values()].sort((a, b) => b.amount - a.amount),
  }
}

/** Snelle redenen om uit te kiezen; je kunt ook zelf iets typen. */
export const withdrawalReasons = ['Autopech', 'Herstelling', 'Gezondheid', 'Vakantie', 'Grote aankoop', 'Tekort deze maand']
