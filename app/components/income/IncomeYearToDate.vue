<template>
  <section class="surface">
    <h2>{{ t('Dit jaar tot nu') }}</h2>

    <p class="money big">{{ formatEuro(ytd.earned) }}</p>
    <p class="muted small">{{ t('verdiend sinds januari {jaar}', { jaar: ytd.year }) }}</p>

    <div class="bar" role="img" :aria-label="t('{a} verdiend, {b} nog verwacht', { a: formatEuro(ytd.earned), b: formatEuro(ytd.expectedRest) })">
      <span class="done" :style="{ flexGrow: ytd.earned }" />
      <span class="rest" :style="{ flexGrow: ytd.expectedRest }" />
    </div>

    <div class="row">
      <span>{{ t('Verwacht tot 31 december') }}</span>
      <strong class="money">{{ formatEuro(ytd.earned + ytd.expectedRest) }}</strong>
    </div>
    <p class="muted small">{{ t('Gerekend met je vaste inkomsten en wat je al inplande.') }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useBudgetStore } from '~/stores/budget'
import { formatEuro } from '~/utils/format'
import { t } from '~/utils/i18n'
import { yearToDate } from '~/utils/incomeInsights'

const store = useBudgetStore()

const ytd = computed(() => yearToDate(store.state, store.selectedMonth))
</script>

<style scoped lang="scss">
h2 { margin-bottom: .6rem; }

.big { font-size: 1.6rem; font-weight: 800; letter-spacing: -.02em; }

.small { font-size: .8rem; }

.bar {
  display: flex;
  gap: 3px;
  height: .7rem;
  margin: .9rem 0 .7rem;
  overflow: hidden;
  border-radius: 999px;
  background: var(--track);
}

.done { background: #cbb5f0; }

.rest { background: repeating-linear-gradient(45deg, #e5d8fa 0 4px, #f6f0fd 4px 8px); }

.row { display: flex; align-items: baseline; justify-content: space-between; gap: .6rem; font-size: .9rem; }
</style>
