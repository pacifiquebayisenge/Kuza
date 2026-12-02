<template>
  <div class="dashboard">
    <PageHeader :eyebrow="todayLabel" :title="`Hallo ${store.profile.firstName} 👋`" intro="Zo ziet je maand eruit. Tik of beweeg over de grafieken voor details.">
      <template #actions>
        <MonthSwitcher />
      </template>
    </PageHeader>

    <div v-if="!store.started" class="empty-state">
      <MonthStart />
      <GameLevelCard :progress="store.progress" compact />
    </div>

    <template v-else>
      <MonthBanner />

      <section class="stat-grid" aria-label="Kerncijfers van deze maand">
        <StatCard label="Inkomen" :value="summary.income" tone="lavender" :hint="`${store.allIncomes.length} ${store.allIncomes.length === 1 ? 'bron' : 'bronnen'}`">
          <template #icon><Wallet :size="20" /></template>
        </StatCard>
        <StatCard label="Kosten" :value="summary.expenses" tone="peach" :hint="`${formatPercent(costShare)} van je inkomen`">
          <template #icon><ReceiptText :size="20" /></template>
        </StatCard>
        <StatCard label="Naar spaarpotten" :value="summary.savings" tone="mint" :hint="`al gestort: ${formatEuro(store.depositedThisMonth)}`">
          <template #icon><PiggyBank :size="20" /></template>
        </StatCard>
        <StatCard label="Vrij te besteden" :value="store.freeLeft" :tone="store.freeLeft < 0 ? 'rose' : 'sky'" :hint="freeHint">
          <template #icon><Sparkles :size="20" /></template>
        </StatCard>
      </section>

      <section class="dash-grid" :class="{ 'with-pace': store.isCurrent }">
        <PaceCard v-if="store.isCurrent" class="area-pace" />
        <GameCheckInCard class="area-checkin" />

        <article class="surface area-cash">
          <h2>Waar gaat je inkomen naartoe?</h2>
          <ChartsCashflowBar :income="summary.income" :expenses="summary.expenses" :savings="summary.savings" />
        </article>

        <article class="surface area-history">
          <div class="card-head">
            <h2>De laatste 6 maanden</h2>
            <NuxtLink to="/jaaroverzicht" class="link">Jaaroverzicht →</NuxtLink>
          </div>
          <ChartsHistoryChart :points="store.history" :selected="store.selectedMonth" @select="store.selectMonth" />
        </article>

        <GameLevelCard class="area-level" :progress="store.progress" compact />

        <article class="surface area-budget">
          <div class="card-head">
            <h2>Budget per categorie</h2>
            <NuxtLink to="/logboek" class="link">Uitgegeven →</NuxtLink>
          </div>
          <p class="muted small money">{{ formatEuro(store.spent) }} van {{ formatEuro(summary.expenses) }} uitgegeven</p>
          <LogbookCategoryBudgets :items="store.budgets" :limit="5" />
        </article>

        <article class="surface donut-card area-donut">
          <h2>Kosten per categorie</h2>
          <ChartsDonutChart :segments="categorySegments" caption="Kosten per maand" aria-label="Kosten per categorie" />
          <ul class="legend">
            <li v-for="item in store.categories" :key="item.category">
              <span class="dot" :style="{ background: categoryColor(item.category) }" />
              {{ item.label }}
              <span class="pct">{{ formatPercent(item.share) }}</span>
            </li>
          </ul>
        </article>

        <article class="surface area-rule">
          <h2>{{ ruleName(store.settings.rule) }}-check</h2>
          <ChartsRuleChart :split="store.rule" />
        </article>

        <article class="surface area-projection">
          <div class="card-head">
            <h2>Je spaarpot het komende jaar</h2>
            <p class="muted money">Nu {{ formatEuro(store.saved) }} · doel {{ formatEuro(store.target) }}</p>
          </div>
          <ChartsProjectionChart :values="store.projection" :target="store.target" />
        </article>

        <article class="surface area-upcoming">
          <h2>Komende betalingen</h2>
          <UpcomingPayments :payments="store.upcoming" />
        </article>

        <article class="surface area-insights">
          <h2>Inzichten</h2>
          <InsightList :insights="store.insights" />
        </article>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { categoryColor } from '~/utils/categories'
