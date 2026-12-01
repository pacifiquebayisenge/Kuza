<template>
  <ul class="insights">
    <li v-for="insight in insights" :key="insight.id" class="insight" :class="tones[insight.tone].accent">
      <span class="icon"><component :is="tones[insight.tone].icon" :size="17" aria-hidden="true" /></span>
      <div>
        <p class="title">{{ insight.title }}</p>
        <p class="text">{{ insight.text }}</p>
      </div>
    </li>
    <li v-if="insights.length === 0" class="muted">Alles ziet er rustig uit. 🌱</li>
  </ul>
</template>

<script setup lang="ts">
import { AlertTriangle, CircleAlert, Lightbulb, PartyPopper } from '@lucide/vue'
import type { Insight, InsightTone } from '~/utils/insights'

defineProps<{ insights: Insight[] }>()

const tones: Record<InsightTone, { accent: string, icon: unknown }> = {
  'probleem': { accent: 'brick', icon: CircleAlert },
  'let-op': { accent: 'ochre', icon: AlertTriangle },
  'tip': { accent: 'sand', icon: Lightbulb },
  'goed': { accent: 'sage', icon: PartyPopper },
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
  background: color-mix(in srgb, var(--fill) 45%, white);
}

.icon { @include icon-tile(2rem); }

.title { font-weight: 750; }

.text { margin-top: .1rem; color: var(--ink-soft); font-size: .88rem; }
</style>
