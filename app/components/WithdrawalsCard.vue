<template>
  <section v-if="summary.items.length" class="surface withdrawals">
    <header class="head">
      <h2>{{ title ?? t('Waar ging je spaargeld naartoe?') }}</h2>
      <span class="money total">{{ formatEuro(summary.total) }}</span>
    </header>
    <p class="muted small">{{ t('Wat je dit jaar uit je spaarpotten haalde, per reden.') }}</p>

    <ul class="reasons">
      <li v-for="reason in summary.byReason" :key="reason.reason">
        <div class="reason-line">
          <span>{{ reason.reason ? t(reason.reason) : t('Zonder reden') }}<span class="muted"> · {{ tn(reason.count, '1 keer', '{n} keer') }}</span></span>
          <strong class="money">{{ formatEuro(reason.amount) }}</strong>
        </div>
        <div class="bar" aria-hidden="true"><span :style="{ width: `${(reason.amount / summary.total) * 100}%` }" /></div>
      </li>
    </ul>

    <details class="history">
      <summary>{{ t('Alle opnames') }}</summary>
      <ul>
        <li v-for="item in summary.items" :key="item.id">
          <span class="muted">{{ formatDay(item.date.slice(0, 10)) }}</span>
          <span>{{ item.goalName }}<template v-if="item.note"> · {{ t(item.note) }}</template></span>
          <span class="money">−{{ formatEuro(item.amount) }}</span>
        </li>
      </ul>
    </details>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useBudgetStore } from '~/stores/budget'
import { formatEuro } from '~/utils/format'
import { t, tn } from '~/utils/i18n'
import { formatDay } from '~/utils/transactions'
import { withdrawalsIn } from '~/utils/withdrawals'

const props = defineProps<{ year: number, title?: string }>()
const store = useBudgetStore()

const summary = computed(() => withdrawalsIn(store.deposits, store.goals, props.year))
</script>

<style scoped lang="scss">
.withdrawals { display: grid; gap: .7rem; align-content: start; }

.head { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; }

h2 { font-size: 1.1rem; }

.total { color: var(--danger-ink); font-weight: 800; }

.small { font-size: .84rem; }

.reasons { display: grid; gap: .6rem; }

.reason-line { display: flex; justify-content: space-between; gap: 1rem; font-size: .92rem; }

.bar {
  height: .45rem;
  margin-top: .3rem;
  border-radius: 999px;
  background: var(--track);

  span { display: block; height: 100%; border-radius: inherit; background: var(--peach-edge); }
}

.history {
  summary { color: var(--ink-soft); font-size: .86rem; font-weight: 700; cursor: pointer; }

  ul { display: grid; gap: .4rem; margin-top: .6rem; }

  li {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: .6rem;
    font-size: .84rem;
  }
}
</style>
