<template>
  <ul class="budgets">
    <li v-for="item in visible" :key="item.category" :class="[item.status, { 'from-free': fromFree(item), 'vaste-kost': isFixed(item) }]">
      <!-- Tik op een categorie: een popup met enkel de uitgaves van die categorie deze maand. -->
      <button type="button" class="row-btn" :aria-label="t('Uitgaves in {a} bekijken', { a: item.label })" @click="openCategory(item)">
      <div class="row-head">
        <span class="name">
          <span class="dot" :style="{ background: categoryColor(item.category) }" />
          {{ item.label }}
          <span
            v-if="changeFor(item.category)"
            class="change"
            :class="changeFor(item.category)!.direction"
            :title="changeFor(item.category)!.text"
          >
            {{ changeFor(item.category)!.direction === 'meer' ? '▲' : '▼' }} {{ formatPercent(Math.abs(changeFor(item.category)!.pct)) }}
            <span class="sr-only">{{ changeFor(item.category)!.text }}</span>
          </span>
        </span>
        <span class="money left">{{ leftText(item) }}</span>
      </div>
      <div class="track" role="progressbar" :aria-valuenow="item.percent" aria-valuemin="0" :aria-valuemax="100" :aria-label="t('{a}: {b} % van het budget gebruikt', { a: item.label, b: item.percent })">
        <div class="fill" :style="{ width: `${Math.min(item.percent, 100)}%`, background: barColor(item) }" />
      </div>
      <p class="sub money">{{ subText(item) }}</p>
      </button>
    </li>
    <li v-if="visible.length === 0" class="empty muted">{{ t('Nog geen kosten gepland deze maand.') }}</li>
  </ul>

  <AppModal v-model:open="detailOpen" :title="detail?.label ?? ''">
    <template v-if="detail">
      <p class="muted detail-intro">
        {{ tn(detailRows.length, '{n} betaling deze maand', '{n} betalingen deze maand') }} ·
        <strong class="money">{{ formatEuro(detail.spent) }}</strong>
      </p>
      <ul v-if="detailRows.length" class="detail-list">
        <li v-for="tx in detailRows" :key="tx.id">
          <span class="dot" :style="{ background: categoryColor(tx.category) }" />
          <span class="detail-text">
            <span class="detail-name">{{ tx.description }}</span>
            <small>{{ formatDay(tx.date) }}{{ tx.expenseId ? ` · ${t('vaste kost')}` : '' }}</small>
          </span>
          <span class="money detail-amount">{{ formatEuro(tx.amount) }}</span>
        </li>
      </ul>
      <p v-else class="muted">{{ t('Nog niets betaald in deze categorie.') }}</p>
    </template>
  </AppModal>
</template>

<script setup lang="ts">
import { t, tn } from '~/utils/i18n'
import { useBudgetStore } from '~/stores/budget'
import { computed, ref } from 'vue'
import { BUDGET_CATEGORIES } from '~/utils/autopay'
import { categoryColor } from '~/utils/categories'
import type { CategoryChange } from '~/utils/changes'
import { formatEuro, formatPercent } from '~/utils/format'
import { formatDay, type CategoryBudget } from '~/utils/transactions'

const store = useBudgetStore()

const props = withDefaults(defineProps<{
  items: CategoryBudget[]
  limit?: number

  /** Opvallende verschillen met vorige maanden, voor een pijltje ▲▼ bij de categorie. */
  changes?: CategoryChange[]
}>(), {
  limit: 0,
  changes: () => [],
})

function changeFor(category: string): CategoryChange | undefined {
  return props.changes.find(c => c.category === category && c.kind === 'verschil')
}

/** De categorie waarvan de popup open staat. */
const detail = ref<CategoryBudget | null>(null)
const detailOpen = ref(false)

function openCategory(item: CategoryBudget) {
  detail.value = item
  detailOpen.value = true
}

/** Betalingen van die categorie in de gekozen maand, nieuwste eerst. */
const detailRows = computed(() => (detail.value
  ? store.transactions.filter(tx => tx.category === detail.value!.category).sort((a, b) => b.date.localeCompare(a.date))
  : []))

const visible = computed(() => (props.limit > 0 ? props.items.slice(0, props.limit) : props.items))

/** Een categorie met vaste kosten (huur, abonnementen…): geen budget om op te maken. */
function isFixed(item: CategoryBudget): boolean {
  return item.budget > 0 && !BUDGET_CATEGORIES.includes(item.category)
}

/**
 * Iets zonder budget betaal je met je vrij te besteden geld. Zolang dat volstaat is dat gewoon
 * zo bedoeld, geen fout: dan tonen we het rustig in plaats van in het rood.
 */
