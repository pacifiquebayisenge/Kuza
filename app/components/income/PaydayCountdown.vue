<template>
  <section class="surface payday">
    <h2>{{ t('Aftellen tot volgende maand') }}</h2>

    <div class="body">
      <svg class="payday-ring" viewBox="0 0 120 120" role="img" :aria-label="tn(countdown.daysLeft, 'Nog {n} dag tot de nieuwe maand', 'Nog {n} dagen tot de nieuwe maand')">
        <circle cx="60" cy="60" r="48" class="track" />
        <circle
          cx="60"
          cy="60"
          r="48"
          class="value"
          :stroke-dasharray="circumference"
          :stroke-dashoffset="circumference * (countdown.daysLeft / countdown.periodDays)"
          transform="rotate(-90 60 60)"
        />
        <text x="60" y="58" text-anchor="middle" class="days">{{ countdown.daysLeft }}</text>
        <text x="60" y="78" text-anchor="middle" class="unit">{{ countdown.daysLeft === 1 ? t('dag') : t('dagen') }}</text>
      </svg>

      <div class="text">
        <p class="title">{{ t('Nieuwe maand op {datum}', { datum: formatDay(countdown.date) }) }}</p>
        <p v-if="perDay > 0" class="muted">
          <I18nStrong text="Nog {bedrag} per dag tot dan" :values="{ bedrag: formatEuro(perDay) }" />
        </p>
        <p v-else class="muted">{{ t('Er is deze maand niets meer vrij te besteden.') }}</p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useBudgetStore } from '~/stores/budget'
import { roundCents } from '~/utils/budget'
import { formatEuro } from '~/utils/format'
import { t, tn } from '~/utils/i18n'
import { monthKey, shiftMonth } from '~/utils/months'
import { formatDay } from '~/utils/transactions'

const store = useBudgetStore()
const circumference = 2 * Math.PI * 48

/** Dagen tot de 1e van volgende maand (vandaag meegeteld). */
const countdown = computed(() => {
  const now = new Date()
  const periodDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  const day = now.getDate()
  const next = shiftMonth(monthKey(now), 1)

  return {
    daysLeft: periodDays - day + 1,
    periodDays,
    date: `${next}-01`,
  }
})

/** Wat je nog vrij hebt, verdeeld over de resterende dagen. */
const perDay = computed(() => (store.freeLeft > 0 ? roundCents(store.freeLeft / Math.max(1, countdown.value.daysLeft)) : 0))
</script>
<style scoped lang="scss">
h2 { margin-bottom: .6rem; }

.body { display: flex; align-items: center; gap: 1rem; }

.payday-ring { flex: none; width: 7rem; height: 7rem; }

.track { fill: none; stroke: var(--track); stroke-width: 12; }

.value { fill: none; stroke: #cbb5f0; stroke-linecap: round; stroke-width: 12; transition: stroke-dashoffset .4s ease; }

.days { fill: var(--ink); font-size: 1.8rem; font-weight: 800; }

.unit { fill: var(--ink-faint); font-size: .7rem; font-weight: 700; }

.title { font-weight: 800; }

.text { display: grid; gap: .25rem; font-size: .9rem; }

</style>
