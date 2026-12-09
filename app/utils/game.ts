import type { BudgetState, MonthBudget, MonthKey, SavingsGoal } from '../types/budget'
import { goalMilestoneIds } from './goals'
import { t } from './i18n'
import { monthlySavings, monthlyTotal, roundCents, savingsInMonth } from './budget'
import { shiftMonth } from './months'
import { categoryBudgets, isoDay } from './transactions'
import { effectiveMonth } from './extras'

/* ---------- Maandquests ---------- */

export type QuestId = 'inkomsten' | 'kosten' | 'sparen' | 'positief'

export interface Quest {
  id: QuestId
  title: string
  hint: string
  xp: number
  done: boolean
}

export function depositedIn(state: BudgetState, month: MonthKey): number {
  return roundCents(state.deposits.filter(d => d.month === month).reduce((sum, d) => sum + d.amount, 0))
}

function monthFree(state: BudgetState, month: MonthBudget): number {
  return monthlyTotal(month.incomes) - monthlyTotal(month.expenses) - savingsInMonth(state.goals, state.deposits, month.month)
}

export function monthQuests(state: BudgetState, key: MonthKey): Quest[] {
  const month = state.months[key]
  const incomesDone = Boolean(month && month.incomes.length > 0 && month.incomes.every(i => !i.pending))
  const expensesDone = Boolean(month && month.expenses.length > 0 && month.expenses.every(e => !e.pending))
  const planned = monthlySavings(state.goals)
  const deposited = depositedIn(state, key)
  const savedDone = planned > 0 ? deposited + 0.005 >= planned : deposited > 0
  const withExtras = effectiveMonth(state, key)
  const positive = Boolean(withExtras && withExtras.incomes.length > 0 && monthFree(state, withExtras) >= 0)

  return [
    { id: 'inkomsten', title: t('Inkomsten ingeven'), hint: t('Bevestig al je inkomsten van deze maand'), xp: 20, done: incomesDone },
    { id: 'kosten', title: t('Kosten ingeven'), hint: t('Bevestig al je kosten van deze maand'), xp: 20, done: expensesDone },
    { id: 'sparen', title: t('Spaarpotten voeden'), hint: t('Stort minstens je geplande spaarbedrag'), xp: 60, done: savedDone },
    { id: 'positief', title: t('Binnen budget blijven'), hint: t('Geef niet meer uit dan je verdient'), xp: 50, done: positive },
  ]
}

/** Een geslaagde maand is afgesloten en bleef binnen budget. */
export function monthSucceeded(state: BudgetState, key: MonthKey): boolean {
  const month = effectiveMonth(state, key)

  return Boolean(state.months[key]?.closedAt && month && month.incomes.length > 0 && monthFree(state, month) >= 0)
}

/* ---------- Reeksen ---------- */

export interface Streak {
  current: number
  best: number
}

export function streak(state: BudgetState, today: MonthKey): Streak {
  // De lopende maand telt mee zodra ze geslaagd is; anders tellen we vanaf vorige maand.
  let cursor = monthSucceeded(state, today) ? today : shiftMonth(today, -1)
  let current = 0

  while (monthSucceeded(state, cursor)) {
    current++
    cursor = shiftMonth(cursor, -1)
  }

  let best = 0
  let run = 0
  const keys = Object.keys(state.months).sort()
  let previous: MonthKey | null = null

  for (const key of keys) {
    const consecutive = previous !== null && shiftMonth(previous, 1) === key

    if (monthSucceeded(state, key)) run = consecutive ? run + 1 : 1
    else run = 0
    best = Math.max(best, run)
    previous = key
  }

  return { current, best: Math.max(best, current) }
}

/* ---------- Dagen zonder uitgaves ---------- */

export type SpendDayState = 'vrij' | 'uitgave' | 'later' | 'voor-start'

export interface SpendDay {
  date: string
  state: SpendDayState

  /** Wat je die dag uitgaf buiten je vaste kosten. */
  spent: number
}

