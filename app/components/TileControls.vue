<template>
  <div class="tile-controls">
    <button type="button" class="ctrl remove" :aria-label="t('{naam} verbergen', { naam: label })" @click="emit('hide')">
      <X :size="14" aria-hidden="true" />
    </button>
    <div class="arrows">
      <button type="button" class="ctrl" :disabled="first" :aria-label="t('{naam} omhoog', { naam: label })" @click="emit('up')">
        <ChevronUp :size="15" aria-hidden="true" />
      </button>
      <button type="button" class="ctrl" :disabled="last" :aria-label="t('{naam} omlaag', { naam: label })" @click="emit('down')">
        <ChevronDown :size="15" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ChevronDown, ChevronUp, X } from '@lucide/vue'
import { t } from '~/utils/i18n'

defineProps<{ label: string, first: boolean, last: boolean }>()

const emit = defineEmits<{ hide: [], up: [], down: [] }>()
</script>

<style scoped lang="scss">
.ctrl {
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border: 1px solid var(--edge);
  border-radius: 999px;
  background: var(--surface);
  color: var(--ink);
  box-shadow: 0 3px 0 var(--edge), 0 6px 14px var(--shadow);
  cursor: pointer;

  &:disabled { opacity: .35; cursor: default; }
}

.remove {
  position: absolute;
  top: -.85rem;
  left: -.6rem;
  z-index: 3;
  border-color: var(--rose-edge);
  background: var(--rose);
}

.arrows {
  position: absolute;
  top: -.85rem;
  right: -.4rem;
  z-index: 3;
  display: flex;
  gap: .3rem;
}
</style>