import { PiggyBank, ReceiptText, Sparkles, Wallet } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { ruleName } from '~/utils/settings'
import { formatEuro, formatPercent } from '~/utils/format'
import { freePerDay } from '~/utils/insights'

useHead({ title: 'Overzicht' })

const store = useBudgetStore()
const summary = computed(() => store.summary)

const todayLabel = new Intl.DateTimeFormat('nl-BE', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())
const costShare = computed(() => (summary.value.income > 0 ? (summary.value.expenses / summary.value.income) * 100 : 0))

const freeHint = computed(() => {
  if (store.freeLeft < 0) return 'tekort deze maand'
  if (store.outsidePlan > 0) return `${formatEuro(store.outsidePlan)} al uitgegeven buiten je plan`
  if (store.isCurrent) return `± ${formatEuro(freePerDay(store.freeLeft))} per dag`
  return `${formatPercent(summary.value.income > 0 ? (summary.value.free / summary.value.income) * 100 : 0)} van je inkomen`
})

const categorySegments = computed(() => store.categories.map(item => ({
  label: item.label,
  value: item.amount,
  color: categoryColor(item.category),
})))
</script>

<style scoped lang="scss">
.empty-state {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(16rem, 1fr);
  gap: $gap;
  align-items: start;

  @include tablet { grid-template-columns: minmax(0, 1fr); }
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: $gap;
  margin-bottom: $gap;

  @include compact { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  @include mobile { gap: .6rem; }
}

.dash-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-template-areas:
    "checkin cash cash"
    "checkin history history"
    "level budget donut"
    "rule projection projection"
    "upcoming insights insights";
  gap: $gap;
  align-items: start;

  @include compact {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-areas:
      "checkin level"
      "checkin cash"
      "history history"
      "budget donut"
      "rule upcoming"
      "projection projection"
      "insights insights";
  }

  @include narrow {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: "checkin" "budget" "cash" "level" "history" "donut" "rule" "projection" "upcoming" "insights";
  }

  // In de lopende maand staat het weekbudget bovenaan.
  &.with-pace {
    grid-template-areas:
      "checkin pace pace"
      "checkin cash cash"
      "checkin history history"
      "level budget donut"
      "rule projection projection"
      "upcoming insights insights";

    @include compact {
      grid-template-areas:
        "pace level"
        "checkin cash"
        "checkin history"
        "budget donut"
        "rule upcoming"
        "projection projection"
        "insights insights";
    }

    @include narrow {
      grid-template-areas: "pace" "checkin" "budget" "cash" "level" "history" "donut" "rule" "projection" "upcoming" "insights";
    }
  }
}

.area-checkin { grid-area: checkin; }
.area-pace { grid-area: pace; }
.area-cash { grid-area: cash; }
.area-history { grid-area: history; }
.area-level { grid-area: level; }
.area-budget { grid-area: budget; }
.area-donut { grid-area: donut; }
.area-rule { grid-area: rule; }
.area-projection { grid-area: projection; }
.area-upcoming { grid-area: upcoming; }
.area-insights { grid-area: insights; }

.area-insights :deep(.insights) {
  grid-template-columns: repeat(auto-fit, minmax(min(17rem, 100%), 1fr));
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

.card-head + .small { margin-bottom: .9rem; }

.small { font-size: .82rem; }

.link { color: var(--ink-soft); font-size: .84rem; font-weight: 700; white-space: nowrap; }
.link:hover { color: var(--ink); text-decoration: underline; }

.donut-card { display: grid; align-content: start; gap: 1rem; }

.legend {
  display: grid;
  gap: .35rem;
  font-size: .85rem;

  li { display: flex; align-items: center; gap: .5rem; }
}

.dot { width: .7rem; height: .7rem; flex: none; border-radius: .25rem; }

.pct { margin-left: auto; color: var(--ink-faint); font-weight: 700; }
</style>
