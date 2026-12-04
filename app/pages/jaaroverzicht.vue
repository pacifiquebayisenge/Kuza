<template>
  <div>
    <PageHeader :title="t('Jaaroverzicht {a}', { a: year })" :intro="t('Wat je dit jaar verdiende, uitgaf en spaarde. Maanden waarin je uitgaven noteerde, tellen met wat je echt uitgaf; andere met je planning.')">
      <template #actions>
        <div class="year-switch" role="group" :aria-label="t('Kies een jaar')">
          <button type="button" class="btn tactile btn-sm subtle btn-square" :aria-label="t('Vorig jaar')" :disabled="!years.includes(year - 1)" @click="year--">
            <ChevronLeft :size="17" aria-hidden="true" />
          </button>
          <strong>{{ year }}</strong>
          <button type="button" class="btn tactile btn-sm subtle btn-square" :aria-label="t('Volgend jaar')" :disabled="!years.includes(year + 1)" @click="year++">
            <ChevronRight :size="17" aria-hidden="true" />
          </button>
        </div>
      </template>
    </PageHeader>

    <section class="stat-grid" :aria-label="t('Totalen van het jaar')">
      <StatCard :label="t('Verdiend')" :value="overview.income" tone="lavender" :hint="tn(overview.activeMonths, '{n} maand met gegevens', '{n} maanden met gegevens')">
        <template #icon><Wallet :size="20" /></template>
      </StatCard>
      <StatCard :label="t('Uitgegeven')" :value="overview.spent" tone="peach" :hint="averageHint">
        <template #icon><Receipt :size="20" /></template>
      </StatCard>
      <StatCard :label="t('Gespaard')" :value="overview.saved" tone="mint" :hint="t('spaarquote {a}', { a: formatPercent(overview.savingsRate) })">
        <template #icon><PiggyBank :size="20" /></template>
      </StatCard>
      <StatCard :label="t('Over')" :value="overview.rest" :tone="overview.rest < 0 ? 'rose' : 'sky'" :hint="t('na kosten en sparen')">
        <template #icon><Sparkles :size="20" /></template>
      </StatCard>
    </section>

    <div class="grid">
      <section class="surface wide">
        <h2>{{ t('Maand per maand') }}</h2>
        <ChartsHistoryChart :points="points" :selected="highlight" @select="openMonth" />
        <p class="muted small">{{ t('Tik op een maand om ze te openen.') }}</p>
      </section>

      <section class="surface highlights">
        <h2>{{ t('Opvallend') }}</h2>
        <dl>
          <div v-if="overview.priciest">
            <dt>{{ t('Duurste maand') }}</dt>
            <dd><strong>{{ formatMonth(overview.priciest.month) }}</strong> <span class="money">{{ formatEuro(overview.priciest.spent) }}</span></dd>
          </div>
          <div v-if="overview.cheapest">
            <dt>{{ t('Zuinigste maand') }}</dt>
            <dd><strong>{{ formatMonth(overview.cheapest.month) }}</strong> <span class="money">{{ formatEuro(overview.cheapest.spent) }}</span></dd>
          </div>
          <div v-if="overview.categories[0]">
            <dt>{{ t('Grootste kostenpost') }}</dt>
            <dd><strong>{{ overview.categories[0].label }}</strong> <span class="money">{{ formatEuro(overview.categories[0].total) }}</span></dd>
          </div>
          <div v-if="loggedMonths > 0">
            <dt>{{ t('Maanden met genoteerde uitgaven') }}</dt>
            <dd><strong>{{ loggedMonths }}</strong> {{ t('van {n}', { n: overview.activeMonths }) }}</dd>
          </div>
        </dl>
        <p v-if="overview.activeMonths === 0" class="muted">{{ t('Nog geen gegevens voor {jaar}.', { jaar: year }) }}</p>
      </section>

      <section class="surface full">
        <h2>{{ t('Evolutie per categorie') }}</h2>
        <ChartsCategoryTrends :trends="overview.categories" />
      </section>

      <WithdrawalsCard :year="year" class="full" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { t, tn } from '~/utils/i18n'
import { computed, ref } from 'vue'
import { ChevronLeft, ChevronRight, PiggyBank, Receipt, Sparkles, Wallet } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { formatEuro, formatMonth, formatPercent } from '~/utils/format'
import type { MonthPoint } from '~/utils/history'
import { availableYears, yearOverview } from '~/utils/year'

useHead({ title: t('Jaaroverzicht') })

const store = useBudgetStore()
const currentYear = Number(store.today.slice(0, 4))
const year = ref(currentYear)

const years = computed(() => availableYears(store.state, currentYear))
const overview = computed(() => yearOverview(store.state, year.value, store.today, store.settings.simple))
const loggedMonths = computed(() => overview.value.months.filter(m => m.logged).length)
const highlight = computed(() => (year.value === currentYear ? store.today : ''))

const averageHint = computed(() => {
  const active = overview.value.activeMonths

  return active > 0 ? t('gemiddeld {a} per maand', { a: formatEuro(overview.value.spent / active) }) : t('nog niets')
})

const points = computed<MonthPoint[]>(() => overview.value.months.map(m => ({
  month: m.month,
  income: m.income,
  expenses: m.spent,
  saved: m.saved,
  rest: m.income - m.spent - m.saved,
  hasData: m.hasData,
})))

function openMonth(month: string) {
  store.selectMonth(month)
  navigateTo('/')
}
</script>

<style scoped lang="scss">
.year-switch {
  display: flex;
  align-items: center;
  gap: .6rem;

  strong { min-width: 3.5rem; font-size: 1.1rem; text-align: center; }
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: $gap;
  margin-bottom: $gap;

  @include compact { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  @include mobile { gap: .6rem; }
}

.grid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(16rem, 1fr);
  gap: $gap;

  // Beide kaarten even hoog: geen gat onder "Opvallend".
  align-items: stretch;

  @include tablet { grid-template-columns: minmax(0, 1fr); }
}

.full { grid-column: 1 / -1; }

h2 { margin-bottom: 1rem; font-size: 1.1rem; }

.small { margin-top: .6rem; font-size: .8rem; }

.highlights dl { display: grid; gap: .8rem; }

dt { color: var(--ink-faint); font-size: .76rem; font-weight: 700; }

dd {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: .6rem;

  .money { font-weight: 750; }
}
</style>
