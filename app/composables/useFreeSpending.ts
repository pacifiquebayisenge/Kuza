import { computed } from 'vue'
import { useBudgetStore } from '~/stores/budget'
import { formatEuro } from '~/utils/format'
import { t } from '~/utils/i18n'
import { formatDay } from '~/utils/transactions'

export interface FreeSpendingItem {
  key: string
  category: string
  label: string
  amount: number
  sub?: string

  /** Datum van de uitgave (JJJJ-MM-DD); leeg voor "meer dan gepland" bij een budget. */
  date?: string
}

/**
 * Wat van je vrij te besteden geld afging: elke uitgave in een categorie zonder plan,
 * en per budget het stuk boven wat je plande.
 */
export function useFreeSpending() {
  const store = useBudgetStore()

  return computed(() => {
    const out: FreeSpendingItem[] = []

    for (const b of store.budgets) {
      if (b.spent <= b.budget) continue

      if (b.budget <= 0) {
        for (const tx of store.transactions.filter(x => x.category === b.category)) {
          out.push({ key: tx.id, category: tx.category, label: tx.description, amount: tx.amount, sub: `${b.label} · ${formatDay(tx.date)}`, date: tx.date })
        }
      }
      else {
        out.push({ key: b.category, category: b.category, label: b.label, amount: b.spent - b.budget, sub: t('meer dan de geplande {bedrag}', { bedrag: formatEuro(b.budget) }) })
      }
    }

    // Op datum, nieuwste eerst; overschreden budgetten (zonder datum) bovenaan.
    return out.sort((a, b) => (b.date ?? '9999').localeCompare(a.date ?? '9999') || b.amount - a.amount)
  })
}
