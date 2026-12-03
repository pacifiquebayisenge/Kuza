<template>
  <div class="flow">
    <p class="muted lead">{{ t('Dit zijn de kosten uit je plan voor deze maand: wat je bij Kosten invulde.') }}</p>

    <section v-for="group in groups" :key="group.category" class="step peach">
      <header class="step-head">
        <span class="sign"><span class="dot" :style="{ background: categoryColor(group.category) }" /></span>
        <span class="step-title">{{ group.label }}</span>
        <strong class="money">{{ formatEuro(group.total) }}</strong>
      </header>
      <ul class="items">
        <li v-for="item in group.items" :key="item.id">
          <span>{{ item.name }}</span>
          <span class="money">{{ formatEuro(item.monthly) }}</span>
          <small class="sub">{{ item.sub }}</small>
        </li>
      </ul>
    </section>

    <p v-if="!groups.length" class="muted empty">{{ t('Nog geen kosten ingevuld voor deze maand.') }}</p>

    <div class="total final lavender">
      <span>= {{ t('Gepland') }}</span>
      <strong class="money">{{ formatEuro(store.summary.expenses) }}</strong>
    </div>

    <p class="muted tip">{{ t('Vaste kosten die al van je rekening gingen, zie je ook bij "Echt uitgegeven".') }}</p>

    <NuxtLink to="/uitgaven" class="btn tactile subtle go">{{ t('Naar Kosten →') }}</NuxtLink>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useBudgetStore } from '~/stores/budget'
import { toMonthly } from '~/utils/budget'
import { categoryColor, categoryLabel } from '~/utils/categories'
import { formatEuro } from '~/utils/format'
import { t } from '~/utils/i18n'
import { frequencyLabel } from '~/utils/options'

const store = useBudgetStore()

/** Je geplande kosten per categorie, de grootste eerst. */
const groups = computed(() => {
  const paid = new Set(store.payments.filter(p => p.paid).map(p => p.expense.id))
  const map = new Map<string, { category: string, label: string, total: number, items: Array<{ id: string, name: string, monthly: number, sub: string }> }>()

  for (const expense of store.allExpenses) {
    const monthly = toMonthly(expense.amount, expense.frequency, store.selectedMonth, expense.dueDay)

    if (monthly <= 0) continue

    const group = map.get(expense.category) ?? { category: expense.category, label: categoryLabel(expense.category), total: 0, items: [] }
    const parts = [frequencyLabel(expense.frequency)]

    if (paid.has(expense.id)) parts.push(t('al afgeschreven'))

    group.items.push({ id: expense.id, name: expense.name, monthly, sub: parts.join(' · ') })
    group.total += monthly
    map.set(expense.category, group)
  }

  return [...map.values()]
    .map(g => ({ ...g, items: g.items.sort((a, b) => b.monthly - a.monthly) }))
    .sort((a, b) => b.total - a.total)
})
</script>

<style scoped lang="scss">
@use "~/assets/scss/flow";

.dot { display: inline-block; width: .7rem; height: .7rem; border-radius: .25rem; }

.tip { font-size: .8rem; line-height: 1.4; }

.go { justify-self: start; }
</style>
