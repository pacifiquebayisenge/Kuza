<template>
  <section v-if="store.recurring.length" class="surface recurring" aria-live="polite">
    <header>
      <span class="icon butter"><Repeat :size="18" aria-hidden="true" /></span>
      <div>
        <h2>{{ t('Komt elke maand terug') }}</h2>
        <p class="muted small">{{ t('Deze uitgaven noteer je elke maand opnieuw. Als vaste kost staan ze in je plan en zie je ze bij komende betalingen.') }}</p>
      </div>
    </header>

    <ul class="items">
      <li v-for="item in store.recurring" :key="item.key" class="item">
        <span class="dot" :style="{ background: categoryColor(item.category) }" />
        <div class="item-text">
          <strong>{{ item.description }}</strong>
          <span class="muted">{{ t('{n} maanden na elkaar · ± {bedrag}', { n: item.months.length, bedrag: formatEuro(item.amount) }) }}</span>
        </div>
        <div class="item-actions">
          <button type="button" class="btn tactile btn-sm subtle" @click="store.dismissRecurring(item.key)">
            {{ t('Nee, bedankt') }}
          </button>
          <button type="button" class="btn tactile btn-sm butter" @click="accept(item)">
            <Plus :size="15" aria-hidden="true" /> {{ t('Vaste kost maken') }}
          </button>
        </div>
      </li>
    </ul>
    <p v-if="added" class="added" role="status">{{ t('{naam} staat nu bij je vaste kosten.', { naam: added }) }}</p>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { Plus, Repeat } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { categoryColor } from '~/utils/categories'
import { formatEuro } from '~/utils/format'
import { t } from '~/utils/i18n'
import type { RecurringSuggestion } from '~/utils/recurring'

const store = useBudgetStore()
const added = ref('')

function accept(item: RecurringSuggestion) {
  store.acceptRecurring(item)
  added.value = item.description
  setTimeout(() => (added.value = ''), 2500)
}
</script>

<style scoped lang="scss">
.recurring {
  display: grid;
  gap: .9rem;
  border-color: var(--butter-edge);
  background: radial-gradient(ellipse at 100% 0%, var(--glow-butter, transparent), transparent 60%), var(--surface);
}

header { display: flex; align-items: flex-start; gap: .75rem; }

h2 { font-size: 1.05rem; }

.icon { @include icon-tile(2.2rem); flex: none; }

.small { margin-top: .15rem; font-size: .84rem; line-height: 1.4; }

.items { display: grid; gap: .5rem; }

.item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .6rem;
  padding: .65rem .75rem;
  border: 1px solid var(--line);
  border-radius: .9rem;
  background: var(--surface-soft);
}

.dot { flex: none; width: .65rem; height: .65rem; border-radius: 50%; }

.item-text {
  display: grid;
  flex: 1;
  min-width: 9rem;
  font-size: .92rem;

  .muted { font-size: .8rem; }
}

.item-actions { display: flex; gap: .4rem; margin-left: auto; }

.added { color: var(--success-ink); font-size: .84rem; font-weight: 700; }
</style>
