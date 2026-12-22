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

      <section class="stat-grid" :class="{ five: !store.settings.simple }" :aria-label="t('Kerncijfers van deze maand')">
        <StatCard count-up="overzicht-inkomen" :label="t('Inkomen')" :value="summary.income" tone="lavender" to="/inkomsten" :hint="incomeHint">
          <template #icon><Wallet :size="20" /></template>
        </StatCard>
        <StatCard count-up="overzicht-kosten" :label="t('Kosten')" :value="summary.expenses" tone="peach" to="/uitgaven" :hint="shareHint(costShare)">
          <template #icon><ReceiptText :size="20" /></template>
        </StatCard>
        <StatCard count-up="overzicht-sparen" :label="t('Sparen')" :value="summary.savings" tone="mint" to="/sparen" :hint="shareHint(savingsShare)">
          <template #icon><PiggyBank :size="20" /></template>
        </StatCard>
        <!-- Wat je bij Uitgaves noteerde en van je vrij te besteden geld afging (niet in de eenvoudige modus). -->
        <StatCard v-if="!store.settings.simple" count-up="overzicht-uitgaves" :label="t('Uitgaves')" :value="store.outsidePlan" tone="rose" to="/logboek" :hint="shareHint(spentShare)">
          <template #icon><NotebookPen :size="20" /></template>
        </StatCard>
        <StatCard count-up="overzicht-vrij" class="free-tile" :label="t('Totaal nog vrij te besteden')" :value="store.freeLeft" :tone="store.freeLeft < 0 ? 'rose' : 'sky'" :hint="freeHint" clickable @click="openFlow(t('Nog vrij te besteden'))">
          <template #icon><Sparkles :size="20" /></template>
        </StatCard>
      </section>

      <GameWaterCard v-if="store.isCurrent" class="water-slot" />

      <AppModal v-model:open="flowOpen" :title="flowTitle">
        <MoneyFlowDetail v-if="flowOpen" />
      </AppModal>

      <!-- Druk lang op een kaart om ze te verslepen of te verbergen. -->
      <TileBoard page="overzicht" :tiles="tiles">
        <template #pace><PaceCard /></template>
        <template #checkin><GameCheckInCard /></template>
        <template #groceries><GroceriesNudge /></template>

        <template #cash>
          <article class="surface">
            <div class="card-head">
              <h2>{{ t('Waar gaat je inkomen naartoe?') }}</h2>
              <button type="button" class="link" @click="openFlow(t('Waar gaat je inkomen naartoe?'))">{{ t('Details →') }}</button>
            </div>
            <ChartsCashflowBar :income="summary.income" :expenses="summary.expenses" :savings="summary.savings" />
          </article>
        </template>

        <template #history>
          <article class="surface">
            <div class="card-head">
              <h2>{{ t('De laatste 6 maanden') }}</h2>
              <NuxtLink to="/jaaroverzicht" class="link">{{ t('Jaaroverzicht →') }}</NuxtLink>
            </div>
            <ChartsHistoryChart :points="store.history" :selected="store.selectedMonth" @select="store.selectMonth" />
          </article>
        </template>

        <template #budget>
          <article class="surface">
            <div class="card-head">
              <h2>{{ t('Budget per categorie') }}</h2>
              <NuxtLink to="/logboek" class="link">{{ t('Uitgaves →') }}</NuxtLink>
            </div>
            <p class="muted small money">{{ t('{uitgegeven} van {totaal} uitgegeven', { uitgegeven: formatEuro(store.spent), totaal: formatEuro(summary.expenses) }) }}</p>
            <LogbookCategoryBudgets :items="store.budgets" :changes="store.changes" :limit="5" />
          </article>
        </template>

        <template #level><GameLevelCard :progress="store.progress" compact /></template>

        <template #donut>
          <article class="surface donut-card">
            <h2>{{ t('Kosten per categorie') }}</h2>
            <ChartsDonutChart :segments="categorySegments" :caption="t('Kosten per maand')" :aria-label="t('Kosten per categorie')" />
          </article>
        </template>

        <template #rule>
          <article class="surface">
            <h2>{{ t('{verdeling}-check', { verdeling: ruleName(store.settings.rule) }) }}</h2>
            <ChartsRuleChart :split="store.rule" />
          </article>
        </template>

        <template #projection>
          <article class="surface">
            <div class="card-head">
              <h2>{{ t('Je spaarpot het komende jaar') }}</h2>
              <p class="muted money">{{ t('Nu {nu} · doel {doel}', { nu: formatEuro(store.saved), doel: formatEuro(store.target) }) }}</p>
            </div>
            <ChartsProjectionChart :values="store.projection" :target="store.target" />
          </article>
        </template>

        <template #upcoming>
          <article class="surface">
            <div class="card-head">
              <h2>{{ t('Vaste afschrijvingen') }}</h2>
              <span class="muted">{{ t('{n} / {totaal} betaald', { n: store.payments.filter(p => p.paid).length, totaal: store.payments.length }) }}</span>
            </div>
            <LogbookFixedPayments :payments="store.payments" :locked="store.isClosed" @pay="store.markPaid" @unpay="store.unmarkPaid" />
          </article>
        </template>

        <template #insights>
          <article class="surface insights-card">
            <h2>{{ t('Inzichten') }}</h2>
            <ChangeNotes />
            <InsightList :insights="store.insights" />
          </article>
        </template>
      </TileBoard>
    </template>
  </div>
