import { describe, expect, it } from 'vitest'
import type { SavingsGoal } from '../app/types/budget'
import {
  expectedDate, goalProgress, goalRemaining, goalStatus, hasTarget, monthsBetween,
  monthsToGoal, requiredMonthly, savingsProjection, totalSaved, totalTarget,
} from '../app/utils/goals'
import { goalMilestoneIds, reachedMilestone } from '../app/utils/goals'

const today = new Date(2026, 11, 1) // 1 december 2026

function goal(overrides: Partial<SavingsGoal> = {}): SavingsGoal {
  return { id: 'g', name: 'Reis', target: 1200, saved: 200, monthly: 100, color: 'peach', ...overrides }
}

describe('monthsBetween', () => {
  it('telt de maanden tot een deadline', () => {
    expect(monthsBetween(today, '2027-07')).toBe(7)
    expect(monthsBetween(today, '2026-12')).toBe(0)
    expect(monthsBetween(today, '2025-01')).toBe(0)
  })
})

describe('voortgang', () => {
  it('berekent resterend bedrag en percentage', () => {
    expect(goalRemaining(goal())).toBe(1000)
    expect(goalProgress(goal())).toBeCloseTo(16.67, 2)
  })

  it('gaat niet boven 100 %', () => {
    expect(goalProgress(goal({ saved: 1500 }))).toBe(100)
    expect(goalRemaining(goal({ saved: 1500 }))).toBe(0)
  })
})

describe('monthsToGoal', () => {
  it('rondt naar boven af', () => {
    expect(monthsToGoal(goal({ monthly: 300 }))).toBe(4)
  })

  it('is null zonder maandbedrag', () => {
    expect(monthsToGoal(goal({ monthly: 0 }))).toBeNull()
  })
})

describe('requiredMonthly', () => {
  it('berekent wat nodig is voor de deadline', () => {
    expect(requiredMonthly(goal({ deadline: '2027-05' }), today)).toBe(200)
  })

  it('is null zonder deadline', () => {
    expect(requiredMonthly(goal(), today)).toBeNull()
  })
})

describe('goalStatus', () => {
  it('herkent alle toestanden', () => {
    expect(goalStatus(goal({ saved: 1200 }), today)).toBe('bereikt')
    expect(goalStatus(goal({ monthly: 0 }), today)).toBe('geen-inleg')
    expect(goalStatus(goal(), today)).toBe('geen-deadline')
    expect(goalStatus(goal({ deadline: '2027-12' }), today)).toBe('op-schema')
    expect(goalStatus(goal({ deadline: '2027-02' }), today)).toBe('achter')
  })
})

describe('expectedDate', () => {
  it('geeft de maand waarin het doel bereikt wordt', () => {
    expect(expectedDate(goal(), today)).toBe('2027-10')
  })
})

describe('spaarpot zonder doelbedrag', () => {
  const pot = goal({ target: 0, saved: 3200, monthly: 50 })

  it('heeft geen doel, einddatum of achterstand', () => {
    expect(hasTarget(pot)).toBe(false)
    expect(goalRemaining(pot)).toBe(0)
    expect(goalProgress(pot)).toBe(0)
    expect(monthsToGoal(pot)).toBeNull()
    expect(requiredMonthly({ ...pot, deadline: '2027-06' }, today)).toBeNull()
    expect(goalStatus(pot, today)).toBe('zonder-doel')
  })

  it('blijft groeien in de prognose', () => {
    expect(savingsProjection([pot], 3)).toEqual([3200, 3250, 3300, 3350])
    expect(totalTarget([pot, goal()])).toBe(1200)
  })
})

describe('savingsProjection', () => {
  it('groeit elke maand en stopt aan het doelbedrag', () => {
    const points = savingsProjection([goal({ target: 500 })], 5)

    expect(points).toEqual([200, 300, 400, 500, 500, 500])
  })

  it('telt meerdere doelen op', () => {
    const goals = [goal(), goal({ id: 'b', saved: 50, monthly: 50 })]

    expect(savingsProjection(goals, 1)).toEqual([250, 400])
    expect(totalSaved(goals)).toBe(250)
  })

  it('verliest geen geld als er al meer dan het doel gespaard is', () => {
    expect(savingsProjection([goal({ saved: 1500 })], 2)).toEqual([1500, 1500, 1500])
  })
})

describe('mijlpalen', () => {
  const goal = (saved: number, target = 1000) => ({ id: 'reis', name: 'Reis', saved, target, monthly: 50, color: 'sky' as const })

  it('geeft de hoogste behaalde stap', () => {
    expect(reachedMilestone(goal(0))).toBeNull()
    expect(reachedMilestone(goal(249.99))).toBeNull()
    expect(reachedMilestone(goal(250))).toBe(25)
    expect(reachedMilestone(goal(740))).toBe(50)
    expect(reachedMilestone(goal(750))).toBe(75)
    expect(reachedMilestone(goal(1200))).toBe(100)
  })

  it('negeert spaarpotten zonder doelbedrag', () => {
    expect(reachedMilestone(goal(500, 0))).toBeNull()
    expect(goalMilestoneIds([goal(500, 0), goal(500)])).toEqual(['goal:reis:50'])
  })
})

describe('extra sparen verdelen', () => {
  it('geeft niets aan een doel dat er toch niet sneller komt', async () => {
    const { splitExtra } = await import('../app/utils/simulator')

    const goals = [
      // Bijna vol: 10 euro tekort, gaat volgende maand al rond.
      { id: 'bijna', name: 'Bijna', color: 'mint', target: 1000, saved: 990, monthly: 50 },
      { id: 'ver', name: 'Ver', color: 'peach', target: 5000, saved: 0, monthly: 100 },
    ] as const

    const split = splitExtra(goals.map(g => ({ ...g })), 50, 'evenredig')

    expect(split.get('bijna') ?? 0).toBe(0)
    expect(split.get('ver')).toBe(50)
  })
})
