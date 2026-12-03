<template>
  <form class="form" @submit.prevent="submit">
    <p v-if="!initial" class="muted">
      {{ t('Op deze spaarpot staat nu {bedrag}.', { bedrag: formatEuro(goal.saved) }) }}
    </p>
    <p v-else class="muted">
      {{ t('Op {datum} · {pot}', { datum: formatDay(initial.date.slice(0, 10)), pot: goal.name }) }}
    </p>

    <div class="mode join">
      <button type="button" class="btn join-item" :class="mode === 'in' ? 'btn-active mint-on' : ''" @click="mode = 'in'">{{ t('Geld erbij') }}</button>
      <button type="button" class="btn join-item" :class="mode === 'out' ? 'btn-active peach-on' : ''" @click="mode = 'out'">{{ t('Geld eruit') }}</button>
    </div>

    <!-- Eerst wat, dan hoeveel: zoals in elk formulier van Kuza. -->
    <div class="reason">
      <label class="field-label" for="deposit-note">
        {{ mode === 'out' ? t('Waarom haal je het eruit?') : t('Omschrijving') }}
        <span class="optional">{{ t('optioneel') }}</span>
      </label>
      <input
        id="deposit-note"
        v-model="note"
        class="input field"
        maxlength="40"
        :placeholder="mode === 'out' ? t('bv. Autopech') : t('bv. Kerstgeld, overschot van november')"
      >
      <div v-if="mode === 'out'" class="chips">
        <button
          v-for="reason in withdrawalReasons"
          :key="reason"
          type="button"
          class="chip"
          :class="{ on: note === t(reason) }"
          @click="note = t(reason)"
        >
          {{ t(reason) }}
        </button>
      </div>
    </div>

    <FormsMoneyInput v-model="amount" :label="t('Bedrag')" />

    <div v-if="!initial" class="quick">
      <button v-for="value in quickAmounts" :key="value" type="button" class="btn tactile btn-sm subtle" @click="amount = value">
        {{ formatEuro(value, 0) }}
      </button>
    </div>

    <footer class="form-actions">
      <button v-if="initial" type="button" class="btn tactile rose btn-square remove" :aria-label="t('Storting verwijderen')" @click="emit('remove')">
        <Trash2 :size="16" aria-hidden="true" />
      </button>
      <button type="button" class="btn tactile subtle" @click="emit('cancel')">{{ t('Annuleren') }}</button>
      <button type="submit" class="btn tactile mint" :disabled="!amount">{{ initial ? t('Bewaren') : t('Bevestigen') }}</button>
    </footer>
  </form>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Trash2 } from '@lucide/vue'
import type { Deposit, SavingsGoal } from '~/types/budget'
import { formatEuro } from '~/utils/format'
import { t } from '~/utils/i18n'
import { formatDay } from '~/utils/transactions'
import { withdrawalReasons } from '~/utils/withdrawals'

const props = defineProps<{
  goal: SavingsGoal

  /** Een bestaande storting om te bewerken; zonder is het een nieuwe. */
  initial?: Deposit | null
}>()

const emit = defineEmits<{
  save: [amount: number, note?: string]
  remove: []
  cancel: []
}>()

const mode = ref<'in' | 'out'>(props.initial && props.initial.amount < 0 ? 'out' : 'in')
const amount = ref<number | null>(props.initial ? Math.abs(props.initial.amount) : (props.goal.monthly || null))
const note = ref(props.initial?.note ?? '')

const quickAmounts = computed(() => [25, 50, 100, props.goal.monthly].filter((v, i, list) => v > 0 && list.indexOf(v) === i))

function submit() {
  if (!amount.value) return
  const text = note.value.trim() || undefined

  emit('save', mode.value === 'in' ? amount.value : -amount.value, text)
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

.mode .btn { flex: 1; color: var(--ink); background: var(--surface-soft); border-color: var(--line); }
.mint-on { background: var(--mint) !important; }
.peach-on { background: var(--peach) !important; }

.quick { display: flex; flex-wrap: wrap; gap: .5rem; }

.reason { display: grid; gap: .4rem; }

.chips { display: flex; flex-wrap: wrap; gap: .4rem; }

.chip {
  padding: .3rem .65rem;
  border: 1px solid var(--line-strong);
  border-radius: 999px;
  background: var(--surface-soft);
  font-size: .8rem;
  font-weight: 700;
  cursor: pointer;

  &.on { border-color: var(--peach-edge); background: var(--peach); }
}

// Verwijderen links, los van Annuleren en Bewaren.
.remove { margin-right: auto; }
</style>
