<template>
  <div class="cashflow">
    <div class="bar" role="img" :aria-label="ariaLabel">
      <div
        v-for="part in parts"
        :key="part.label"
        class="part"
        :style="{ width: `${part.width}%`, background: part.color }"
        :title="`${part.label}: ${formatEuro(part.value)}`"
      />
    </div>

    <ul class="legend">
      <li v-for="part in parts" :key="part.label">
        <span class="dot" :style="{ background: part.color }" />
        <span class="name">{{ part.label }}</span>
        <span class="money value">{{ formatEuro(part.value) }}</span>
        <span class="share">{{ formatPercent(part.share) }}</span>
      </li>
    </ul>

    <p v-if="overspent > 0" class="overspent">
      {{ t('Je komt {bedrag} per maand tekort.', { bedrag: formatEuro(overspent) }) }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed } from 'vue'
import { formatEuro, formatPercent } from '~/utils/format'
import { perHundred } from '~/utils/incomeInsights'

const props = defineProps<{
  income: number
  expenses: number
  savings: number
}>()

const free = computed(() => props.income - props.expenses - props.savings)
const overspent = computed(() => Math.max(0, -free.value))

const parts = computed(() => {
  const base = Math.max(props.income, props.expenses + props.savings, 1)

  const raw = [
    { label: t('Kosten'), value: props.expenses, color: '#ffc2ab' },
    { label: t('Sparen'), value: props.savings, color: '#9fdcbf' },
    { label: t('Vrij te besteden'), value: Math.max(0, free.value), color: '#cbb5f0' },
  ]

  // Hele procenten die samen precies 100 zijn (anders soms 99 % of 101 %).
  const whole = perHundred(props.income, props.expenses, props.savings)
  const shares = whole ? [whole.costs, whole.savings, whole.free] : raw.map(part => (props.income > 0 ? (part.value / props.income) * 100 : 0))

  return raw.map((part, index) => ({
    ...part,
    width: (part.value / base) * 100,
    share: shares[index]!,
  }))
})

const ariaLabel = computed(() =>
  t('Van {bedrag} inkomen: {delen}', { bedrag: formatEuro(props.income), delen: parts.value.map(p => `${p.label} ${formatEuro(p.value)}`).join(', ') }),
)
</script>

<style scoped lang="scss">
.cashflow { display: grid; gap: 1rem; }

.bar {
  display: flex;
  gap: 3px;
  height: 2.2rem;
  padding: 4px;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 1rem;
  background: var(--surface-soft);
}

.part {
  min-width: 0;
  border-radius: .7rem;
  transition: width .5s ease;

  &:hover { filter: saturate(1.3); }
}

.legend { display: grid; gap: .45rem; }

li {
  display: grid;
  grid-template-columns: auto 1fr auto 3.5rem;
  align-items: center;
  gap: .6rem;
  font-size: .92rem;
}

.dot { width: .8rem; height: .8rem; border-radius: .3rem; }

.name { color: var(--ink-soft); font-weight: 600; }

.value { font-weight: 750; }

.share { color: var(--ink-faint); font-size: .82rem; text-align: right; }

.overspent {
  padding: .6rem .8rem;
  border-radius: .8rem;
  color: var(--danger-ink);
  background: var(--rose);
  font-weight: 700;
}
</style>
