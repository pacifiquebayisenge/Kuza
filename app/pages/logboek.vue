<template>
  <div>
    <PageHeader title="Uitgegeven" intro="Noteer hier wat je echt betaald hebt, en zie per categorie hoeveel er nog over is van je budget.">
      <template #actions>
        <MonthSwitcher />
        <button v-if="store.started && !store.isClosed" type="button" class="btn tactile mint" @click="openNew">
          <Plus :size="17" aria-hidden="true" /> Uitgave noteren
        </button>
      </template>
    </PageHeader>

    <LogbookExplainer />

    <MonthStart v-if="!store.started" />

    <template v-else>
      <section class="summary">
        <StatCard label="Gepland" :value="store.summary.expenses" tone="lavender" hint="kosten deze maand">
          <template #icon><ClipboardList :size="20" /></template>
        </StatCard>
        <StatCard label="Echt uitgegeven" :value="store.spent" tone="peach" :hint="`${store.transactions.length} ${store.transactions.length === 1 ? 'uitgave' : 'uitgaven'} genoteerd`">
          <template #icon><Receipt :size="20" /></template>
        </StatCard>
        <StatCard label="Vrij te besteden" :value="store.freeLeft" :tone="store.freeLeft < 0 ? 'rose' : 'mint'" :hint="leftHint">
          <template #icon><Wallet :size="20" /></template>
        </StatCard>
      </section>

      <div class="layout">
        <section class="surface">
          <h2>Uitgaven</h2>
          <LogbookTransactionList :transactions="store.transactions" :locked="store.isClosed" @edit="openEdit" @remove="remove" />
        </section>

        <aside class="side">
          <PaceCard v-if="store.isCurrent" />
          <section class="surface">
            <h2>Budget per categorie</h2>
            <LogbookCategoryBudgets :items="store.budgets" />
          </section>
          <section class="surface">
            <div class="side-head">
              <h2>Vaste kosten</h2>
              <span class="muted">{{ paidCount }} / {{ store.payments.length }} betaald</span>
            </div>
            <LogbookFixedPayments
              :payments="store.payments"
              :locked="store.isClosed"
              @pay="store.markPaid"
              @unpay="store.unmarkPaid"
            />
          </section>
          <NuxtLink to="/jaaroverzicht" class="btn tactile subtle year-link">
            <CalendarRange :size="16" aria-hidden="true" /> Bekijk je jaaroverzicht
          </NuxtLink>
        </aside>
      </div>
    </template>

    <AppModal v-model:open="modalOpen" :title="editing ? 'Uitgave bewerken' : 'Uitgave noteren'">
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
import { computed, onMounted, ref } from 'vue'
import { CalendarRange, ClipboardList, Plus, Receipt, Wallet } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import type { Transaction } from '~/types/budget'
import { formatEuro } from '~/utils/format'
import { freePerDay } from '~/utils/insights'

useHead({ title: 'Uitgegeven' })

const store = useBudgetStore()
const modalOpen = ref(false)
const editing = ref<Transaction | null>(null)

const paidCount = computed(() => store.payments.filter(p => p.paid).length)

const leftHint = computed(() => {
  if (store.freeLeft < 0) return 'meer uitgegeven dan je hebt'
  if (store.outsidePlan > 0) return `${formatEuro(store.outsidePlan)} buiten je plan uitgegeven`
  if (store.isCurrent) return `± ${formatEuro(freePerDay(store.freeLeft))} per dag`
  return 'na je kosten en sparen'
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
  else store.addTransaction(draft)
  modalOpen.value = false
}

function remove(item: Transaction) {
  if (window.confirm(`"${item.description}" verwijderen?`)) store.removeTransaction(item.id)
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
</style>
