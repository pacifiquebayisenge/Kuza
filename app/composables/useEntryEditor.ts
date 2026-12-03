import { computed, ref } from 'vue'
import type { EntryResult, Expense, ExtraItem, Income } from '~/types/budget'
import { useBudgetStore } from '~/stores/budget'
import { repeatLabels } from '~/utils/extras'
import { formatDayMonth, formatMonth } from '~/utils/format'
import { t } from '~/utils/i18n'
import { askConfirm } from '~/utils/confirm'

/**
 * Gedeelde logica voor de pagina's Inkomsten en Kosten: één formulier voor een gewone bron
 * én voor iets ingeplands (op een datum, ook in een andere maand). Verplaats je een bron naar
 * een andere maand, of een ingeplande naar deze maand, dan wisselt ze van soort.
 */
export function useEntryEditor<T extends Income | Expense>(kind: ExtraItem['kind']) {
  const store = useBudgetStore()
  const modalOpen = ref(false)
  const editing = ref<T | null>(null)
  const editingPlanned = ref<ExtraItem | null>(null)

  /** Wat in de gekozen maand ingepland staat, met de data en het totaal. */
  const plannedThisMonth = computed(() => store.monthExtras.filter(e => e.item.kind === kind))

  function openNew() {
    editing.value = null
    editingPlanned.value = null
    modalOpen.value = true
  }

  function openEdit(entry: T) {
    editing.value = entry
    editingPlanned.value = null
    modalOpen.value = true
  }

  function openPlanned(item: ExtraItem) {
    editing.value = null
    editingPlanned.value = item
    modalOpen.value = true
  }

  function addToMonth(draft: Omit<T, 'id'>) {
    if (kind === 'inkomen') store.addIncome(draft as Omit<Income, 'id'>)
    else store.addExpense(draft as Omit<Expense, 'id'>)
  }

  function removeFromMonth(id: string) {
    if (kind === 'inkomen') store.removeIncome(id)
    else store.removeExpense(id)
  }

  function save(result: EntryResult<Income> | EntryResult<Expense>) {
    const planned = editingPlanned.value
    const entry = editing.value

    if (result.target === 'ingepland') {
      if (planned) store.updateExtra(planned.id, { ...result.draft, until: result.draft.until })
      else {
        if (entry) removeFromMonth(entry.id)
        store.addExtra(result.draft)
      }
    }
    else if (planned) {
      store.removeExtra(planned.id)
      addToMonth(result.draft as Omit<T, 'id'>)
    }
    else if (entry) {
      if (kind === 'inkomen') store.updateIncome(entry.id, result.draft as Omit<Income, 'id'>)
      else store.updateExpense(entry.id, result.draft as Omit<Expense, 'id'>)
    }
    else {
      addToMonth(result.draft as Omit<T, 'id'>)
    }

    modalOpen.value = false
  }

  /** Een herhaling die al eerder liep, stopt vanaf deze maand; anders verdwijnt ze helemaal. */
  async function removePlanned(item: ExtraItem) {
    const repeating = item.repeat !== 'eenmalig' && item.date.slice(0, 7) < store.selectedMonth

    if (repeating) {
      const ok = await askConfirm({
        title: t('"{naam}" stoppen vanaf {maand}?', { naam: item.name, maand: formatMonth(store.selectedMonth) }),
        message: t('Vroegere maanden blijven ongewijzigd.'),
        confirm: t('Stoppen'),
        tone: 'danger',
      })

      if (ok) store.stopExtra(item.id)
    }
    else if (await askConfirm({ title: t('"{naam}" verwijderen?', { naam: item.name }), confirm: t('Verwijderen'), tone: 'danger' })) {
      store.removeExtra(item.id)
    }
  }

  /** Korte beschrijving van iets ingeplands in deze maand: herhaling, dag(en), einddatum. */
  function plannedMeta(item: ExtraItem, dates: string[]): string[] {
    const month = Number(store.selectedMonth.slice(5)) - 1
    const days = dates.map(d => Number(d.slice(8)))
    const meta = [t(repeatLabels[item.repeat]), dates.length === 1 ? t('op {datum}', { datum: formatDayMonth(days[0]!, month) }) : t('op {dagen}', { dagen: days.join(', ') })]

    if (item.until) meta.push(t('tot {maand}', { maand: formatMonth(item.until) }))
    meta.push(t('ingepland'))
    if (item.note) meta.push(item.note)

    return meta
  }

  return { modalOpen, editing, editingPlanned, plannedThisMonth, openNew, openEdit, openPlanned, save, removePlanned, plannedMeta }
}
