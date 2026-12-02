<template>
  <section v-if="items.length > 0" class="credits surface">
    <header class="credits-head">
      <h2><span class="icon peach"><Landmark :size="18" aria-hidden="true" /></span> {{ t('Lopende kredieten') }}</h2>
      <span class="muted money">{{ t('Nog open: {bedrag}', { bedrag: formatEuro(totalOpen) }) }}</span>
    </header>

    <ul class="credit-list">
      <li v-for="item in items" :key="item.expense.id">
        <button type="button" class="credit-row" :aria-label="t('Details van {a} bekijken', { a: item.expense.name })" @click="selected = item.expense">
          <div class="credit-main">
            <strong>{{ item.expense.name }}</strong>
            <span class="muted">{{ formatNumber(item.expense.credit.annualRate, 2) }} % · {{ t('tot {maand}', { maand: formatMonth(item.status.endMonth) }) }}</span>
          </div>
          <div class="credit-progress">
            <div class="track" aria-hidden="true"><div :style="{ width: `${item.status.capitalPercent}%` }" /></div>
            <span class="muted">{{ t('{pct} % afgelost', { pct: item.status.capitalPercent }) }}</span>
          </div>
          <div class="credit-amount">
            <strong class="money">{{ formatEuro(item.status.remainingCapital) }}</strong>
            <span class="muted">{{ t('van {bedrag}', { bedrag: formatEuro(item.expense.credit.principal) }) }}</span>
          </div>
          <ChevronRight :size="18" aria-hidden="true" class="chevron" />
        </button>
      </li>
    </ul>

    <AppModal :open="selected !== null" :title="selected?.name ?? ''" wide @update:open="selected = null">
      <CreditsCreditDetail v-if="selected?.credit" :expense="selected as Expense & { credit: CreditInfo }" :month="month" />
    </AppModal>
  </section>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed, ref } from 'vue'
import { ChevronRight, Landmark } from '@lucide/vue'
import type { CreditInfo, Expense, MonthKey } from '~/types/budget'
import { roundCents } from '~/utils/budget'
import { creditStatus } from '~/utils/credit'
import { formatEuro, formatMonth, formatNumber } from '~/utils/format'

const props = defineProps<{
  expenses: Expense[]
  month: MonthKey
}>()

const selected = ref<Expense | null>(null)

const items = computed(() => props.expenses
  .filter((e): e is Expense & { credit: CreditInfo } => Boolean(e.credit))
  .map(expense => ({ expense, status: creditStatus(expense.credit, props.month) })))

const totalOpen = computed(() => roundCents(items.value.reduce((sum, i) => sum + i.status.remainingCapital, 0)))
</script>

<style scoped lang="scss">
.credits { display: grid; gap: .9rem; }

.credits-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: .5rem;

  h2 { display: flex; align-items: center; gap: .6rem; font-size: 1.1rem; }
  span { font-size: .86rem; font-weight: 700; }
}

.icon { @include icon-tile(2rem); }

.credit-list { display: grid; gap: .5rem; }

.credit-row {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 1rem;
  width: 100%;
  padding: .8rem .9rem;
  border: 1px solid var(--line);
  border-radius: .9rem;
  background: var(--surface-soft);
  color: var(--ink);
  text-align: left;
  cursor: pointer;
  transition: transform .15s ease, box-shadow .15s ease, border-color .15s ease;

  &:hover { border-color: var(--peach-edge); box-shadow: 0 3px 0 var(--peach-edge); transform: translateY(-1px); }

  @include mobile {
    grid-template-columns: minmax(0, 1fr) auto;

    .credit-progress { grid-column: 1 / -1; grid-row: 2; }
    .chevron { display: none; }
  }
}

.credit-main, .credit-amount {
  display: grid;
  gap: .1rem;

  span { font-size: .78rem; font-weight: 600; }
}

.credit-amount { text-align: right; }

.credit-progress {
  display: grid;
  gap: .25rem;

  span { font-size: .76rem; font-weight: 650; }
}

.track {
  height: .55rem;
  border-radius: 999px;
  background: var(--track);

  div { height: 100%; min-width: .3rem; border-radius: inherit; background: #9fdcbf; }
}

.chevron { color: var(--ink-faint); }
</style>
