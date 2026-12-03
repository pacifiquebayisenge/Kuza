<template>
  <form class="form" @submit.prevent="submit">
    <p class="muted">
      {{ t('Op deze spaarpot staat nu {bedrag}.', { bedrag: formatEuro(goal.saved) }) }}
    </p>

    <div class="mode join">
      <button type="button" class="btn join-item" :class="mode === 'in' ? 'btn-active mint-on' : ''" @click="mode = 'in'">{{ t('Geld erbij') }}</button>
      <button type="button" class="btn join-item" :class="mode === 'out' ? 'btn-active peach-on' : ''" @click="mode = 'out'">{{ t('Geld eruit') }}</button>
    </div>

    <FormsMoneyInput v-model="amount" :label="t('Bedrag')" />

    <div v-if="mode === 'out'" class="reason">
      <label class="field-label" for="deposit-reason">{{ t('Waarom haal je het eruit? (optioneel)') }}</label>
      <input id="deposit-reason" v-model="note" class="input field" maxlength="40" :placeholder="t('bv. Autopech')">
      <div class="chips">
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

    <div class="quick">
      <button v-for="value in quickAmounts" :key="value" type="button" class="btn tactile btn-sm subtle" @click="amount = value">
        {{ formatEuro(value, 0) }}
      </button>
    </div>

    <footer class="form-actions">
      <button type="button" class="btn tactile subtle" @click="emit('cancel')">{{ t('Annuleren') }}</button>
      <button type="submit" class="btn tactile mint" :disabled="!amount">{{ t('Bevestigen') }}</button>
    </footer>
  </form>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed, ref } from 'vue'
import type { SavingsGoal } from '~/types/budget'
import { formatEuro } from '~/utils/format'
import { withdrawalReasons } from '~/utils/withdrawals'

const props = defineProps<{ goal: SavingsGoal }>()

const emit = defineEmits<{
  save: [amount: number, note?: string]
  cancel: []
}>()

const mode = ref<'in' | 'out'>('in')
const amount = ref<number | null>(props.goal.monthly || null)
const note = ref('')

const quickAmounts = computed(() => [25, 50, 100, props.goal.monthly].filter((v, i, list) => v > 0 && list.indexOf(v) === i))

function submit() {
  if (!amount.value) return
  if (mode.value === 'in') emit('save', amount.value)
  else emit('save', -amount.value, note.value.trim() || undefined)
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
</style>
