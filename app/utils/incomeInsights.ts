import type { BudgetState, Income, MonthKey, SavingsGoal } from '../types/budget'
import { roundCents, summarize, toMonthly } from './budget'
import { effectiveMonth, extraSources } from './extras'
import { shiftMonth } from './months'

/** Een bron herkennen over maanden heen: ingeplande extra's op hun id, de rest op naam. */
export function sourceKey(income: Pick<Income, 'name' | 'extraId'>): string {
  return income.extraId ? `extra:${income.extraId}` : `naam:${income.name.trim().toLowerCase()}`
}

function incomeOf(income: Income, month: MonthKey): number {
  return toMonthly(income.amount, income.frequency, month, income.dueDay)
}

export interface IncomeSlice {
  key: string
  name: string
  amount: number
}

export interface IncomeMonth {
  month: MonthKey
  total: number
  slices: IncomeSlice[]
  hasData: boolean
}

/** Inkomen per bron voor de laatste `count` maanden tot en met `until`, oudste eerst. */
export function incomeByMonth(state: Pick<BudgetState, 'months' | 'extras'>, until: MonthKey, count = 12): IncomeMonth[] {
  const result: IncomeMonth[] = []

  for (let offset = count - 1; offset >= 0; offset--) {
    const month = shiftMonth(until, -offset)
    const incomes = effectiveMonth(state, month)?.incomes ?? []
    const slices = incomes.map(i => ({ key: sourceKey(i), name: i.name, amount: incomeOf(i, month) })).filter(s => s.amount > 0)

    result.push({ month, slices, total: roundCents(slices.reduce((sum, s) => sum + s.amount, 0)), hasData: slices.length > 0 })
  }

  return result
}

export interface IncomeChange {
  key: string
  name: string
  now: number
  before: number
  diff: number

  /** Nieuw deze maand, of vorige maand nog wel en nu niet meer. */
  status: 'nieuw' | 'weg' | 'gelijk' | 'anders'
}

/** Elke bron deze maand tegenover de maand ervoor. */
export function incomeChanges(state: Pick<BudgetState, 'months' | 'extras'>, month: MonthKey): { rows: IncomeChange[], now: number, before: number, hasBefore: boolean } {
  const [before, now] = incomeByMonth(state, month, 2) as [IncomeMonth, IncomeMonth]
  const rows: IncomeChange[] = []

  for (const slice of now.slices) {
    const prev = before.slices.find(s => s.key === slice.key)
    const diff = roundCents(slice.amount - (prev?.amount ?? 0))

    rows.push({ key: slice.key, name: slice.name, now: slice.amount, before: prev?.amount ?? 0, diff, status: !prev ? 'nieuw' : diff === 0 ? 'gelijk' : 'anders' })
  }

  for (const slice of before.slices) {
    if (!now.slices.some(s => s.key === slice.key)) rows.push({ key: slice.key, name: slice.name, now: 0, before: slice.amount, diff: -slice.amount, status: 'weg' })
  }

  return { rows, now: now.total, before: before.total, hasBefore: before.hasData }
}

/**
 * Van elke € 100: kosten, sparen en wat vrij blijft, in hele euro's die samen precies 100 zijn.
 * Bij een tekort is "vrij" 0 en tellen kosten en sparen samen tot meer dan 100 niet mee: dan geeft het null.
 */
export function perHundred(income: number, costs: number, savings: number): { costs: number, savings: number, free: number } | null {
  if (income <= 0 || costs + savings > income) return null
  const raw = [costs, savings, income - costs - savings].map(v => (v / income) * 100)
  const floors = raw.map(Math.floor)
  let left = 100 - floors.reduce((a, b) => a + b, 0)

  // Grootste rest eerst, zodat de afronding samen 100 geeft.
  for (const index of raw.map((v, i) => [v - Math.floor(v), i] as const).sort((a, b) => b[0] - a[0]).map(([, i]) => i)) {
    if (left <= 0) break
    floors[index]! += 1
    left -= 1
  }

  return { costs: floors[0]!, savings: floors[1]!, free: floors[2]! }
}

export interface Payday {
  name: string
  date: string
  daysLeft: number

  /** Hoeveel dagen de periode tussen twee loondagen telt (voor de ring). */
  periodDays: number
}

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate()
}

function payDate(year: number, monthIndex: number, day: number): Date {
  return new Date(year, monthIndex, Math.min(day, daysInMonth(year, monthIndex)))
}

