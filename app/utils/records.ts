import type { BudgetState, MonthKey, Pastel } from '../types/budget'
import { monthlyTotal, roundCents } from './budget'
import { effectiveMonth } from './extras'
import { formatEuro, formatPercent } from './format'
import { depositedIn } from './game'
import { t, tn } from './i18n'
import { spentTotal } from './transactions'

export type RecordId = 'zuinigste-maand' | 'boodschappen' | 'meest-gespaard' | 'spaarquote' | 'meest-over' | 'boekhouder' | 'reeks'

export interface PersonalRecord {
  id: RecordId
  title: string

  /** Het record, al opgemaakt ("€ 284,10", "23 %", "6 maanden"). */
  value: string

  /** Wanneer je het haalde; leeg voor een reeks die nog loopt. */
  month: MonthKey | null

  /** Gehaald in je laatst afgeronde maand. */
  isNew: boolean
  pastel: Pastel
}

interface MonthFigures {
  month: MonthKey
  income: number
  spent: number
  groceries: number
  saved: number
  logged: number
}

/** Pas records tonen als er genoeg maanden zijn om mee te vergelijken. */
export const MIN_MONTHS = 3

/** Afgeronde maanden (vóór de huidige) met genoteerde uitgaven, oudste eerst. */
function completeMonths(state: BudgetState, current: MonthKey): MonthFigures[] {
  return Object.keys(state.months)
    .filter(key => key < current)
    .sort()
    .flatMap((key) => {
      const month = effectiveMonth(state, key)
      const list = month?.transactions ?? []

      if (!month || list.length === 0) return []

      return [{
        month: key,
        income: monthlyTotal(month.incomes),
        spent: spentTotal(list),
        groceries: roundCents(list.filter(tx => tx.category === 'boodschappen').reduce((sum, tx) => sum + tx.amount, 0)),
        saved: depositedIn(state, key),
        logged: list.length,
      }]
    })
}

/** Beste maand volgens een maatstaf; bij gelijkspel telt de eerste keer (een record evenaren is geen nieuw record). */
function best(list: MonthFigures[], value: (m: MonthFigures) => number, lowest = false): MonthFigures | null {
  let winner: MonthFigures | null = null

  for (const m of list) {
    if (!winner || (lowest ? value(m) < value(winner) : value(m) > value(winner))) winner = m
  }

  return winner
}

/**
 * Je persoonlijke records over alle afgeronde maanden: zuinigste maand, meest gespaard, …
 * Een record is "nieuw" als je het in je laatst afgeronde maand haalde.
 */
export function personalRecords(state: BudgetState, current: MonthKey, bestStreak = 0): PersonalRecord[] {
  const list = completeMonths(state, current)

  if (list.length < MIN_MONTHS) return []
  const latest = list[list.length - 1]!.month
  const out: PersonalRecord[] = []

  const add = (id: RecordId, title: string, winner: MonthFigures | null, value: string, pastel: Pastel) => {
    if (winner) out.push({ id, title, value, month: winner.month, isNew: winner.month === latest, pastel })
  }

  const cheapest = best(list, m => m.spent, true)

  add('zuinigste-maand', t('Zuinigste maand'), cheapest, formatEuro(cheapest?.spent ?? 0), 'mint')

  const withGroceries = list.filter(m => m.groceries > 0)
  const groceries = withGroceries.length >= MIN_MONTHS ? best(withGroceries, m => m.groceries, true) : null

  add('boodschappen', t('Goedkoopste boodschappen'), groceries, formatEuro(groceries?.groceries ?? 0), 'butter')

  const saved = best(list.filter(m => m.saved > 0), m => m.saved)

  add('meest-gespaard', t('Meest gespaard in één maand'), saved, formatEuro(saved?.saved ?? 0), 'sky')

  const rate = best(list.filter(m => m.income > 0 && m.saved > 0), m => m.saved / m.income)

  add('spaarquote', t('Hoogste spaarquote'), rate, formatPercent(rate ? (rate.saved / rate.income) * 100 : 0), 'lavender')

  const rest = (m: MonthFigures) => m.income - m.spent - m.saved
  const most = best(list.filter(m => rest(m) > 0), rest)

  add('meest-over', t('Meest overgehouden'), most, formatEuro(most ? roundCents(rest(most)) : 0), 'peach')

  const logged = best(list, m => m.logged)

  add('boekhouder', t('Meeste uitgaven genoteerd'), logged, String(logged?.logged ?? 0), 'rose')

  if (bestStreak > 1) {
    out.push({ id: 'reeks', title: t('Langste reeks zonder tekort'), value: tn(bestStreak, '{n} maand', '{n} maanden'), month: null, isNew: false, pastel: 'mint' })
  }

  return out
}

/** Ids om een nieuw record één keer te vieren. */
export function newRecordIds(records: PersonalRecord[]): string[] {
  return records.filter(r => r.isNew && r.month).map(r => `record:${r.id}:${r.month}`)
}
