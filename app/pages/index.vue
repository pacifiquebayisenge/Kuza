<template>
  <div class="dashboard">
    <PageHeader :eyebrow="todayLabel" :title="t('Hallo {a} 👋', { a: store.profile.firstName })" :intro="t('Zo ziet je maand eruit. Tik of beweeg over de grafieken voor details.')">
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

      <section class="stat-grid" :aria-label="t('Kerncijfers van deze maand')">
        <StatCard :label="t('Inkomen')" :value="summary.income" tone="lavender" :hint="tn(store.allIncomes.length, '{n} bron', '{n} bronnen')">
          <template #icon><Wallet :size="20" /></template>
        </StatCard>
        <StatCard :label="t('Kosten')" :value="totalCosts" tone="peach" :hint="costHint">
          <template #icon><ReceiptText :size="20" /></template>
        </StatCard>
        <StatCard :label="t('Naar spaarpotten')" :value="summary.savings" tone="mint" :hint="t('al gestort: {a}', { a: formatEuro(store.depositedThisMonth) })">
          <template #icon><PiggyBank :size="20" /></template>
        </StatCard>
        <StatCard :label="t('Vrij te besteden')" :value="store.freeLeft" :tone="store.freeLeft < 0 ? 'rose' : 'sky'" :hint="freeHint">
          <template #icon><Sparkles :size="20" /></template>
        </StatCard>
      </section>

      <section class="dash-grid" :class="{ 'with-pace': store.isCurrent }">
        <PaceCard v-if="store.isCurrent" class="area-pace" />
        <GameCheckInCard class="area-checkin" />

        <article class="surface area-cash">
          <h2>{{ t('Waar gaat je inkomen naartoe?') }}</h2>
          <ChartsCashflowBar :income="summary.income" :expenses="summary.expenses" :savings="summary.savings" :outside-plan="store.outsidePlan" />
        </article>

        <article class="surface area-history">
          <div class="card-head">
            <h2>{{ t('De laatste 6 maanden') }}</h2>
            <NuxtLink to="/jaaroverzicht" class="link">{{ t('Jaaroverzicht →') }}</NuxtLink>
          </div>
          <ChartsHistoryChart :points="store.history" :selected="store.selectedMonth" @select="store.selectMonth" />
        </article>

        <GameLevelCard class="area-level" :progress="store.progress" compact />

        <article class="surface area-budget">
          <div class="card-head">
            <h2>{{ t('Budget per categorie') }}</h2>
            <NuxtLink to="/logboek" class="link">{{ t('Uitgegeven →') }}</NuxtLink>
          </div>
          <p class="muted small money">{{ t('{uitgegeven} van {totaal} uitgegeven', { uitgegeven: formatEuro(store.spent), totaal: formatEuro(summary.expenses) }) }}</p>
          <LogbookCategoryBudgets :items="store.budgets" :changes="store.changes" :limit="5" />

          <div v-if="recent.length" class="recent">
            <p class="recent-title">{{ t('Laatst genoteerd') }}</p>
            <ul>
              <li v-for="item in recent" :key="item.id">
                <span class="dot" :style="{ background: categoryColor(item.category) }" aria-hidden="true" />
                <span class="recent-name">{{ item.description }}<small class="muted"> · {{ formatDay(item.date) }}</small></span>
                <span class="money">{{ formatEuro(item.amount) }}</span>
              </li>
            </ul>
          </div>
        </article>

        <article class="surface donut-card area-donut">
          <h2>{{ t('Kosten per categorie') }}</h2>
          <ChartsDonutChart :segments="categorySegments" :caption="t('Kosten per maand')" :aria-label="t('Kosten per categorie')" />
          <ul class="legend">
            <li v-for="item in store.categories" :key="item.category">
              <span class="dot" :style="{ background: categoryColor(item.category) }" />
              {{ item.label }}
              <span class="pct">{{ formatPercent(item.share) }}</span>
            </li>
          </ul>
        </article>

        <article class="surface area-rule">
          <h2>{{ t('{verdeling}-check', { verdeling: ruleName(store.settings.rule) }) }}</h2>
          <ChartsRuleChart :split="store.rule" />
        </article>

        <article class="surface area-projection">
          <div class="card-head">
            <h2>{{ t('Je spaarpot het komende jaar') }}</h2>
            <p class="muted money">{{ t('Nu {nu} · doel {doel}', { nu: formatEuro(store.saved), doel: formatEuro(store.target) }) }}</p>
          </div>
          <ChartsProjectionChart :values="store.projection" :target="store.target" />
        </article>

        <article class="surface area-upcoming">
          <div class="card-head">
            <h2>{{ t('Vaste afschrijvingen') }}</h2>
            <span class="muted">{{ t('{n} / {totaal} betaald', { n: store.payments.filter(p => p.paid).length, totaal: store.payments.length }) }}</span>
          </div>
          <LogbookFixedPayments :payments="store.payments" :locked="store.isClosed" @pay="store.markPaid" @unpay="store.unmarkPaid" />
        </article>

        <article class="surface area-insights">
          <h2>{{ t('Inzichten') }}</h2>
          <ChangeNotes />
          <InsightList :insights="store.insights" />
        </article>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { t, tn } from '~/utils/i18n'
