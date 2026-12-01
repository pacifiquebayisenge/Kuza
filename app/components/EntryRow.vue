<template>
  <li class="entry">
    <span class="dot" :style="{ background: color }" aria-hidden="true" />
    <div class="info">
      <p class="name">{{ name }}</p>
      <p class="meta">
        <span v-for="item in meta" :key="item">{{ item }}</span>
      </p>
    </div>
    <div class="amount">
      <p class="money main">{{ formatEuro(amount) }}</p>
      <p v-if="monthly !== amount" class="money sub">{{ formatEuro(monthly) }} / maand</p>
    </div>
    <div class="actions">
      <button type="button" class="btn tactile btn-sm subtle btn-square" :aria-label="`${name} bewerken`" @click="emit('edit')">
        <Pencil :size="15" aria-hidden="true" />
      </button>
      <button type="button" class="btn tactile btn-sm rose btn-square" :aria-label="`${name} verwijderen`" @click="emit('remove')">
        <Trash2 :size="15" aria-hidden="true" />
      </button>
    </div>
  </li>
</template>

<script setup lang="ts">
import { Pencil, Trash2 } from '@lucide/vue'
import { formatEuro } from '~/utils/format'

defineProps<{
  name: string
  amount: number
  monthly: number
  meta: string[]
  color: string
}>()

const emit = defineEmits<{
  edit: []
  remove: []
}>()
</script>

<style scoped lang="scss">
.entry {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  align-items: center;
  gap: .85rem;
  padding: .8rem 0;
  border-bottom: 1px solid #f1ecf6;

  &:last-child { border-bottom: 0; }

  @include mobile {
    grid-template-columns: auto minmax(0, 1fr) auto;

    .actions { grid-column: 2 / -1; justify-content: flex-end; }
  }
}

.dot { width: .85rem; height: .85rem; border-radius: .3rem; }

.name { font-weight: 750; overflow-wrap: anywhere; }

.meta {
  display: flex;
  flex-wrap: wrap;
  gap: .3rem .7rem;
  color: var(--ink-faint);
  font-size: .8rem;
  font-weight: 600;
}

.amount { text-align: right; }

.main { font-weight: 800; }

.sub { color: var(--ink-faint); font-size: .76rem; }

.actions { display: flex; gap: .4rem; }
</style>
