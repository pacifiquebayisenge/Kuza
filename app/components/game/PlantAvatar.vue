<template>
  <svg class="plant" :class="{ sway: animated }" viewBox="0 0 120 120" role="img" :aria-label="`Plant op level ${level}`">
    <ellipse cx="60" cy="112" rx="40" ry="5" fill="#e7e3dc" />

    <!-- Woud: drie bomen op een grasheuvel -->
    <g v-if="level >= 9">
      <path d="M8 110 Q60 88 112 110 Z" fill="#dde8e1" stroke="#9db5a6" stroke-width="2" />
      <g v-for="tree in forest" :key="tree.x" class="leaves">
        <rect :x="tree.x - 3" :y="tree.y" width="6" :height="104 - tree.y" rx="3" fill="#c9a98a" />
        <circle :cx="tree.x" :cy="tree.y" :r="tree.r" fill="#7fa58f" stroke="#4f7d68" stroke-width="2" />
        <circle :cx="tree.x - tree.r / 3" :cy="tree.y - tree.r / 3" :r="tree.r / 3" fill="#dde8e1" />
      </g>
      <circle cx="44" cy="40" r="3" fill="#c48a8a" />
      <circle cx="78" cy="30" r="3" fill="#c48a8a" />
    </g>

    <g v-else>
      <!-- Pot -->
      <path d="M34 84 H86 L80 110 H40 Z" fill="#cf8f72" stroke="#cfa48f" stroke-width="2" stroke-linejoin="round" />
      <rect x="30" y="78" width="60" height="10" rx="4" fill="#f1e2d9" stroke="#cfa48f" stroke-width="2" />
      <ellipse cx="60" cy="80" rx="25" ry="3" fill="#b89478" />

      <!-- 1: zaadje -->
      <ellipse v-if="level === 1" cx="60" cy="76" rx="6" ry="4" fill="#c9a98a" stroke="#a6825f" stroke-width="1.5" />

      <!-- 2–4: stengel met blaadjes -->
      <g v-if="level >= 2 && level <= 4" class="leaves">
        <path :d="`M60 79 V${stemTop}`" stroke="#4f7d68" stroke-width="4" stroke-linecap="round" />
        <path :d="`M60 ${stemTop + 6} q-16 -4 -20 -16 q14 0 20 14 Z`" fill="#7fa58f" stroke="#4f7d68" stroke-width="1.5" />
        <path :d="`M60 ${stemTop + 4} q16 -6 20 -18 q-14 0 -20 16 Z`" fill="#dde8e1" stroke="#4f7d68" stroke-width="1.5" />
        <template v-if="level >= 3">
          <path d="M60 62 q-14 -2 -18 -12 q12 0 18 10 Z" fill="#dde8e1" stroke="#4f7d68" stroke-width="1.5" />
        </template>
        <template v-if="level >= 4">
          <path d="M60 56 q14 -2 18 -12 q-12 0 -18 10 Z" fill="#7fa58f" stroke="#4f7d68" stroke-width="1.5" />
        </template>
      </g>

      <!-- 5: struik -->
      <g v-if="level === 5" class="leaves">
        <circle cx="46" cy="66" r="14" fill="#7fa58f" stroke="#4f7d68" stroke-width="2" />
        <circle cx="74" cy="66" r="14" fill="#7fa58f" stroke="#4f7d68" stroke-width="2" />
        <circle cx="60" cy="56" r="17" fill="#dde8e1" stroke="#4f7d68" stroke-width="2" />
      </g>

      <!-- 6–8: boom -->
      <g v-if="level >= 6 && level <= 8" class="leaves">
        <path d="M57 80 V48 h6 V80 Z" fill="#c9a98a" stroke="#a6825f" stroke-width="1.5" />
        <path d="M60 60 l-10 -8" stroke="#a6825f" stroke-width="3" stroke-linecap="round" />
        <circle cx="60" :cy="canopy.y" :r="canopy.r" fill="#7fa58f" stroke="#4f7d68" stroke-width="2" />
        <circle :cx="60 - canopy.r * 0.55" :cy="canopy.y + 8" :r="canopy.r * 0.6" fill="#7fa58f" stroke="#4f7d68" stroke-width="2" />
        <circle :cx="60 + canopy.r * 0.55" :cy="canopy.y + 8" :r="canopy.r * 0.6" fill="#7fa58f" stroke="#4f7d68" stroke-width="2" />
        <circle cx="52" :cy="canopy.y - 6" :r="canopy.r * 0.35" fill="#dde8e1" />
        <template v-if="level === 8">
          <circle v-for="flower in flowers" :key="`${flower.x}-${flower.y}`" :cx="flower.x" :cy="flower.y" r="3.2" fill="#c48a8a" stroke="#cf9f9f" />
        </template>
      </g>
    </g>
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  level: number
  animated?: boolean
}>(), {
  animated: true,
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
</style>
