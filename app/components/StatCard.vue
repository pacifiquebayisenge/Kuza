<template>
  <article class="stat-card surface" :class="tone">
    <span class="icon"><slot name="icon" /></span>
    <div class="body">
      <p class="stat-label">{{ label }}</p>
      <p class="money value">{{ formatEuro(value) }}</p>
      <p v-if="hint" class="hint">{{ hint }}</p>
    </div>
  </article>
</template>

<script setup lang="ts">
import type { Pastel } from '~/types/budget'
import { formatEuro } from '~/utils/format'

withDefaults(defineProps<{
  label: string
  value: number
  hint?: string
  tone?: Pastel
}>(), {
  hint: '',
  tone: 'lavender',
})
</script>

<style scoped lang="scss">
.stat-card {
  display: flex;
  align-items: flex-start;
  gap: .9rem;
  min-width: 0;
}

.icon { @include icon-tile(2.6rem); }

.body { min-width: 0; }

.stat-label { color: var(--ink-soft); font-size: .85rem; font-weight: 700; }

.value {
  margin-top: .1rem;
  font-size: clamp(1.25rem, 2.2vw, 1.6rem);
  font-weight: 800;
  letter-spacing: -.035em;
}

.hint { margin-top: .15rem; color: var(--ink-faint); font-size: .8rem; font-weight: 600; }

@include mobile {
  .stat-card { flex-direction: column; gap: .6rem; padding: .9rem; }
  .icon { width: 2.1rem; height: 2.1rem; }
  .value { font-size: 1.15rem; }
  .hint { font-size: .74rem; }
}
</style>
