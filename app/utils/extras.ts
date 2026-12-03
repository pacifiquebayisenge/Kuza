import type { BudgetState, Expense, ExtraItem, Income, MonthBudget, MonthKey, Repeat } from '../types/budget'
import { roundCents, toMonthly, weeklyCount } from './budget'

const DAY = 86_400_000

function parseDay(date: string): { year: number, month: number, day: number } {
  const [year, month, day] = date.split('-').map(Number)

  return { year: year!, month: month!, day: day! }
}

function utc(year: number, month: number, day: number): number {
  return Date.UTC(year, month - 1, day)
}

function iso(time: number): string {
  return new Date(time).toISOString().slice(0, 10)
}

function lastDayOf(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

/** Alle datums (JJJJ-MM-DD) waarop een extra in de gegeven maand valt. */
export function occurrencesIn(item: ExtraItem, month: MonthKey): string[] {
  const start = parseDay(item.date)
  const startKey = item.date.slice(0, 7)

  if (month < startKey) return []
  if (item.until && month > item.until) return []

  const [year, monthNumber] = month.split('-').map(Number) as [number, number]
  const last = lastDayOf(year, monthNumber)
  const dayIn = (day: number) => iso(utc(year, monthNumber, Math.min(day, last)))

  switch (item.repeat) {
    case 'eenmalig':
      return month === startKey ? [item.date] : []
    case 'maandelijks':
      return [dayIn(start.day)]
    case 'jaarlijks':
      return monthNumber === start.month ? [dayIn(start.day)] : []

    case 'wekelijks': {
      const first = utc(start.year, start.month, start.day)
      const monthStart = utc(year, monthNumber, 1)
      const monthEnd = utc(year, monthNumber, last)
      const skip = Math.max(0, Math.ceil((monthStart - first) / (7 * DAY)))
      const dates: string[] = []

      for (let time = first + skip * 7 * DAY; time <= monthEnd; time += 7 * DAY) dates.push(iso(time))

      return dates
    }
  }
}

/** Totaal van een extra in een maand: bedrag × aantal keer. */
export function extraTotal(item: ExtraItem, month: MonthKey): number {
  return roundCents(item.amount * occurrencesIn(item, month).length)
}

export interface MonthExtra {
  item: ExtraItem
  dates: string[]
  total: number
}

/** De extra's die in een maand vallen, per soort. */
export function extrasInMonth(extras: ExtraItem[], month: MonthKey, kind?: ExtraItem['kind']): MonthExtra[] {
  return extras
    .filter(item => !kind || item.kind === kind)
    .map(item => ({ item, dates: occurrencesIn(item, month), total: extraTotal(item, month) }))
    .filter(entry => entry.dates.length > 0)
    .sort((a, b) => a.dates[0]!.localeCompare(b.dates[0]!))
}

/** Zet de extra's van een maand om naar gewone inkomsten en kosten, zodat alle berekeningen ze meetellen. */
export function extraSources(extras: ExtraItem[], month: MonthKey): { incomes: Income[], expenses: Expense[] } {
  const incomes: Income[] = []
  const expenses: Expense[] = []

  for (const { item, dates, total } of extrasInMonth(extras, month)) {
    const id = `extra-${item.id}-${month}`

    if (item.kind === 'inkomen') {
      incomes.push({ id, name: item.name, amount: total, frequency: 'maandelijks', extraId: item.id, note: item.note })
    }
    else {
      expenses.push({
        id,
        name: item.name,
        amount: total,
        frequency: 'maandelijks',
        category: item.category ?? 'overig',
        essential: item.essential ?? false,

        // Eén betaling deze maand: dan kan ze als vaste kost met datum verschijnen.
        dueDay: dates.length === 1 ? Number(dates[0]!.slice(8)) : undefined,
        extraId: item.id,
        note: item.note,
      })
    }
  }

  return { incomes, expenses }
}

/**
 * Je eigen bronnen met hun echte bedrag in deze maand: een wekelijkse bron telt
 * 4 of 5 keer en wordt een gewoon maandbedrag, zodat alle berekeningen kloppen.
 */
export function resolveSources<T extends Income | Expense>(items: T[], month: MonthKey): T[] {
  return items.map((item) => {
    if (item.frequency !== 'wekelijks') return item
    const times = weeklyCount(month, item.dueDay)

    return {
      ...item,
      amount: toMonthly(item.amount, 'wekelijks', month, item.dueDay),
      frequency: 'maandelijks',

      // Meerdere betalingen in een maand zijn geen vaste kost met één betaaldag.
      dueDay: times === 1 ? item.dueDay : undefined,
    }
  })
}

/**
 * De maand zoals alle berekeningen ze zien: je eigen bronnen plus de extra's.
 * Geeft ook een maand terug als er alleen extra's zijn.
 */
export function effectiveMonth(state: Pick<BudgetState, 'months' | 'extras'>, month: MonthKey): MonthBudget | undefined {
  const own = state.months[month]
  const extra = extraSources(state.extras ?? [], month)

  if (!own && extra.incomes.length + extra.expenses.length === 0) return undefined
  const base = own ?? { month, incomes: [], expenses: [] }

  return {
    ...base,
    incomes: [...resolveSources(base.incomes, month), ...extra.incomes],
    expenses: [...resolveSources(base.expenses, month), ...extra.expenses],
  }
}

export const repeatLabels: Record<Repeat, string> = {
  eenmalig: 'Eenmalig',
  wekelijks: 'Elke week',
  maandelijks: 'Elke maand',
  jaarlijks: 'Elk jaar',
}
