<template>
  <div class="flow">
    <p class="muted lead">{{ t('Zo rekent Kuza uit hoeveel je deze week nog kunt uitgeven.') }}</p>

    <!-- Vrij te besteden volgens je plan -->
    <div class="total sky">
      <span>{{ t('Vrij te besteden deze maand') }}</span>
      <strong class="money">{{ formatEuro(store.summary.free) }}</strong>
    </div>

    <!-- Wat er vóór deze week al vanaf ging -->
    <section class="step rose">
      <header class="step-head">
        <span class="sign">−</span>
        <span class="step-title">{{ t('Uitgegeven vóór deze week') }}</span>
        <strong class="money">{{ formatEuro(store.summary.free - pace.leftAtWeekStart) }}</strong>
      </header>
    </section>

    <div class="total" :class="pace.leftAtWeekStart < 0 ? 'rose' : 'mint'">
      <span>= {{ t('Nog vrij bij het begin van de week') }}</span>
      <strong class="money">{{ formatEuro(pace.leftAtWeekStart) }}</strong>
    </div>

    <!-- Verdeeld over de dagen tot het einde van de maand: zo krijg je je weekbudget -->
    <section class="step lavender">
      <header class="step-head">
        <span class="sign">÷</span>
        <span class="step-title">{{ tn(pace.daysFromWeekStart, '{n} dag tot het einde van de maand', '{n} dagen tot het einde van de maand') }}</span>
        <strong class="money">{{ formatEuro(perDayAtStart) }}</strong>
      </header>
      <p class="step-note">{{ t('Per dag, vanaf het begin van deze week.') }}</p>
    </section>

    <section class="step butter">
      <header class="step-head">
        <span class="sign">×</span>
        <span class="step-title">{{ tn(pace.daysInWeek, '{n} dag deze week', '{n} dagen deze week') }}</span>
        <strong class="money">{{ formatEuro(pace.weekBudget) }}</strong>
      </header>
      <p class="step-note">{{ weekNote }}</p>
    </section>

    <div class="total sky">
      <span>= {{ t('Je weekbudget') }}</span>
      <strong class="money">{{ formatEuro(pace.weekBudget) }}</strong>
    </div>

    <!-- Deze week uitgegeven: gaat volledig van je weekbudget af -->
    <section class="step rose">
      <header class="step-head">
        <span class="sign">−</span>
        <span class="step-title">{{ t('Deze week al uitgegeven') }}</span>
        <strong class="money">{{ formatEuro(pace.spentThisWeek) }}</strong>
      </header>
      <ul v-if="thisWeekItems.length" class="items">
        <li v-for="item in thisWeekItems" :key="item.key">
          <span class="with-dot"><span class="dot" :style="{ background: categoryColor(item.category) }" />{{ item.label }}</span>
          <span class="money">{{ formatEuro(item.amount) }}</span>
          <small v-if="item.sub" class="sub">{{ item.sub }}</small>
        </li>
      </ul>
      <p v-else class="muted empty">{{ t('Deze week nog niets uitgegeven.') }}</p>
    </section>

    <div class="total final sky">
      <span>= {{ t('Deze week nog vrij') }}</span>
      <strong class="money">{{ formatEuro(pace.thisWeek) }}</strong>
    </div>

    <p class="muted tip">{{ t('Geef je deze week minder uit, dan schuift de rest door naar de volgende weken. Geef je meer uit, dan wordt dat volgende week over de resterende dagen verdeeld.') }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useFreeSpending } from '~/composables/useFreeSpending'
import { useBudgetStore } from '~/stores/budget'
import { categoryColor } from '~/utils/categories'
import { formatEuro, weekdayName } from '~/utils/format'
import { t, tn } from '~/utils/i18n'
import { usePace } from '~/composables/usePace'
import { weekStartDate } from '~/utils/pace'
import { isoDay } from '~/utils/transactions'

const store = useBudgetStore()
const fromFree = useFreeSpending()
const pace = usePace()
const perDayAtStart = computed(() => (pace.value.daysFromWeekStart > 0 ? Math.max(0, pace.value.leftAtWeekStart) / pace.value.daysFromWeekStart : 0))

/** Uitgaves van deze week (vanaf het begin van je week). Overschreden budgetten hebben geen datum en staan bij "vóór deze week". */
const thisWeekItems = computed(() => {
  const start = isoDay(weekStartDate(new Date(), store.settings.weekStart))

  return fromFree.value.filter(item => item.date && item.date >= start)
})

/** Tot wanneer "deze week" loopt: het einde van je week, of het einde van de maand. */
const weekNote = computed(() => {
  const end = new Date()

  end.setDate(end.getDate() + pace.value.daysLeftInWeek - 1)

  return pace.value.daysLeft === pace.value.daysLeftInWeek
    ? t('Tot het einde van de maand.')
    : t('Tot en met {dag}.', { dag: weekdayName(end.getDay()) })
})
</script>

<style scoped lang="scss">
@use "~/assets/scss/flow";

.tip { font-size: .8rem; line-height: 1.4; }
</style>