</template>

<script setup lang="ts">
import { t, tn } from '~/utils/i18n'
import { computed, ref } from 'vue'
import { categoryColor } from '~/utils/categories'
import { NotebookPen, PiggyBank, ReceiptText, Sparkles, Wallet } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { ruleName } from '~/utils/settings'
import { capitalize, formatDayMonth, formatEuro, formatPercent, monthName, weekdayName } from '~/utils/format'
import { shiftMonth } from '~/utils/months'
import { freePerDay } from '~/utils/insights'
import { wholeShares } from '~/utils/incomeInsights'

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

/** De kaarten op het overzicht, in de standaardvolgorde. Wat over echte uitgaves gaat, valt weg in de eenvoudige modus. */
const tiles = computed(() => {
  const spending = !store.settings.simple

  return [
    { id: 'pace', label: t('Deze week nog vrij'), available: spending && store.isCurrent },
    { id: 'checkin', label: t('Maandcheck') },
    { id: 'groceries', label: t('Boodschappen-herinnering'), available: spending },
    { id: 'cash', label: t('Waar gaat je inkomen naartoe?') },
    { id: 'history', label: t('De laatste 6 maanden') },
    { id: 'budget', label: t('Budget per categorie'), available: spending },
    { id: 'level', label: t('Je level') },
    { id: 'donut', label: t('Kosten per categorie') },
    { id: 'rule', label: t('{verdeling}-check', { verdeling: ruleName(store.settings.rule) }) },
    { id: 'projection', label: t('Je spaarpot het komende jaar') },
    { id: 'upcoming', label: t('Vaste afschrijvingen'), available: spending },
    { id: 'insights', label: t('Inzichten') },
  ]
})

const now = new Date()
const todayLabel = capitalize(`${weekdayName(now.getDay())} ${formatDayMonth(now.getDate(), now.getMonth())}`)

/**
 * Kosten, sparen, uitgaves en wat nog vrij is, als deel van je inkomen. Samen precies 100 %
 * (anders soms 99 % door afronding).
 */
const shares = computed(() => {
  // Met een overschot van vorige maand is er meer dan je inkomen te verdelen: dat hoort dan bij het geheel.
  const whole = summary.value.income + (summary.value.carried ?? 0)
  const [costs, savings, uit, free] = wholeShares([summary.value.expenses, summary.value.savings, store.outsidePlan, store.freeLeft], whole)

  return { costs: costs!, savings: savings!, spent: uit!, free: free! }
})

/** Bij een overschot van vorige maand staat dat onder je inkomen. */
const incomeHint = computed(() => summary.value.carried
  ? t('+ {bedrag} overschot van {maand}', { bedrag: formatEuro(summary.value.carried), maand: monthName(Number(shiftMonth(store.selectedMonth, -1).slice(5, 7)) - 1) })
  : tn(store.allIncomes.length, '{n} bron', '{n} bronnen'))

/** Met een overschot van vorige maand rekenen de procenten op je inkomen plus dat overschot: je budget. */
function shareHint(value: number) {
  return summary.value.carried
    ? t('{a} van je budget', { a: formatPercent(value) })
    : t('{a} van je inkomen', { a: formatPercent(value) })
}

const costShare = computed(() => shares.value.costs)
const savingsShare = computed(() => Math.max(0, shares.value.savings))
const spentShare = computed(() => shares.value.spent)

const freeHint = computed(() => {
  if (store.freeLeft < 0) return t('tekort deze maand')

  // Uitgaves hebben hun eigen tegel; in de eenvoudige modus tonen we ze hier.
  if (store.settings.simple && store.outsidePlan > 0) return t('{a} al uitgegeven', { a: formatEuro(store.outsidePlan) })

  // Per dag/week staat al in de tegel "Deze week nog vrij"; hier, net als de andere tegels, het deel van je inkomen.
  return shareHint(shares.value.free)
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

  // Vijf tegels: op desktop op één rij; op gsm/tablet 2 × 2 met "Nog vrij te besteden" breed eronder.
  &.five {
    grid-template-columns: repeat(5, minmax(0, 1fr));

    @include compact {
      grid-template-columns: repeat(2, minmax(0, 1fr));

      .free-tile { grid-column: 1 / -1; }
    }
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
