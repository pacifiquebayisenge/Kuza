<template>
  <section class="extras surface">
    <header class="extras-head">
      <div>
        <h2>{{ kind === 'inkomen' ? t('Extra inkomsten') : t('Extra uitgaven') }}</h2>
        <p class="muted">
          {{ kind === 'inkomen'
            ? t('Een premie, bijverdienste of terugbetaling op een datum naar keuze, eenmalig of herhalend. Het volledige bedrag telt telkens mee.')
            : t('Een herstelling, cadeau of tandarts op een datum naar keuze, eenmalig of herhalend. Het volledige bedrag telt telkens mee.') }}
        </p>
      </div>
      <button type="button" class="btn tactile btn-sm" :class="kind === 'inkomen' ? 'lavender' : 'peach'" @click="openNew">
        <Plus :size="15" aria-hidden="true" /> {{ kind === 'inkomen' ? t('Extra inkomen') : t('Extra uitgave') }}
      </button>
    </header>

    <ul v-if="entries.length > 0" class="extra-list">
      <li v-for="{ item, dates, total } in entries" :key="item.id" class="extra-row">
        <span class="badge-repeat" :class="item.repeat === 'eenmalig' ? 'butter' : 'sky'">
          <Repeat2 v-if="item.repeat !== 'eenmalig'" :size="13" aria-hidden="true" />
          {{ t(repeatLabels[item.repeat]) }}
        </span>
        <div class="info">
          <p class="name">{{ item.name }}</p>
          <p class="meta">
            {{ datesText(dates) }}<span v-if="item.until"> · {{ t('tot {maand}', { maand: formatMonth(item.until) }) }}</span>
          </p>
        </div>
        <div class="amount">
          <p class="money total" :class="kind">{{ kind === 'inkomen' ? '+' : '−' }} {{ formatEuro(total) }}</p>
          <p v-if="dates.length > 1" class="money per">{{ dates.length }} × {{ formatEuro(item.amount) }}</p>
        </div>
        <div class="actions">
          <button type="button" class="btn tactile btn-sm subtle btn-square" :aria-label="t('{naam} bewerken', { naam: item.name })" @click="openEdit(item)">
            <Pencil :size="14" aria-hidden="true" />
          </button>
          <button type="button" class="btn tactile btn-sm rose btn-square" :aria-label="t('{naam} verwijderen', { naam: item.name })" @click="remove(item)">
            <Trash2 :size="14" aria-hidden="true" />
          </button>
        </div>
      </li>
    </ul>
    <p v-else class="muted empty">{{ t('Geen extra\'s in {maand}.', { maand: formatMonth(store.selectedMonth) }) }}</p>

    <p v-if="entries.length > 0" class="sum">
      {{ t('Samen deze maand') }} <strong class="money">{{ kind === 'inkomen' ? '+' : '−' }} {{ formatEuro(sum) }}</strong>
    </p>

    <AppModal v-model:open="modalOpen" :title="title">
      <FormsExtraForm v-if="modalOpen" :kind="kind" :month="store.selectedMonth" :initial="editing" @save="save" @cancel="modalOpen = false" />
    </AppModal>
  </section>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed, ref } from 'vue'
import { Pencil, Plus, Repeat2, Trash2 } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import type { ExtraItem } from '~/types/budget'
import { roundCents } from '~/utils/budget'
import { repeatLabels } from '~/utils/extras'
import { formatDayMonth, formatEuro, formatMonth } from '~/utils/format'

const props = defineProps<{ kind: ExtraItem['kind'] }>()

const store = useBudgetStore()
const modalOpen = ref(false)
const editing = ref<ExtraItem | null>(null)

const entries = computed(() => store.monthExtras.filter(e => e.item.kind === props.kind))
const sum = computed(() => roundCents(entries.value.reduce((total, e) => total + e.total, 0)))
const title = computed(() => {
  if (props.kind === 'inkomen') return editing.value ? t('Extra inkomen bewerken') : t('Extra inkomen')
  return editing.value ? t('Extra uitgave bewerken') : t('Extra uitgave')
})

function datesText(dates: string[]): string {
  const days = dates.map(d => Number(d.slice(8)))
  const month = Number(store.selectedMonth.slice(5)) - 1
  return dates.length === 1 ? t('op {datum}', { datum: formatDayMonth(days[0]!, month) }) : t('op {dagen}', { dagen: days.join(', ') })
}

function openNew() {
  editing.value = null
  modalOpen.value = true
}

function openEdit(item: ExtraItem) {
  editing.value = item
  modalOpen.value = true
}

function save(draft: Omit<ExtraItem, 'id'>) {
  if (editing.value) store.updateExtra(editing.value.id, draft)
  else store.addExtra(draft)
  modalOpen.value = false
}

function remove(item: ExtraItem) {
  const repeating = item.repeat !== 'eenmalig' && item.date.slice(0, 7) < store.selectedMonth
  if (repeating) {
    // Vroegere maanden blijven kloppen: we stoppen de herhaling vanaf deze maand.
    if (window.confirm(t('"{naam}" stoppen vanaf {maand}? Vroegere maanden blijven ongewijzigd.', { naam: item.name, maand: formatMonth(store.selectedMonth) }))) store.stopExtra(item.id)
  }
  else if (window.confirm(t('"{naam}" verwijderen?', { naam: item.name }))) {
    store.removeExtra(item.id)
  }
}
</script>

<style scoped lang="scss">
.extras { display: grid; gap: .9rem; }

.extras-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;

  h2 { font-size: 1.1rem; }
  p { max-width: 46ch; margin-top: .15rem; font-size: .84rem; }

  @include mobile { flex-direction: column; .btn { width: 100%; } }
}

.extra-list { display: grid; gap: .4rem; }

.extra-row {
  display: grid;
  grid-template-columns: 6.2rem minmax(0, 1fr) auto auto;
  align-items: center;
  gap: .75rem;
  padding: .6rem .7rem;
  border-radius: .85rem;
  background: var(--surface-soft);

  @include mobile {
    grid-template-columns: minmax(0, 1fr) auto;

    .badge-repeat { grid-column: 1 / -1; justify-self: start; }
    .actions { grid-column: 1 / -1; justify-content: flex-end; }
  }
}

.badge-repeat {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: .25rem;
  padding: .2rem .5rem;
  border: 1px solid var(--edge);
  border-radius: 999px;
  background: var(--fill);
  font-size: .72rem;
  font-weight: 800;
  white-space: nowrap;
}

.name { font-weight: 750; overflow-wrap: anywhere; }

.meta { color: var(--ink-faint); font-size: .78rem; font-weight: 600; }

.amount { text-align: right; }

.total { font-weight: 800; }
.total.inkomen { color: var(--success-ink); }

.per { color: var(--ink-faint); font-size: .75rem; }

.actions { display: flex; gap: .35rem; }

.empty { font-size: .88rem; }

.sum {
  display: flex;
  justify-content: space-between;
  padding-top: .7rem;
  border-top: 1px solid var(--line);
  color: var(--ink-soft);
  font-weight: 650;

  strong { color: var(--ink); }
}
</style>
