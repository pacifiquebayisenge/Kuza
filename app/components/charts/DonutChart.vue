<template>
  <div class="donut-chart">
    <div class="donut">
      <svg :viewBox="`0 0 ${size} ${size}`" role="img" :aria-label="ariaLabel">
        <circle class="track" :cx="center" :cy="center" :r="radius" :stroke-width="stroke" />

        <!-- Wat je ziet -->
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
          aria-hidden="true"
        />

        <!--
          Waar je op tikt: een onzichtbare, bredere en (voor kleine delen) langere ring.
          Kleine delen liggen bovenaan, zodat je ze ook naast een groot deel goed raakt.
        -->
        <circle
          v-for="hit in hits"
          :key="`hit-${hit.label}`"
          class="hit"
          :cx="center"
          :cy="center"
          :r="radius"
          :stroke-width="stroke + 22"
          :stroke-dasharray="`${hit.length} ${circumference - hit.length}`"
          :stroke-dashoffset="-hit.offset"
          :transform="`rotate(-90 ${center} ${center})`"
          tabindex="0"
          role="button"
          :aria-label="`${hit.label}: ${formatEuro(hit.value)}, ${formatPercent(hit.share)}`"
          :aria-pressed="active === hit.index"
          @click="toggle(hit.index)"
          @pointerenter="onHover($event, hit.index)"
          @pointerleave="onLeave"
          @focus="onFocus($event, hit.index)"
          @blur="active = null"
        >
          <title>{{ hit.label }}: {{ formatEuro(hit.value) }}</title>
        </circle>
      </svg>

      <div class="center-label" aria-hidden="true">
        <span class="center-caption">{{ focused ? focused.label : caption }}</span>
        <strong class="money">{{ formatEuro(focused ? focused.value : total) }}</strong>
        <span v-if="focused" class="center-share">{{ formatPercent(focused.share) }}</span>
      </div>
    </div>

    <!-- Legende: elke rij licht het bijhorende deel uit, ook als dat deel heel klein is. -->
    <ul v-if="legend && arcs.length" class="legend">
      <li v-for="(arc, index) in arcs" :key="arc.label">
        <button
          type="button"
          class="legend-row"
          :class="{ on: active === index, dimmed: active !== null && active !== index }"
          :aria-pressed="active === index"
          @click="toggle(index)"
          @pointerenter="onHover($event, index)"
          @pointerleave="onLeave"
        >
          <span class="swatch" :style="{ background: arc.color }" aria-hidden="true" />
          <span class="legend-label">{{ arc.label }}</span>
          <span class="money amount">{{ formatEuro(arc.value) }}</span>
          <span class="pct">{{ formatPercent(arc.share) }}</span>
        </button>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ChartSegment } from '~/types/chart'
import { formatEuro, formatPercent } from '~/utils/format'

const props = withDefaults(defineProps<{
  segments: ChartSegment[]
  caption?: string
  ariaLabel?: string

  /** Toon onder de grafiek een legende met bedrag en aandeel per deel. */
  legend?: boolean
}>(), {
  caption: 'Totaal',
  ariaLabel: 'Ringgrafiek',
  legend: true,
})

const size = 220
const stroke = 26
const center = size / 2
const radius = (size - stroke - 8) / 2
const circumference = 2 * Math.PI * radius
const gap = 2.5

/** Zo lang is de tikzone van een deel minstens (in de eenheden van de grafiek), ook als het deel piepklein is. */
const minHit = 22

const active = ref<number | null>(null)

const total = computed(() => props.segments.reduce((sum, s) => sum + Math.max(0, s.value), 0))

const arcs = computed(() => {
  let offset = 0

  return props.segments
    .filter(s => s.value > 0)
    .map((segment) => {
      const share = total.value > 0 ? segment.value / total.value : 0
      const full = share * circumference
      const arc = { ...segment, share: share * 100, offset, full, length: Math.max(0, full - gap) }

      offset += full

      return arc
    })
})

/** Tikzones: kleine delen worden rond hun midden verlengd en komen bovenaan te liggen. */
const hits = computed(() =>
  arcs.value
    .map((arc, index) => {
      const length = Math.max(arc.full, minHit)
      const middle = arc.offset + arc.full / 2

      return { ...arc, index, length, offset: middle - length / 2 }
    })
    .sort((a, b) => b.full - a.full),
)

const focused = computed(() => (active.value === null ? null : arcs.value[active.value] ?? null))

function toggle(index: number) {
  active.value = active.value === index ? null : index
}

// Enkel met een muis reageren op "erover bewegen". Een tik op een gsm vuurt ook pointerenter af;
// samen met de klik zou het deel dan meteen weer uitgaan.
function onHover(event: PointerEvent, index: number) {
  if (event.pointerType === 'mouse') active.value = index
}

function onLeave(event: PointerEvent) {
  if (event.pointerType === 'mouse') active.value = null
}

// Focus telt enkel met het toetsenbord: bij een tik komt de focus vóór de klik en zou die het deel weer uitzetten.
function onFocus(event: FocusEvent, index: number) {
  if ((event.target as Element).matches(':focus-visible')) active.value = index
}
</script>

<style scoped lang="scss">
.donut-chart { display: grid; gap: 1rem; }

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
  pointer-events: none;
  transition: stroke-width .2s ease, opacity .2s ease;

  &.dimmed { opacity: .35; }
}

.hit {
  fill: none;
  stroke: transparent;
  cursor: pointer;
  outline: none;
  pointer-events: stroke;
  -webkit-tap-highlight-color: transparent;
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

.legend { display: grid; gap: .15rem; container-type: inline-size; }

.legend-row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto 3rem;
  align-items: center;
  gap: .6rem;
  width: 100%;
  min-height: 2.5rem;
  padding: .35rem .55rem;
  border-radius: .7rem;
  color: var(--ink);
  font-size: .88rem;
  text-align: left;
  cursor: pointer;
  transition: background .15s ease, opacity .15s ease;
  -webkit-tap-highlight-color: transparent;

  &:hover, &.on { background: var(--surface-soft); }
  &.dimmed { opacity: .55; }
  &:focus-visible { outline: 3px solid #8e6cc0; outline-offset: 1px; }
}

.swatch { width: .8rem; height: .8rem; border-radius: .25rem; }

.legend-label { font-weight: 650; line-height: 1.25; overflow-wrap: break-word; hyphens: auto; }

// Smalle kaart: het bedrag onder de naam, zodat namen nooit midden in een woord breken.
@container (max-width: 19rem) {
  .legend-row { grid-template-columns: auto minmax(0, 1fr) 3rem; row-gap: .05rem; }
  .amount { grid-row: 2; grid-column: 2; font-size: .82rem; }
  .pct { grid-row: 1; grid-column: 3; }
}

.amount { font-weight: 800; }

.pct { color: var(--ink-faint); font-size: .8rem; font-weight: 700; text-align: right; }
</style>