/** Dagen waarop je iets noteerde buiten je vaste kosten. */
function spendDates(state: BudgetState): Map<string, number> {
  const dates = new Map<string, number>()

  for (const month of Object.values(state.months)) {
    for (const tx of month.transactions ?? []) {
      if (tx.expenseId || tx.amount <= 0) continue
      dates.set(tx.date, roundCents((dates.get(tx.date) ?? 0) + tx.amount))
    }
  }

  return dates
}

/** De eerste dag waarop je iets noteerde: daarvoor weten we niet of je niets uitgaf. */
function firstLogged(dates: Map<string, number>): string | null {
  return [...dates.keys()].sort()[0] ?? null
}

function nextDay(date: string): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]

  return isoDay(new Date(y, m - 1, d + 1))
}

/** Elke dag van een maand: niets uitgegeven, wel iets uitgegeven, nog niet voorbij of voor je begon te noteren. */
export function spendCalendar(state: BudgetState, month: MonthKey, day = isoDay()): SpendDay[] {
  const dates = spendDates(state)
  const start = firstLogged(dates)
  const [y, m] = month.split('-').map(Number) as [number, number]
  const length = new Date(y, m, 0).getDate()

  return Array.from({ length }, (_, i) => {
    const date = `${month}-${String(i + 1).padStart(2, '0')}`
    const spent = dates.get(date) ?? 0
    const state: SpendDayState = date > day ? 'later' : spent > 0 ? 'uitgave' : !start || date < start ? 'voor-start' : 'vrij'

    return { date, state, spent }
  })
}

/** Dagen op rij zonder uitgaves buiten je vaste kosten: de lopende reeks (tot vandaag) en de langste ooit. */
export function noSpendStreak(state: BudgetState, day = isoDay()): Streak {
  const dates = spendDates(state)
  const start = firstLogged(dates)

  if (!start) return { current: 0, best: 0 }
  let current = 0
  let best = 0

  for (let date = start; date <= day; date = nextDay(date)) {
    current = dates.has(date) ? 0 : current + 1
    best = Math.max(best, current)
  }

  return { current, best }
}

/* ---------- Water geven ---------- */

/** XP per dag dat je je plantje water geeft. */
export const WATER_XP = 5

/** Dagen op rij dat je je plantje water gaf. Vandaag nog niet gegeven breekt de reeks niet. */
export function wateringStreak(state: BudgetState, day = isoDay()): Streak {
  const dates = [...new Set(state.game?.watered ?? [])].filter(d => d <= day).sort()
  let best = 0
  let run = 0
  let previous = ''

  for (const date of dates) {
    run = previous && nextDay(previous) === date ? run + 1 : 1
    best = Math.max(best, run)
    previous = date
  }

  const last = dates.at(-1)
  const alive = last === day || (last !== undefined && nextDay(last) === day)

  return { current: alive ? run : 0, best }
}

export type PlantMood = 'dorstig' | 'gewoon' | 'fier'

/**
 * Hoe je plantje erbij staat: slap als je bijna niets meer vrij te besteden hebt,
 * fier rechtop na een dag zonder uitgaves.
 */
export function plantMood(state: BudgetState, free: number, freeLeft: number, day = isoDay()): PlantMood {
  if (freeLeft < 0 || (free > 0 && freeLeft < free * 0.1)) return 'dorstig'
  const [y, m, d] = day.split('-').map(Number) as [number, number, number]
  const yesterday = isoDay(new Date(y, m - 1, d - 1))
  const calendar = spendCalendar(state, yesterday.slice(0, 7), day)

  return calendar.find(c => c.date === yesterday)?.state === 'vrij' ? 'fier' : 'gewoon'
}

/* ---------- Badges ---------- */

export type BadgeId =
  | 'eerste-maand' | 'eerste-storting' | 'drie-doelen' | 'buffer-half' | 'buffer-vol'
  | 'doel-bereikt' | 'reeks-3' | 'reeks-6' | 'spaarquote-20' | 'zuinig' | 'perfecte-maand'
  | 'boekhouder' | 'binnen-de-lijntjes' | 'halfweg' | 'stille-week' | 'trouwe-tuinier'

