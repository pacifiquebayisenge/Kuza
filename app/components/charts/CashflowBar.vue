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

const props = withDefaults(defineProps<{
  income: number
  expenses: number
  savings: number
  /** Uitgegeven buiten je plan (bv. een etentje): ook een kost, van je vrij te besteden geld af. */
  outsidePlan?: number
}>(), {
  outsidePlan: 0,
})

const free = computed(() => props.income - props.expenses - props.savings - props.outsidePlan)
const overspent = computed(() => Math.max(0, -free.value))

const parts = computed(() => {
  const base = Math.max(props.income, props.expenses + props.savings + props.outsidePlan, 1)
  const raw = [
    { label: t('Kosten'), value: props.expenses, color: '#ffc2ab' },
    ...(props.outsidePlan > 0 ? [{ label: t('Buiten je plan'), value: props.outsidePlan, color: '#f5b8c4' }] : []),
    { label: t('Sparen'), value: props.savings, color: '#9fdcbf' },
    { label: t('Vrij te besteden'), value: Math.max(0, free.value), color: '#cbb5f0' },
  ]
  return raw.map(part => ({
    ...part,
    width: (part.value / base) * 100,
    share: props.income > 0 ? (part.value / props.income) * 100 : 0,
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
