<template>
  <section v-if="items.length" class="surface planned">
    <header>
      <h2>{{ t('Later ingepland') }}</h2>
      <p class="muted small">{{ t('Wat je al voor een volgende maand klaarzette. Het telt mee vanaf die maand.') }}</p>
    </header>
    <ul class="list">
      <li v-for="item in items" :key="item.id" class="row">
        <span class="when">{{ formatMonth(item.date.slice(0, 7)) }}</span>
        <div class="info">
          <p class="name">{{ item.name }}</p>
          <p class="muted meta">
            {{ t(repeatLabels[item.repeat]) }}<template v-if="item.until"> · {{ t('tot {maand}', { maand: formatMonth(item.until) }) }}</template><template v-if="item.note"> · {{ item.note }}</template>
          </p>
        </div>
        <span class="money amount">{{ kind === 'inkomen' ? '+' : '−' }} {{ formatEuro(item.amount) }}</span>
        <div class="actions">
          <button type="button" class="btn tactile btn-sm subtle btn-square" :aria-label="t('{naam} bewerken', { naam: item.name })" @click="emit('edit', item)">
            <Pencil :size="14" aria-hidden="true" />
          </button>
          <button type="button" class="btn tactile btn-sm rose btn-square" :aria-label="t('{naam} verwijderen', { naam: item.name })" @click="emit('remove', item)">
            <Trash2 :size="14" aria-hidden="true" />
          </button>
        </div>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Pencil, Trash2 } from '@lucide/vue'
import type { ExtraItem } from '~/types/budget'
import { useBudgetStore } from '~/stores/budget'
import { repeatLabels } from '~/utils/extras'
import { formatEuro, formatMonth } from '~/utils/format'
import { t } from '~/utils/i18n'

const props = defineProps<{ kind: ExtraItem['kind'] }>()
const emit = defineEmits<{ edit: [item: ExtraItem], remove: [item: ExtraItem] }>()
const store = useBudgetStore()

/** Ingepland voor na de maand die je bekijkt, vroegste eerst. */
const items = computed(() => store.extras
  .filter(e => e.kind === props.kind && e.date.slice(0, 7) > store.selectedMonth)
  .sort((a, b) => a.date.localeCompare(b.date)))
</script>

<style scoped lang="scss">
.planned { display: grid; gap: .8rem; }

h2 { font-size: 1.1rem; }

.small { margin-top: .15rem; font-size: .84rem; }

.list { display: grid; gap: .4rem; }

.row {
  display: grid;
  grid-template-columns: 6.5rem minmax(0, 1fr) auto auto;
  align-items: center;
  gap: .7rem;
  padding: .6rem .7rem;
  border-radius: .85rem;
  background: var(--surface-soft);

  @include mobile {
    grid-template-columns: minmax(0, 1fr) auto auto;
    gap: .5rem;

    .when { grid-column: 1 / -1; }
  }
}

.when { color: var(--ink-soft); font-size: .8rem; font-weight: 800; }

.name { font-weight: 700; }

.meta { font-size: .8rem; }

.amount { font-weight: 750; }

.actions { display: flex; gap: .35rem; }
</style>