export interface BadgeDefinition {
  id: BadgeId
  title: string
  description: string
  xp: number
  pastel: 'lavender' | 'mint' | 'peach' | 'butter' | 'sky' | 'rose'
}

export const badgeDefinitions: BadgeDefinition[] = [
  { id: 'eerste-maand', title: 'Eerste stap', description: 'Geef alle inkomsten en kosten van een maand in', xp: 50, pastel: 'lavender' },
  { id: 'eerste-storting', title: 'Eerste euro', description: 'Stort voor het eerst in een spaarpot', xp: 30, pastel: 'mint' },
  { id: 'drie-doelen', title: 'Dromer', description: 'Heb drie spaarpotten tegelijk', xp: 40, pastel: 'sky' },
  { id: 'buffer-half', title: 'Vangnet', description: 'Vul je noodfonds voor de helft', xp: 80, pastel: 'butter' },
  { id: 'buffer-vol', title: 'Onverwoestbaar', description: 'Vul je noodfonds helemaal', xp: 150, pastel: 'mint' },
  { id: 'halfweg', title: 'Halfweg', description: 'Vul een spaarpot met doelbedrag tot de helft', xp: 50, pastel: 'sky' },
  { id: 'doel-bereikt', title: 'Doel bereikt', description: 'Haal het doelbedrag van een spaarpot', xp: 120, pastel: 'peach' },
  { id: 'reeks-3', title: 'Op dreef', description: 'Drie geslaagde maanden op rij', xp: 100, pastel: 'peach' },
  { id: 'reeks-6', title: 'Halfjaarheld', description: 'Zes geslaagde maanden op rij', xp: 200, pastel: 'rose' },
  { id: 'spaarquote-20', title: 'Twintig procent', description: 'Spaar in een maand 20 % van je inkomen', xp: 100, pastel: 'mint' },
  { id: 'zuinig', title: 'Zuinig', description: 'Sluit een maand af met optionele kosten onder 5 % van je inkomen', xp: 60, pastel: 'sky' },
  { id: 'perfecte-maand', title: 'Perfecte maand', description: 'Voltooi alle maandquests', xp: 80, pastel: 'lavender' },
  { id: 'boekhouder', title: 'Boekhouder', description: 'Noteer 25 echte uitgaven bij Uitgaves', xp: 60, pastel: 'butter' },
  { id: 'stille-week', title: 'Stille week', description: 'Geef zeven dagen op rij niets uit buiten je vaste kosten', xp: 60, pastel: 'sky' },
  { id: 'trouwe-tuinier', title: 'Trouwe tuinier', description: 'Geef je plantje dertig dagen op rij water', xp: 80, pastel: 'mint' },
  { id: 'binnen-de-lijntjes', title: 'Binnen de lijntjes', description: 'Sluit een maand met genoteerde uitgaven af zonder meer uit te geven dan vrij te besteden', xp: 100, pastel: 'mint' },
]

