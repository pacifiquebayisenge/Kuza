import { describe, expect, it } from 'vitest'
import type { BudgetState } from '../app/types/budget'
import { createDemoState } from '../app/utils/demo'
import {
  depositedIn, earnedBadges, gameProgress, levelFor, monthQuests, monthSucceeded, noSpendStreak, plantMood, spendCalendar, streak, uncelebrated, WATER_XP, wateringStreak,
} from '../app/utils/game'
import { DAY, THIS_MONTH, TODAY } from './helpers'
import { isoDay } from '../app/utils/transactions'

function demo(): BudgetState {
  return createDemoState(TODAY)
}

describe('maandquests', () => {
  it('toont wat er deze maand nog moet gebeuren', () => {
    const quests = monthQuests(demo(), THIS_MONTH)
    const done = Object.fromEntries(quests.map(q => [q.id, q.done]))

    expect(done).toEqual({ inkomsten: true, kosten: false, sparen: false, positief: true })
  })

  it('voltooit de spaarquest zodra het geplande bedrag gestort is', () => {
    const state = demo()

    state.deposits.push({ id: 'x', goalId: 'goal-portugal', amount: 230, month: THIS_MONTH, date: '' })
    expect(depositedIn(state, THIS_MONTH)).toBe(380)
    expect(monthQuests(state, THIS_MONTH).find(q => q.id === 'sparen')?.done).toBe(true)
  })

  it('heeft voor een afgesloten demomaand alles voltooid', () => {
    expect(monthQuests(demo(), '2026-11').every(q => q.done)).toBe(true)
  })
})

describe('reeksen', () => {
  it('telt geslaagde maanden op rij tot vorige maand', () => {
    expect(streak(demo(), THIS_MONTH)).toEqual({ current: 4, best: 4 })
  })

  it('telt de lopende maand mee zodra ze geslaagd is', () => {
    const state = demo()

    state.months[THIS_MONTH]!.expenses.forEach(e => (e.pending = false))
    state.months[THIS_MONTH]!.closedAt = '2026-12-31T20:00:00.000Z'
    expect(streak(state, THIS_MONTH).current).toBe(5)
  })

  it('breekt de reeks bij een tekort', () => {
    const state = demo()

    state.months['2026-10']!.incomes[0]!.amount = 1000
    expect(monthSucceeded(state, '2026-10')).toBe(false)
    expect(streak(state, THIS_MONTH)).toEqual({ current: 1, best: 2 })
  })
})

describe('badges', () => {
  it('kent de badges toe die de demo verdiende', () => {
    expect(earnedBadges(demo(), THIS_MONTH, DAY)).toEqual([
      'eerste-maand', 'eerste-storting', 'drie-doelen', 'reeks-3', 'zuinig', 'perfecte-maand', 'boekhouder', 'binnen-de-lijntjes',
    ])
  })

  it('geeft het noodfonds-badge vanaf de helft', () => {
    const state = demo()

    state.goals[0]!.saved = 2500
    expect(earnedBadges(state, THIS_MONTH, DAY)).toContain('buffer-half')
    expect(earnedBadges(state, THIS_MONTH, DAY)).not.toContain('buffer-vol')
  })

  it('beloont een bereikt spaardoel', () => {
    const state = demo()

    state.goals[2]!.saved = 1200
    expect(earnedBadges(state, THIS_MONTH, DAY)).toContain('doel-bereikt')
  })

  it('geeft "binnen de lijntjes" niet als je in elke maand meer uitgaf dan vrij te besteden', () => {
    const state = demo()

    for (const key of ['2026-08', '2026-09', '2026-10', '2026-11']) {
      state.months[key]!.transactions!.push({ id: `x-${key}`, date: `${key}-20`, amount: 900, description: 'Te veel', category: 'boodschappen' })
    }

    expect(earnedBadges(state, THIS_MONTH, DAY)).not.toContain('binnen-de-lijntjes')
  })

  it('heeft niets in een leeg budget', () => {
    const empty: BudgetState = { ...demo(), months: {}, goals: [], deposits: [] }

    expect(earnedBadges(empty, THIS_MONTH, DAY)).toEqual([])
  })
})

describe('levels', () => {
  it('kiest het juiste level per XP-grens', () => {
    expect(levelFor(0)).toMatchObject({ level: 1, name: 'Zaadje', progress: 0 })
    expect(levelFor(99).level).toBe(1)
    expect(levelFor(100)).toMatchObject({ level: 2, name: 'Kiempje' })
    expect(levelFor(175).progress).toBe(50)
    expect(levelFor(5000)).toMatchObject({ level: 9, name: 'Woud', next: null, progress: 100 })
  })
})

