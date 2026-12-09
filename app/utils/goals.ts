import type { Deposit, MonthKey, SavingsGoal } from '../types/budget'
import { roundCents } from './budget'

/** Maanden tussen twee JJJJ-MM waarden (minstens 0). */
export function monthsBetween(from: Date, deadline: string): number {
  const [year, month] = deadline.split('-').map(Number)

  if (!year || !month) return 0
  const diff = (year - from.getFullYear()) * 12 + (month - 1 - from.getMonth())

  return Math.max(0, diff)
}

/** Een spaarpot zonder doelbedrag (target 0) is gewoon geld dat je opzijzet. */
export function hasTarget(goal: SavingsGoal): boolean {
  return goal.target > 0
}

export function goalRemaining(goal: SavingsGoal): number {
  if (!hasTarget(goal)) return 0

  return roundCents(Math.max(0, goal.target - goal.saved))
}

export function goalProgress(goal: SavingsGoal): number {
  if (!hasTarget(goal)) return 0

  return Math.min(100, roundCents((goal.saved / goal.target) * 100))
}

/** Wat je deze maand al in een pot stortte (opnames niet meegerekend). */
export function addedInMonth(goalId: string, deposits: Deposit[], month: MonthKey): number {
  return roundCents(deposits.filter(d => d.goalId === goalId && d.month === month && d.amount > 0).reduce((sum, d) => sum + d.amount, 0))
}

/**
 * Wat er deze maand volgens je plan nog in de pot komt. Stortte je al je maandbedrag (of meer),
 * dan is dat 0 en telt de volgende storting pas volgende maand. Onbekend → je hele maandbedrag.
 */
export function stillThisMonth(goal: SavingsGoal, addedThisMonth?: number): number {
  return addedThisMonth === undefined ? goal.monthly : roundCents(Math.max(0, goal.monthly - addedThisMonth))
}

/**
 * Hoeveel maanden je nog nodig hebt aan het huidige maandbedrag. null = nooit.
 * Met `addedThisMonth` telt wat je deze maand al stortte mee: dan geen dubbele storting deze maand.
 */
export function monthsToGoal(goal: SavingsGoal, addedThisMonth?: number): number | null {
  if (!hasTarget(goal)) return null
  const remaining = goalRemaining(goal)

  if (remaining === 0) return 0
  if (goal.monthly <= 0) return null
  if (addedThisMonth === undefined) return Math.ceil(remaining / goal.monthly)

  // Eerst wat deze maand nog gepland staat, daarna elke maand je maandbedrag.
  const still = stillThisMonth(goal, addedThisMonth)

  if (still === 0) return Math.ceil(remaining / goal.monthly)

  return Math.max(0, Math.ceil((remaining - still) / goal.monthly - 1e-9))
}

/** Wat er over `months` maanden in de pot zit (deze maand meegerekend), begrensd op het doelbedrag. */
export function savedAfter(goal: SavingsGoal, months: number, addedThisMonth?: number): number {
  if (months <= 0) return goal.saved
  const added = goal.saved + stillThisMonth(goal, addedThisMonth) + goal.monthly * (months - 1)
  const grown = hasTarget(goal) ? Math.min(goal.target, added) : added

  return roundCents(Math.max(goal.saved, grown))
}

/** Het maandbedrag dat nodig is om de einddatum te halen. */
export function requiredMonthly(goal: SavingsGoal, today = new Date()): number | null {
  if (!goal.deadline || !hasTarget(goal)) return null
  const remaining = goalRemaining(goal)

  if (remaining === 0) return 0
  const months = monthsBetween(today, goal.deadline)

  return months === 0 ? remaining : roundCents(remaining / months)
}

export type GoalStatus = 'bereikt' | 'op-schema' | 'achter' | 'geen-inleg' | 'geen-deadline' | 'zonder-doel'

export function goalStatus(goal: SavingsGoal, today = new Date()): GoalStatus {
  if (!hasTarget(goal)) return 'zonder-doel'
  if (goalRemaining(goal) === 0) return 'bereikt'
  if (goal.monthly <= 0) return 'geen-inleg'
  const needed = requiredMonthly(goal, today)

  if (needed === null) return 'geen-deadline'

  return goal.monthly + 0.005 >= needed ? 'op-schema' : 'achter'
}

/** Datum (JJJJ-MM) waarop het doel bereikt wordt aan het huidige tempo. */
export function expectedDate(goal: SavingsGoal, today = new Date(), addedThisMonth?: number): string | null {
  const months = monthsToGoal(goal, addedThisMonth)

  if (months === null) return null
  const date = new Date(today.getFullYear(), today.getMonth() + months, 1)

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

/**
 * Totaal in de spaarpot per maand voor de komende maanden.
 * Elk doel stopt met groeien zodra het zijn doelbedrag bereikt; een pot zonder doel blijft groeien.
 */
export function savingsProjection(goals: SavingsGoal[], months = 12, addedThisMonth: Record<string, number> = {}): number[] {
  const points: number[] = []

  for (let m = 0; m <= months; m++) {
    const total = goals.reduce((sum, goal) => sum + savedAfter(goal, m, addedThisMonth[goal.id]), 0)

    points.push(roundCents(total))
  }

  return points
}

export function totalSaved(goals: SavingsGoal[]): number {
  return roundCents(goals.reduce((sum, goal) => sum + goal.saved, 0))
}

export function totalTarget(goals: SavingsGoal[]): number {
  return roundCents(goals.reduce((sum, goal) => sum + goal.target, 0))
}

/* ---------- Mijlpalen ---------- */

export const milestoneSteps = [25, 50, 75, 100] as const

/** De hoogste mijlpaal (25/50/75/100 %) die een spaarpot met doelbedrag haalde, of null. */
export function reachedMilestone(goal: SavingsGoal): number | null {
  if (!hasTarget(goal)) return null
  const progress = (goal.saved / goal.target) * 100 + 1e-9
  const reached = milestoneSteps.filter(step => progress >= step)

  return reached.length ? reached[reached.length - 1]! : null
}

/**
 * Vieringen voor spaarpotten: per pot enkel de hoogste behaalde mijlpaal,
 * zodat je na een grote storting niet drie felicitaties na elkaar krijgt.
 */
export function goalMilestoneIds(goals: SavingsGoal[]): string[] {
  return goals.flatMap((goal) => {
    const step = reachedMilestone(goal)

    return step === null ? [] : [`goal:${goal.id}:${step}`]
  })
}
