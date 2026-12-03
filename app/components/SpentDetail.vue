<template>
  <div class="flow">
    <p class="muted lead">{{ t('Alles wat deze maand echt van je rekening ging.') }}</p>

    <!-- Vaste kosten die al afgingen -->
    <section class="step peach">
      <header class="step-head">
        <span class="sign">+</span>
        <span class="step-title">{{ t('Vaste kosten die al afgingen') }}</span>
        <strong class="money">{{ formatEuro(fixedTotal) }}</strong>
      </header>
      <p class="step-note">{{ t('Uit je plan: {betaald} van {gepland} is al afgeschreven.', { betaald: formatEuro(fixedTotal), gepland: formatEuro(store.summary.expenses) }) }}</p>
      <ul v-if="fixed.length" class="items">
        <li v-for="tx in fixed" :key="tx.id">
          <span class="with-dot"><span class="dot" :style="{ background: categoryColor(tx.category) }" />{{ tx.description }}</span>
          <span class="money">{{ formatEuro(tx.amount) }}</span>
          <small class="sub">{{ formatDay(tx.date) }}</small>
        </li>
      </ul>
      <p v-else class="muted empty">{{ t('Nog niets afgeschreven.') }}</p>
    </section>

    <!-- Wat je zelf noteerde -->
    <section class="step rose">
      <header class="step-head">
        <span class="sign">+</span>
        <span class="step-title">{{ t('Wat je zelf noteerde') }}</span>
        <strong class="money">{{ formatEuro(ownTotal) }}</strong>
      </header>
      <p class="step-note">{{ t('Boodschappen, een etentje… Dit gaat van je vrij te besteden geld af.') }}</p>
      <ul v-if="own.length" class="items">
        <li v-for="tx in own" :key="tx.id">
          <span class="with-dot"><span class="dot" :style="{ background: categoryColor(tx.category) }" />{{ tx.description }}</span>
          <span class="money">{{ formatEuro(tx.amount) }}</span>
          <small class="sub">{{ categoryLabel(tx.category) }} · {{ formatDay(tx.date) }}</small>
        </li>
      </ul>
      <p v-else class="muted empty">{{ t('Nog niets genoteerd deze maand.') }}</p>
    </section>

    <div class="total final peach">
      <span>= {{ t('Echt uitgegeven') }}</span>
      <strong class="money">{{ formatEuro(store.spent) }}</strong>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useBudgetStore } from '~/stores/budget'
import { roundCents } from '~/utils/budget'
import { categoryColor, categoryLabel } from '~/utils/categories'
import { formatEuro } from '~/utils/format'
import { t } from '~/utils/i18n'
import { formatDay } from '~/utils/transactions'

const store = useBudgetStore()

const byDate = <T extends { date: string, amount: number }>(list: T[]) => [...list].sort((a, b) => b.date.localeCompare(a.date) || b.amount - a.amount)

/** Afschrijvingen van vaste kosten (automatisch of bevestigd). */
const fixed = computed(() => byDate(store.transactions.filter(tx => tx.expenseId)))

/** Uitgaven die je zelf noteerde. */
const own = computed(() => byDate(store.transactions.filter(tx => !tx.expenseId)))

const fixedTotal = computed(() => roundCents(fixed.value.reduce((sum, tx) => sum + tx.amount, 0)))
const ownTotal = computed(() => roundCents(own.value.reduce((sum, tx) => sum + tx.amount, 0)))
</script>

<style scoped lang="scss">
@use "~/assets/scss/flow";
</style>
