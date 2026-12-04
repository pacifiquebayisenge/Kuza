<template>
  <section class="surface income-year">
    <header class="head">
      <h2>{{ t('Inkomen per maand') }}</h2>
      <span class="muted small">{{ t('het voorbije jaar') }}</span>
    </header>

    <div class="columns" role="img" :aria-label="ariaLabel">
      <div
        v-for="month in year"
        :key="month.month"
        class="column"
        :class="{ selected: month.month === store.selectedMonth, empty: !month.hasData }"
        :title="month.hasData ? `${formatMonth(month.month)}: ${formatEuro(month.total)}` : formatMonth(month.month)"
      >
        <div class="bar-area">
          <div class="stack" :style="{ height: `${(month.total / max) * 100}%` }">
            <span v-for="slice in month.slices" :key="slice.key" class="part" :style="{ flexGrow: slice.amount, background: colorOf(slice.key) }" />
          </div>
        </div>
        <span class="label">{{ shortMonth(Number(month.month.slice(5)) - 1) }}</span>
      </div>
    </div>

    <ul class="legend">
      <li v-for="source in sources" :key="source.key"><span class="dot" :style="{ background: colorOf(source.key) }" />{{ source.name }}</li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useIncomeColors } from '~/composables/useIncomeColors'
import { useBudgetStore } from '~/stores/budget'
import { formatEuro, formatMonth, shortMonth } from '~/utils/format'
import { t } from '~/utils/i18n'

const store = useBudgetStore()
const { year, colorOf } = useIncomeColors()

const max = computed(() => Math.max(1, ...year.value.map(m => m.total)))

/** Elke bron één keer in de legende, met de naam van de laatste keer. */
const sources = computed(() => {
  const seen = new Map<string, string>()

  for (const month of year.value) for (const slice of month.slices) seen.set(slice.key, slice.name)

  return [...seen].map(([key, name]) => ({ key, name }))
})

const ariaLabel = computed(() => year.value.filter(m => m.hasData).map(m => `${formatMonth(m.month)} ${formatEuro(m.total)}`).join(', '))
</script>

<style scoped lang="scss">
.head { display: flex; align-items: baseline; justify-content: space-between; gap: .6rem; margin-bottom: .9rem; }

.small { font-size: .8rem; }

.columns {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: .35rem;
  height: 9.5rem;
}

.column {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: stretch;
  min-width: 0;
  gap: .3rem;

  &.empty .label { opacity: .5; }

  &.selected .label { color: var(--ink); font-weight: 800; }
}

.bar-area { display: flex; flex: 1; align-items: flex-end; min-height: 0; }

.stack {
  display: flex;
  width: 100%;
  flex-direction: column-reverse;
  min-height: 2px;
  overflow: hidden;
  border-radius: .45rem .45rem .2rem .2rem;
  background: var(--track);
  gap: 2px;
}

.part { flex-basis: 0; min-height: 2px; }

.column.selected .stack { outline: 2px solid var(--lavender-edge); outline-offset: 2px; }

.label { overflow: hidden; color: var(--ink-faint); font-size: .68rem; font-weight: 700; text-align: center; white-space: nowrap; }

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: .3rem .9rem;
  margin-top: .8rem;
  color: var(--ink-soft);
  font-size: .82rem;

  li { display: flex; align-items: center; gap: .4rem; }
}

.dot { width: .6rem; height: .6rem; border-radius: 50%; }
</style>
