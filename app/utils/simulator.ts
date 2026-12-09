import type { SavingsGoal } from '../types/budget'
import { roundCents } from './budget'
import { expectedDate, goalRemaining, hasTarget, monthsToGoal, savedAfter } from './goals'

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

  /** Spaarpot zonder doelbedrag: daar vergelijken we het saldo over een jaar. */
  withoutTarget: boolean
  inYearNow: number
  inYearNew: number
}

/** Spaarpotten waar extra geld naartoe kan: een doel dat nog niet bereikt is, of een pot zonder doelbedrag. */
export function canReceiveExtra(goal: SavingsGoal): boolean {
  return !hasTarget(goal) || goalRemaining(goal) > 0
}

/**
 * Verdeelt een extra maandbedrag over je doelen: evenredig met wat er nog nodig is,
 * of helemaal naar één doel (id).
 */
export function splitExtra(goals: SavingsGoal[], extra: number, split: ExtraSplit): Map<string, number> {
  const result = new Map<string, number>()

  if (extra <= 0) return result

  if (split !== 'evenredig') {
    const chosen = goals.find(g => g.id === split)

    if (chosen && canReceiveExtra(chosen)) result.set(split, roundCents(extra))

    return result
  }

  // Evenredig met wat nog nodig is; heb je enkel potten zonder doelbedrag, dan gelijk verdeeld.
  const withTarget = goals.filter(g => hasTarget(g) && goalRemaining(g) > 0)
  let open = withTarget.length > 0 ? withTarget : goals.filter(g => !hasTarget(g))

  if (open.length === 0) return result

  // Een doel dat er met zijn deel geen maand sneller komt, krijgt niets: dat geld gaat naar de andere.
  for (let round = 0; round < goals.length; round++) {
    const trial = shareOut(open, extra, withTarget.length > 0)
    const useful = open.filter(g => !hasTarget(g) || monthsToGoal(g) !== monthsToGoal({ ...g, monthly: g.monthly + (trial.get(g.id) ?? 0) }))

    if (useful.length === open.length || useful.length === 0) break
    open = useful
  }

  for (const [id, share] of shareOut(open, extra, withTarget.length > 0)) result.set(id, share)

  return result
}

/** Verdeelt het bedrag over de gegeven potten, naar wat nog nodig is (of gelijk). */
function shareOut(open: SavingsGoal[], extra: number, byRemaining: boolean): Map<string, number> {
  const result = new Map<string, number>()
  const weight = (g: SavingsGoal) => (byRemaining ? goalRemaining(g) : 1)
  const totalWeight = open.reduce((sum, g) => sum + weight(g), 0)
  let assigned = 0

  open.forEach((goal, index) => {
    const share = index === open.length - 1
      ? roundCents(extra - assigned)
      : roundCents((weight(goal) / totalWeight) * extra)

    assigned += share
    result.set(goal.id, share)
  })

  return result
}

/** `added`: per pot wat je deze maand al stortte, zodat die storting niet dubbel meetelt. */
export function simulateSavings(goals: SavingsGoal[], extra: number, split: ExtraSplit, today = new Date(), added: Record<string, number> = {}): GoalSimulation[] {
  const extras = splitExtra(goals, extra, split)

  return goals.map((goal) => {
    const add = extras.get(goal.id) ?? 0
    const boosted = { ...goal, monthly: roundCents(goal.monthly + add) }
    const done = added[goal.id]
    const now = monthsToGoal(goal, done)
    const later = monthsToGoal(boosted, done)

    return {
      goal,
      extra: add,
      newMonthly: boosted.monthly,
      currentDate: expectedDate(goal, today, done),
      newDate: expectedDate(boosted, today, done),
      monthsFaster: now !== null && later !== null ? now - later : null,
      becomesReachable: hasTarget(goal) && now === null && later !== null,
      withoutTarget: !hasTarget(goal),
      inYearNow: savedAfter({ ...goal, target: 0 }, 12, done),
      inYearNew: savedAfter({ ...boosted, target: 0 }, 12, done),
    }
  })
}