describe('gameProgress', () => {
  it('leidt XP af uit quests en badges', () => {
    const progress = gameProgress(demo(), THIS_MONTH, DAY)

    // quests: juli 90 + aug–nov 4 × 150 + december 70 = 760; badges: 360 + boekhouder 60 + binnen de lijntjes 100
    expect(progress.xp).toBe(1280)
    expect(progress.level.name).toBe('Boompje')
  })

  it('geeft meer XP wanneer je een bron bevestigt', () => {
    const state = demo()
    const before = gameProgress(state, THIS_MONTH, DAY).xp

    state.months[THIS_MONTH]!.expenses.forEach(e => (e.pending = false))
    expect(gameProgress(state, THIS_MONTH, DAY).xp).toBe(before + 20)
  })
})

describe('uncelebrated', () => {
  it('start de demo zonder openstaande felicitaties', () => {
    const state = demo()

    expect(uncelebrated(gameProgress(state, THIS_MONTH, DAY), state.game.celebrated)).toEqual([])
  })

  it('meldt een nieuwe badge één keer', () => {
    const state = demo()

    state.goals[0]!.saved = 2600
    const open = uncelebrated(gameProgress(state, THIS_MONTH, DAY), state.game.celebrated)

    expect(open).toContain('badge:buffer-half')
    expect(open.filter(id => id.startsWith('badge:')).every(id => ['badge:buffer-half', 'badge:halfweg'].includes(id))).toBe(true)
  })

  it('viert per spaarpot alleen de hoogste nieuwe mijlpaal', () => {
    const state = demo()
    const goal = state.goals.find(g => g.target > 0)!
    const celebrated = uncelebrated(gameProgress(state, THIS_MONTH, DAY), [], state.goals)

    goal.saved = goal.target * 0.8
    const open = uncelebrated(gameProgress(state, THIS_MONTH, DAY), celebrated, state.goals)

    expect(open).toContain(`goal:${goal.id}:75`)
    expect(open.some(id => id === `goal:${goal.id}:25` || id === `goal:${goal.id}:50`)).toBe(false)
  })

  it('start de demo zonder openstaande vieringen', () => {
    const state = demo()

    expect(uncelebrated(gameProgress(state, THIS_MONTH, DAY), state.game.celebrated, state.goals)).toEqual([])
  })
})

describe('dagen zonder uitgaves', () => {
  it('kleurt elke dag van de maand', () => {
    const days = spendCalendar(demo(), THIS_MONTH, DAY)

    expect(days).toHaveLength(31)
    expect(days.filter(d => d.state === 'later')).toHaveLength(21)
    expect(days.find(d => d.state === 'uitgave')?.spent).toBeGreaterThan(0)
  })

  it('telt dagen op rij zonder uitgaves buiten je vaste kosten', () => {
    expect(noSpendStreak(demo(), DAY)).toEqual({ current: 2, best: 6 })
  })

  it('geeft de badge Stille week na zeven dagen zonder uitgaves', () => {
    const state = demo()

    for (const month of Object.values(state.months)) {
      month.transactions = (month.transactions ?? []).filter(tx => tx.expenseId || tx.date < '2026-12-01')
    }

    expect(noSpendStreak(state, DAY).current).toBeGreaterThanOrEqual(10)
    expect(earnedBadges(state, THIS_MONTH, DAY)).toContain('stille-week')
  })

  it('telt niets voor je eerste genoteerde uitgave', () => {
    const state = demo()

    for (const month of Object.values(state.months)) month.transactions = []
    expect(noSpendStreak(state, DAY)).toEqual({ current: 0, best: 0 })
  })
})

describe('water geven', () => {
  it('telt dagen op rij, ook als je vandaag nog geen water gaf', () => {
    const state = demo()

    state.game.watered = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09']
    expect(wateringStreak(state, DAY)).toEqual({ current: 5, best: 5 })
    state.game.watered.pop()
    state.game.watered.pop()
    expect(wateringStreak(state, DAY).current).toBe(0)
  })

  it('geeft XP per dag water en de badge Trouwe tuinier na dertig dagen', () => {
    const state = demo()
    const before = gameProgress(state, THIS_MONTH, DAY).xp

    state.game.watered = Array.from({ length: 30 }, (_, i) => isoDay(new Date(2026, 10, 11 + i)))
    const after = gameProgress(state, THIS_MONTH, DAY)

    expect(after.badges).toContain('trouwe-tuinier')
    expect(after.xp - before).toBe(30 * WATER_XP + 80)
  })
})

describe('stemming van je plantje', () => {
  it('hangt slap als je bijna niets meer vrij hebt', () => {
    expect(plantMood(demo(), 1000, 50, DAY)).toBe('dorstig')
    expect(plantMood(demo(), 1000, -10, DAY)).toBe('dorstig')
  })

  it('staat fier na een dag zonder uitgaves', () => {
    const state = demo()

    for (const month of Object.values(state.months)) month.transactions = (month.transactions ?? []).filter(tx => tx.date !== '2026-12-09')
    expect(plantMood(state, 1000, 600, DAY)).toBe('fier')
  })
})
