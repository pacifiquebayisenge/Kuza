<template>
  <div>
    <PageHeader :title="t('Kosten')" :intro="t('Je vaste lasten, abonnementen en budgetten. Iets voor later, zoals de tandarts in maart? Kies bij Meer opties een andere startdatum.')">
      <template #actions>
        <MonthSwitcher />
        <button v-if="store.started && !store.isClosed" type="button" class="btn tactile peach" @click="openNew">
          <Plus :size="17" aria-hidden="true" /> {{ t('Kost toevoegen') }}
        </button>
      </template>
    </PageHeader>

    <MonthStart v-if="!store.started" />

    <MonthBanner v-if="store.started" />

    <p v-if="store.started && !store.settings.simple" class="groceries-note">
      <span aria-hidden="true">🛒</span>
      <span>
        <I18nStrong text="Boodschappen horen niet bij je kosten. Noteer ze bij {uitgaves}: ze gaan van je vrij te besteden geld af." :values="{ uitgaves: t('Uitgaves') }" strong-class="" />
        <NuxtLink to="/logboek" class="go">{{ t('Naar Uitgaves →') }}</NuxtLink>
      </span>
    </p>

    <div v-if="store.started" class="layout">
      <section class="surface">
        <div class="total">
          <span class="muted">{{ t('Totaal per maand') }}{{ store.monthExtras.some(e => e.item.kind === 'uitgave') ? ` ${t('(met extra\'s)')}` : '' }}</span>
          <strong class="money">{{ formatEuro(store.summary.expenses) }}</strong>
        </div>

        <div class="filters" role="group" :aria-label="t('Filter op soort')">
          <button
            v-for="option in filters"
            :key="option.value"
            type="button"
            class="chip"
            :class="{ on: filter === option.value }"
            :aria-pressed="filter === option.value"
            @click="filter = option.value"
          >
            {{ option.label }}
          </button>
        </div>

        <ul>
          <EntryRow
            v-for="expense in visible"
            :key="expense.id"
            :name="expense.name"
            :amount="expense.amount"
            :monthly="toMonthly(expense.amount, expense.frequency, store.selectedMonth, expense.dueDay)"
            :meta="metaFor(expense)"
            :color="categoryColor(expense.category)"
            :pending="expense.pending"
            :locked="store.isClosed"
            @confirm="store.confirmExpense(expense.id)"
            @edit="openEdit(expense)"
            @remove="remove(expense)"
          />
          <EntryRow
            v-for="{ item, dates, total } in visiblePlanned"
            :key="item.id"
            :name="item.name"
            :amount="item.amount"
            :monthly="total"
            :meta="[categoryLabel(item.category ?? 'overig'), ...plannedMeta(item, dates)]"
            :color="categoryColor(item.category ?? 'overig')"
            :locked="store.isClosed"
            @edit="openPlanned(item)"
            @remove="removePlanned(item)"
          />
        </ul>
        <EmptyState v-if="visible.length === 0 && visiblePlanned.length === 0" drawing="kosten" compact :title="t('Geen kosten in deze lijst')" :text="t('Rustig hier. Voeg je huur, abonnementen of verzekeringen toe met “Kost toevoegen”.')" />
      </section>

      <aside v-if="store.tileShown('uitgaven', 'categorie') || store.tileShown('uitgaven', 'wensen')" class="surface">
        <template v-if="store.tileShown('uitgaven', 'categorie')">
          <h2>{{ t('Per categorie') }}</h2>
          <ChartsCategoryBars :items="store.categories" />
        </template>
        <template v-if="store.tileShown('uitgaven', 'wensen')">
          <h2>{{ t('Noodzakelijk of optioneel?') }}</h2>
          <ChartsDonutChart :segments="needsVsWants" :caption="t('Kosten per maand')" :aria-label="t('Noodzakelijke tegenover optionele kosten')" />
        </template>
      </aside>
    </div>

    <CreditsCreditList v-if="store.started && store.tileShown('uitgaven', 'kredieten')" :expenses="store.allExpenses" :month="store.selectedMonth" class="extras-block" />

    <PlannedLater v-if="store.tileShown('uitgaven', 'later')" kind="uitgave" class="extras-block" @edit="openPlanned" @remove="removePlanned" />

    <AppModal v-model:open="modalOpen" :title="editing || editingPlanned ? t('Kost bewerken') : t('Nieuwe kost')">
      <FormsEntryForm v-if="modalOpen" kind="uitgave" :month="store.selectedMonth" :initial="editing" :initial-planned="editingPlanned" @save="save" @cancel="modalOpen = false" />
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { askConfirm } from '~/utils/confirm'
import { computed, ref } from 'vue'
import { categoryColor, categoryLabel } from '~/utils/categories'
import { Plus } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import type { Expense } from '~/types/budget'
import { toMonthly } from '~/utils/budget'
import { formatEuro, formatMonth } from '~/utils/format'
import { frequencyLabel } from '~/utils/options'

