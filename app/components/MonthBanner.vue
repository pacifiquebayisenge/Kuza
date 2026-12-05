<template>
  <div v-if="store.isClosed" class="banner mint">
    <Lock :size="18" aria-hidden="true" />
    <p>{{ t('{maand} is afgesloten. Heropen de maand om nog iets te wijzigen.', { maand: monthName }) }}</p>
    <button type="button" class="btn tactile btn-sm subtle" @click="store.reopenMonth()">{{ t('Heropenen') }}</button>
  </div>

  <div v-else-if="store.month?.reopened" class="banner butter">
    <LockOpen :size="18" aria-hidden="true" />
    <p>{{ t('Je past {maand} aan. Klaar? Dan sluit je de maand terug af.', { maand: monthName }) }}</p>
    <button type="button" class="btn tactile btn-sm mint" @click="store.closeMonth()">{{ t('Klaar') }}</button>
  </div>

  <div v-else-if="store.confirmation.pending > 0" class="banner butter">
    <ListChecks :size="18" aria-hidden="true" />
    <div class="banner-text">
      <p><strong>{{ t('{n} / {totaal} bevestigd.', { n: store.confirmation.confirmed, totaal: store.confirmation.total }) }}</strong> {{ t('Klopt elk bedrag ook deze maand? Pas aan wat anders is.') }}</p>
      <div class="mini-track" aria-hidden="true">
        <div :style="{ width: `${store.confirmation.percent}%` }" />
      </div>
    </div>
    <button type="button" class="btn tactile btn-sm mint" @click="store.confirmAll()">
      <CheckCheck :size="15" aria-hidden="true" /> {{ t('Alles klopt') }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed } from 'vue'
import { CheckCheck, ListChecks, Lock, LockOpen } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { formatMonthTitle } from '~/utils/format'

const store = useBudgetStore()

const monthName = computed(() => formatMonthTitle(store.selectedMonth))
</script>

<style scoped lang="scss">
.banner {
  display: flex;
  align-items: center;
  gap: .8rem;
  margin-bottom: $gap;
  padding: .8rem 1rem;
  border: 1px solid var(--edge);
  border-radius: 1rem;
  background: color-mix(in srgb, var(--fill) 55%, var(--surface));

  > p, .banner-text { flex: 1; font-size: .9rem; }

  @include mobile {
    flex-wrap: wrap;

    .btn { width: 100%; }
  }
}

.mini-track {
  height: .45rem;
  margin-top: .4rem;
  border-radius: 999px;
  background: var(--surface);

  div { height: 100%; border-radius: inherit; background: var(--mint-edge); transition: width .4s ease; }
}
</style>
