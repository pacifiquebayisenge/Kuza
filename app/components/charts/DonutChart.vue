<template>
  <div class="donut">
    <svg :viewBox="`0 0 ${size} ${size}`" role="img" :aria-label="ariaLabel">
      <circle class="track" :cx="center" :cy="center" :r="radius" :stroke-width="stroke" />
      <circle
        v-for="(arc, index) in arcs"
        :key="arc.label"
        class="arc"
        :class="{ dimmed: active !== null && active !== index }"
        :cx="center"
        :cy="center"
        :r="radius"
        :stroke="arc.color"
        :stroke-width="active === index ? stroke + 4 : stroke"
        :stroke-dasharray="`${arc.length} ${circumference - arc.length}`"
        :stroke-dashoffset="-arc.offset"
        :transform="`rotate(-90 ${center} ${center})`"
        tabindex="0"
        @click="active = active === index ? null : index"
        @mouseenter="active = index"
        @mouseleave="active = null"
        @focus="active = index"
        @blur="active = null"
      >
        <title>{{ arc.label }}: {{ formatEuro(arc.value) }}</title>
      </circle>
    </svg>

    <div class="center-label" aria-hidden="true">
      <span class="center-caption">{{ focused ? focused.label : caption }}</span>
      <strong class="money">{{ formatEuro(focused ? focused.value : total) }}</strong>
      <span v-if="focused" class="center-share">{{ formatPercent(focused.share) }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed, ref } from 'vue'
import type { ChartSegment } from '~/types/chart'
import { formatEuro, formatPercent } from '~/utils/format'

const props = withDefaults(defineProps<{
  segments: ChartSegment[]
  caption?: string
  ariaLabel?: string
}>(), {
  caption: 'Totaal',
  ariaLabel: 'Ringgrafiek',
})

const size = 220
const stroke = 26
const center = size / 2
const radius = (size - stroke - 8) / 2
const circumference = 2 * Math.PI * radius
const gap = 2.5

const active = ref<number | null>(null)

const total = computed(() => props.segments.reduce((sum, s) => sum + Math.max(0, s.value), 0))

const arcs = computed(() => {
  let offset = 0

  return props.segments
    .filter(s => s.value > 0)
    .map((segment) => {
      const share = total.value > 0 ? segment.value / total.value : 0
      const full = share * circumference
      const arc = { ...segment, share: share * 100, offset, length: Math.max(0, full - gap) }

      offset += full

      return arc
    })
})

const focused = computed(() => (active.value === null ? null : arcs.value[active.value] ?? null))
</script>

<style scoped lang="scss">
.donut {
  position: relative;
  width: min(100%, 15rem);
  aspect-ratio: 1;
  margin-inline: auto;
}

svg { width: 100%; height: 100%; overflow: visible; }

.track { fill: none; stroke: var(--track); }

.arc {
  fill: none;
  cursor: pointer;
  outline: none;
  transition: stroke-width .2s ease, opacity .2s ease;

  &.dimmed { opacity: .35; }
}

.center-label {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: .1rem;
  padding: 2.5rem;
  text-align: center;
  pointer-events: none;
}

.center-caption {
  max-width: 8rem;
  color: var(--ink-soft);
  font-size: .78rem;
  font-weight: 700;
  line-height: 1.2;
}

strong { font-size: 1.25rem; font-weight: 800; letter-spacing: -.03em; }

.center-share { color: var(--ink-faint); font-size: .78rem; font-weight: 700; }
</style>
