<template>
  <div class="flow">
    <p class="muted lead">{{ lead }}</p>

    <!-- Inkomen: elke bron -->
    <section v-if="kind === 'inkomen' || kind === 'over'" class="step lavender">
      <header class="step-head">
        <span class="sign">+</span>
        <span class="step-title">{{ t('Inkomen') }}</span>
        <strong class="money">{{ formatEuro(report.income) }}</strong>
      </header>
      <ul v-if="kind === 'inkomen'" class="items">
        <li v-for="income in incomes" :key="income.id">
          <span>{{ income.name }}</span>
          <span class="money">{{ formatEuro(toMonthly(income.amount, income.frequency)) }}</span>
        </li>
      </ul>
    </section>

    <!-- Uitgegeven: vaste kosten + losse uitgaves -->
    <template v-if="kind === 'uitgegeven' || kind === 'over'">
      <template v-if="report.logged">
        <section class="step peach">
          <header class="step-head">
            <span class="sign">{{ kind === 'over' ? '−' : '+' }}</span>
            <span class="step-title">{{ t('Vaste kosten die afgingen') }}</span>
            <strong class="money">{{ formatEuro(fixedTotal) }}</strong>
          </header>
          <ul v-if="kind === 'uitgegeven' && fixed.length" class="items">
            <li v-for="tx in fixed" :key="tx.id">
              <span class="with-dot"><span class="dot" :style="{ background: categoryColor(tx.category) }" />{{ tx.description }}</span>
              <span class="money">{{ formatEuro(tx.amount) }}</span>
            </li>
          </ul>
        </section>
        <section class="step rose">
          <header class="step-head">
            <span class="sign">{{ kind === 'over' ? '−' : '+' }}</span>
            <span class="step-title">{{ t('Uitgaves uit vrij te besteden') }}</span>
            <strong class="money">{{ formatEuro(ownTotal) }}</strong>
          </header>
          <ul v-if="kind === 'uitgegeven' && own.length" class="items">
            <li v-for="tx in own" :key="tx.id">
              <span class="with-dot"><span class="dot" :style="{ background: categoryColor(tx.category) }" />{{ tx.description }}</span>
              <span class="money">{{ formatEuro(tx.amount) }}</span>
              <small class="sub">{{ categoryLabel(tx.category) }} · {{ formatDay(tx.date) }}</small>
            </li>
          </ul>
        </section>
      </template>
      <section v-else class="step peach">
        <header class="step-head">
          <span class="sign">{{ kind === 'over' ? '−' : '+' }}</span>
          <span class="step-title">{{ t('Je kosten (plan)') }}</span>
          <strong class="money">{{ formatEuro(report.spent) }}</strong>
        </header>
        <ul v-if="kind === 'uitgegeven'" class="items">
          <li v-for="expense in expenses" :key="expense.id">
            <span class="with-dot"><span class="dot" :style="{ background: categoryColor(expense.category) }" />{{ expense.name }}</span>
            <span class="money">{{ formatEuro(toMonthly(expense.amount, expense.frequency)) }}</span>
          </li>
        </ul>
      </section>
    </template>

    <!-- Gespaard: stortingen per spaarpot -->
    <section v-if="kind === 'gespaard' || kind === 'over'" class="step mint">
      <header class="step-head">
        <span class="sign">{{ kind === 'over' ? '−' : '+' }}</span>
        <span class="step-title">{{ t('Gestort in je spaarpotten') }}</span>
        <strong class="money">{{ formatEuro(report.saved) }}</strong>
      </header>
      <template v-if="kind === 'gespaard'">
        <ul v-if="deposits.length" class="items">
          <li v-for="deposit in deposits" :key="deposit.id">
            <span>{{ goalName(deposit.goalId) }}</span>
            <span class="money">{{ formatEuro(deposit.amount) }}</span>
            <small class="sub">{{ formatDay(deposit.date) }}</small>
          </li>
        </ul>
        <p v-else class="muted empty">{{ t('Nog niets gestort deze maand.') }}</p>
        <p v-if="report.plannedSavings > 0" class="step-note">{{ t('Gepland per maand: {bedrag}.', { bedrag: formatEuro(report.plannedSavings) }) }}</p>
      </template>
    </section>

    <div class="total final" :class="tone">
      <span>= {{ totalLabel }}</span>
      <strong class="money">{{ formatEuro(total) }}</strong>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useBudgetStore } from '~/stores/budget'
import { roundCents, toMonthly } from '~/utils/budget'
import { categoryColor, categoryLabel } from '~/utils/categories'
import { effectiveMonth } from '~/utils/extras'
import { formatEuro } from '~/utils/format'
import { t } from '~/utils/i18n'
import type { MonthReport } from '~/utils/report'
import { formatDay } from '~/utils/transactions'

export type ReportTileKind = 'inkomen' | 'uitgegeven' | 'gespaard' | 'over'

const props = defineProps<{ kind: ReportTileKind, report: MonthReport }>()

const store = useBudgetStore()
const month = computed(() => effectiveMonth(store.state, props.report.month))

const incomes = computed(() => month.value?.incomes ?? [])
const expenses = computed(() => month.value?.expenses ?? [])

const byDate = <T extends { date: string, amount: number }>(list: T[]) => [...list].sort((a, b) => b.date.localeCompare(a.date) || b.amount - a.amount)
const fixed = computed(() => byDate((month.value?.transactions ?? []).filter(tx => tx.expenseId)))
const own = computed(() => byDate((month.value?.transactions ?? []).filter(tx => !tx.expenseId)))
const fixedTotal = computed(() => roundCents(fixed.value.reduce((sum, tx) => sum + tx.amount, 0)))
const ownTotal = computed(() => roundCents(own.value.reduce((sum, tx) => sum + tx.amount, 0)))

const deposits = computed(() => byDate(store.state.deposits.filter(d => d.month === props.report.month)))

function goalName(id: string): string {
  return store.state.goals.find(g => g.id === id)?.name ?? t('Spaarpot')
}

const lead = computed(() => ({
  inkomen: t('Alles wat deze maand binnenkwam.'),
  uitgegeven: props.report.logged ? t('Alles wat deze maand echt van je rekening ging.') : t('Je hebt nog niets genoteerd, dus dit zijn je geplande kosten.'),
  gespaard: t('Wat je deze maand in je spaarpotten stortte.'),
  over: t('Wat overblijft van je inkomen na wat je uitgaf en spaarde.'),
})[props.kind])

const total = computed(() => ({
  inkomen: props.report.income,
  uitgegeven: props.report.spent,
  gespaard: props.report.saved,
  over: props.report.rest,
})[props.kind])

const totalLabel = computed(() => ({
  inkomen: t('Inkomen'),
  uitgegeven: props.report.logged ? t('Uitgegeven') : t('Kosten (gepland)'),
  gespaard: t('Gespaard'),
  over: t('Over'),
})[props.kind])

const tone = computed(() => ({
  inkomen: 'lavender',
  uitgegeven: 'peach',
  gespaard: 'mint',
  over: props.report.rest < 0 ? 'rose' : 'sky',
})[props.kind])
</script>

<style scoped lang="scss">
@use "~/assets/scss/flow";
</style>
