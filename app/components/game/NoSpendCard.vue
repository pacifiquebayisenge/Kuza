<template>
  <article class="surface no-spend">
    <header class="head">
      <h2><Moon :size="19" aria-hidden="true" /> {{ t('Dagen zonder uitgaves') }}</h2>
      <span class="muted count">{{ tn(freeCount, '{n} dag deze maand', '{n} dagen deze maand') }}</span>
    </header>

    <p class="streak-number">
      <strong>{{ streak.current }}</strong>
      <span>{{ tn(streak.current, 'dag op rij', 'dagen op rij') }}</span>
    </p>
    <p class="muted small">
      {{ t('Beste reeks: {n} · Vaste kosten tellen niet mee, alleen wat je zelf uitgeeft.', { n: streak.best }) }}
    </p>

    <ol class="days" :aria-label="t('Dagen van {maand}', { maand: formatMonth(month) })">
      <li v-for="weekday in weekdays" :key="weekday" class="weekday" aria-hidden="true">{{ weekday }}</li>
      <li v-for="n in offset" :key="`leeg-${n}`" class="blank" aria-hidden="true" />
      <li
        v-for="(day, index) in days"
        :key="day.date"
        class="day"
        :class="[day.state, { today: day.date === todayIso }]"
        :style="{ '--i': index }"
        :title="dayLabel(day)"
      >
        <span aria-hidden="true">{{ index + 1 }}</span>
        <span class="sr-only">{{ dayLabel(day) }}</span>
      </li>
    </ol>

    <p class="legend muted">
      <span><i class="dot vrij" /> {{ t('niets uitgegeven') }}</span>
      <span><i class="dot uitgave" /> {{ t('iets uitgegeven') }}</span>
    </p>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Moon } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { formatEuro, formatMonth } from '~/utils/format'
import { noSpendStreak, spendCalendar, type SpendDay } from '~/utils/game'
import { t, tn } from '~/utils/i18n'
import { formatDay, isoDay } from '~/utils/transactions'

const store = useBudgetStore()
const todayIso = isoDay()
const month = computed(() => store.today)

const days = computed(() => spendCalendar(store.state, month.value, todayIso))
const streak = computed(() => noSpendStreak(store.state, todayIso))
const freeCount = computed(() => days.value.filter(d => d.state === 'vrij').length)

/** Maandag eerst, zoals in België. */
const weekdays = computed(() => [t('ma'), t('di'), t('wo'), t('do'), t('vr'), t('za'), t('zo')])

const offset = computed(() => {
  const [y, m] = month.value.split('-').map(Number) as [number, number]

  return (new Date(y, m - 1, 1).getDay() + 6) % 7
})

function dayLabel(day: SpendDay): string {
  const date = formatDay(day.date)

  if (day.state === 'vrij') return t('{dag}: niets uitgegeven', { dag: date })
  if (day.state === 'uitgave') return t('{dag}: {bedrag} uitgegeven', { dag: date, bedrag: formatEuro(day.spent) })
  if (day.state === 'later') return t('{dag}: nog niet voorbij', { dag: date })

  return t('{dag}: voor je begon te noteren', { dag: date })
}
</script>

<style scoped lang="scss">
.no-spend { display: grid; gap: .6rem; align-content: start; }

.head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: .4rem;

  h2 { display: flex; align-items: center; gap: .4rem; font-size: 1.1rem; }
}

.count { font-size: .85rem; font-weight: 650; }

.streak-number {
  display: flex;
  align-items: baseline;
  gap: .5rem;

  strong { font-size: 3rem; font-weight: 850; letter-spacing: -.05em; line-height: 1; }
  span { font-weight: 700; }
}

.small { font-size: .82rem; }

.days {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: .3rem;
  margin-top: .3rem;
}

.weekday { color: var(--ink-faint); font-size: .68rem; font-weight: 750; text-align: center; }

.day {
  display: grid;
  place-items: center;
  aspect-ratio: 1;
  max-height: 2.6rem;
  border-radius: .6rem;
  background: var(--track);
  color: var(--ink-faint);
  font-size: .74rem;
  font-weight: 750;
  animation: pop-in .35s cubic-bezier(.3, 1.5, .6, 1) both;
  animation-delay: calc(var(--i) * 18ms);

  &.vrij { background: var(--mint); box-shadow: 0 2px 0 var(--mint-edge); color: var(--ink); }
  &.uitgave { background: color-mix(in srgb, var(--peach) 55%, var(--surface)); color: var(--ink-soft); }
  &.later { background: transparent; border: 1px dashed var(--line-strong); }
  &.today { outline: 2px solid var(--lavender-edge); outline-offset: 1px; }
}

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: .9rem;
  font-size: .76rem;

  span { display: inline-flex; align-items: center; gap: .35rem; }
}

.dot {
  width: .7rem;
  height: .7rem;
  border-radius: .25rem;

  &.vrij { background: var(--mint); }
  &.uitgave { background: var(--peach); }
}

@keyframes pop-in {
  from { opacity: 0; transform: scale(.6); }
  to { opacity: 1; transform: scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .day { animation: none; }
}
</style>
