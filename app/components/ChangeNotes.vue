<template>
  <ul v-if="shown.length" class="changes" :aria-label="t('Opvallende veranderingen')">
    <li v-for="change in shown" :key="change.id" class="change" :class="change.tone === 'goed' ? 'mint' : 'peach'">
      <span class="icon">
        <TrendingUp v-if="change.direction === 'meer'" :size="17" aria-hidden="true" />
        <TrendingDown v-else :size="17" aria-hidden="true" />
      </span>
      <p class="text">{{ change.text }}</p>
      <button type="button" class="close" :aria-label="t('Melding wegtikken')" @click="store.dismissChange(change.id)">
        <X :size="15" aria-hidden="true" />
      </button>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { TrendingDown, TrendingUp, X } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { t } from '~/utils/i18n'

const props = withDefaults(defineProps<{ limit?: number }>(), { limit: 2 })
const store = useBudgetStore()

/** De belangrijkste opvallende veranderingen; weggetikte komen niet terug. */
const shown = computed(() => store.openChanges.slice(0, props.limit))
</script>

<style scoped lang="scss">
.changes { display: grid; gap: .55rem; margin-bottom: .65rem; }

.change {
  display: flex;
  align-items: flex-start;
  gap: .65rem;
  padding: .7rem .75rem;
  border: 1px solid var(--edge);
  border-radius: 1rem;
  background: color-mix(in srgb, var(--fill) 45%, var(--surface));
}

.icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border: 1px solid var(--edge);
  border-radius: .7rem;
  background: var(--btn-fill, var(--fill));
  box-shadow: 0 2px 0 var(--edge);
  color: var(--btn-ink, var(--ink));
}

.text { flex: 1; font-size: .9rem; line-height: 1.4; }

.close {
  display: grid;
  flex: none;
  place-items: center;
  width: 1.8rem;
  height: 1.8rem;
  border-radius: .6rem;
  color: var(--ink-soft);
  cursor: pointer;

  &:hover { background: var(--surface-soft); }
}
</style>
