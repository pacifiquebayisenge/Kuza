<template>
  <div class="days">
    <section v-for="group in groups" :key="group.date" class="day">
      <header class="day-head">
        <span>{{ formatDay(group.date) }}</span>
        <span class="money">{{ formatEuro(group.total) }}</span>
      </header>
      <ul>
        <li v-for="item in group.items" :key="item.id" class="tx">
          <span class="dot" :style="{ background: categoryColor(item.category) }" aria-hidden="true" />
          <div class="info">
            <p class="desc">{{ item.description }}</p>
            <p class="cat">
              {{ categoryLabel(item.category) }}<span v-if="item.expenseId"> · {{ item.auto ? t('vaste kost, automatisch') : t('vaste kost') }}</span>
            </p>
          </div>
          <span class="money amount">{{ formatEuro(item.amount) }}</span>
          <div v-if="!locked" class="actions">
            <button type="button" class="btn tactile btn-sm subtle btn-square" :aria-label="t('{a} bewerken', { a: item.description })" @click="emit('edit', item)">
              <Pencil :size="14" aria-hidden="true" />
            </button>
            <button type="button" class="btn tactile btn-sm rose btn-square" :aria-label="t('{a} verwijderen', { a: item.description })" @click="emit('remove', item)">
              <Trash2 :size="14" aria-hidden="true" />
            </button>
          </div>
        </li>
      </ul>
    </section>
    <p v-if="groups.length === 0" class="muted empty">{{ t('Nog niets genoteerd deze maand. Kocht je iets? Noteer het met "Uitgave noteren".') }}</p>
  </div>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed } from 'vue'
import { categoryColor, categoryLabel } from '~/utils/categories'
import { Pencil, Trash2 } from '@lucide/vue'
import type { Transaction } from '~/types/budget'
import { formatEuro } from '~/utils/format'
import { formatDay, groupByDay } from '~/utils/transactions'

const props = defineProps<{
  transactions: Transaction[]
  locked?: boolean
}>()

const emit = defineEmits<{
  edit: [item: Transaction]
  remove: [item: Transaction]
}>()

const groups = computed(() => groupByDay(props.transactions))
</script>

<style scoped lang="scss">
.days { display: grid; gap: 1.1rem; }

.day-head {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding-bottom: .35rem;
  border-bottom: 1px solid var(--line);
  color: var(--ink-soft);
  font-size: .8rem;
  font-weight: 750;

  span:first-child::first-letter { text-transform: uppercase; }
}

.tx {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  align-items: center;
  gap: .7rem;
  padding: .55rem 0;
  border-bottom: 1px solid var(--track);

  &:last-child { border-bottom: 0; }

  @include mobile {
    grid-template-columns: auto minmax(0, 1fr) auto;

    .actions { grid-column: 2 / -1; justify-content: flex-end; }
  }
}

.dot { width: .75rem; height: .75rem; border-radius: .25rem; }

.desc { font-weight: 700; overflow-wrap: anywhere; }

.cat { color: var(--ink-faint); font-size: .78rem; font-weight: 600; }

.amount { font-weight: 800; }

.actions { display: flex; gap: .35rem; }

.empty { padding: 1rem 0; text-align: center; }
</style>
