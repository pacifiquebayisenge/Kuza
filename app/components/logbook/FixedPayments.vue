<template>
  <ul class="payments">
    <li v-for="{ expense, paid, auto, skipped, pending } in payments" :key="expense.id" :class="{ paid }">
      <label class="pay-row">
        <input
          type="checkbox"
          class="checkbox checkbox-sm"
          :checked="paid"
          :disabled="locked"
          @change="toggle(expense.id, paid)"
        >
        <span class="name">
          {{ expense.name }}
          <small v-if="auto" class="tag auto">{{ t('automatisch') }}</small>
          <small v-else-if="skipped" class="tag skipped">{{ t('niet afgeschreven') }}</small>
          <small v-else-if="pending" class="tag pending">{{ t('te bevestigen') }}</small>
        </span>
        <span class="money amount">{{ formatEuro(expense.amount) }}</span>
      </label>
    </li>
    <li v-if="payments.length === 0" class="muted empty">{{ t('Geen kosten die vanzelf van je rekening gaan.') }}</li>
  </ul>
  <p v-if="payments.length" class="muted note">{{ t('Kosten die vanzelf van je rekening gaan, staan bij Uitgegeven zodra je ze bevestigt. Ging iets niet af? Vink het uit.') }}</p>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import type { FixedPayment } from '~/utils/transactions'
import { formatEuro } from '~/utils/format'

defineProps<{
  payments: FixedPayment[]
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
  grid-template-columns: auto minmax(0, 1fr) auto;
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


.name { font-weight: 650; overflow-wrap: anywhere; }

.amount { font-weight: 750; }

.tag {
  display: inline-block;
  margin-left: .3rem;
  padding: .02rem .4rem;
  border-radius: .4rem;
  font-size: .66rem;
  font-weight: 800;
  text-decoration: none;
  vertical-align: middle;

  &.auto { background: var(--sky); color: var(--btn-ink, var(--ink)); }
  &.skipped { background: var(--butter); color: var(--btn-ink, var(--ink)); }
  &.pending { background: var(--track); color: var(--ink-soft); }
}

// De doorstreping van een betaalde kost niet over het label trekken.
.paid .name .tag { text-decoration: none; }

.note { margin-top: .6rem; font-size: .78rem; line-height: 1.4; }

.checkbox { border-color: var(--mint-edge); }

.checkbox:checked { background-color: var(--mint-edge); border-color: var(--mint-edge); color: #fff; }
</style>