export function earnedBadges(state: BudgetState, today: MonthKey, day = isoDay()): BadgeId[] {
  const months = Object.values(state.months)
  const buffer = state.goals.find(g => g.emergency)
  const { best } = streak(state, today)
  const earned = new Set<BadgeId>()

  if (months.some(m => m.incomes.length > 0 && m.expenses.length > 0 && [...m.incomes, ...m.expenses].every(i => !i.pending))) earned.add('eerste-maand')
  if (state.deposits.some(d => d.amount > 0)) earned.add('eerste-storting')
  if (state.goals.length >= 3) earned.add('drie-doelen')
  if (buffer && buffer.target > 0 && buffer.saved >= buffer.target / 2) earned.add('buffer-half')
  if (buffer && buffer.target > 0 && buffer.saved >= buffer.target) earned.add('buffer-vol')
  if (state.goals.some(g => g.target > 0 && g.saved >= g.target / 2)) earned.add('halfweg')
  if (state.goals.some(g => g.target > 0 && g.saved >= g.target)) earned.add('doel-bereikt')
  if (best >= 3) earned.add('reeks-3')
  if (best >= 6) earned.add('reeks-6')

  if (months.reduce((sum, m) => sum + (m.transactions?.length ?? 0), 0) >= 25) earned.add('boekhouder')
  if (noSpendStreak(state, day).best >= 7) earned.add('stille-week')
  if (wateringStreak(state, day).best >= 30) earned.add('trouwe-tuinier')

  for (const own of months) {
    if (!own.closedAt) continue
    const month = effectiveMonth(state, own.month) ?? own

    // Binnen de lijntjes: wat je noteerde, past in je vrij te besteden geld.
    const outside = categoryBudgets(month).reduce((sum, c) => sum + Math.max(0, c.spent - c.budget), 0)
    const free = monthlyTotal(month.incomes) - monthlyTotal(month.expenses) - savingsInMonth(state.goals, state.deposits, month.month)

    if ((month.transactions?.length ?? 0) > 0 && free - outside >= 0) {
      earned.add('binnen-de-lijntjes')
    }

    const income = monthlyTotal(month.incomes)

    if (income <= 0) continue
    if (depositedIn(state, month.month) >= income * 0.2) earned.add('spaarquote-20')
    const wants = monthlyTotal(month.expenses.filter(e => !e.essential))

    if (wants <= income * 0.05) earned.add('zuinig')
    if (monthQuests(state, month.month).every(q => q.done)) earned.add('perfecte-maand')
  }

  return badgeDefinitions.map(b => b.id).filter(id => earned.has(id))
}

/* ---------- XP en levels ---------- */

export interface LevelInfo {
  level: number
  name: string
  min: number
  next: number | null

  /** 0–100 binnen het huidige level. */
  progress: number
}

export const levels = [
  { name: 'Zaadje', min: 0 },
  { name: 'Kiempje', min: 100 },
  { name: 'Scheutje', min: 250 },
  { name: 'Plantje', min: 450 },
  { name: 'Struikje', min: 700 },
  { name: 'Boompje', min: 1000 },
  { name: 'Boom', min: 1400 },
  { name: 'Bloeiende boom', min: 1900 },
  { name: 'Woud', min: 2500 },
]

export function levelFor(xp: number): LevelInfo {
  let index = 0

  levels.forEach((level, i) => {
    if (xp >= level.min) index = i
  })

  const current = levels[index]!
  const next = levels[index + 1]
  const progress = next ? Math.round(((xp - current.min) / (next.min - current.min)) * 100) : 100

  return { level: index + 1, name: t(current.name), min: current.min, next: next?.min ?? null, progress }
}

export interface GameProgress {
  xp: number
  level: LevelInfo
  streak: Streak
  badges: BadgeId[]
  quests: Quest[]
}

/** Alles wordt afgeleid uit je budget, zodat XP nooit uit de pas loopt met je gegevens. */
export function gameProgress(state: BudgetState, today: MonthKey, day = isoDay()): GameProgress {
  const questXp = Object.keys(state.months).reduce(
    (sum, key) => sum + monthQuests(state, key).filter(q => q.done).reduce((s, q) => s + q.xp, 0),
    0,
  )

  const badges = earnedBadges(state, today, day)
  const badgeXp = badgeDefinitions.filter(b => badges.includes(b.id)).reduce((sum, b) => sum + b.xp, 0)
  const waterXp = new Set(state.game?.watered ?? []).size * WATER_XP
  const xp = questXp + badgeXp + waterXp

  return { xp, level: levelFor(xp), streak: streak(state, today), badges, quests: monthQuests(state, today) }
}

/** Ids van mijlpalen (spaarpotten, badges en levels) die je nog niet gevierd hebt. */
export function uncelebrated(progress: GameProgress, celebrated: string[], goals: SavingsGoal[] = [], records: string[] = []): string[] {
  const ids = [
    ...goalMilestoneIds(goals),
    ...records,
    ...progress.badges.map(b => `badge:${b}`),
    ...Array.from({ length: progress.level.level - 1 }, (_, i) => `level:${i + 2}`),
  ]

  return ids.filter(id => !celebrated.includes(id))
}
