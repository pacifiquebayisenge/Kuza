<template>
  <section class="surface">
    <h2>{{ t('Tegenover vorige maand') }}</h2>

    <p v-if="!changes.hasBefore" class="muted empty">{{ t('Vorige maand heeft nog geen inkomsten om mee te vergelijken.') }}</p>

    <template v-else>
      <ul class="rows">
        <li v-for="row in changes.rows" :key="row.key">
          <span class="name"><span class="dot" :style="{ background: colorOf(row.key) }" />{{ row.name }}</span>
          <span class="money amount">{{ formatEuro(row.now) }}</span>
          <span class="change" :class="tone(row.diff)">{{ label(row) }}</span>
        </li>
      </ul>

      <div class="sum">
        <span>{{ t('Totaal') }}</span>
        <span class="money amount">{{ formatEuro(changes.now) }}</span>
        <span class="change" :class="tone(diff)">{{ diff === 0 ? t('zelfde') : arrow(diff) }}</span>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useIncomeColors } from '~/composables/useIncomeColors'
import { useBudgetStore } from '~/stores/budget'
import { roundCents } from '~/utils/budget'
import { formatEuro } from '~/utils/format'
import { t } from '~/utils/i18n'
import { incomeChanges, type IncomeChange } from '~/utils/incomeInsights'

const store = useBudgetStore()
const { colorOf } = useIncomeColors()

const changes = computed(() => incomeChanges(store.state, store.selectedMonth))
const diff = computed(() => roundCents(changes.value.now - changes.value.before))

function tone(value: number): string {
  return value > 0 ? 'up' : value < 0 ? 'down' : 'same'
}

function arrow(value: number): string {
  return `${value > 0 ? '▲' : '▼'} ${formatEuro(Math.abs(value))}`
}

function label(row: IncomeChange): string {
  if (row.status === 'nieuw') return t('nieuw')
  if (row.status === 'weg') return t('niet meer')
  if (row.status === 'gelijk') return t('zelfde')

  return arrow(row.diff)
}
</script>

<style scoped lang="scss">
h2 { margin-bottom: .7rem; }

.empty { font-size: .86rem; }

.rows { display: grid; gap: .55rem; }

li, .sum {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto 6.5rem;
  align-items: baseline;
  gap: .6rem;
  font-size: .9rem;
}

.sum { margin-top: .7rem; padding-top: .7rem; border-top: 1px solid var(--line); font-weight: 800; }

.name { display: flex; align-items: center; gap: .45rem; min-width: 0; overflow-wrap: anywhere; }

.dot { flex: none; width: .6rem; height: .6rem; border-radius: 50%; }

.amount { font-weight: 700; text-align: right; }

.change { font-size: .78rem; font-weight: 750; text-align: right; white-space: nowrap; }

.up { color: var(--success-ink); }

.down { color: var(--danger-ink); }

.same { color: var(--ink-faint); }
</style>
