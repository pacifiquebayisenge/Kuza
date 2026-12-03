import { reactive } from 'vue'
import type { ExpenseCategory } from '~/types/budget'
import { categoryColor, categoryLabel } from '~/utils/categories'
import { formatEuro } from '~/utils/format'
import { t } from '~/utils/i18n'
import type { CategoryBudget } from '~/utils/transactions'

export type SpendSource = 'budget' | 'budget-over' | 'free' | 'free-over'

export interface SpendNote {
  source: SpendSource
  title: string
  detail: string
  color: string

  /** Hoeveel van het budget gebruikt is (0-100), enkel bij een budget. */
  percent: number | null
}

/**
 * Legt uit waar een net genoteerde uitgave van afgaat.
 * `budgets` en `freeLeft` zijn de toestand ná het bewaren.
 */
export function spendNote(budgets: CategoryBudget[], freeLeft: number, category: ExpenseCategory, amount: number): SpendNote {
  const budget = budgets.find(b => b.category === category && b.budget > 0)
  const label = categoryLabel(category)
  const color = categoryColor(category)

  const freeText = freeLeft >= 0
    ? t('Nog {a} vrij te besteden.', { a: formatEuro(freeLeft) })
    : t('Je vrij te besteden geld is op: {a} te veel.', { a: formatEuro(-freeLeft) })

  if (budget && budget.remaining >= 0) {
    return {
      source: 'budget',
      title: t('Uit je budget voor {cat}', { cat: label.toLowerCase() }),
      detail: t('Nog {a} van {b} over.', { a: formatEuro(budget.remaining), b: formatEuro(budget.budget) }),
      color,
      percent: Math.min(100, budget.percent),
    }
  }

  if (budget) {
    return {
      source: 'budget-over',
      title: t('{a} meer dan gepland voor {cat}', { a: formatEuro(-budget.remaining), cat: label.toLowerCase() }),
      detail: `${t('Dat gaat van je vrij te besteden geld af.')} ${freeText}`,
      color,
      percent: 100,
    }
  }

  return {
    source: freeLeft >= 0 ? 'free' : 'free-over',
    title: t('{a} uit vrij te besteden', { a: formatEuro(amount) }),
    detail: freeText,
    color,
    percent: null,
  }
}

/** De melding die na het bewaren even onderaan verschijnt. */
export const spendToast = reactive<{ note: SpendNote | null, key: number }>({ note: null, key: 0 })

export function showSpendNote(note: SpendNote) {
  spendToast.note = note
  spendToast.key += 1
}

export function hideSpendNote() {
  spendToast.note = null
}
