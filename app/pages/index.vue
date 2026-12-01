<template>
  <div class="dashboard">
    <PageHeader :eyebrow="today" :title="`Hallo ${store.profile.firstName} 👋`" intro="Zo ziet je maand eruit. Beweeg over de grafieken voor details.">
      <template #actions>
        <NuxtLink to="/uitgaven" class="btn tactile peach"><Plus :size="17" aria-hidden="true" /> Kost</NuxtLink>
        <NuxtLink to="/sparen" class="btn tactile mint"><PiggyBank :size="17" aria-hidden="true" /> Sparen</NuxtLink>
      </template>
    </PageHeader>

    <section class="stat-grid" aria-label="Kerncijfers deze maand">
      <StatCard label="Inkomen" :value="summary.income" tone="lavender" hint="per maand">
        <template #icon><Wallet :size="20" /></template>
      </StatCard>
      <StatCard label="Kosten" :value="summary.expenses" tone="peach" :hint="`${formatPercent(costShare)} van je inkomen`">
        <template #icon><ReceiptText :size="20" /></template>
      </StatCard>
      <StatCard label="Naar spaarpotten" :value="summary.savings" tone="mint" :hint="`spaarquote ${formatPercent(summary.savingsRate)}`">
        <template #icon><PiggyBank :size="20" /></template>
      </StatCard>
      <StatCard label="Vrij te besteden" :value="summary.free" :tone="summary.free < 0 ? 'rose' : 'sky'" :hint="`± ${formatEuro(perDay)} per dag deze maand`">
        <template #icon><Sparkles :size="20" /></template>
      </StatCard>
    </section>

    <section class="dash-grid">
      <article class="surface span-2">
        <h2>Waar gaat je inkomen naartoe?</h2>
        <ChartsCashflowBar :income="summary.income" :expenses="summary.expenses" :savings="summary.savings" />
      </article>

      <article class="surface donut-card">
        <h2>Kosten per categorie</h2>
        <ChartsDonutChart :segments="categorySegments" caption="Kosten per maand" aria-label="Kosten per categorie" />
        <ul class="legend">
          <li v-for="item in store.categories" :key="item.category">
            <span class="dot" :style="{ background: categoryColors[item.category] }" />
            {{ item.label }}
            <span class="pct">{{ formatPercent(item.share) }}</span>
          </li>
        </ul>
      </article>

      <article class="surface span-2">
        <div class="card-head">
          <h2>Je spaarpot het komende jaar</h2>
          <p class="muted money">Nu {{ formatEuro(store.saved) }} · doel {{ formatEuro(store.target) }}</p>
        </div>
        <ChartsProjectionChart :values="store.projection" :target="store.target" />
      </article>

      <article class="surface">
        <h2>50/30/20-check</h2>
        <ChartsRuleChart :split="store.rule" />
      </article>

      <article class="surface">
        <h2>Komende betalingen</h2>
        <UpcomingPayments :payments="store.upcoming" />
      </article>

      <article class="surface">
        <h2>Inzichten</h2>
        <InsightList :insights="store.insights" />
      </article>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { PiggyBank, Plus, ReceiptText, Sparkles, Wallet } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { categoryColors } from '~/utils/colors'
import { formatEuro, formatPercent } from '~/utils/format'
import { freePerDay } from '~/utils/insights'

useHead({ title: 'Overzicht' })

const store = useBudgetStore()
const summary = computed(() => store.summary)

const today = new Intl.DateTimeFormat('nl-BE', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())
const costShare = computed(() => (summary.value.income > 0 ? (summary.value.expenses / summary.value.income) * 100 : 0))
const perDay = computed(() => freePerDay(summary.value.free))

const categorySegments = computed(() => store.categories.map(item => ({
  label: item.label,
  value: item.amount,
  color: categoryColors[item.category],
})))
</script>

<style scoped lang="scss">
.stat-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: $gap;
  margin-bottom: $gap;

  @include tablet { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  @include mobile { grid-template-columns: 1fr; }
}

.dash-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: $gap;

  @include tablet { grid-template-columns: 1fr; }
}

.span-2 {
  grid-column: span 2;

  @include tablet { grid-column: auto; }
}

h2 { margin-bottom: 1rem; font-size: 1.1rem; }

.card-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: .5rem;
  margin-bottom: .5rem;

  h2 { margin: 0; }
  p { font-size: .85rem; font-weight: 600; }
}

.donut-card { grid-row: span 2; display: grid; align-content: start; gap: 1rem; }

@include tablet { .donut-card { grid-row: auto; } }

.legend {
  display: grid;
  gap: .35rem;
  font-size: .85rem;

  li { display: flex; align-items: center; gap: .5rem; }
}

.dot { width: .7rem; height: .7rem; flex: none; border-radius: .25rem; }

.pct { margin-left: auto; color: var(--ink-faint); font-weight: 700; }
</style>
