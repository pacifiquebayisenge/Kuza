<template>
  <section class="surface payday">
    <h2>{{ t('Aftellen tot loondag') }}</h2>

    <div v-if="payday" class="body">
      <svg class="payday-ring" viewBox="0 0 120 120" role="img" :aria-label="tn(payday.daysLeft, 'Nog {n} dag tot {naam}', 'Nog {n} dagen tot {naam}', { naam: payday.name })">
        <circle cx="60" cy="60" r="48" class="track" />
        <circle
          cx="60"
          cy="60"
          r="48"
          class="value"
          :stroke-dasharray="circumference"
          :stroke-dashoffset="circumference * (payday.daysLeft / payday.periodDays)"
          transform="rotate(-90 60 60)"
        />
        <text x="60" y="58" text-anchor="middle" class="days">{{ payday.daysLeft }}</text>
        <text x="60" y="78" text-anchor="middle" class="unit">{{ payday.daysLeft === 1 ? t('dag') : t('dagen') }}</text>
      </svg>

      <div class="text">
        <p class="title">{{ t('{naam} op {datum}', { naam: payday.name, datum: formatDay(payday.date) }) }}</p>
        <p v-if="perDay > 0" class="muted">
          <I18nStrong text="Nog {bedrag} per dag tot dan" :values="{ bedrag: formatEuro(perDay) }" />
        </p>
        <p v-else class="muted">{{ t('Er is deze maand niets meer vrij te besteden.') }}</p>
      </div>
    </div>

    <div v-else class="setup">
      <p class="muted">{{ t('Vul bij je loon in op welke dag het binnenkomt, dan telt Kuza af.') }}</p>
      <button v-if="firstMonthly" type="button" class="btn tactile btn-sm lavender" @click="emit('setup', firstMonthly)">
        {{ t('Betaaldag instellen') }}
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useBudgetStore } from '~/stores/budget'
import type { Income } from '~/types/budget'
import { roundCents } from '~/utils/budget'
import { formatEuro } from '~/utils/format'
import { t, tn } from '~/utils/i18n'
import { nextPayday } from '~/utils/incomeInsights'
import { formatDay } from '~/utils/transactions'

const emit = defineEmits<{ setup: [income: Income] }>()

const store = useBudgetStore()
const circumference = 2 * Math.PI * 48

const payday = computed(() => nextPayday(store.incomes))
const firstMonthly = computed(() => store.incomes.find(i => i.frequency === 'maandelijks'))

/** Wat je nog vrij hebt, verdeeld over de dagen tot je loon. */
const perDay = computed(() => (payday.value && store.freeLeft > 0 ? roundCents(store.freeLeft / Math.max(1, payday.value.daysLeft)) : 0))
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

.setup { display: grid; gap: .7rem; justify-items: start; font-size: .88rem; }
</style>
