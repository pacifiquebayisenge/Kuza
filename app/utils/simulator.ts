import type { SavingsGoal } from '../types/budget'
import { roundCents } from './budget'
import { expectedDate, goalRemaining, monthsToGoal } from './goals'

export type ExtraSplit = 'evenredig' | string

export interface GoalSimulation {
  goal: SavingsGoal
  extra: number
  newMonthly: number
  currentDate: string | null
  newDate: string | null
  /** Hoeveel maanden sneller (null als je nu nooit aankomt). */
  monthsFaster: number | null
  /** Zonder inleg nu, met extra wel haalbaar. */
  becomesReachable: boolean
}

/**
 * Verdeelt een extra maandbedrag over je doelen: evenredig met wat er nog nodig is,
 * of helemaal naar één doel (id).
 */
export function splitExtra(goals: SavingsGoal[], extra: number, split: ExtraSplit): Map<string, number> {
  const result = new Map<string, number>()
  const open = goals.filter(g => goalRemaining(g) > 0)
  if (extra <= 0 || open.length === 0) return result

  if (split !== 'evenredig') {
    if (open.some(g => g.id === split)) result.set(split, roundCents(extra))
    return result
  }

  const totalRemaining = open.reduce((sum, g) => sum + goalRemaining(g), 0)
  let assigned = 0
  open.forEach((goal, index) => {
    const share = index === open.length - 1
      ? roundCents(extra - assigned)
      : roundCents((goalRemaining(goal) / totalRemaining) * extra)
    assigned += share
    result.set(goal.id, share)
  })
  return result
}

export function simulateSavings(goals: SavingsGoal[], extra: number, split: ExtraSplit, today = new Date()): GoalSimulation[] {
  const extras = splitExtra(goals, extra, split)
  return goals.map((goal) => {
    const add = extras.get(goal.id) ?? 0
    const boosted = { ...goal, monthly: roundCents(goal.monthly + add) }
    const now = monthsToGoal(goal)
    const later = monthsToGoal(boosted)
    return {
      goal,
      extra: add,
      newMonthly: boosted.monthly,
      currentDate: expectedDate(goal, today),
      newDate: expectedDate(boosted, today),
      monthsFaster: now !== null && later !== null ? now - later : null,
      becomesReachable: now === null && later !== null,
    }
  })
}
