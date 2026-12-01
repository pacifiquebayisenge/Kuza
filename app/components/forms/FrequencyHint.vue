<template>
  <p v-if="text" class="frequency-hint">{{ text }}</p>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Frequency, MonthKey } from '~/types/budget'
import { toMonthly, weeklyCount } from '~/utils/budget'
import { formatEuro, formatMonth } from '~/utils/format'

const props = defineProps<{
  frequency: Frequency
  amount: number | null
  month: MonthKey
  dueDay?: number | ''
}>()

/** Legt in één zin uit hoeveel er in deze maand meetelt en wat er volgende maanden gebeurt. */
const text = computed(() => {
  const name = formatMonth(props.month)
  const day = typeof props.dueDay === 'number' ? props.dueDay : undefined
  switch (props.frequency) {
    case 'wekelijks': {
      const times = weeklyCount(props.month, day)
      const total = props.amount ? ` = ${formatEuro(toMonthly(props.amount, 'wekelijks', props.month, day))}` : ''
      const amount = props.amount ? formatEuro(props.amount) : 'het bedrag'
      return `In ${name}: ${times} × ${amount}${total}. Elke week telt het volledige bedrag.`
    }
    case 'jaarlijks':
      return `Het volledige bedrag telt in ${name}. Volgend jaar komt het in dezelfde maand terug als voorstel.`
    case 'eenmalig':
      return `Telt alleen in ${name} en komt niet terug in volgende maanden.`
    default:
      return ''
  }
})
</script>

<style scoped lang="scss">
.frequency-hint {
  padding: .55rem .75rem;
  border-radius: .7rem;
  background: var(--track);
  color: var(--ink-soft);
  font-size: .86rem;
  font-weight: 600;
}
</style>
