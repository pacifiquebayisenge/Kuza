<template>
  <ul class="bars">
    <li v-for="item in items" :key="item.category">
      <span class="cat-label">{{ item.label }}</span>
      <div class="track">
        <div
          class="fill"
          :style="{ width: `${(item.amount / max) * 100}%`, background: categoryColor(item.category) }"
        />
      </div>
      <span class="money amount">{{ formatEuro(item.amount) }}</span>
    </li>
    <li v-if="items.length === 0" class="empty muted">{{ t('Nog geen kosten ingevoerd.') }}</li>
  </ul>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed } from 'vue'
import { categoryColor } from '~/utils/categories'
import type { CategoryTotal } from '~/utils/budget'
import { formatEuro } from '~/utils/format'

const props = defineProps<{ items: CategoryTotal[] }>()

const max = computed(() => Math.max(...props.items.map(i => i.amount), 1))
</script>

<style scoped lang="scss">
.bars { display: grid; gap: .7rem; }

li {
  display: grid;
  grid-template-columns: minmax(7rem, 11rem) 1fr auto;
  align-items: center;
  gap: .8rem;
  font-size: .9rem;

  @include mobile { grid-template-columns: 1fr auto; }
}

.cat-label { color: var(--ink-soft); font-weight: 650; }

.track {
  height: 1.1rem;
  border-radius: .5rem;
  background: var(--track);

  @include mobile { grid-column: 1 / -1; grid-row: 2; }
}

.fill {
  height: 100%;
  min-width: .5rem;
  border-radius: inherit;
  transition: width .5s ease;
}

.amount { font-weight: 750; }

.empty { display: block; }
</style>
