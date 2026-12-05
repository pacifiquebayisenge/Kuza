<template>
  <div class="dashboard">
    <PageHeader :eyebrow="todayLabel" :title="store.profile.firstName ? t('Hallo {a} 👋', { a: store.profile.firstName }) : t('Hallo 👋')" :intro="t('Zo ziet je maand eruit. Tik of beweeg over de grafieken voor details.')">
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
        <StatCard count-up="overzicht-inkomen" :label="t('Inkomen')" :value="summary.income" tone="lavender" to="/inkomsten" :hint="tn(store.allIncomes.length, '{n} bron', '{n} bronnen')">
          <template #icon><Wallet :size="20" /></template>
        </StatCard>
        <StatCard count-up="overzicht-kosten" :label="t('Kosten')" :value="summary.expenses" tone="peach" to="/uitgaven" :hint="t('{a} van je inkomen', { a: formatPercent(costShare) })">
          <template #icon><ReceiptText :size="20" /></template>
        </StatCard>
        <StatCard count-up="overzicht-sparen" :label="t('Sparen')" :value="summary.savings" tone="mint" to="/sparen" :hint="t('al gestort: {a}', { a: formatEuro(store.depositedThisMonth) })">
          <template #icon><PiggyBank :size="20" /></template>
        </StatCard>
        <StatCard count-up="overzicht-vrij" :label="t('Nog vrij te besteden')" :value="store.freeLeft" :tone="store.freeLeft < 0 ? 'rose' : 'sky'" :hint="freeHint" clickable @click="openFlow(t('Nog vrij te besteden'))">
          <template #icon><Sparkles :size="20" /></template>
        </StatCard>
      </section>

      <GameWaterCard v-if="store.isCurrent" class="water-slot" />

      <GroceriesNudge v-if="show.groceries" />

      <!--
        Twee kolommen die elk los stapelen: geen witte gaten als kaarten verschillend hoog zijn.
        Op een telefoon wordt het één lijst; de o-…-klassen bepalen daar de volgorde.
      -->
      <section class="dash-grid">
        <div class="dash-main">
          <PaceCard class="o-pace" v-if="store.isCurrent && show.pace" />

          <article v-if="show.cash" class="o-cash surface">
            <div class="card-head">
              <h2>{{ t('Waar gaat je inkomen naartoe?') }}</h2>
              <button type="button" class="link" @click="openFlow(t('Waar gaat je inkomen naartoe?'))">{{ t('Details →') }}</button>
            </div>
            <ChartsCashflowBar :income="summary.income" :expenses="summary.expenses" :savings="summary.savings" />
          </article>

          <AppModal v-model:open="flowOpen" :title="flowTitle">
            <MoneyFlowDetail v-if="flowOpen" />
          </AppModal>

          <article v-if="show.history" class="o-history surface">
            <div class="card-head">
              <h2>{{ t('De laatste 6 maanden') }}</h2>
              <NuxtLink to="/jaaroverzicht" class="link">{{ t('Jaaroverzicht →') }}</NuxtLink>
            </div>
            <ChartsHistoryChart :points="store.history" :selected="store.selectedMonth" @select="store.selectMonth" />
          </article>

          <div class="dash-pair">
            <GameLevelCard class="o-level" v-if="show.level" :progress="store.progress" compact />

            <article v-if="show.donut" class="o-donut surface donut-card">
              <h2>{{ t('Kosten per categorie') }}</h2>
              <ChartsDonutChart :segments="categorySegments" :caption="t('Kosten per maand')" :aria-label="t('Kosten per categorie')" />
            </article>
          </div>

          <article v-if="show.projection" class="o-projection surface">
            <div class="card-head">
              <h2>{{ t('Je spaarpot het komende jaar') }}</h2>
              <p class="muted money">{{ t('Nu {nu} · doel {doel}', { nu: formatEuro(store.saved), doel: formatEuro(store.target) }) }}</p>
            </div>
            <ChartsProjectionChart :values="store.projection" :target="store.target" />
          </article>

          <article v-if="show.insights" class="o-insights surface insights-card">
            <h2>{{ t('Inzichten') }}</h2>
            <ChangeNotes />
            <InsightList :insights="store.insights" />
          </article>
        </div>

        <div class="dash-side">
          <GameCheckInCard class="o-checkin" v-if="show.checkin" />

          <article v-if="show.budget" class="o-budget surface">
            <div class="card-head">
              <h2>{{ t('Budget per categorie') }}</h2>
              <NuxtLink to="/logboek" class="link">{{ t('Uitgaves →') }}</NuxtLink>
            </div>
            <p class="muted small money">{{ t('{uitgegeven} van {totaal} uitgegeven', { uitgegeven: formatEuro(store.spent), totaal: formatEuro(summary.expenses) }) }}</p>
            <LogbookCategoryBudgets :items="store.budgets" :changes="store.changes" :limit="5" />
          </article>

          <article v-if="show.rule" class="o-rule surface">
            <h2>{{ t('{verdeling}-check', { verdeling: ruleName(store.settings.rule) }) }}</h2>
            <ChartsRuleChart :split="store.rule" />
          </article>

          <article v-if="show.upcoming" class="o-upcoming surface">
            <div class="card-head">
              <h2>{{ t('Vaste afschrijvingen') }}</h2>
              <span class="muted">{{ t('{n} / {totaal} betaald', { n: store.payments.filter(p => p.paid).length, totaal: store.payments.length }) }}</span>
            </div>
            <LogbookFixedPayments :payments="store.payments" :locked="store.isClosed" @pay="store.markPaid" @unpay="store.unmarkPaid" />
          </article>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { t, tn } from '~/utils/i18n'
