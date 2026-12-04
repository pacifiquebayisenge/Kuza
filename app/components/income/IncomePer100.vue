<template>
  <section class="surface">
    <h2>{{ t('Van elke € 100 die je verdient') }}</h2>

    <p v-if="!split" class="muted empty">
      {{ store.summary.income > 0 ? t('Je kosten en spaarpotten zijn samen meer dan je inkomen.') : t('Voeg eerst een inkomen toe.') }}
    </p>

    <template v-else>
      <div class="coins" role="img" :aria-label="t('Kosten {a}, sparen {b}, vrij {c} van elke 100 euro', { a: split.costs, b: split.savings, c: split.free })">
        <span v-for="(color, index) in coins" :key="index" class="coin" :style="{ background: color }" />
      </div>

      <ul class="rows">
        <li><span class="dot" :style="{ background: pastelHex.peach }" />{{ t('Kosten') }}<strong>{{ formatEuroAlways(split.costs, 0) }}</strong></li>
        <li><span class="dot" :style="{ background: pastelHex.mint }" />{{ t('Sparen') }}<strong>{{ formatEuroAlways(split.savings, 0) }}</strong></li>
        <li><span class="dot" :style="{ background: pastelHex.lavender }" />{{ t('Vrij') }}<strong>{{ formatEuroAlways(split.free, 0) }}</strong></li>
      </ul>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useBudgetStore } from '~/stores/budget'
import { pastelHex } from '~/utils/colors'
import { formatEuroAlways } from '~/utils/format'
import { t } from '~/utils/i18n'
import { perHundred } from '~/utils/incomeInsights'

const store = useBudgetStore()

// Een verhouding, geen bedrag: blijft zichtbaar ook als bedragen verborgen zijn.
const split = computed(() => perHundred(store.summary.income, store.summary.expenses, store.summary.savings))

const coins = computed(() => {
  if (!split.value) return []

  return [
    ...Array<string>(split.value.costs).fill(pastelHex.peach),
    ...Array<string>(split.value.savings).fill(pastelHex.mint),
    ...Array<string>(split.value.free).fill(pastelHex.lavender),
  ]
})
</script>

<style scoped lang="scss">
h2 { margin-bottom: .8rem; }

.empty { font-size: .86rem; }

.coins {
  display: grid;
  grid-template-columns: repeat(10, minmax(0, 1fr));
  gap: .25rem;
  max-width: 12.5rem;
  margin-bottom: .9rem;
}

.coin { aspect-ratio: 1; border-radius: 50%; }

.rows { display: grid; gap: .4rem; font-size: .9rem; }

li { display: flex; align-items: center; gap: .5rem; }

strong { margin-left: auto; font-weight: 800; }

.dot { width: .65rem; height: .65rem; border-radius: 50%; }
</style>
