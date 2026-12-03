import type { ExpenseCategory, MonthBudget, MonthKey } from '../types/budget'
import { roundCents } from './budget'
import { categoryLabel } from './categories'
import { formatEuro, formatPercent } from './format'
import { t } from './i18n'
import { shiftMonth } from './months'

export interface CategoryChange {

  /** Uniek per maand, categorie en soort, om een melding weg te tikken. */
  id: string
  category: ExpenseCategory
  label: string
  kind: 'verschil' | 'trend'
  direction: 'meer' | 'minder'
  current: number

  /** Gemiddelde van de vergelijkingsmaanden. */
  average: number
  diff: number

  /** Verschil in procent tegenover het gemiddelde. */
  pct: number

  /** Bij een trend: zoveel maanden na elkaar. */
  months: number
  tone: 'goed' | 'let-op'
  text: string
}

/** Pas melden vanaf zoveel verschil, zodat niet elke euro een melding geeft. */
export const MIN_PCT = 25

export const MIN_EUR = 20

/** Vergelijken met zoveel maanden ervoor. */
const LOOKBACK = 3

/** Wat je zelf uitgaf per categorie (zonder vaste kosten), eventueel tot en met een bepaalde dag. */
function spentByCategory(month: MonthBudget | undefined, untilDay = 31): Map<ExpenseCategory, number> | null {
  const list = month?.transactions ?? []

  if (list.length === 0) return null
  const out = new Map<ExpenseCategory, number>()

  for (const tx of list) {
    // Vaste kosten (huur, abonnementen, …) zijn je plan, geen gedrag: niet vergelijken.
    if (tx.expenseId) continue
    if (Number(tx.date.slice(8, 10)) > untilDay) continue
    out.set(tx.category, (out.get(tx.category) ?? 0) + tx.amount)
  }

  return out
}

/**
 * Wat valt op deze maand? Per categorie vergelijken we met het gemiddelde van de 3 maanden ervoor.
 * Een lopende maand vergelijken we eerlijk: tot vandaag, tegenover dezelfde dag in vorige maanden.
 * Daarnaast: categorieën die al 3 afgelopen maanden na elkaar dalen of stijgen.
 */
export function categoryChanges(months: Record<MonthKey, MonthBudget>, key: MonthKey, today?: Date): CategoryChange[] {
  const running = today !== undefined && `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}` === key
  const untilDay = running ? today!.getDate() : 31
  const now = spentByCategory(months[key], untilDay)

  if (!now) return []

  const previous = Array.from({ length: LOOKBACK }, (_, i) => spentByCategory(months[shiftMonth(key, -(i + 1))], untilDay))
    .filter((m): m is Map<ExpenseCategory, number> => m !== null)

  const out: CategoryChange[] = []

  if (previous.length >= 2) {
    const categories = new Set([...now.keys(), ...previous.flatMap(m => [...m.keys()])])

    for (const category of categories) {
      const current = roundCents(now.get(category) ?? 0)
      const average = roundCents(previous.reduce((sum, m) => sum + (m.get(category) ?? 0), 0) / previous.length)
      const diff = roundCents(current - average)

      if (average <= 0 || Math.abs(diff) < MIN_EUR) continue

      // Een eenmalige uitgave in één vorige maand is geen gewoonte: enkel vergelijken met wat regelmatig terugkomt.
      if (previous.filter(m => (m.get(category) ?? 0) > 0).length < 2) continue
      const pct = Math.round((diff / average) * 100)

      if (Math.abs(pct) < MIN_PCT) continue
      const label = categoryLabel(category)
      const params = { pct: formatPercent(Math.abs(pct)), categorie: label.toLowerCase(), bedrag: formatEuro(Math.abs(diff)) }
      const more = diff > 0

      out.push({
        id: `${key}:${category}:${more ? 'meer' : 'minder'}`,
        category, label, kind: 'verschil', direction: more ? 'meer' : 'minder', current, average, diff, pct, months: previous.length,
        tone: more ? 'let-op' : 'goed',
        text: current === 0 && !running
          ? t('Je gaf niets uit aan {categorie}, terwijl dat gemiddeld {gemiddeld} is.', { categorie: params.categorie, gemiddeld: formatEuro(average) })
          : running
          ? (more
              ? t('Tot nu toe gaf je {pct} meer uit aan {categorie} dan op dezelfde dag in vorige maanden ({bedrag} meer).', params)
              : t('Tot nu toe gaf je {pct} minder uit aan {categorie} dan op dezelfde dag in vorige maanden ({bedrag} minder).', params))
          : (more
              ? t('Je gaf {pct} meer uit aan {categorie} dan gemiddeld ({bedrag} meer).', params)
              : t('Je gaf {pct} minder uit aan {categorie} dan gemiddeld ({bedrag} minder).', params)),
      })
    }
  }

  // Trends: enkel over afgelopen, volledige maanden.
  const last = running ? shiftMonth(key, -1) : key
  const full = [2, 1, 0].map(i => spentByCategory(months[shiftMonth(last, -i)]))

  if (full.every(Boolean)) {
    const [a, b, c] = full as Array<Map<ExpenseCategory, number>>

    for (const category of new Set([...a!.keys(), ...b!.keys(), ...c!.keys()])) {
      const values = [a!, b!, c!].map(m => m.get(category) ?? 0)
      const down = values[0]! > values[1]! && values[1]! > values[2]!
      const up = values[0]! < values[1]! && values[1]! < values[2]!

      // Alleen echte trends: samen minstens het minimumverschil.
      if ((!down && !up) || Math.abs(values[2]! - values[0]!) < MIN_EUR) continue
      if (out.some(o => o.category === category)) continue
      const label = categoryLabel(category)

      out.push({
        id: `${last}:${category}:trend-${down ? 'minder' : 'meer'}`,
        category, label, kind: 'trend', direction: down ? 'minder' : 'meer',
        current: roundCents(values[2]!), average: roundCents(values[0]!), diff: roundCents(values[2]! - values[0]!),
        pct: values[0]! > 0 ? Math.round(((values[2]! - values[0]!) / values[0]!) * 100) : 0,
        months: 3,
        tone: down ? 'goed' : 'let-op',
        text: down
          ? t('Je uitgaven aan {categorie} dalen al {n} maanden na elkaar 📉', { categorie: label.toLowerCase(), n: 3 })
          : t('Je uitgaven aan {categorie} stijgen al {n} maanden na elkaar 📈', { categorie: label.toLowerCase(), n: 3 }),
      })
    }
  }

  // Grootste verschillen eerst; bij gelijke grootte gaat "let op" voor.
  return out.sort((x, y) => Math.abs(y.diff) - Math.abs(x.diff) || (x.tone === 'let-op' ? -1 : 1))
}
