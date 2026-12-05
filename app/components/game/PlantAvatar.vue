<template>
  <svg class="plant" :class="[mood, { sway: animated, asleep: sleeping }]" viewBox="0 0 120 120" role="img" :aria-label="sleeping ? t('Plant op level {a}, slaapt', { a: level }) : t('Plant op level {a}', { a: level })">
    <!-- 's Nachts: een stukje nachthemel met maan en sterretjes achter het plantje -->
    <g v-if="sleeping" class="night">
      <circle cx="60" cy="60" r="58" fill="#2f3270" />
      <path d="M30 22 a12 12 0 1 0 14 16 a10 10 0 1 1 -14 -16 Z" fill="#ffe39a" />
      <circle cx="92" cy="22" r="2" fill="#fff" />
      <circle cx="104" cy="44" r="1.5" fill="#fff" />
      <circle cx="18" cy="60" r="1.5" fill="#fff" />
    </g>
    <ellipse cx="60" cy="112" rx="40" ry="5" :fill="sleeping ? '#24275c' : '#ece6f3'" />

    <!-- Woud: drie bomen op een grasheuvel -->
    <g v-if="level >= 9">
      <path d="M8 110 Q60 88 112 110 Z" fill="#c8f0dd" stroke="#91c7ad" stroke-width="2" />
      <g v-for="tree in forest" :key="tree.x" class="leaves">
        <rect :x="tree.x - 3" :y="tree.y" width="6" :height="104 - tree.y" rx="3" fill="#c9a98a" />
        <circle :cx="tree.x" :cy="tree.y" :r="tree.r" fill="#9fdcbf" stroke="#6fbf98" stroke-width="2" />
        <circle :cx="tree.x - tree.r / 3" :cy="tree.y - tree.r / 3" :r="tree.r / 3" fill="#c8f0dd" />
      </g>
      <circle cx="44" cy="40" r="3" fill="#f3b0b8" />
      <circle cx="78" cy="30" r="3" fill="#f3b0b8" />
    </g>

    <g v-else>
      <!-- Pot -->
      <path d="M34 84 H86 L80 110 H40 Z" fill="#ffc2ab" stroke="#e8bbaa" stroke-width="2" stroke-linejoin="round" />
      <rect x="30" y="78" width="60" height="10" rx="4" fill="#ffe1d5" stroke="#e8bbaa" stroke-width="2" />
      <ellipse cx="60" cy="80" rx="25" ry="3" fill="#b89478" />

      <!-- 1: zaadje -->
      <ellipse v-if="level === 1" cx="60" cy="76" rx="6" ry="4" fill="#c9a98a" stroke="#a6825f" stroke-width="1.5" />

      <!-- 2–4: stengel met blaadjes -->
      <g v-if="level >= 2 && level <= 4" class="leaves">
        <path :d="`M60 79 V${stemTop}`" stroke="#6fbf98" stroke-width="4" stroke-linecap="round" />
        <path :d="`M60 ${stemTop + 6} q-16 -4 -20 -16 q14 0 20 14 Z`" fill="#9fdcbf" stroke="#6fbf98" stroke-width="1.5" />
        <path :d="`M60 ${stemTop + 4} q16 -6 20 -18 q-14 0 -20 16 Z`" fill="#c8f0dd" stroke="#6fbf98" stroke-width="1.5" />
        <template v-if="level >= 3">
          <path d="M60 62 q-14 -2 -18 -12 q12 0 18 10 Z" fill="#c8f0dd" stroke="#6fbf98" stroke-width="1.5" />
        </template>
        <template v-if="level >= 4">
          <path d="M60 56 q14 -2 18 -12 q-12 0 -18 10 Z" fill="#9fdcbf" stroke="#6fbf98" stroke-width="1.5" />
        </template>
      </g>

      <!-- 5: struik -->
      <g v-if="level === 5" class="leaves">
        <circle cx="46" cy="66" r="14" fill="#9fdcbf" stroke="#6fbf98" stroke-width="2" />
        <circle cx="74" cy="66" r="14" fill="#9fdcbf" stroke="#6fbf98" stroke-width="2" />
        <circle cx="60" cy="56" r="17" fill="#c8f0dd" stroke="#6fbf98" stroke-width="2" />
      </g>

      <!-- 6–8: boom -->
      <g v-if="level >= 6 && level <= 8" class="leaves">
        <path d="M57 80 V48 h6 V80 Z" fill="#c9a98a" stroke="#a6825f" stroke-width="1.5" />
        <path d="M60 60 l-10 -8" stroke="#a6825f" stroke-width="3" stroke-linecap="round" />
        <circle cx="60" :cy="canopy.y" :r="canopy.r" fill="#9fdcbf" stroke="#6fbf98" stroke-width="2" />
        <circle :cx="60 - canopy.r * 0.55" :cy="canopy.y + 8" :r="canopy.r * 0.6" fill="#9fdcbf" stroke="#6fbf98" stroke-width="2" />
        <circle :cx="60 + canopy.r * 0.55" :cy="canopy.y + 8" :r="canopy.r * 0.6" fill="#9fdcbf" stroke="#6fbf98" stroke-width="2" />
        <circle cx="52" :cy="canopy.y - 6" :r="canopy.r * 0.35" fill="#c8f0dd" />
        <template v-if="level === 8">
          <circle v-for="flower in flowers" :key="`${flower.x}-${flower.y}`" :cx="flower.x" :cy="flower.y" r="3.2" fill="#f3b0b8" stroke="#e3a9af" />
        </template>
      </g>
    </g>

    <!-- 's Nachts slaapt je plantje -->
    <g v-if="sleeping" class="zzz">
      <text x="80" y="44" class="z z1">z</text>
      <text x="88" y="32" class="z z2">z</text>
      <text x="96" y="20" class="z z3">Z</text>
    </g>
  </svg>
