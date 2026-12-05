<template>
<svg class="plant" :style="{ '--i': index }" viewBox="0 0 60 80" aria-hidden="true">
  <!-- Geslaagd: een bloem, elke maand een andere soort en kleur -->
  <g v-if="state === 'ok'" class="grow">
    <g class="sway">
      <path d="M30 78 V40" stroke="#6fbf98" stroke-width="3" stroke-linecap="round" />
      <path d="M30 62 q-12 -2 -15 -12 q10 0 15 10 Z" fill="#9fdcbf" stroke="#6fbf98" stroke-width="1.2" />
      <path d="M30 56 q12 -2 15 -12 q-10 0 -15 10 Z" fill="#c8f0dd" stroke="#6fbf98" stroke-width="1.2" />

      <!-- tulp -->
      <path v-if="kind === 0" d="M20 26 q0 16 10 16 q10 0 10 -16 l-5 5 l-5 -9 l-5 9 Z" :fill="color" :stroke="edge" stroke-width="1.5" stroke-linejoin="round" />
      <!-- madeliefje -->
      <g v-else-if="kind === 1">
        <ellipse v-for="angle in petals" :key="angle" cx="30" cy="24" rx="4" ry="9" :fill="color" :stroke="edge" stroke-width="1" :transform="`rotate(${angle} 30 32)`" />
        <circle cx="30" cy="32" r="5" fill="#f2d88a" stroke="#d9b95c" stroke-width="1" />
      </g>
      <!-- struikje met bessen -->
      <g v-else-if="kind === 2">
        <circle cx="30" cy="32" r="13" fill="#9fdcbf" stroke="#6fbf98" stroke-width="1.5" />
        <circle cx="24" cy="29" r="3" :fill="color" :stroke="edge" />
        <circle cx="35" cy="27" r="3" :fill="color" :stroke="edge" />
        <circle cx="31" cy="37" r="3" :fill="color" :stroke="edge" />
      </g>
      <!-- bolle bloem -->
      <g v-else>
        <circle cx="30" cy="30" r="11" :fill="color" :stroke="edge" stroke-width="1.5" />
        <circle cx="30" cy="30" r="6" fill="#ffffff" opacity=".55" />
      </g>
    </g>
  </g>

  <!-- Tekort: een slap plantje -->
  <g v-else-if="state === 'miss'" class="grow">
    <path d="M30 78 V60 q0 -8 -8 -10" stroke="#b9a58f" stroke-width="3" fill="none" stroke-linecap="round" />
    <path d="M22 50 q-8 2 -10 10 q8 -2 10 -10 Z" fill="#d8cbb8" stroke="#b9a58f" stroke-width="1.2" />
  </g>

  <!-- Lopend: een kiemplantje dat nog groeit -->
  <g v-else-if="state === 'open'" class="grow">
    <g class="sway">
      <path d="M30 78 V60" stroke="#6fbf98" stroke-width="3" stroke-linecap="round" />
      <path d="M30 62 q-9 -2 -11 -9 q7 0 11 8 Z" fill="#c8f0dd" stroke="#6fbf98" stroke-width="1.2" />
      <path d="M30 60 q9 -2 11 -9 q-7 0 -11 8 Z" fill="#9fdcbf" stroke="#6fbf98" stroke-width="1.2" />
    </g>
  </g>
</svg>
</template>

<script setup lang="ts">

/** Eén plantje in je tuin: een bloem (geslaagd), slap (tekort) of een kiemplantje (lopend). */
defineProps<{
  state: 'ok' | 'miss' | 'open' | 'leeg'
  kind: number
  color: string
  edge: string
  index: number
}>()

const petals = [0, 60, 120, 180, 240, 300]
</script>

<style scoped lang="scss">
.plant { width: 100%; max-width: 3.6rem; height: auto; overflow: visible; }

// De plantjes groeien één voor één uit de grond.
.grow {
  transform-box: fill-box;
  transform-origin: 50% 100%;
  animation: grow .6s cubic-bezier(.3, 1.4, .6, 1) both;
  animation-delay: calc(var(--i) * 70ms);
}

.sway {
  transform-box: fill-box;
  transform-origin: 50% 100%;
  animation: sway 4s ease-in-out infinite;
  animation-delay: calc(var(--i) * -0.6s);
}

@keyframes grow {
  from { opacity: 0; transform: scaleY(0) scaleX(.6); }
  to { opacity: 1; transform: none; }
}

@keyframes sway {
  0%, 100% { transform: rotate(-3deg); }
  50% { transform: rotate(3deg); }
}

@media (prefers-reduced-motion: reduce) {
  .grow, .sway { animation: none; }
}
</style>
