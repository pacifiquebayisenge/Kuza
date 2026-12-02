<template>
  <ul class="payments">
    <li v-for="{ expense, paid } in payments" :key="expense.id" :class="{ paid }">
      <label class="pay-row">
        <input
          type="checkbox"
          class="checkbox checkbox-sm"
          :checked="paid"
          :disabled="locked"
          @change="toggle(expense.id, paid)"
        >
        <span class="day">{{ expense.dueDay }}</span>
        <span class="name">{{ expense.name }}</span>
        <span class="money amount">{{ formatEuro(expense.amount) }}</span>
      </label>
    </li>
    <li v-if="payments.length === 0" class="muted empty">{{ t('Geen vaste kosten met een betaaldag.') }}</li>
  </ul>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import type { Expense } from '~/types/budget'
import { formatEuro } from '~/utils/format'

defineProps<{
  payments: Array<{ expense: Expense, paid: boolean }>
  locked?: boolean
}>()

const emit = defineEmits<{
  pay: [expenseId: string]
  unpay: [expenseId: string]
}>()

function toggle(id: string, paid: boolean) {
  if (paid) emit('unpay', id)
  else emit('pay', id)
}
</script>

<style scoped lang="scss">
.payments { display: grid; gap: .35rem; }

.pay-row {
  display: grid;
  grid-template-columns: auto 2rem minmax(0, 1fr) auto;
  align-items: center;
  gap: .6rem;
  padding: .45rem .55rem;
  border-radius: .75rem;
  cursor: pointer;
  transition: background .15s ease;

  &:hover { background: var(--surface-soft); }
}

.paid .pay-row { background: color-mix(in srgb, var(--mint) 35%, transparent); }

.paid .name { color: var(--ink-soft); text-decoration: line-through; text-decoration-color: var(--success-ink); text-decoration-thickness: .14em; }

.day {
  display: grid;
  place-items: center;
  height: 1.7rem;
  border-radius: .5rem;
  background: var(--track);
  color: var(--ink-soft);
  font-size: .78rem;
  font-weight: 800;
}

.name { font-weight: 650; overflow-wrap: anywhere; }

.amount { font-weight: 750; }

.checkbox { border-color: var(--mint-edge); }

.checkbox:checked { background-color: var(--mint-edge); border-color: var(--mint-edge); color: #fff; }
</style>
