<template>
  <div class="progress-ring" :style="{ width: `${size}px`, height: `${size}px` }">
    <svg :viewBox="`0 0 ${size} ${size}`" role="img" :aria-label="t('{a} bereikt', { a: formatPercent(clamped) })">
      <circle class="track" :cx="half" :cy="half" :r="radius" :stroke-width="stroke" />
      <circle
        class="value"
        :cx="half"
        :cy="half"
        :r="radius"
        :stroke="color"
        :stroke-width="stroke"
        :stroke-dasharray="circumference"
        :stroke-dashoffset="circumference * (1 - clamped / 100)"
        :transform="`rotate(-90 ${half} ${half})`"
      />
    </svg>
    <span class="ring-label">{{ formatPercent(clamped) }}</span>
  </div>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed } from 'vue'
import { formatPercent } from '~/utils/format'

const props = withDefaults(defineProps<{
  value: number
  color?: string
  size?: number
}>(), {
  color: '#9fdcbf',
  size: 84,
})

const stroke = 9
const half = computed(() => props.size / 2)
const radius = computed(() => (props.size - stroke) / 2)
const circumference = computed(() => 2 * Math.PI * radius.value)
const clamped = computed(() => Math.min(100, Math.max(0, Math.round(props.value))))
</script>

<style scoped lang="scss">
.progress-ring {
  position: relative;
  flex: none;
  display: grid;
  place-items: center;
}

svg { position: absolute; inset: 0; width: 100%; height: 100%; }

.track { fill: none; stroke: var(--track); }

.value {
  fill: none;
  stroke-linecap: round;
  transition: stroke-dashoffset .6s ease;
}

.ring-label { font-size: .85rem; font-weight: 800; }
</style>
