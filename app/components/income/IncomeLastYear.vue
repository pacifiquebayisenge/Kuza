<template>
  <section v-if="compare" class="surface">
    <h2>{{ t('Tegenover vorig jaar') }}</h2>

    <div class="pair">
      <div class="box">
        <p class="muted small">{{ formatMonthTitle(compare.month) }}</p>
        <p class="money amount">{{ formatEuro(compare.before) }}</p>
      </div>
      <div class="box now">
        <p class="muted small">{{ formatMonthTitle(store.selectedMonth) }}</p>
        <p class="money amount">{{ formatEuro(compare.now) }}</p>
      </div>
    </div>

    <p class="line">
      <span :class="compare.diff >= 0 ? 'up' : 'down'">{{ compare.diff >= 0 ? '▲' : '▼' }} {{ formatEuro(Math.abs(compare.diff)) }}</span>
      {{ compare.diff >= 0 ? t('meer dan een jaar geleden') : t('minder dan een jaar geleden') }}
    </p>
    <p v-if="compare.newNames.length" class="muted small">{{ t('Nieuw sindsdien: {namen}', { namen: compare.newNames.join(', ') }) }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useBudgetStore } from '~/stores/budget'
import { formatEuro, formatMonthTitle } from '~/utils/format'
import { t } from '~/utils/i18n'
import { lastYear } from '~/utils/incomeInsights'

const store = useBudgetStore()

/** Verschijnt pas als er een jaar eerder al inkomsten waren. */
const compare = computed(() => lastYear(store.state, store.selectedMonth))
</script>

<style scoped lang="scss">
h2 { margin-bottom: .7rem; }

.pair { display: grid; grid-template-columns: 1fr 1fr; gap: .6rem; }

.box { padding: .6rem .8rem; border-radius: .9rem; background: var(--surface-soft); }

.box.now { background: var(--glow-lavender); }

.small { font-size: .78rem; }

.amount { font-size: 1.2rem; font-weight: 800; }

.line { margin-top: .7rem; font-size: .9rem; }

.up { color: var(--success-ink); font-weight: 800; }

.down { color: var(--danger-ink); font-weight: 800; }
</style>
