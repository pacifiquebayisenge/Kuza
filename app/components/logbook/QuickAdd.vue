<template>
  <button
    v-if="visible"
    type="button"
    class="quick-add btn tactile mint btn-square"
    :class="{ tucked }"
    :aria-label="t('Uitgave noteren')"
    :title="t('Uitgave noteren')"
    @click="open = true"
  >
    <Plus :size="26" aria-hidden="true" />
  </button>

  <AppModal v-model:open="open" :title="t('Uitgave noteren')">
    <div class="explain">
      <p class="lead">{{ t('Iets betaald? Noteer het hier, dan weet je altijd hoeveel je nog kunt uitgeven.') }}</p>
      <ul class="cases">
        <li>
          <span class="case-icon peach"><ShoppingBag :size="16" aria-hidden="true" /></span>
          <span><strong>{{ t('Boodschappen of iets extra\'s?') }}</strong> {{ t('Bv. de Colruyt, een etentje of kleren. Dat gaat van je vrij te besteden geld af.') }}</span>
        </li>
        <li>
          <span class="case-icon lavender"><ClipboardCheck :size="16" aria-hidden="true" /></span>
          <span><strong>{{ t('Hoort het bij een budget?') }}</strong> {{ t('Heb je bij Kosten een budget, bv. voor tanken? Dan zie je wat daar nog over is.') }}</span>
        </li>
      </ul>
      <p class="free money">{{ t('Nu nog vrij te besteden:') }} <strong>{{ formatEuro(freeLeft) }}</strong></p>
    </div>
    <FormsTransactionForm
      v-if="open"
      :month="store.today"
      :budgets="budgets"
      :picks="store.picks"
      @save="save"
      @cancel="open = false"
    />
  </AppModal>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ClipboardCheck, Plus, ShoppingBag } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import type { Transaction } from '~/types/budget'
import { roundCents, savingsInMonth, summarize } from '~/utils/budget'
import { effectiveMonth } from '~/utils/extras'
import { formatEuro } from '~/utils/format'
import { categoryBudgets } from '~/utils/transactions'
import { showSpendNote, spendNote } from '~/utils/spendNote'

const store = useBudgetStore()
const route = useRoute()
const open = ref(false)

// Snel noteren gaat altijd naar de lopende maand.
const currentMonth = computed(() => effectiveMonth(store.state, store.today))
const budgets = computed(() => categoryBudgets(currentMonth.value))

const freeLeft = computed(() => {
  const month = currentMonth.value

  if (!month) return 0
  const free = summarize(month.incomes, month.expenses, store.goals, savingsInMonth(store.goals, store.deposits, store.today)).free
  const outside = budgets.value.reduce((sum, b) => sum + Math.max(0, b.spent - b.budget), 0)

  return roundCents(free - outside)
})

// Niet op de pagina's waar je je budget plant: daar zou de knop verwarren met "toevoegen".
const hiddenOn = ['/logboek', '/inkomsten', '/uitgaven', '/instellingen', '/login', '/wachtwoord']
const visible = computed(() => !store.settings.simple && !store.months[store.today]?.closedAt && !hiddenOn.includes(route.path))

/**
 * Naar beneden scrollen schuift de knop weg, zodat hij geen knoppen of bedragen bedekt;
 * een beetje terug naar boven en hij is er weer.
 */
const tucked = ref(false)
let lastY = 0

// De inhoud scrollt in een vak in de layout (niet het venster); daarom luisteren we op het hele document.
function onScroll(event: Event) {
  const box = event.target instanceof HTMLElement ? event.target : document.scrollingElement

  if (!box) return
  const y = box.scrollTop
  const bottom = y > 80 && box.clientHeight + y >= box.scrollHeight - 8

  if (Math.abs(y - lastY) < 6 && !bottom) return
  tucked.value = bottom || (y > lastY && y > 80)
  lastY = y
}

onMounted(() => document.addEventListener('scroll', onScroll, { passive: true, capture: true }))
onBeforeUnmount(() => document.removeEventListener('scroll', onScroll, { capture: true }))

// Op een andere pagina staat het vak weer bovenaan: knop terug.
watch(() => route.path, () => {
  tucked.value = false
  lastY = 0
})

function save(draft: Omit<Transaction, 'id'>) {
  store.selectMonth(store.today)
  store.addTransaction(draft)
  open.value = false
  showSpendNote(spendNote(store.budgets, store.freeLeft, draft.category, draft.amount))
}
</script>

<style scoped lang="scss">
.quick-add.btn {
  position: fixed;
  right: 1.25rem;
  bottom: calc(1rem + env(safe-area-inset-bottom));
  z-index: 25;
  width: 3.6rem;
  height: 3.6rem;
  border-radius: 1.2rem;

  transition: transform .25s ease, opacity .25s ease;

  @include narrow { right: 1rem; bottom: calc(5.6rem + env(safe-area-inset-bottom)); }

  &.tucked {
    opacity: 0;
    pointer-events: none;
    transform: translateY(1.5rem) scale(.8);
  }

  @media (prefers-reduced-motion: reduce) { transition: none; }
}

.explain {
  display: grid;
  gap: .6rem;
  margin: -.3rem 0 1rem;
  padding: .8rem .9rem;
  border-radius: .9rem;
  background: var(--surface-soft);
}

.lead { font-weight: 700; }

.cases {
  display: grid;
  gap: .45rem;

  li { display: flex; align-items: flex-start; gap: .55rem; color: var(--ink-soft); font-size: .85rem; }
  strong { color: var(--ink); }
}

.case-icon { @include icon-tile(1.7rem); border-radius: .5rem; }

.free {
  padding-top: .5rem;
  border-top: 1px solid var(--line);
  font-size: .86rem;

  strong { font-size: 1rem; }
}
</style>
