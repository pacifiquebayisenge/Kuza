<template>
  <div ref="wrapper" class="projection">
    <svg :viewBox="`0 0 ${width} ${height}`" role="img" :aria-label="ariaLabel" @mouseleave="active = null">
      <defs>
        <linearGradient id="projection-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stop-color="#9fdcbf" stop-opacity=".55" />
          <stop offset="100%" stop-color="#9fdcbf" stop-opacity="0" />
        </linearGradient>
      </defs>

      <g class="gridlines">
        <g v-for="tick in ticks" :key="tick.value">
          <line :x1="pad.left" :x2="width - pad.right" :y1="tick.y" :y2="tick.y" />
          <text :x="pad.left - 8" :y="tick.y + 4" text-anchor="end">{{ tick.label }}</text>
        </g>
      </g>

      <path v-if="targetY !== null" class="target" :d="`M ${pad.left} ${targetY} H ${width - pad.right}`" />
      <path class="area" :d="areaPath" fill="url(#projection-fill)" />
      <path class="line" :d="linePath" />

      <g v-for="(point, index) in points" :key="index">
        <text class="month" :class="{ hidden: compact && index % 2 === 1 }" :x="point.x" :y="height - 6" text-anchor="middle">{{ point.month }}</text>
        <rect
          class="hit"
          :x="point.x - step / 2"
          :y="pad.top"
          :width="step"
          :height="height - pad.top - pad.bottom"
          @mouseenter="active = index"
        />
        <circle
          class="dot"
          :class="{ on: active === index }"
          :cx="point.x"
          :cy="point.y"
          :r="active === index ? 6 : 3.5"
        />
      </g>
    </svg>

    <div v-if="activePoint" class="chart-tip" :style="{ left: `${Math.min(88, Math.max(12, (activePoint.x / width) * 100))}%` }">
      <span>{{ activePoint.label }}</span>
      <strong class="money">{{ formatEuro(activePoint.value) }}</strong>
    </div>
  </div>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { formatAxis, formatEuro, formatMonth, shortMonth } from '~/utils/format'

const props = withDefaults(defineProps<{
  values: number[]
  target?: number
  start?: Date
}>(), {
  target: 0,
  start: () => new Date(),
})

// De grafiek tekent op de echte breedte van zijn kaart, zodat tekst overal even groot blijft.
const wrapper = ref<HTMLElement | null>(null)
const width = ref(640)
const height = 240
const compact = computed(() => width.value < 520)
let observer: ResizeObserver | undefined

onMounted(() => {
  if (!wrapper.value || typeof ResizeObserver === 'undefined') return

  observer = new ResizeObserver(([entry]) => {
    if (entry) width.value = Math.max(280, Math.round(entry.contentRect.width))
  })

  observer.observe(wrapper.value)
})

onBeforeUnmount(() => observer?.disconnect())
const pad = { top: 16, right: 16, bottom: 30, left: 62 }
const active = ref<number | null>(null)

// Minstens 100, anders geeft een lege grafiek assen als "1, 1, 1, 0".
const max = computed(() => niceMax(Math.max(...props.values, props.target, 100)))
const step = computed(() => (width.value - pad.left - pad.right) / Math.max(props.values.length - 1, 1))

function y(value: number): number {
  return pad.top + (1 - value / max.value) * (height - pad.top - pad.bottom)
}

function niceMax(value: number): number {
  const magnitude = 10 ** Math.floor(Math.log10(value))

  return Math.ceil(value / magnitude) * magnitude
}

const points = computed(() => props.values.map((value, index) => {
  const monthIndex = props.start.getMonth() + index
  const year = props.start.getFullYear() + Math.floor(monthIndex / 12)
  const month = String((monthIndex % 12) + 1).padStart(2, '0')

  return {
    x: pad.left + index * step.value,
    y: y(value),
    value,
    month: shortMonth(monthIndex),
    label: index === 0 ? t('Nu') : formatMonth(`${year}-${month}`),
  }
}))

const linePath = computed(() => points.value.map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' '))

const areaPath = computed(() => {
  const first = points.value[0]
  const last = points.value.at(-1)

  if (!first || !last) return ''

  return `${linePath.value} L ${last.x} ${height - pad.bottom} L ${first.x} ${height - pad.bottom} Z`
})

const ticks = computed(() => [0, 0.25, 0.5, 0.75, 1].map(f => ({
  value: f * max.value,
  y: y(f * max.value),
  label: formatAxis(f * max.value),
})))

const targetY = computed(() => (props.target > 0 ? y(props.target) : null))
const activePoint = computed(() => (active.value === null ? null : points.value[active.value] ?? null))

const ariaLabel = computed(() => {
  const first = props.values[0] ?? 0
  const last = props.values.at(-1) ?? 0

  return t('Spaarpot groeit van {a} naar {b} in {c} maanden', { a: formatEuro(first), b: formatEuro(last), c: props.values.length - 1 })
})
</script>

<style scoped lang="scss">
.projection { position: relative; }

svg { display: block; width: 100%; height: auto; overflow: visible; }

.gridlines {
  line { stroke: var(--track); stroke-dasharray: 3 4; }
  text { fill: var(--ink-faint); font-size: 11px; font-weight: 600; }
}

.month { fill: var(--ink-faint); font-size: 11px; font-weight: 600; }

.target { stroke: #e8bbaa; stroke-width: 2; stroke-dasharray: 6 5; }

.line {
  fill: none;
  stroke: #6fbf98;
  stroke-width: 3;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.dot {
  fill: var(--surface);
  stroke: #6fbf98;
  stroke-width: 2.5;
  pointer-events: none;
  transition: r .15s ease;

  &.on { fill: #c8f0dd; }
}

// Op een smal scherm schaalt de grafiek sterk terug: grotere letters, minder labels.
.month.hidden { display: none; }

.hit { fill: transparent; }

.chart-tip {
  position: absolute;
  top: 0;
  display: grid;
  padding: .35rem .6rem;
  border: 1px solid var(--mint-edge);
  border-radius: .7rem;
  background: var(--surface);
  box-shadow: 0 3px 0 var(--mint-edge);
  font-size: .78rem;
  transform: translateX(-50%);
  pointer-events: none;

  span { color: var(--ink-soft); }
}
</style>
