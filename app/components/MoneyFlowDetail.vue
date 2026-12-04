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
      <p class="step-note">{{ t('Wat je bij Kosten invulde: je vaste lasten en abonnementen.') }}</p>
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
        <span class="step-title">{{ t('Sparen') }}</span>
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
    <section v-if="!store.settings.simple" class="step rose">
      <header class="step-head">
        <span class="sign">−</span>
        <span class="step-title">{{ t('Daarvan al uitgegeven') }}</span>
        <strong class="money">{{ formatEuro(store.outsidePlan) }}</strong>
      </header>
      <p class="step-note">{{ t('Wat je bij Uitgaves noteerde, zoals boodschappen of een etentje. Dat betaal je met je vrij te besteden geld.') }}</p>
      <ul v-if="fromFree.length" class="items">
        <li v-for="item in fromFree" :key="item.key">
          <span class="with-dot"><span class="dot" :style="{ background: categoryColor(item.category) }" />{{ item.label }}</span>
          <span class="money">{{ formatEuro(item.amount) }}</span>
          <small v-if="item.sub" class="sub">{{ item.sub }}</small>
        </li>
      </ul>
      <p v-else class="muted empty">{{ t('Er ging nog niets van af.') }}</p>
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
import { useFreeSpending } from '~/composables/useFreeSpending'

const store = useBudgetStore()
const summary = computed(() => store.summary)

/** Je plan per categorie; budgetten (bv. tanken) tonen ook hoeveel je al gebruikte. */
const planned = computed(() => store.budgets
  .filter(b => b.budget > 0)
  .map(b => ({ ...b, isBudget: BUDGET_CATEGORIES.includes(b.category) }))
  .sort((a, b) => b.budget - a.budget))

const fromFree = useFreeSpending()
</script>

<style scoped lang="scss">
@use "~/assets/scss/flow";
</style>
