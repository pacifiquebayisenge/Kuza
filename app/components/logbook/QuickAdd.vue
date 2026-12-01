<template>
  <button
    v-if="visible"
    type="button"
    class="quick-add btn tactile mint"
    aria-label="Uitgave loggen"
    title="Uitgave loggen"
    @click="open = true"
  >
    <Plus :size="24" aria-hidden="true" />
  </button>

  <AppModal v-model:open="open" title="Uitgave loggen">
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

// Snel loggen gaat altijd naar de lopende maand.
const currentMonth = computed(() => store.months[store.today])
const budgets = computed(() => categoryBudgets(currentMonth.value))
const visible = computed(() => !currentMonth.value?.closedAt && route.path !== '/logboek')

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
  width: 3.6rem;
  height: 3.6rem;
  padding: 0;
  border-radius: 1.2rem;

  @include narrow { right: 1rem; bottom: calc(5.6rem + env(safe-area-inset-bottom)); }
}
</style>
