<template>
  <div class="trends">
    <div class="trend-head" aria-hidden="true">
      <span />
      <span v-for="m in 12" :key="m" class="m">{{ shortMonth(m - 1).charAt(0) }}</span>
      <span class="total-head">{{ t('Totaal') }}</span>
    </div>
    <div v-for="row in rows" :key="row.category" class="trend-row">
      <span class="label" :title="row.label">
        <span class="dot" :style="{ background: categoryColor(row.category) }" />
        <span class="label-text">{{ row.label }}</span>
      </span>
      <span
        v-for="(value, index) in row.values"
        :key="index"
        class="cell"
        :title="`${row.label}, ${shortMonth(index)}: ${formatEuro(value)}`"
      >
        <span class="bar" :style="{ height: `${value > 0 ? Math.max(8, (value / row.max) * 100) : 0}%`, background: categoryColor(row.category) }" />
      </span>
      <span class="money total">{{ formatEuro(row.total, 0) }}</span>
    </div>
    <p v-if="rows.length === 0" class="muted">{{ t('Nog geen kosten dit jaar.') }}</p>
  </div>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed } from 'vue'
import { categoryColor } from '~/utils/categories'
import { formatEuro, shortMonth } from '~/utils/format'
import type { CategoryTrend } from '~/utils/year'

const props = defineProps<{ trends: CategoryTrend[] }>()

// Elke rij krijgt zijn eigen schaal, zodat je de evolutie binnen een categorie ziet.
const rows = computed(() => props.trends.map(t => ({ ...t, max: Math.max(...t.values, 1) })))
</script>

<style scoped lang="scss">
.trends {
  display: grid;
  gap: .35rem;
  overflow-x: auto;
}

.trend-head, .trend-row {
  display: grid;
  grid-template-columns: minmax(9rem, 14rem) repeat(12, minmax(1.1rem, 1fr)) 5.5rem;
  align-items: end;
  gap: .3rem;
  min-width: 34rem;
}

.m { color: var(--ink-faint); font-size: .7rem; font-weight: 700; text-align: center; text-transform: uppercase; }

.total-head { color: var(--ink-faint); font-size: .72rem; font-weight: 700; text-align: right; }

.trend-row { padding: .3rem 0; border-top: 1px solid var(--track); }

.label {
  display: flex;
  align-items: center;
  gap: .4rem;
  align-self: center;
  min-width: 0;
  font-size: .85rem;
  font-weight: 650;
}

.label-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.dot { width: .65rem; height: .65rem; flex: none; border-radius: .2rem; }

.cell {
  display: flex;
  align-items: flex-end;
  height: 2rem;
  border-radius: .3rem;
  background: var(--surface-soft);
}

.bar { width: 100%; border-radius: .3rem; }

.total { align-self: center; font-size: .85rem; font-weight: 750; text-align: right; }
</style>