</template>

<script setup lang="ts">
import type { PlantMood } from '~/utils/game'
import { t } from '~/utils/i18n'
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  level: number
  animated?: boolean

  /** Slap als je bijna niets meer vrij hebt, fier rechtop na een dag zonder uitgaves. */
  mood?: PlantMood

  /** 's Nachts: gedimde kleuren en een zzz. */
  sleeping?: boolean
}>(), {
  animated: true,
  mood: 'gewoon',
  sleeping: false,
})

const stemTop = computed(() => (props.level === 2 ? 66 : props.level === 3 ? 54 : 46))
const canopy = computed(() => (props.level === 6 ? { y: 42, r: 18 } : { y: 36, r: 24 }))

const flowers = [
  { x: 48, y: 30 }, { x: 70, y: 26 }, { x: 62, y: 44 }, { x: 40, y: 46 }, { x: 80, y: 44 },
]

const forest = [
  { x: 32, y: 58, r: 16 },
  { x: 88, y: 56, r: 16 },
  { x: 60, y: 40, r: 22 },
]
</script>

<style scoped lang="scss">
.plant { display: block; width: 100%; height: auto; }

.sway .leaves {
  transform-box: fill-box;
  transform-origin: 50% 100%;
  animation: sway 4s ease-in-out infinite;
}

@keyframes sway {
  0%, 100% { transform: rotate(-2deg); }
  50% { transform: rotate(2deg); }
}

// Dorstig: de blaadjes hangen slap en verbleken een beetje.
.dorstig .leaves {
  transform-box: fill-box;
  transform-origin: 50% 100%;
  transform: rotate(-9deg) scaleY(.86);
  transition: transform .8s ease;
}

// Kleuren via het hele plaatje: Safari past CSS-filters niet toe op losse SVG-onderdelen.
.plant.dorstig { filter: saturate(.5) sepia(.2); }
.plant.fier { filter: saturate(1.2); }
.plant.asleep { filter: saturate(.75); }

.dorstig.sway .leaves { animation: droop 5s ease-in-out infinite; }

@keyframes droop {
  0%, 100% { transform: rotate(-9deg) scaleY(.86); }
  50% { transform: rotate(-11deg) scaleY(.84); }
}

// Fier: rechtop en een tikje groter, met een vrolijk wipje.
.fier .leaves {
  transform-box: fill-box;
  transform-origin: 50% 100%;
  transform: scale(1.06);
}

.fier.sway .leaves { animation: proud 2.6s ease-in-out infinite; }

@keyframes proud {
  0%, 100% { transform: scale(1.06) translateY(0); }
  50% { transform: scale(1.08) translateY(-2px); }
}

// Slaapstand: gedimd en wat blauwer, de blaadjes iets toegevouwen, en een zzz.
// De pot en de blaadjes in het donker: een blauwige schaduw erover.
.asleep .leaves, .asleep .pot-shade { opacity: .78; }

.asleep .leaves { transform-box: fill-box; transform-origin: 50% 100%; transform: scaleX(.9) scaleY(.95); animation: breathe 4s ease-in-out infinite; }

@keyframes breathe {
  0%, 100% { transform: scaleX(.9) scaleY(.95); }
  50% { transform: scaleX(.92) scaleY(.97); }
}

.z {
  fill: #ffffff;
  font-size: 11px;
  font-weight: 900;
  opacity: 0;
  animation: float-z 3s ease-in-out infinite;
}

.z2 { font-size: 14px; animation-delay: .6s; }
.z3 { font-size: 18px; animation-delay: 1.2s; }

@keyframes float-z {
  0% { opacity: 0; transform: translate(0, 4px); }
  30% { opacity: 1; }
  100% { opacity: 0; transform: translate(4px, -6px); }
}

@media (prefers-reduced-motion: reduce) {
  .sway .leaves, .dorstig.sway .leaves, .fier.sway .leaves, .asleep .leaves { animation: none; }
  .z { animation: none; opacity: 1; }
}
</style>
