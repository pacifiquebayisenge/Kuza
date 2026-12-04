<template>
  <div>
    <PageHeader :title="t('Uitgaves')" :intro="t('Noteer hier wat je echt betaalt, zoals boodschappen of een etentje. Dit is wat er van je vrij te besteden geld afgaat.')">
      <template #actions>
        <MonthSwitcher />
        <button v-if="store.started && !store.isClosed" type="button" class="btn tactile mint" @click="openNew">
          <Plus :size="17" aria-hidden="true" /> {{ t('Uitgave noteren') }}
        </button>
      </template>
    </PageHeader>

    <LogbookExplainer />

    <MonthStart v-if="!store.started" />

    <template v-else>
      <section class="summary">
        <StatCard :label="t('Gepland')" :value="store.summary.expenses" tone="lavender" :hint="t('kosten deze maand')" clickable @click="detail = 'planned'">
          <template #icon><ClipboardList :size="20" /></template>
        </StatCard>
        <StatCard :label="t('Echt uitgegeven')" :value="store.spent" tone="peach" :hint="tn(store.transactions.length, '{n} uitgave genoteerd', '{n} uitgaven genoteerd')" clickable @click="detail = 'spent'">
          <template #icon><Receipt :size="20" /></template>
        </StatCard>
        <StatCard :label="t('Nog vrij te besteden')" :value="store.freeLeft" :tone="store.freeLeft < 0 ? 'rose' : 'mint'" :hint="leftHint" clickable @click="detail = 'free'">
          <template #icon><Wallet :size="20" /></template>
        </StatCard>
      </section>

      <div class="layout">
        <!-- Vaste kosten staan links onder je uitgaves: zo zijn beide kolommen ongeveer even lang. -->
        <div class="main-col">
          <LogbookRecurringCard v-if="store.tileShown('logboek', 'terugkerend')" />
          <section class="surface">
            <h2>{{ t('Uitgaves') }}</h2>
            <LogbookTransactionList :transactions="store.transactions" :locked="store.isClosed" @edit="openEdit" @remove="remove" />
          </section>

          <section v-if="store.tileShown('logboek', 'vaste-kosten')" class="surface">
            <div class="side-head">
              <h2>{{ t('Vaste kosten') }}</h2>
              <span class="muted">{{ t('{n} / {totaal} betaald', { n: paidCount, totaal: store.payments.length }) }}</span>
            </div>
            <LogbookFixedPayments
              :payments="store.payments"
              :locked="store.isClosed"
              @pay="store.markPaid"
              @unpay="store.unmarkPaid"
            />
          </section>
        </div>

        <aside class="side">
          <PaceCard v-if="store.isCurrent && store.tileShown('logboek', 'tempo')" />
          <section v-if="store.tileShown('logboek', 'budgetten')" class="surface">
            <h2>{{ t('Budget per categorie') }}</h2>
            <LogbookCategoryBudgets :items="store.budgets" :changes="store.changes" />
          </section>
          <NuxtLink to="/jaaroverzicht" class="btn tactile subtle year-link">
            <CalendarRange :size="16" aria-hidden="true" /> {{ t('Bekijk je jaaroverzicht') }}
          </NuxtLink>
        </aside>
      </div>
    </template>

    <!-- Tik op een tegel: de berekening erachter, stap voor stap. -->
    <AppModal v-model:open="detailOpen" :title="detailTitle">
      <PlannedDetail v-if="detail === 'planned'" />
      <SpentDetail v-else-if="detail === 'spent'" />
      <MoneyFlowDetail v-else-if="detail === 'free'" />
    </AppModal>

    <AppModal v-model:open="modalOpen" :title="editing ? t('Uitgave bewerken') : t('Uitgave noteren')">
      <FormsTransactionForm
        v-if="modalOpen"
        :month="store.selectedMonth"
        :initial="editing"
        :budgets="store.budgets"
        :picks="store.picks"
        @save="save"
        @cancel="modalOpen = false"
      />
    </AppModal>
  </div>
</template>

<script setup lang="ts">
import { t, tn } from '~/utils/i18n'
import { askConfirm } from '~/utils/confirm'
import { computed, onMounted, ref, watchEffect } from 'vue'
import { CalendarRange, ClipboardList, Plus, Receipt, Wallet } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import type { Transaction } from '~/types/budget'
import { formatEuro } from '~/utils/format'
import { freePerDay } from '~/utils/insights'
import { showSpendNote, spendNote } from '~/utils/spendNote'

useHead({ title: t('Uitgaves') })

const store = useBudgetStore()

// In de eenvoudige modus bestaat deze pagina niet: terug naar het overzicht.
watchEffect(() => {
  if (store.settings.simple) navigateTo('/', { replace: true })
})

const modalOpen = ref(false)
const editing = ref<Transaction | null>(null)

/** Welke berekening openstaat na een tik op een tegel. */
const detail = ref<'planned' | 'spent' | 'free' | null>(null)

const detailOpen = computed({
  get: () => detail.value !== null,
  set: (open: boolean) => {
    if (!open) detail.value = null
  },
})

const detailTitle = computed(() => ({
  planned: t('Gepland'),
  spent: t('Echt uitgegeven'),
  free: t('Nog vrij te besteden'),
})[detail.value ?? 'planned'])

const paidCount = computed(() => store.payments.filter(p => p.paid).length)

const leftHint = computed(() => {
  if (store.freeLeft < 0) return t('meer uitgegeven dan je hebt')
  if (store.outsidePlan > 0) return t('{a} al uitgegeven', { a: formatEuro(store.outsidePlan) })
  if (store.isCurrent) return t('± {a} per dag', { a: formatEuro(freePerDay(store.freeLeft)) })

  return t('na je kosten en sparen')
})

function openNew() {
  editing.value = null
  modalOpen.value = true
}

// Snelkoppeling vanaf het app-icoon: /logboek?nieuw=1 opent meteen het formulier.
const route = useRoute()

onMounted(() => {
  if (route.query.nieuw !== undefined && store.started && !store.isClosed) {
    openNew()
    navigateTo({ query: {} }, { replace: true })
  }
})

function openEdit(item: Transaction) {
  editing.value = item
  modalOpen.value = true
}

function save(draft: Omit<Transaction, 'id'>) {
  if (editing.value) store.updateTransaction(editing.value.id, draft)
  else {
    store.addTransaction(draft)
    showSpendNote(spendNote(store.budgets, store.freeLeft, draft.category, draft.amount))
  }

  modalOpen.value = false
}

async function remove(item: Transaction) {
  if (await askConfirm({ title: t('"{naam}" verwijderen?', { naam: item.description }), confirm: t('Verwijderen'), tone: 'danger' })) store.removeTransaction(item.id)
}
</script>

<style scoped lang="scss">
.summary {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: $gap;
  margin-bottom: $gap;

  @include tablet {
    grid-template-columns: repeat(2, minmax(0, 1fr));

    > :last-child { grid-column: 1 / -1; }
  }

  @include mobile { gap: .6rem; }
}

.layout {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(18rem, 1fr);
  gap: $gap;
  align-items: start;

  @include tablet { grid-template-columns: minmax(0, 1fr); }
}

.side { display: grid; grid-template-columns: minmax(0, 1fr); gap: $gap; }

h2 { margin-bottom: 1rem; font-size: 1.1rem; }

.side-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: .5rem;

  span { font-size: .82rem; font-weight: 650; }
}

.year-link { justify-self: start; }

.main-col { display: grid; gap: $gap; align-content: start; min-width: 0; }
</style>
