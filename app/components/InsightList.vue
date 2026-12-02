<template>
  <ul class="insights">
    <li v-for="insight in insights" :key="insight.id" class="insight" :class="tones[insight.tone].pastel">
      <span class="icon"><component :is="tones[insight.tone].icon" :size="17" aria-hidden="true" /></span>
      <div>
        <p class="title">{{ insight.title }}</p>
        <p class="text">{{ insight.text }}</p>
      </div>
    </li>
    <li v-if="insights.length === 0" class="muted">{{ t('Alles ziet er rustig uit. 🌱') }}</li>
  </ul>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { AlertTriangle, CircleAlert, Lightbulb, PartyPopper } from '@lucide/vue'
import type { Insight, InsightTone } from '~/utils/insights'

defineProps<{ insights: Insight[] }>()

const tones: Record<InsightTone, { pastel: string, icon: unknown }> = {
  'probleem': { pastel: 'rose', icon: CircleAlert },
  'let-op': { pastel: 'butter', icon: AlertTriangle },
  'tip': { pastel: 'sky', icon: Lightbulb },
  'goed': { pastel: 'mint', icon: PartyPopper },
}
</script>

<style scoped lang="scss">
.insights { display: grid; gap: .65rem; }

.insight {
  display: flex;
  gap: .75rem;
  padding: .75rem;
  border: 1px solid var(--edge);
  border-radius: 1rem;
  background: color-mix(in srgb, var(--fill) 45%, var(--surface));
}

.icon { @include icon-tile(2rem); }

.title { font-weight: 750; }

.text { margin-top: .1rem; color: var(--ink-soft); font-size: .88rem; }
</style>
