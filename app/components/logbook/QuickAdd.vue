<template>
  <button
    v-if="visible"
    type="button"
    class="quick-add btn tactile mint"
    title="Noteer iets wat je net betaald hebt"
    @click="open = true"
  >
    <Plus :size="20" aria-hidden="true" />
    <span>Uitgave noteren</span>
  </button>

  <AppModal v-model:open="open" title="Uitgave noteren">
    <p class="quick-explain">Iets betaald? Noteer het hier. Het wordt afgetrokken van je budget voor die categorie.</p>
    <FormsTransactionForm
      v-if="open"
      :month="store.today"
      :budgets="budgets"
      @save="save"
      @cancel="open = false"
    />
  </AppModal>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Plus } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import type { Transaction } from '~/types/budget'
import { categoryBudgets } from '~/utils/transactions'

const store = useBudgetStore()
const route = useRoute()
const open = ref(false)

// Snel noteren gaat altijd naar de lopende maand.
const currentMonth = computed(() => store.months[store.today])
const budgets = computed(() => categoryBudgets(currentMonth.value))
// Niet op de pagina's waar je je budget plant: daar zou de knop verwarren met "toevoegen".
const hiddenOn = ['/logboek', '/inkomsten', '/uitgaven', '/instellingen']
const visible = computed(() => !currentMonth.value?.closedAt && !hiddenOn.includes(route.path))

function save(draft: Omit<Transaction, 'id'>) {
  store.selectMonth(store.today)
  store.addTransaction(draft)
  open.value = false
}
</script>

<style scoped lang="scss">
.quick-add.btn {
  position: fixed;
  right: 1.25rem;
  bottom: 1.25rem;
  z-index: 25;
  gap: .4rem;
  height: 3.2rem;
  padding: 0 1.1rem 0 .9rem;
  border-radius: 999px;

  @include narrow { right: 1rem; bottom: calc(5.6rem + env(safe-area-inset-bottom)); height: 2.9rem; }
}

.quick-explain { margin: -.4rem 0 .9rem; color: var(--ink-soft); font-size: .86rem; }
</style>
