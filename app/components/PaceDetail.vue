<template>
  <div class="flow">
    <p class="muted lead">{{ t('Zo rekent Kuza uit hoeveel je deze week nog kunt uitgeven.') }}</p>

    <!-- Vrij te besteden volgens je plan -->
    <div class="total sky">
      <span>{{ t('Vrij te besteden deze maand') }}</span>
      <strong class="money">{{ formatEuro(store.summary.free) }}</strong>
    </div>

    <!-- Wat er al vanaf ging -->
    <section class="step rose">
      <header class="step-head">
        <span class="sign">−</span>
        <span class="step-title">{{ t('Al uitgegeven') }}</span>
        <strong class="money">{{ formatEuro(store.outsidePlan) }}</strong>
      </header>
      <ul v-if="fromFree.length" class="items">
        <li v-for="item in fromFree" :key="item.key">
          <span class="with-dot"><span class="dot" :style="{ background: categoryColor(item.category) }" />{{ item.label }}</span>
          <span class="money">{{ formatEuro(item.amount) }}</span>
          <small v-if="item.sub" class="sub">{{ item.sub }}</small>
        </li>
      </ul>
      <p v-else class="muted empty">{{ t('Er ging nog niets van af.') }}</p>
    </section>

    <div class="total" :class="store.freeLeft < 0 ? 'rose' : 'mint'">
      <span>= {{ t('Nog vrij deze maand') }}</span>
      <strong class="money">{{ formatEuro(store.freeLeft) }}</strong>
    </div>

    <!-- Verdeeld over de dagen -->
    <section class="step lavender">
      <header class="step-head">
        <span class="sign">÷</span>
        <span class="step-title">{{ tn(pace.daysLeft, 'nog {n} dag deze maand', 'nog {n} dagen deze maand') }}</span>
        <strong class="money">{{ formatEuro(pace.perDay) }}</strong>
      </header>
      <p class="step-note">{{ t('Per dag, vandaag inbegrepen.') }}</p>
    </section>

    <section class="step butter">
      <header class="step-head">
        <span class="sign">×</span>
        <span class="step-title">{{ tn(pace.daysLeftInWeek, 'nog {n} dag deze week', 'nog {n} dagen deze week') }}</span>
        <strong class="money">{{ formatEuro(pace.thisWeek) }}</strong>
      </header>
      <p class="step-note">{{ weekNote }}</p>
    </section>

    <div class="total final sky">
      <span>= {{ t('Deze week nog vrij') }}</span>
      <strong class="money">{{ formatEuro(pace.thisWeek) }}</strong>
    </div>

    <p class="muted tip">{{ t('Geef je deze week minder uit, dan schuift de rest door naar de volgende dagen.') }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useFreeSpending } from '~/composables/useFreeSpending'
import { useBudgetStore } from '~/stores/budget'
import { categoryColor } from '~/utils/categories'
import { formatEuro, weekdayName } from '~/utils/format'
import { t, tn } from '~/utils/i18n'
import { monthPace } from '~/utils/pace'

const store = useBudgetStore()
const fromFree = useFreeSpending()
const pace = computed(() => monthPace(store.summary.free, store.outsidePlan, new Date(), store.settings.weekStart))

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