import { computed, ref } from 'vue'
import { categoryColor } from '~/utils/categories'
import { PiggyBank, ReceiptText, Sparkles, Wallet } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { ruleName } from '~/utils/settings'
import { capitalize, formatDayMonth, formatEuro, formatPercent, weekdayName } from '~/utils/format'
import { freePerDay } from '~/utils/insights'

useHead({ title: t('Overzicht') })

const store = useBudgetStore()

/** Detail van "Waar gaat je inkomen naartoe?" */
const flowOpen = ref(false)
const flowTitle = ref('')

/** Dezelfde stap-voor-stap berekening, vanuit "Details" of vanuit de tegel Vrij te besteden. */
function openFlow(title: string) {
  flowTitle.value = title
  flowOpen.value = true
}

const summary = computed(() => store.summary)

/** Welke kaarten je in de instellingen aanzette. */
const show = computed(() => {
  const cards = store.settings.overview

  // De eenvoudige modus kent geen echte uitgaves: die kaarten vallen weg.
  return store.settings.simple ? { ...cards, pace: false, groceries: false, budget: false, upcoming: false } : cards
})

const now = new Date()
const todayLabel = capitalize(`${weekdayName(now.getDay())} ${formatDayMonth(now.getDate(), now.getMonth())}`)
const costShare = computed(() => (summary.value.income > 0 ? (summary.value.expenses / summary.value.income) * 100 : 0))

const freeHint = computed(() => {
  if (store.freeLeft < 0) return t('tekort deze maand')
  if (store.outsidePlan > 0) return t('{a} al uitgegeven', { a: formatEuro(store.outsidePlan) })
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

.water-slot { margin-bottom: $gap; }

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
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  gap: $gap;
  align-items: start;

  @include compact { grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); }

  // Telefoon: één lijst, in een vaste volgorde.
  @include narrow {
    display: flex;
    flex-direction: column;

    // Elke kaart de volle breedte (de desktopinstelling "start" zou ze smal maken).
    align-items: stretch;

    .dash-main, .dash-side, .dash-pair { display: contents; }
  }
}

.dash-main, .dash-side { display: grid; gap: $gap; align-content: start; min-width: 0; }

// Level en donut naast elkaar; staat er maar één aan, dan neemt die de hele breedte.
.dash-pair {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(15rem, 100%), 1fr));
  gap: $gap;

  // Even hoog naast elkaar, zodat er geen gat onder de kortste kaart komt.
  align-items: stretch;
}

// :deep, zodat het ook werkt op kaarten met meer dan één root (zoals de weekkaart).
@include narrow {
  .dash-grid {
    :deep(.o-pace) { order: 1; }
    :deep(.o-checkin) { order: 2; }
    :deep(.o-cash) { order: 3; }
    :deep(.o-history) { order: 4; }
    :deep(.o-budget) { order: 5; }
    :deep(.o-level) { order: 6; }
    :deep(.o-donut) { order: 7; }
    :deep(.o-rule) { order: 8; }
    :deep(.o-projection) { order: 9; }
    :deep(.o-upcoming) { order: 10; }
    :deep(.o-insights) { order: 11; }
  }
}

.insights-card :deep(.insights) {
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

.link { color: var(--ink-soft); font-size: .84rem; font-weight: 700; white-space: nowrap; cursor: pointer; }
.link:hover { color: var(--ink); text-decoration: underline; }

.donut-card { display: grid; align-content: start; gap: 1rem; }

</style>
