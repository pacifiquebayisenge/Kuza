<template>
  <div ref="wrapper" class="balance">
    <ul class="balance-legend">
      <li v-for="line in lines" :key="line.label"><span class="swatch" :style="{ background: line.color }" /> {{ line.label }}</li>
    </ul>
    <svg :viewBox="`0 0 ${width} ${height}`" role="img" :aria-label="ariaLabel">
      <g class="gridlines">
        <g v-for="tick in ticks" :key="tick.value">
          <line :x1="pad.left" :x2="width - pad.right" :y1="tick.y" :y2="tick.y" />
          <text :x="pad.left - 8" :y="tick.y + 4" text-anchor="end">{{ tick.label }}</text>
        </g>
      </g>
      <path v-for="line in lines" :key="line.label" class="line" :d="path(line.values)" :stroke="line.color" />
      <text
        v-for="label in yearLabels"
        :key="label.year"
        class="year"
        :x="label.x"
        :y="height - 6"
        text-anchor="middle"
      >
        {{ label.year }}
      </text>
    </svg>
  </div>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { formatAxis, formatEuro } from '~/utils/format'

const props = defineProps<{

  /** Saldo per jaar, startend met vandaag. */
  lines: Array<{ label: string, values: number[], color: string }>
  startYear: number
}>()

const wrapper = ref<HTMLElement | null>(null)
const width = ref(600)
const height = 220
const pad = { top: 12, right: 14, bottom: 26, left: 64 }
let observer: ResizeObserver | undefined

onMounted(() => {
  if (!wrapper.value || typeof ResizeObserver === 'undefined') return

  observer = new ResizeObserver(([entry]) => {
    if (entry) width.value = Math.max(280, Math.round(entry.contentRect.width))
  })

  observer.observe(wrapper.value)
})

onBeforeUnmount(() => observer?.disconnect())

const years = computed(() => Math.max(1, ...props.lines.map(l => l.values.length - 1)))

const max = computed(() => {
  const top = Math.max(1, ...props.lines.flatMap(l => l.values))
  const magnitude = 10 ** Math.floor(Math.log10(top))

  return Math.ceil(top / magnitude) * magnitude
})

const x = (index: number) => pad.left + (index / years.value) * (width.value - pad.left - pad.right)
const y = (value: number) => pad.top + (1 - value / max.value) * (height - pad.top - pad.bottom)

function path(values: number[]): string {
  return values.map((v, i) => `${i ? 'L' : 'M'} ${x(i)} ${y(v)}`).join(' ')
}

const ticks = computed(() => [0, 0.5, 1].map(f => ({ value: f * max.value, y: y(f * max.value), label: formatAxis(f * max.value) })))

const yearLabels = computed(() => {
  const every = Math.ceil(years.value / Math.max(2, Math.floor((width.value - 80) / 56)))

  return Array.from({ length: years.value + 1 }, (_, i) => i)
    .filter(i => i % every === 0)
    .map(i => ({ year: props.startYear + i, x: x(i) }))
})

const ariaLabel = computed(() => props.lines
  .map(l => t('{naam}: afbetaald na {n} jaar, nu {bedrag}', { naam: l.label, n: l.values.length - 1, bedrag: formatEuro(l.values[0] ?? 0) }))
  .join('; '))
</script>

<style scoped lang="scss">
.balance { display: grid; gap: .5rem; }

.balance-legend {
  display: flex;
  flex-wrap: wrap;
  gap: .3rem 1rem;
  color: var(--ink-soft);
  font-size: .8rem;
  font-weight: 650;

  li { display: flex; align-items: center; gap: .35rem; }
}

.swatch { width: 1rem; height: .3rem; border-radius: 999px; }

svg { display: block; width: 100%; height: auto; }

.gridlines {
  line { stroke: var(--track); stroke-dasharray: 3 4; }
  text { fill: var(--ink-faint); font-size: 11px; font-weight: 600; }
}

.line { fill: none; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }

.year { fill: var(--ink-faint); font-size: 11px; font-weight: 600; }
</style>
