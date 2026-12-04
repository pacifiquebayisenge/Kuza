<template>
  <section class="surface weather-card">
    <div class="now">
      <component :is="icons[current.weather]" :size="52" :class="current.weather" aria-hidden="true" />
      <div>
        <h2>{{ t('Het weer van je maand') }}</h2>
        <p class="forecast">{{ labels[current.weather] }}</p>
        <p class="muted">
          {{ current.free >= 0
            ? t('Na kosten en sparen blijft er {bedrag} over.', { bedrag: formatEuro(current.free) })
            : t('Je komt {bedrag} tekort na kosten en sparen.', { bedrag: formatEuro(-current.free) }) }}
        </p>
      </div>
    </div>

    <ol class="strip">
      <li v-for="item in series" :key="item.month" :class="{ selected: item.month === store.selectedMonth, later: item.month > store.selectedMonth }">
        <component :is="icons[item.weather]" :size="22" :class="item.hasData ? item.weather : 'none'" aria-hidden="true" />
        <span class="m">{{ shortMonth(Number(item.month.slice(5)) - 1) }}{{ item.month > store.selectedMonth ? '?' : '' }}</span>
        <span class="sr-only">{{ item.hasData ? labels[item.weather] : t('geen gegevens') }}</span>
      </li>
    </ol>
    <p class="muted small">{{ t('Zonnig: een kwart of meer van je inkomen blijft over. Regen: je komt tekort. Volgende maand is een verwachting met je huidige spaarpotten.') }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Cloud, CloudRain, CloudSun, Sun } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { formatEuro, shortMonth } from '~/utils/format'
import { t } from '~/utils/i18n'
import { weatherSeries, type Weather } from '~/utils/incomeInsights'

const store = useBudgetStore()

const icons: Record<Weather, typeof Sun> = { zonnig: Sun, half: CloudSun, bewolkt: Cloud, regen: CloudRain }

const labels = computed<Record<Weather, string>>(() => ({
  zonnig: t('Zonnig'),
  half: t('Licht bewolkt'),
  bewolkt: t('Bewolkt'),
  regen: t('Regen'),
}))

const series = computed(() => weatherSeries(store.state, store.goals, store.selectedMonth, 3))
const current = computed(() => series.value.find(item => item.month === store.selectedMonth)!)
</script>

<style scoped lang="scss">
.now { display: flex; align-items: center; gap: 1rem; }

.forecast { font-size: 1.15rem; font-weight: 800; }

.strip {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: .4rem;
  margin: 1rem 0 .6rem;

  li {
    display: grid;
    justify-items: center;
    gap: .2rem;
    padding: .45rem .2rem;
    border-radius: .8rem;
  }

  .selected { background: var(--track); }

  .later { opacity: .75; }
}

.m { color: var(--ink-faint); font-size: .72rem; font-weight: 700; }

.small { font-size: .76rem; }

.zonnig { color: #d6a72f; }

.half { color: #c9a33f; }

.bewolkt { color: #9896a8; }

.regen { color: #7fa3c9; }

.none { color: var(--line-strong); }
</style>