/** De eerstvolgende loondag van een maandelijks inkomen met een betaaldag (vandaag telt nog niet mee). */
export function nextPayday(incomes: Income[], today = new Date()): Payday | null {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  let best: Payday | null = null

  for (const income of incomes) {
    if (income.frequency !== 'maandelijks' || !income.payDay) continue
    let date = payDate(start.getFullYear(), start.getMonth(), income.payDay)

    if (date <= start) date = payDate(start.getFullYear(), start.getMonth() + 1, income.payDay)
    const previous = payDate(date.getFullYear(), date.getMonth() - 1, income.payDay)
    const daysLeft = Math.round((date.getTime() - start.getTime()) / 86_400_000)
    const periodDays = Math.round((date.getTime() - previous.getTime()) / 86_400_000)
    const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

    if (!best || daysLeft < best.daysLeft) best = { name: income.name, date: iso, daysLeft, periodDays }
  }

  return best
}

export type Weather = 'zonnig' | 'half' | 'bewolkt' | 'regen'

/** Het "weer" van een maand: hoeveel van je inkomen er overblijft na kosten en sparen. */
export function weatherFor(income: number, free: number): Weather {
  if (income <= 0) return free < 0 ? 'regen' : 'bewolkt'
  const share = free / income

  if (share < 0) return 'regen'
  if (share < 0.1) return 'bewolkt'
  if (share < 0.25) return 'half'

  return 'zonnig'
}

export interface MonthWeather {
  month: MonthKey
  weather: Weather
  free: number
  hasData: boolean
}

/** Het weer van de vorige maanden en een verwachting voor de volgende, met je huidige spaarpotten. */
export function weatherSeries(state: Pick<BudgetState, 'months' | 'extras'>, goals: SavingsGoal[], month: MonthKey, back = 2): MonthWeather[] {
  const result: MonthWeather[] = []

  for (let offset = -back; offset <= 1; offset++) {
    const key = shiftMonth(month, offset)
    const m = effectiveMonth(state, key)
    const hasData = Boolean(m && m.incomes.length + m.expenses.length > 0)
    const summary = summarize(m?.incomes ?? [], m?.expenses ?? [], goals)

    result.push({ month: key, weather: weatherFor(summary.income, summary.free), free: summary.free, hasData })
  }

  return result
}

/** Deze maand tegenover dezelfde maand een jaar eerder, alleen als er toen al inkomen was. */
export function lastYear(state: Pick<BudgetState, 'months' | 'extras'>, month: MonthKey): { before: number, now: number, diff: number, newNames: string[], month: MonthKey } | null {
  const earlier = shiftMonth(month, -12)
  const [then] = incomeByMonth(state, earlier, 1) as [IncomeMonth]

  if (!then.hasData) return null
  const [now] = incomeByMonth(state, month, 1) as [IncomeMonth]
  const newNames = now.slices.filter(s => !then.slices.some(p => p.key === s.key)).map(s => s.name)

  return { before: then.total, now: now.total, diff: roundCents(now.total - then.total), newNames, month: earlier }
}

export interface YearToDate {
  year: number

  /** Verdiend van januari tot en met de gekozen maand. */
  earned: number

  /** Verwacht voor de rest van het jaar: ingevulde maanden zoals ze zijn, andere met je vaste inkomsten van nu plus de geplande extra's. */
  expectedRest: number
  monthsWithData: number
}

/** Dit jaar tot nu, en wat er tot 31 december nog verwacht wordt. */
export function yearToDate(state: Pick<BudgetState, 'months' | 'extras'>, month: MonthKey): YearToDate {
  const year = Number(month.slice(0, 4))
  const monthIndex = Number(month.slice(5))
  const past = incomeByMonth(state, month, monthIndex)
  const own = state.months[month]?.incomes ?? []
  const template = own.filter(income => !income.until || income.until > month)
  let expectedRest = 0

  for (let offset = 1; offset <= 12 - monthIndex; offset++) {
    const key = shiftMonth(month, offset)

    if (state.months[key]?.incomes.length) {
      expectedRest += incomeByMonth(state, key, 1)[0]!.total
      continue
    }

    // Nog niet ingevuld: je vaste inkomsten van nu (wat dan nog loopt) plus wat er al ingepland staat.
    const recurring = template.filter(income => (income.frequency === 'maandelijks' || income.frequency === 'wekelijks') && (!income.until || income.until >= key))
    const extras = extraSources(state.extras ?? [], key).incomes

    expectedRest += [...recurring, ...extras].reduce((sum, income) => sum + incomeOf(income, key), 0)
  }

  return {
    year,
    earned: roundCents(past.reduce((sum, m) => sum + m.total, 0)),
    expectedRest: roundCents(expectedRest),
    monthsWithData: past.filter(m => m.hasData).length,
  }
}
