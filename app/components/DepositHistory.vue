<template>
  <div class="history">
    <p class="summary">
      <span class="muted">{{ t('Staat er nu op') }}</span>
      <strong class="money">{{ formatEuro(goal.saved) }}</strong>
    </p>

    <EmptyState v-if="!groups.length" drawing="sparen" compact :title="t('Nog geen stortingen')" :text="t('Tik op Storten om je eerste muntje erin te doen.')" />

    <section v-for="group in groups" :key="group.month" class="month">
      <header class="month-head">
        <span>{{ formatMonth(group.month) }}</span>
        <span class="money" :class="group.total < 0 ? 'out' : 'in'">{{ signed(group.total) }}</span>
      </header>
      <ul>
        <li v-for="item in group.items" :key="item.id">
          <button type="button" class="row" :aria-label="t('Storting van {datum} bewerken', { datum: formatDay(item.date.slice(0, 10)) })" @click="emit('edit', item)">
            <span class="icon" :class="item.amount < 0 ? 'peach' : 'mint'" aria-hidden="true">
              <ArrowUpRight v-if="item.amount < 0" :size="16" />
              <ArrowDownLeft v-else :size="16" />
            </span>
            <span class="text">
              <span class="what">{{ item.note ? t(item.note) : (item.amount < 0 ? t('Eruit gehaald') : t('Gestort')) }}</span>
              <span class="when">{{ formatDay(item.date.slice(0, 10)) }}</span>
            </span>
            <span class="money amount" :class="item.amount < 0 ? 'out' : 'in'">{{ signed(item.amount) }}</span>
            <Pencil :size="14" class="edit" aria-hidden="true" />
          </button>
        </li>
      </ul>
    </section>

    <p v-if="groups.length" class="muted hint">{{ t('Tik op een storting om ze aan te passen of te verwijderen.') }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ArrowDownLeft, ArrowUpRight, Pencil } from '@lucide/vue'
import type { Deposit, MonthKey, SavingsGoal } from '~/types/budget'
import { roundCents } from '~/utils/budget'
import { formatEuro, formatMonth } from '~/utils/format'
import { t } from '~/utils/i18n'
import { formatDay } from '~/utils/transactions'

const props = defineProps<{
  goal: SavingsGoal
  deposits: Deposit[]
}>()

const emit = defineEmits<{ edit: [deposit: Deposit] }>()

/** Stortingen van deze spaarpot per maand, de recentste bovenaan. */
const groups = computed(() => {
  const map = new Map<MonthKey, Deposit[]>()

  for (const item of props.deposits.filter(d => d.goalId === props.goal.id)) {
    map.set(item.month, [...(map.get(item.month) ?? []), item])
  }

  return [...map.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([month, items]) => ({
      month,
      total: roundCents(items.reduce((sum, d) => sum + d.amount, 0)),
      items: [...items].sort((a, b) => b.date.localeCompare(a.date)),
    }))
})

const signed = (value: number) => `${value < 0 ? '−' : '+'} ${formatEuro(Math.abs(value))}`
</script>

<style scoped lang="scss">
.history { display: grid; gap: 1rem; }

.summary {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  padding: .75rem .9rem;
  border-radius: 1rem;
  background: var(--surface-soft);

  strong { font-size: 1.25rem; font-weight: 800; }
}

.month { display: grid; gap: .35rem; }

.month-head {
  display: flex;
  justify-content: space-between;
  padding-bottom: .35rem;
  border-bottom: 1px solid var(--line);
  color: var(--ink-soft);
  font-size: .82rem;
  font-weight: 800;
}

ul { display: grid; gap: .15rem; }

.row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  align-items: center;
  gap: .7rem;
  width: 100%;
  padding: .5rem .45rem;
  border-radius: .8rem;
  color: var(--ink);
  text-align: left;
  cursor: pointer;
  transition: background .15s ease;

  &:hover, &:focus-visible { background: var(--surface-soft); outline: none; }
  &:focus-visible { box-shadow: 0 0 0 3px #8e6cc0; }
}

.icon { @include icon-tile(2rem); }

.text { display: grid; min-width: 0; }

.what { overflow: hidden; font-weight: 700; text-overflow: ellipsis; white-space: nowrap; }

.when { color: var(--ink-faint); font-size: .78rem; font-weight: 600; }

.amount { font-weight: 800; }

.in { color: var(--success-ink, var(--ink)); }
.out { color: var(--ink-soft); }

.edit { color: var(--ink-faint); }

.hint { font-size: .8rem; }

.empty { padding: .5rem 0; }
</style>
