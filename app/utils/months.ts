import type { Expense, Income, MonthBudget, MonthKey } from '../types/budget'

export function monthKey(date: Date): MonthKey {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

/** Verschuift een maand: shiftMonth("2026-12", 1) → "2027-01". */
export function shiftMonth(key: MonthKey, delta: number): MonthKey {
  const [year, month] = key.split('-').map(Number)

  return monthKey(new Date(year!, month! - 1 + delta, 1))
}

/** Eerste dag van een maand als Date. */
export function monthStart(key: MonthKey): Date {
  const [year, month] = key.split('-').map(Number)

  return new Date(year!, month! - 1, 1)
}

/** Aantal maanden van a naar b (b - a). */
export function monthDiff(a: MonthKey, b: MonthKey): number {
  const [ya, ma] = a.split('-').map(Number)
  const [yb, mb] = b.split('-').map(Number)

  return (yb! - ya!) * 12 + (mb! - ma!)
}

export function emptyMonth(month: MonthKey): MonthBudget {
  return { month, incomes: [], expenses: [] }
}

/** De meest recente maand vóór `month` die al gegevens heeft. */
export function previousFilledMonth(months: Record<MonthKey, MonthBudget>, month: MonthKey): MonthBudget | null {
  const keys = Object.keys(months)
    .filter(key => key < month)
    .filter(key => months[key]!.incomes.length + months[key]!.expenses.length > 0)
    .sort()

  const last = keys.at(-1)

  return last ? months[last]! : null
}

type Source = Income | Expense

function copySources<T extends Source>(items: T[], prefix: string, month: MonthKey): T[] {
  return items.map((item, index) => ({ ...item, id: `${prefix}-${month}-${index}-${Math.random().toString(36).slice(2, 7)}`, pending: true }))
}

const repeatsMonthly = (item: Source) => item.frequency === 'maandelijks' || item.frequency === 'wekelijks'

/** Een krediet dat in deze maand al volledig afbetaald is, komt niet meer terug. */
const creditEnded = (item: Source, month: MonthKey) =>
  'credit' in item && item.credit !== undefined && monthDiff(item.credit.start, month) >= item.credit.termMonths

const repeatsYearly = (item: Source) => item.frequency === 'jaarlijks'

/** Met een einddatum: na die maand komt de bron niet meer terug. */
const stillRunning = (item: Source, month: MonthKey) => !item.until || item.until >= month

/**
 * Start een nieuwe maand. Met een sjabloon worden de bronnen van een vorige maand
 * overgenomen, maar elk bedrag moet je opnieuw bevestigen. Eenmalige bronnen komen niet
 * terug; jaarlijkse komen terug uit dezelfde maand vorig jaar (`yearAgo`).
 */
export function startMonth(month: MonthKey, template: MonthBudget | null, yearAgo: MonthBudget | null = null): MonthBudget {
  if (!template && !yearAgo) return emptyMonth(month)

  return {
    month,
    incomes: copySources([
      ...(template?.incomes.filter(repeatsMonthly) ?? []),
      ...(yearAgo?.incomes.filter(repeatsYearly) ?? []),
    ].filter(item => stillRunning(item, month)), 'inc', month),
    expenses: copySources([
      ...(template?.expenses.filter(repeatsMonthly) ?? []),
      ...(yearAgo?.expenses.filter(repeatsYearly) ?? []),
    ].filter(item => !creditEnded(item, month) && stillRunning(item, month)), 'exp', month),
  }
}

export interface MonthProgress {
  total: number
  confirmed: number
  pending: number

  /** 0–100 */
  percent: number
}

/** Hoeveel bronnen van een maand al bevestigd zijn. */
export function confirmationProgress(month: MonthBudget | undefined): MonthProgress {
  const all: Source[] = month ? [...month.incomes, ...month.expenses] : []
  const pending = all.filter(item => item.pending).length
  const confirmed = all.length - pending

  return {
    total: all.length,
    confirmed,
    pending,
    percent: all.length > 0 ? Math.round((confirmed / all.length) * 100) : 0,
  }
}

export function sortedMonthKeys(months: Record<MonthKey, MonthBudget>): MonthKey[] {
  return Object.keys(months).sort()
}
