<template>
  <div class="pull-drawing" :class="{ ready: progress >= 1, refreshing }">
    <svg viewBox="0 0 160 84" aria-hidden="true">
      <!-- Elk lijntje tekent zich, één na één, terwijl je trekt. -->
      <path class="line" pathLength="1" :style="dash(0, .25)" d="M20 74 Q80 66 140 74" />
      <path class="line" pathLength="1" :style="dash(.2, .45)" d="M80 72 V34" />
      <path class="line leaf" pathLength="1" :style="dash(.4, .65)" d="M80 50 C80 36 70 28 54 27 C54 42 64 50 80 50 Z" />
      <path class="line leaf" pathLength="1" :style="dash(.55, .8)" d="M80 40 C80 26 90 18 108 17 C108 32 97 40 80 40 Z" />
      <path class="line sun" pathLength="1" :style="dash(.75, 1)" d="M128 14 a8 8 0 1 0 .1 0 M128 0 v4 M142 14 h-4 M138 4 l-3 3 M118 4 l3 3" />
    </svg>
    <span class="label">{{ label }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { t } from '~/utils/i18n'

/** Een plantje dat zichzelf tekent terwijl je trekt; bij het verversen kleurt het in en wiegt het. */
const props = defineProps<{ progress: number, refreshing: boolean }>()

function dash(from: number, to: number) {
  const part = Math.min(1, Math.max(0, (props.progress - from) / (to - from)))

  return { strokeDashoffset: props.refreshing ? 0 : 1 - part }
}

const label = computed(() => {
  if (props.refreshing) return t('Even bijwerken…')

  return props.progress >= 1 ? t('Laat los om te verversen') : t('Trek om te verversen')
})
</script>

<style scoped lang="scss">
.pull-drawing { display: grid; justify-items: center; gap: .15rem; }

svg { width: 7.5rem; height: auto; overflow: visible; }

.line {
  fill: transparent;
  stroke: var(--ink-soft);
  stroke-width: 3;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 1;
  transition: fill .35s ease, stroke .35s ease;
}

// Klaar om los te laten: de blaadjes en de zon kleuren in.
.ready .line, .refreshing .line { stroke: #4b4a5c; }
.ready .leaf, .refreshing .leaf { fill: #9fdcbf; }
.ready .sun, .refreshing .sun { fill: #ffe39a; }

.refreshing svg { animation: grow-sway 1.1s ease-in-out infinite; transform-origin: 50% 85%; }

@keyframes grow-sway {
  0%, 100% { transform: rotate(-3deg) scale(1); }
  50% { transform: rotate(3deg) scale(1.04); }
}

.label { color: var(--ink-faint); font-size: .72rem; font-weight: 750; }
.ready .label, .refreshing .label { color: var(--success-ink); }

@media (prefers-reduced-motion: reduce) {
  .refreshing svg { animation: none; }
}
</style>
