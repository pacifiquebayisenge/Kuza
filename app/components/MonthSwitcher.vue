<template>
  <div class="switcher" role="group" :aria-label="t('Kies een maand')">
    <button type="button" class="btn tactile btn-sm subtle btn-square" :aria-label="t('Vorige maand')" @click="store.selectMonth(shiftMonth(store.selectedMonth, -1))">
      <ChevronLeft :size="17" aria-hidden="true" />
    </button>

    <div class="current">
      <span class="month-name">{{ formatMonth(store.selectedMonth) }}</span>
      <span class="state" :class="state.tone">{{ state.label }}</span>
    </div>

    <button
      type="button"
      class="btn tactile btn-sm subtle btn-square"
      :aria-label="t('Volgende maand')"
      :disabled="!store.canGoForward"
      @click="store.selectMonth(shiftMonth(store.selectedMonth, 1))"
    >
      <ChevronRight :size="17" aria-hidden="true" />
    </button>

    <button v-if="!store.isCurrent" type="button" class="btn tactile btn-sm lavender today" @click="store.selectMonth(store.today)">
      {{ t('Vandaag') }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed } from 'vue'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { formatMonth } from '~/utils/format'
import { shiftMonth } from '~/utils/months'

const store = useBudgetStore()

const state = computed(() => {
  if (store.isClosed) return { label: t('Afgesloten'), tone: 'closed' }
  if (!store.started) return { label: t('Nog niet gestart'), tone: 'empty' }
  if (store.selectedMonth > store.today) return { label: t('Planning'), tone: 'plan' }
  if (store.confirmation.pending > 0) return { label: t('{n} te bevestigen', { n: store.confirmation.pending }), tone: 'pending' }

  return { label: store.isCurrent ? t('Lopend') : t('Open'), tone: 'open' }
})
</script>

<style scoped lang="scss">
.switcher {
  display: flex;
  align-items: center;
  gap: .5rem;
}

.current {
  display: grid;
  justify-items: center;
  min-width: 9.5rem;
  line-height: 1.2;
}

.month-name { font-weight: 800; text-transform: capitalize; }

.state {
  padding: .05rem .5rem;
  border-radius: 999px;
  font-size: .7rem;
  font-weight: 750;

  &.closed { background: var(--mint); }
  &.empty { background: var(--track); }
  &.plan { background: var(--sky); }
  &.pending { background: var(--butter); }
  &.open { background: var(--lavender); }
}

@include mobile {
  .switcher { width: 100%; justify-content: space-between; }
  .current { flex: 1; min-width: 0; }
  .today { order: 5; width: 100%; }
  .switcher { flex-wrap: wrap; }
}
</style>
