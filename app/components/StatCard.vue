<template>
  <component :is="to ? NuxtLink : 'article'" :to="to" class="stat-card surface" :class="[tone, { linked: to }]">
    <span class="icon"><slot name="icon" /></span>
    <div class="body">
      <p class="stat-label">{{ label }}</p>
      <p class="money value">{{ formatEuro(value) }}</p>
      <p v-if="hint" class="hint">{{ hint }}</p>
    </div>
    <ChevronRight v-if="to" class="go" :size="16" aria-hidden="true" />
  </component>
</template>

<script setup lang="ts">
import { ChevronRight } from '@lucide/vue'
import { resolveComponent } from 'vue'
import type { Pastel } from '~/types/budget'
import { formatEuro } from '~/utils/format'

withDefaults(defineProps<{
  label: string
  value: number
  hint?: string
  tone?: Pastel

  /** Maakt van de tegel een link naar die pagina. */
  to?: string
}>(), {
  hint: '',
  tone: 'lavender',
})

const NuxtLink = resolveComponent('NuxtLink')
</script>

<style scoped lang="scss">
.stat-card {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: .9rem;
  min-width: 0;
}

.icon { @include icon-tile(2.6rem); }

.linked {
  color: inherit;
  text-decoration: none;
  transition: transform .15s ease, box-shadow .15s ease;

  &:hover { transform: translateY(-2px); }
  &:hover .go { color: var(--ink-soft); }
  &:focus-visible { outline: 3px solid #8e6cc0; outline-offset: 3px; }
}

.go { position: absolute; top: .9rem; right: .8rem; color: var(--ink-faint); transition: color .15s ease; }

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
