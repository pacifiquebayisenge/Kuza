<template>
  <div class="days" :class="{ long: isLong }" :tabindex="isLong ? 0 : undefined" :aria-label="isLong ? t('Lijst met uitgaves, scrol voor meer') : undefined">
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
            <p v-if="item.note" class="tx-note">
              <StickyNote :size="12" aria-hidden="true" /> {{ item.note }}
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
    <EmptyState v-if="groups.length === 0" drawing="uitgaves" :title="t('Nog niets genoteerd deze maand')" :text="t('Kocht je iets? Noteer het met “Uitgave noteren”. Je portemonnee zal je dankbaar zijn.')" />
  </div>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed } from 'vue'
import { categoryColor, categoryLabel } from '~/utils/categories'
import { Pencil, StickyNote, Trash2 } from '@lucide/vue'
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

/** Vanaf zoveel uitgaves wordt de lijst een eigen scrollvak, zodat de pagina niet eindeloos lang wordt. */
const SCROLL_FROM = 8
const isLong = computed(() => props.transactions.length > SCROLL_FROM)
</script>

<style scoped lang="scss">
.tx-note {
  display: flex;
  align-items: flex-start;
  gap: .3rem;
  margin-top: .15rem;
  color: var(--ink-soft);
  font-size: .78rem;
  font-style: italic;
  line-height: 1.35;
  overflow-wrap: anywhere;

  svg { flex: none; margin-top: .15rem; }
}

.days { display: grid; gap: 1.1rem; }

.days.long {
  max-height: min(34rem, 62vh);
  margin-right: -.5rem;
  padding-right: .5rem;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  // Zacht vervagen onderaan: er zit nog meer in de lijst.
  mask-image: linear-gradient(to bottom, #000 calc(100% - 2.5rem), transparent);
  padding-bottom: 2rem;

  &:focus-visible { outline: 3px solid #8e6cc0; outline-offset: 4px; border-radius: .5rem; }

  .day-head {
    position: sticky;
    top: 0;
    z-index: 1;
    padding-top: .2rem;
    background: var(--surface);
  }
}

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