useHead({ title: t('Kosten') })

type Filter = 'alle' | 'nodig' | 'optioneel' | 'open'

const store = useBudgetStore()
const { modalOpen, editing, editingPlanned, plannedThisMonth, openNew, openEdit, openPlanned, save, removePlanned, plannedMeta } = useEntryEditor<Expense>('uitgave')
const filter = ref<Filter>('alle')

const filters: Array<{ value: Filter, label: string }> = [
  { value: 'alle', label: t('Alles') },
  { value: 'nodig', label: t('Noodzakelijk') },
  { value: 'optioneel', label: t('Optioneel') },
  { value: 'open', label: t('Te bevestigen') },
]

const visible = computed(() => {
  const list = store.expenses.filter((e) => {
    if (filter.value === 'nodig') return e.essential
    if (filter.value === 'optioneel') return !e.essential
    if (filter.value === 'open') return e.pending

    return true
  })

  const total = (e: Expense) => toMonthly(e.amount, e.frequency, store.selectedMonth, e.dueDay)

  return [...list].sort((a, b) => total(b) - total(a))
})

/** Ingeplande kosten van deze maand, met dezelfde filters. */
const visiblePlanned = computed(() => plannedThisMonth.value.filter(({ item }) => {
  if (filter.value === 'nodig') return item.essential
  if (filter.value === 'optioneel') return !item.essential

  return filter.value !== 'open'
}))

/*
 * Eigen pastels (aqua en roze) die geen enkele standaardcategorie gebruikt,
 * zodat je behoeften en wensen niet met "Energie" of "Abonnementen" verwart.
 */
const needsVsWants = computed(() => [
  { label: t('Noodzakelijk'), value: store.rule.needs, color: '#94dbe0' },
  { label: t('Optioneel'), value: store.rule.wants, color: '#f6b3dc' },
])

function metaFor(expense: Expense): string[] {
  // Frequentie en noodzakelijk/optioneel samen op één regel: "Elke maand • noodzakelijk".
  const when = [frequencyLabel(expense.frequency)]

  if (expense.dueDay && expense.frequency === 'wekelijks') when.push(t('vanaf dag {a}', { a: expense.dueDay }))
  when.push(expense.essential ? t('noodzakelijk') : t('optioneel'))

  const meta = [categoryLabel(expense.category), when.join(' • ')]

  if (expense.credit) meta.push(t('krediet'))
  if (expense.until) meta.push(t('tot {maand}', { maand: formatMonth(expense.until) }))
  if (expense.note) meta.push(expense.note)

  return meta
}

async function remove(expense: Expense) {
  if (await askConfirm({ title: t('"{naam}" verwijderen?', { naam: expense.name }), confirm: t('Verwijderen'), tone: 'danger' })) store.removeExpense(expense.id)
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/list-page";

.groceries-note {
  display: flex;
  align-items: flex-start;
  gap: .6rem;
  margin-bottom: $gap;
  padding: .65rem .9rem;
  border: 1px dashed var(--mint-edge);
  border-radius: 1rem;
  background: color-mix(in srgb, var(--mint) 30%, var(--surface));
  color: var(--ink-soft);
  font-size: .86rem;
  line-height: 1.4;

  .go { margin-left: .35rem; color: var(--ink); font-weight: 750; white-space: nowrap; }
  .go:hover { text-decoration: underline; }
}

.extras-block { margin-top: $gap; }

.filters {
  display: flex;
  flex-wrap: wrap;
  gap: .4rem;
  margin: .9rem 0 .3rem;
}

.chip {
  padding: .3rem .8rem;
  border: 1px solid var(--line);
  border-radius: 999px;
  color: var(--ink-soft);
  background: var(--surface-soft);
  font-size: .82rem;
  font-weight: 700;
  cursor: pointer;

  &.on { color: var(--ink); background: var(--peach); border-color: var(--peach-edge); }
}

.small { font-size: .85rem; text-align: center; }
</style>
