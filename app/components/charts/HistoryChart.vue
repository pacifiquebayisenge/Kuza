<template>
  <div class="history">
    <ul class="history-legend">
      <li><span class="dot income" /> {{ t('Inkomen') }}</li>
      <li><span class="dot costs" /> {{ t('Kosten') }}</li>
      <li><span class="dot saved" /> {{ t('Gespaard') }}</li>
    </ul>

    <div class="columns" role="group" :aria-label="ariaLabel">
      <div
        v-for="point in points"
        :key="point.month"
        class="column"
        :class="{ selected: point.month === selected, empty: !point.hasData }"
        tabindex="0"
        role="button"
        :aria-label="t('Toon {a}', { a: formatMonth(point.month) })"
        @click="emit('select', point.month)"
        @keydown.enter="emit('select', point.month)"
        @pointerenter="active = point.month"
        @pointerleave="active = null"
        @focus="active = point.month"
        @blur="active = null"
      >
        <div class="bars">
          <span class="bar income" :style="{ height: `${(point.income / max) * 100}%` }" />
          <span class="bar costs" :style="{ height: `${(point.expenses / max) * 100}%` }" />
          <span class="bar saved" :style="{ height: `${(point.saved / max) * 100}%` }" />
        </div>
        <span class="month">{{ shortMonth(monthIndex(point.month)) }}</span>

        <div v-if="active === point.month && point.hasData" class="chart-tip">
          <strong>{{ formatMonth(point.month) }}</strong>
          <span>{{ t('Inkomen') }} <b class="money">{{ formatEuro(point.income) }}</b></span>
          <span>{{ t('Kosten') }} <b class="money">{{ formatEuro(point.expenses) }}</b></span>
          <span>{{ t('Gespaard') }} <b class="money">{{ formatEuro(point.saved) }}</b></span>
          <span>{{ t('Over') }} <b class="money">{{ formatEuro(point.rest) }}</b></span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed, ref } from 'vue'
import type { MonthKey } from '~/types/budget'
import { formatEuro, formatMonth, shortMonth } from '~/utils/format'
import type { MonthPoint } from '~/utils/history'

const props = defineProps<{
  points: MonthPoint[]
  selected: MonthKey
}>()

const emit = defineEmits<{ select: [month: MonthKey] }>()

const active = ref<MonthKey | null>(null)

const max = computed(() => Math.max(1, ...props.points.flatMap(p => [p.income, p.expenses, p.saved])))

function monthIndex(key: MonthKey): number {
  return Number(key.split('-')[1]) - 1
}

const ariaLabel = computed(() => props.points
  .filter(p => p.hasData)
  .map(p => `${formatMonth(p.month)}: inkomen ${formatEuro(p.income)}, kosten ${formatEuro(p.expenses)}, gespaard ${formatEuro(p.saved)}`)
  .join('; ') || t('Nog geen geschiedenis'))
</script>

<style scoped lang="scss">
.history { display: grid; gap: .8rem; }

.history-legend {
  display: flex;
  flex-wrap: wrap;
  gap: .4rem 1rem;
  color: var(--ink-soft);
  font-size: .8rem;
  font-weight: 650;

  li { display: flex; align-items: center; gap: .35rem; }
}

.dot { width: .7rem; height: .7rem; border-radius: .25rem; }

.income { background: #cbb5f0; }
.costs { background: #ffc2ab; }
.saved { background: #9fdcbf; }

.columns {
  display: grid;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  gap: .4rem;
  height: 12rem;
}

.column {
  position: relative;
  display: grid;
  grid-template-rows: 1fr auto;
  gap: .35rem;
  padding: .35rem .25rem 0;
  border-radius: .8rem;
  outline: none;
  cursor: pointer;

  &:hover, &:focus-visible { background: var(--surface-soft); }
  &.selected { background: var(--track); box-shadow: inset 0 0 0 1px var(--lavender-edge); }
  &.empty .month { opacity: .5; }
}

.bars {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 3px;
  min-height: 0;
}

.bar {
  flex: 1;
  max-width: 1rem;
  min-height: 2px;
  border-radius: .35rem .35rem .15rem .15rem;
  transition: height .5s ease;
}

.month { color: var(--ink-faint); font-size: .74rem; font-weight: 700; text-align: center; }

.chart-tip {
  position: absolute;
  bottom: calc(100% - 1rem);
  left: 50%;
  z-index: 5;
  display: grid;
  gap: .1rem;
  min-width: 11rem;
  padding: .55rem .7rem;
  border: 1px solid var(--lavender-edge);
  border-radius: .8rem;
  background: var(--surface);
  box-shadow: 0 3px 0 var(--lavender-edge);
  font-size: .76rem;
  transform: translateX(-50%);
  pointer-events: none;

  strong { text-transform: capitalize; }
  span { display: flex; justify-content: space-between; gap: .8rem; color: var(--ink-soft); }
  b { color: var(--ink); }
}

.column:first-child .chart-tip { left: 0; transform: none; }
.column:last-child .chart-tip { right: 0; left: auto; transform: none; }
</style>
