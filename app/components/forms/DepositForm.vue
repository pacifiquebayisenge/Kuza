<template>
  <form class="form" @submit.prevent="submit">
    <p class="muted">
      In <strong>{{ goal.name }}</strong> zit nu {{ formatEuro(goal.saved) }}.
    </p>

    <div class="mode join">
      <button type="button" class="btn join-item" :class="mode === 'in' ? 'btn-active mint-on' : ''" @click="mode = 'in'">Geld erbij</button>
      <button type="button" class="btn join-item" :class="mode === 'out' ? 'btn-active peach-on' : ''" @click="mode = 'out'">Geld eruit</button>
    </div>

    <FormsMoneyInput v-model="amount" label="Bedrag" />

    <div class="quick">
      <button v-for="value in quickAmounts" :key="value" type="button" class="btn tactile btn-sm subtle" @click="amount = value">
        {{ formatEuro(value, 0) }}
      </button>
    </div>

    <footer class="form-actions">
      <button type="button" class="btn tactile subtle" @click="emit('cancel')">Annuleren</button>
      <button type="submit" class="btn tactile mint" :disabled="!amount">Bevestigen</button>
    </footer>
  </form>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { SavingsGoal } from '~/types/budget'
import { formatEuro } from '~/utils/format'

const props = defineProps<{ goal: SavingsGoal }>()
const emit = defineEmits<{
  save: [amount: number]
  cancel: []
}>()

const mode = ref<'in' | 'out'>('in')
const amount = ref<number | null>(props.goal.monthly || null)

const quickAmounts = computed(() => [25, 50, 100, props.goal.monthly].filter((v, i, list) => v > 0 && list.indexOf(v) === i))

function submit() {
  if (!amount.value) return
  emit('save', mode.value === 'in' ? amount.value : -amount.value)
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

.mode .btn { flex: 1; color: var(--ink); background: var(--surface-soft); border-color: var(--line); }
.mint-on { background: var(--mint) !important; }
.peach-on { background: var(--peach) !important; }

.quick { display: flex; flex-wrap: wrap; gap: .5rem; }
</style>