function fromFree(item: CategoryBudget): boolean {
  return (item.status === 'geen-budget' || (isFixed(item) && item.remaining < 0)) && store.freeLeft >= 0
}

function leftText(item: CategoryBudget): string {
  if (isFixed(item) && item.remaining < 0 && store.freeLeft >= 0) return t('vaste kosten + vrij te besteden')
  if (fromFree(item)) return t('uit vrij te besteden')
  if (isFixed(item) && item.remaining === 0) return t('uit vaste kosten')
  if (isFixed(item)) return t('nog {bedrag} af te schrijven', { bedrag: formatEuro(item.remaining) })
  if (item.status === 'geen-budget') return t('niet gepland')
  if (item.remaining < 0) return t('{bedrag} te veel', { bedrag: formatEuro(-item.remaining) })
  if (item.remaining === 0 && item.spent > 0) return t('volledig besteed')

  return t('nog {bedrag}', { bedrag: formatEuro(item.remaining) })
}

function subText(item: CategoryBudget): string {
  if (item.budget <= 0) return fromFree(item)
    ? t('{bedrag} uitgegeven', { bedrag: formatEuro(item.spent) })
    : t('{bedrag} uitgegeven, zonder budget', { bedrag: formatEuro(item.spent) })
  if (isFixed(item) && item.remaining < 0) return t('{vast} vaste kosten + {extra} uit vrij te besteden', { vast: formatEuro(item.budget), extra: formatEuro(-item.remaining) })

  return t('{uitgegeven} van {budget}', { uitgegeven: formatEuro(item.spent), budget: formatEuro(item.budget) })
}

function barColor(item: CategoryBudget): string {
  if (fromFree(item) || (isFixed(item) && item.remaining >= 0)) return categoryColor(item.category)
  if (item.status === 'over' || item.status === 'geen-budget') return '#f3b0b8'
  if (item.status === 'bijna') return '#f2d88a'

  return categoryColor(item.category)
}
</script>

<style scoped lang="scss">
.budgets {
  display: grid;
  gap: .9rem;

  // Lange labels (bv. "nog € 165,00 af te schrijven") mogen de kaart niet breder maken.
  > li { min-width: 0; }
}

.row-btn {
  display: block;
  box-sizing: border-box;
  width: calc(100% + 1rem);
  margin: -.35rem -.5rem;
  padding: .35rem .5rem;
  border-radius: .8rem;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background .15s ease;

  &:hover { background: var(--surface-soft); }
  &:focus-visible { outline: 3px solid #8e6cc0; outline-offset: 2px; }
}

.detail-intro { margin: 0 0 .8rem; }

.detail-list {
  display: grid;
  gap: .15rem;

  li {
    display: flex;
    align-items: center;
    gap: .6rem;
    padding: .55rem .2rem;
    border-bottom: 1px solid var(--line);

    &:last-child { border-bottom: 0; }
  }
}

.detail-text {
  display: grid;
  flex: 1;
  min-width: 0;

  small { color: var(--ink-faint); font-size: .78rem; }
}

.detail-name { overflow: hidden; font-weight: 700; text-overflow: ellipsis; white-space: nowrap; }

.detail-amount { font-weight: 800; white-space: nowrap; }

.row-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: .6rem;
  margin-bottom: .3rem;
}

.name {
  display: flex;
  flex: 1 1 0;
  align-items: center;
  gap: .45rem;
  min-width: 0;
  font-weight: 700;
}

.dot { width: .7rem; height: .7rem; flex: none; border-radius: .25rem; }

.left { flex: 0 1 auto; max-width: 55%; font-size: .86rem; font-weight: 750; text-align: right; white-space: normal; }

.over .left, .geen-budget .left { color: var(--danger-ink); }

.bijna .left { color: var(--warning-ink); }

// Niet "fixed" noemen: dat is ook een Tailwind-klasse (position: fixed) en dan schuiven alle rijen op elkaar.
li.from-free .left, li.vaste-kost:not(.over) .left { color: var(--ink-soft); font-weight: 700; }

.track {
  height: .75rem;
  border-radius: 999px;
  background: var(--track);
  overflow: hidden;
}

.fill {
  height: 100%;
  min-width: .4rem;
  border-radius: inherit;
  transition: width .5s ease;
}

.sub { margin-top: .2rem; color: var(--ink-faint); font-size: .76rem; font-weight: 600; }
.change {
  padding: .05rem .4rem;
  border-radius: 999px;
  font-size: .7rem;
  font-weight: 800;
  white-space: nowrap;

  &.meer { background: var(--rose); color: var(--danger-ink); }
  &.minder { background: var(--mint); color: var(--success-ink); }
}
</style>
