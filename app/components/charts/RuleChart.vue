<template>
  <ul class="rule">
    <li v-for="row in rows" :key="row.label">
      <div class="row-head">
        <span class="name">{{ row.label }}</span>
        <span class="money amount">{{ formatEuro(row.amount) }}</span>
      </div>
      <div class="track" :aria-label="t('{a}: {b} van je inkomen, richtlijn {c} %', { a: row.label, b: formatPercent(row.pct), c: row.goal })" role="img">
        <div class="fill" :style="{ width: `${Math.min(row.pct, 100)}%`, background: row.color }" />
        <span class="marker" :style="{ left: `${row.goal}%` }" />
      </div>
      <p class="hint" :class="row.state">
        {{ t('{pct} van je inkomen · richtlijn {doel} %', { pct: formatPercent(row.pct), doel: row.goal }) }}
      </p>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed } from 'vue'
import type { RuleSplit } from '~/utils/budget'
import { formatEuro, formatPercent } from '~/utils/format'

const props = defineProps<{ split: RuleSplit }>()

const rows = computed(() => [
  { label: t('Noodzakelijk'), amount: props.split.needs, pct: props.split.needsPct, goal: props.split.targets.needs, color: '#a9cdf2', higherIsBetter: false },
  { label: t('Optioneel'), amount: props.split.wants, pct: props.split.wantsPct, goal: props.split.targets.wants, color: '#ffc2ab', higherIsBetter: false },
  { label: t('Sparen'), amount: props.split.savings, pct: props.split.savingsPct, goal: props.split.targets.savings, color: '#9fdcbf', higherIsBetter: true },
].map(row => ({
  ...row,
  state: (row.higherIsBetter ? row.pct >= row.goal : row.pct <= row.goal) ? 'ok' : 'off',
})))
</script>

<style scoped lang="scss">
.rule { display: grid; gap: 1rem; }

.row-head {
  display: flex;
  justify-content: space-between;
  margin-bottom: .35rem;
  font-size: .92rem;
}

.name { font-weight: 700; }
.amount { font-weight: 750; }

.track {
  position: relative;
  height: .9rem;
  border-radius: 999px;
  background: var(--track);
}

.fill {
  height: 100%;
  border-radius: inherit;
  transition: width .5s ease;
}

.marker {
  position: absolute;
  top: -.25rem;
  bottom: -.25rem;
  width: 2px;
  border-radius: 2px;
  background: var(--ink-soft);
}

.hint {
  margin-top: .3rem;
  color: var(--ink-faint);
  font-size: .78rem;
  font-weight: 600;

  &.ok::before { content: '✓ '; color: var(--success-ink); }
  &.off::before { content: '! '; color: var(--warning-ink); }
}
</style>
