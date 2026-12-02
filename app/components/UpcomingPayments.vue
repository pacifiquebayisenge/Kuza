<template>
  <ol class="upcoming">
    <li v-for="payment in payments.slice(0, limit)" :key="payment.id">
      <span class="date" :class="payment.inDays <= 3 ? 'peach' : 'subtle'">
        <strong>{{ payment.date.getDate() }}</strong>
        <small>{{ shortMonth(payment.date.getMonth()) }}</small>
      </span>
      <div class="info">
        <p class="name">{{ payment.name }}</p>
        <p class="when">{{ whenText(payment.inDays) }}</p>
      </div>
      <span class="money amount">{{ formatEuro(payment.amount) }}</span>
    </li>
    <li v-if="payments.length === 0" class="muted">
      {{ t('Geen vaste betaaldagen ingesteld. Voeg een dag toe bij je kosten.') }}
    </li>
  </ol>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { formatEuro, shortMonth } from '~/utils/format'
import type { UpcomingPayment } from '~/utils/insights'

withDefaults(defineProps<{
  payments: UpcomingPayment[]
  limit?: number
}>(), {
  limit: 5,
})

function whenText(days: number): string {
  if (days === 0) return t('Vandaag')
  if (days === 1) return t('Morgen')
  return t('Over {n} dagen', { n: days })
}
</script>

<style scoped lang="scss">
.upcoming { display: grid; gap: .55rem; }

li {
  display: flex;
  align-items: center;
  gap: .8rem;
}

.date {
  @include icon-tile(2.8rem);
  align-content: center;
  gap: 0;
  line-height: 1;

  strong { font-size: 1rem; }
  small { font-size: .65rem; font-weight: 700; text-transform: uppercase; }
}

.info { flex: 1; min-width: 0; }

.name { font-weight: 700; }

.when { color: var(--ink-faint); font-size: .8rem; }

.amount { font-weight: 750; }
</style>
