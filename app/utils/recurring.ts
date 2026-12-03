import type { ExpenseCategory, MonthBudget, MonthKey } from '../types/budget'
import { roundCents } from './budget'
import { shiftMonth } from './months'

export interface RecurringSuggestion {

  /** Genormaliseerde omschrijving, ook gebruikt om een voorstel weg te klikken. */
  key: string
  description: string
  category: ExpenseCategory

  /** Laatst betaalde bedrag. */
  amount: number

  /** Maanden waarin de uitgave terugkwam (oudste eerst). */
  months: MonthKey[]
}

const normalize = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ')

/** Boodschappen bij dezelfde winkel zijn geen vaste kost, ook al komen ze elke maand terug. */
const SKIP_CATEGORIES: ExpenseCategory[] = ['boodschappen']

/** Hoe ver bedragen van elkaar mogen liggen om nog als "hetzelfde" te tellen. */
const TOLERANCE = 0.15

/** Zoveel van de laatste maanden bekijken… */
const WINDOW = 4

/** …en zo vaak moet een uitgave daarin terugkomen. */
const MIN_MONTHS = 3

/**
 * Zoekt uitgaven die je elke maand zelf noteert maar nog geen vaste kost zijn, bv. Netflix.
 * Voorwaarden: in minstens 3 van de laatste 4 maanden, telkens één keer per maand
 * (zo valt een wekelijkse boodschap bij Colruyt weg) en met ongeveer hetzelfde bedrag.
 * Boodschappen tellen nooit mee: die plan je al als budget per categorie.
 */
export function recurringSuggestions(
  months: Record<MonthKey, MonthBudget>,
  current: MonthKey,
  dismissed: string[] = [],
): RecurringSuggestion[] {
  const window = Array.from({ length: WINDOW }, (_, i) => shiftMonth(current, i - WINDOW + 1))
  const planned = new Set((months[current]?.expenses ?? []).map(e => normalize(e.name)))
  const seen = new Map<string, Array<{ month: MonthKey, amount: number, description: string, category: ExpenseCategory, count: number }>>()

  for (const key of window) {
    const perMonth = new Map<string, { amount: number, description: string, category: ExpenseCategory, count: number }>()

    for (const t of months[key]?.transactions ?? []) {
      if (t.expenseId || SKIP_CATEGORIES.includes(t.category)) continue
      const name = normalize(t.description)

      if (!name) continue
      const entry = perMonth.get(name)

      if (entry) {
        entry.count++
        entry.amount += t.amount
      }
      else {
        perMonth.set(name, { amount: t.amount, description: t.description.trim(), category: t.category, count: 1 })
      }
    }

    for (const [name, entry] of perMonth) seen.set(name, [...(seen.get(name) ?? []), { month: key, ...entry }])
  }

  const out: RecurringSuggestion[] = []

  for (const [name, hits] of seen) {
    if (hits.length < MIN_MONTHS || planned.has(name) || dismissed.includes(name)) continue
    if (hits.some(h => h.count > 1)) continue
    const amounts = hits.map(h => h.amount).sort((a, b) => a - b)
    const median = amounts[Math.floor(amounts.length / 2)]!

    if (median <= 0 || amounts.some(a => Math.abs(a - median) / median > TOLERANCE)) continue
    const last = hits[hits.length - 1]!

    out.push({ key: name, description: last.description, category: last.category, amount: roundCents(last.amount), months: hits.map(h => h.month) })
  }

  return out.sort((a, b) => b.amount - a.amount)
}