import { formatDay } from '~/utils/transactions'
import { computed } from 'vue'
import { categoryColor } from '~/utils/categories'
import { PiggyBank, ReceiptText, Sparkles, Wallet } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { ruleName } from '~/utils/settings'
import { capitalize, formatDayMonth, formatEuro, formatPercent, weekdayName } from '~/utils/format'
import { freePerDay } from '~/utils/insights'

useHead({ title: t('Overzicht') })

const store = useBudgetStore()
const summary = computed(() => store.summary)

const now = new Date()
const todayLabel = capitalize(`${weekdayName(now.getDay())} ${formatDayMonth(now.getDate(), now.getMonth())}`)
/** Geplande kosten plus wat je buiten je plan uitgaf: alles wat deze maand van je rekening gaat. */
const totalCosts = computed(() => summary.value.expenses + store.outsidePlan)
const costShare = computed(() => (summary.value.income > 0 ? (totalCosts.value / summary.value.income) * 100 : 0))
const costHint = computed(() => (store.outsidePlan > 0
  ? t('waarvan {bedrag} buiten je plan', { bedrag: formatEuro(store.outsidePlan) })
  : t('{a} van je inkomen', { a: formatPercent(costShare.value) })))

/** Wat je zelf noteerde (geen vaste kosten), nieuwste eerst. */
const recent = computed(() => store.transactions
  .filter(tx => !tx.expenseId)
  .slice()
  .sort((a, b) => b.date.localeCompare(a.date))
  .slice(0, 4))

const freeHint = computed(() => {
  if (store.freeLeft < 0) return t('tekort deze maand')
  if (store.outsidePlan > 0) return t('{a} al uitgegeven buiten je plan', { a: formatEuro(store.outsidePlan) })
  if (store.isCurrent) return t('± {a} per dag', { a: formatEuro(freePerDay(store.freeLeft)) })
  return t('{pct} van je inkomen', { pct: formatPercent(summary.value.income > 0 ? (summary.value.free / summary.value.income) * 100 : 0) })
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
.recent {
  margin-top: 1rem;
  padding-top: .8rem;
  border-top: 1px dashed var(--line-strong);

  ul { display: grid; gap: .45rem; }

  li {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: .55rem;
    font-size: .88rem;
  }

  .dot { width: .6rem; height: .6rem; border-radius: 50%; }
  .money { font-weight: 750; }
}

.recent-title {
  margin-bottom: .5rem;
  color: var(--ink-faint);
  font-size: .74rem;
  font-weight: 800;
  letter-spacing: .06em;
  text-transform: uppercase;
}

.recent-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
