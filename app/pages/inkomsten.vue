<template>
  <div>
    <PageHeader :title="t('Inkomsten')" :intro="t('Loon, kindergeld, huurinkomsten… Geef ze elke maand opnieuw in. Een premie in juni? Kies bij Meer opties een andere startdatum.')">
      <template #actions>
        <MonthSwitcher />
        <button v-if="store.started && !store.isClosed" type="button" class="btn tactile lavender" @click="openNew">
          <Plus :size="17" aria-hidden="true" /> {{ t('Inkomen toevoegen') }}
        </button>
      </template>
    </PageHeader>

    <MonthStart v-if="!store.started" />

    <MonthBanner v-if="store.started" />

    <div v-if="store.started" class="layout">
      <section class="surface">
        <div class="total">
          <span class="muted">{{ t('Totaal per maand') }}{{ store.monthExtras.some(e => e.item.kind === 'inkomen') ? ` ${t('(met extra\'s)')}` : '' }}</span>
          <strong class="money">{{ formatEuro(store.summary.income) }}</strong>
        </div>
        <ul>
          <EntryRow
            v-for="income in store.incomes"
            :key="income.id"
            :name="income.name"
            :amount="income.amount"
            :monthly="toMonthly(income.amount, income.frequency, store.selectedMonth, income.dueDay)"
            :meta="incomeMeta(income)"
            :color="colorOf(sourceKey(income))"
            :pending="income.pending"
            :locked="store.isClosed"
            @confirm="store.confirmIncome(income.id)"
            @edit="openEdit(income)"
            @remove="remove(income)"
          />
          <EntryRow
            v-for="{ item, dates, total } in plannedThisMonth"
            :key="item.id"
            :name="item.name"
            :amount="item.amount"
            :monthly="total"
            :meta="plannedMeta(item, dates)"
            :color="colorOf(`extra:${item.id}`)"
            :locked="store.isClosed"
            @edit="openPlanned(item)"
            @remove="removePlanned(item)"
          />
        </ul>
        <EmptyState v-if="store.incomes.length === 0 && plannedThisMonth.length === 0" drawing="inkomsten" :title="t('Nog geen inkomsten')" :text="t('Voeg je loon toe om te starten. De envelop kijkt er al naar uit.')" />
      </section>

      <aside v-if="store.tileShown('inkomsten', 'verdeling')" class="surface">
        <h2>{{ t('Verdeling') }}</h2>
        <ChartsDonutChart :segments="segments" :caption="t('Inkomen per maand')" :aria-label="t('Verdeling van je inkomsten')" />
      </aside>
    </div>

    <div v-if="store.started" class="insights">
      <IncomeYear v-if="store.tileShown('inkomsten', 'jaar')" class="wide" />
      <IncomeChanges v-if="store.tileShown('inkomsten', 'veranderingen')" />
      <IncomeYearToDate v-if="store.tileShown('inkomsten', 'tot-nu')" />
      <IncomePaydayCountdown v-if="store.isCurrent && store.tileShown('inkomsten', 'loondag')" />
      <IncomePlant v-if="store.tileShown('inkomsten', 'plant')" />
      <IncomeLastYear v-if="store.tileShown('inkomsten', 'vorig-jaar')" class="wide" />
    </div>

    <PlannedLater v-if="store.tileShown('inkomsten', 'later')" kind="inkomen" class="extras-block" @edit="openPlanned" @remove="removePlanned" />

    <IncomeMonthWeather v-if="store.started && store.tileShown('inkomsten', 'weer')" class="extras-block" />

    <AppModal v-model:open="modalOpen" :title="editing || editingPlanned ? t('Inkomen bewerken') : t('Nieuw inkomen')">
      <FormsEntryForm v-if="modalOpen" kind="inkomen" :month="store.selectedMonth" :initial="editing" :initial-planned="editingPlanned" @save="save" @cancel="modalOpen = false" />
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { askConfirm } from '~/utils/confirm'
import { computed, ref } from 'vue'
import { Plus } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import type { Income } from '~/types/budget'
import { toMonthly } from '~/utils/budget'
import { useIncomeColors } from '~/composables/useIncomeColors'
import { sourceKey } from '~/utils/incomeInsights'
import { formatEuro, formatMonth } from '~/utils/format'
import { frequencyLabel } from '~/utils/options'

useHead({ title: t('Inkomsten') })

const store = useBudgetStore()
const { modalOpen, editing, editingPlanned, plannedThisMonth, openNew, openEdit, openPlanned, save, removePlanned, plannedMeta } = useEntryEditor<Income>('inkomen')

/** Eén kleur per bron: dezelfde in de lijst, de ring en het jaaroverzicht. */
const { colorOf } = useIncomeColors()

const segments = computed(() => store.allIncomes.map(income => ({
  label: income.name,
  value: toMonthly(income.amount, income.frequency),
  color: colorOf(sourceKey(income)),
})))

function incomeMeta(income: Income): string[] {
  const when = [frequencyLabel(income.frequency)]

  if (income.dueDay && income.frequency === 'wekelijks') when.push(t('vanaf dag {a}', { a: income.dueDay }))

  const meta = [when.join(' • ')]

  if (income.until) meta.push(t('tot {maand}', { maand: formatMonth(income.until) }))
  if (income.note) meta.push(income.note)

  return meta
}

async function remove(income: Income) {
  if (await askConfirm({ title: t('"{naam}" verwijderen?', { naam: income.name }), confirm: t('Verwijderen'), tone: 'danger' })) store.removeIncome(income.id)
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/list-page";

.extras-block { margin-top: $gap; }

.insights {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: $gap;
  align-items: start;
  margin-top: $gap;

  .wide { grid-column: 1 / -1; }

  @include tablet { grid-template-columns: minmax(0, 1fr); }
}
</style>
