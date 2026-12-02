<template>
  <div class="flow">
    <p class="muted lead">{{ t('Zo wordt je inkomen deze maand verdeeld, stap voor stap.') }}</p>

    <!-- 1. Inkomen -->
    <section class="step lavender">
      <header class="step-head">
        <span class="sign">+</span>
        <span class="step-title">{{ t('Inkomen') }}</span>
        <strong class="money">{{ formatEuro(summary.income) }}</strong>
      </header>
      <ul class="items">
        <li v-for="income in store.allIncomes" :key="income.id">
          <span>{{ income.name }}</span>
          <span class="money">{{ formatEuro(toMonthly(income.amount, income.frequency, store.selectedMonth, income.dueDay)) }}</span>
        </li>
      </ul>
    </section>

    <!-- 2. Kosten uit je plan -->
    <section class="step peach">
      <header class="step-head">
        <span class="sign">−</span>
        <span class="step-title">{{ t('Je kosten (plan)') }}</span>
        <strong class="money">{{ formatEuro(summary.expenses) }}</strong>
      </header>
      <p class="step-note">{{ t('Wat je bij Kosten invulde. Een budget zoals boodschappen vul je zelf op met je uitgaven.') }}</p>
      <ul class="items">
        <li v-for="item in planned" :key="item.category">
          <span class="with-dot"><span class="dot" :style="{ background: categoryColor(item.category) }" />{{ item.label }}</span>
          <span class="money">{{ formatEuro(item.budget) }}</span>
          <small v-if="item.isBudget" class="sub">
            {{ t('{uitgegeven} van {budget} gebruikt', { uitgegeven: formatEuro(Math.min(item.spent, item.budget)), budget: formatEuro(item.budget) }) }}
          </small>
        </li>
      </ul>
    </section>

    <!-- 3. Sparen -->
    <section v-if="summary.savings > 0" class="step mint">
      <header class="step-head">
        <span class="sign">−</span>
        <span class="step-title">{{ t('Naar spaarpotten') }}</span>
        <strong class="money">{{ formatEuro(summary.savings) }}</strong>
      </header>
      <ul class="items">
        <li v-for="goal in store.goals.filter(g => g.monthly > 0)" :key="goal.id">
          <span>{{ goal.name }}</span>
          <span class="money">{{ formatEuro(goal.monthly) }}</span>
        </li>
      </ul>
    </section>

    <!-- = Vrij te besteden -->
    <div class="total sky">
      <span>= {{ t('Vrij te besteden') }}</span>
      <strong class="money">{{ formatEuro(summary.free) }}</strong>
    </div>

    <!-- 4. Wat je ervan uitgaf -->
    <section class="step rose">
      <header class="step-head">
        <span class="sign">−</span>
        <span class="step-title">{{ t('Daarvan al uitgegeven') }}</span>
        <strong class="money">{{ formatEuro(store.outsidePlan) }}</strong>
      </header>
      <p class="step-note">{{ t('Uitgaven die niet in je plan staan, of wat een budget overschreed. Die betaal je met je vrij te besteden geld.') }}</p>
      <ul v-if="fromFree.length" class="items">
        <li v-for="item in fromFree" :key="item.key">
          <span class="with-dot"><span class="dot" :style="{ background: categoryColor(item.category) }" />{{ item.label }}</span>
          <span class="money">{{ formatEuro(item.amount) }}</span>
          <small v-if="item.sub" class="sub">{{ item.sub }}</small>
        </li>
      </ul>
      <p v-else class="muted empty">{{ t('Nog niets: alles wat je uitgaf, past in je plan.') }}</p>
    </section>

    <!-- = Nog vrij -->
    <div class="total final" :class="store.freeLeft < 0 ? 'rose' : 'mint'">
      <span>= {{ t('Nog vrij te besteden') }}</span>
      <strong class="money">{{ formatEuro(store.freeLeft) }}</strong>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useBudgetStore } from '~/stores/budget'
import { BUDGET_CATEGORIES } from '~/utils/autopay'
import { toMonthly } from '~/utils/budget'
import { categoryColor } from '~/utils/categories'
import { formatEuro } from '~/utils/format'
import { t } from '~/utils/i18n'
import { formatDay } from '~/utils/transactions'

const store = useBudgetStore()
const summary = computed(() => store.summary)

/** Je plan per categorie; budgetten (boodschappen, …) tonen ook hoeveel je al gebruikte. */
const planned = computed(() => store.budgets
  .filter(b => b.budget > 0)
  .map(b => ({ ...b, isBudget: BUDGET_CATEGORIES.includes(b.category) }))
  .sort((a, b) => b.budget - a.budget))

/**
 * Wat van je vrij te besteden geld afging: elke uitgave in een categorie zonder plan,
 * en per budget het stuk boven wat je plande.
 */
const fromFree = computed(() => {
  const out: Array<{ key: string, category: string, label: string, amount: number, sub?: string }> = []
  for (const b of store.budgets) {
    if (b.spent <= b.budget) continue
    if (b.budget <= 0) {
      for (const tx of store.transactions.filter(x => x.category === b.category)) {
        out.push({ key: tx.id, category: tx.category, label: tx.description, amount: tx.amount, sub: `${b.label} · ${formatDay(tx.date)}` })
      }
    }
    else {
      out.push({ key: b.category, category: b.category, label: b.label, amount: b.spent - b.budget, sub: t('meer dan de geplande {bedrag}', { bedrag: formatEuro(b.budget) }) })
    }
  }
  return out.sort((a, b) => b.amount - a.amount)
})
</script>

<style scoped lang="scss">
.flow { display: grid; gap: .7rem; }

.lead { font-size: .88rem; }

.step {
  padding: .8rem .9rem;
  border: 1px solid var(--edge);
  border-left-width: 5px;
  border-radius: 1rem;
  background: color-mix(in srgb, var(--fill) 25%, var(--surface));
}

.step-head {
  display: grid;
  grid-template-columns: 1.4rem minmax(0, 1fr) auto;
  align-items: baseline;
  gap: .4rem;

  strong { font-size: 1.05rem; font-weight: 850; }
}

.sign { color: var(--ink-soft); font-size: 1.15rem; font-weight: 850; }

.step-title { font-weight: 800; }

.step-note { margin: .2rem 0 0 1.8rem; color: var(--ink-faint); font-size: .78rem; line-height: 1.4; }

.items {
  display: grid;
  gap: .3rem;
  margin: .55rem 0 0 1.8rem;

  li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: .1rem .6rem;
    font-size: .86rem;
  }

  .money { color: var(--ink-soft); font-weight: 700; }
}

.sub { grid-column: 1 / -1; color: var(--ink-faint); font-size: .74rem; }

.with-dot { display: flex; align-items: center; gap: .4rem; min-width: 0; }

.dot { flex: none; width: .55rem; height: .55rem; border-radius: 50%; }

.empty { margin: .4rem 0 0 1.8rem; font-size: .82rem; }

.total {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: .75rem .95rem;
  border: 1px solid var(--edge);
  border-radius: 1rem;
  background: var(--fill);
  box-shadow: 0 3px 0 var(--edge);
  color: var(--btn-ink, var(--ink));
  font-weight: 800;

  strong { font-size: 1.15rem; font-weight: 850; }

  &.final strong { font-size: 1.3rem; }
}
</style>
