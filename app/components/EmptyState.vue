<template>
  <div class="empty-state" :class="{ compact }">
    <svg class="drawing" viewBox="0 0 160 110" aria-hidden="true">
      <ellipse cx="80" cy="100" rx="56" ry="6" fill="var(--track)" />

      <!-- Uitgaves: een open portemonnee waar een plantje uit groeit -->
      <g v-if="drawing === 'uitgaves'" :stroke="ink" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
        <path d="M40 54 H118 Q124 54 124 60 V92 Q124 98 118 98 H42 Q36 98 36 92 V58 Q36 54 40 54 Z" fill="#ffc2ab" />
        <path d="M40 54 L104 38 Q110 37 111 42 L114 54" fill="#ffe1d5" />
        <rect x="98" y="68" width="30" height="16" rx="6" fill="#ffe1d5" />
        <circle cx="108" cy="76" r="2.5" :fill="ink" stroke="none" />
        <g class="sprout">
          <path d="M66 54 V30" fill="none" />
          <path d="M66 36 C66 24 74 18 88 17 C88 30 80 36 66 36 Z" fill="#9fdcbf" />
          <path d="M66 44 C66 34 59 28 47 27 C47 38 54 44 66 44 Z" fill="#c8f0dd" />
        </g>
      </g>

      <!-- Inkomsten: een gieter die wacht op het eerste druppeltje -->
      <g v-else-if="drawing === 'inkomsten'" :stroke="ink" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
        <path d="M44 52 H96 V90 Q96 96 90 96 H50 Q44 96 44 90 Z" fill="#cbb5f0" />
        <path d="M96 62 L126 42" fill="none" />
        <path d="M122 38 l10 -4 l-2 10 Z" fill="#cbb5f0" />
        <path d="M44 62 C26 62 26 84 44 84" fill="none" />
        <path d="M56 52 C56 38 84 38 84 52" fill="none" />
        <path class="drip" d="M134 52 q4 6 0 9 q-4 -3 0 -9 Z" fill="#8fc2f5" stroke="none" />
      </g>

      <!-- Kosten: een rustig bonnetje met een blaadje -->
      <g v-else-if="drawing === 'kosten'" :stroke="ink" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
        <path d="M56 18 H104 V96 l-8 -6 l-8 6 l-8 -6 l-8 6 l-8 -6 l-8 6 Z" fill="#ffffff" />
        <path d="M66 36 H94 M66 50 H90 M66 64 H84" fill="none" opacity=".35" />
        <path class="sprout" d="M98 30 C98 18 106 12 120 12 C120 24 112 30 98 30 Z" fill="#9fdcbf" />
      </g>

      <!-- Sparen: een lege pot met één zaadje -->
      <g v-else-if="drawing === 'sparen'" :stroke="ink" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
        <path d="M58 40 H102 Q110 40 110 48 V88 Q110 98 100 98 H60 Q50 98 50 88 V48 Q50 40 58 40 Z" fill="#ffffff" />
        <rect x="56" y="28" width="48" height="12" rx="4" fill="#9fdcbf" />
        <path d="M58 54 V72" stroke="#ffffff" />
        <ellipse class="seed" cx="80" cy="90" rx="6" ry="4" fill="#c9a98a" />
      </g>

      <!-- Tuin en algemeen: een zaadje in de grond, met een zonnetje -->
      <g v-else :stroke="ink" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
        <circle cx="120" cy="28" r="12" fill="#ffe39a" />
        <path d="M30 96 Q80 74 130 96 Z" fill="#c9a98a" />
        <g class="sprout">
          <path d="M80 86 V66" fill="none" />
          <path d="M80 72 C80 62 86 56 98 55 C98 66 91 72 80 72 Z" fill="#9fdcbf" />
          <path d="M80 78 C80 70 74 64 64 63 C64 72 70 78 80 78 Z" fill="#c8f0dd" />
        </g>
      </g>
    </svg>

    <p class="title">{{ title }}</p>
    <p v-if="text" class="text">{{ text }}</p>
    <slot />
  </div>
</template>

<script setup lang="ts">

/** Een lege lijst met een tekeningetje en een vriendelijke zin, in plaats van gewoon niets. */
withDefaults(defineProps<{
  drawing?: 'uitgaves' | 'inkomsten' | 'kosten' | 'sparen' | 'tuin'
  title: string
  text?: string
  compact?: boolean
}>(), {
  drawing: 'tuin',
  text: '',
  compact: false,
})

const ink = '#4b4a5c'
</script>

<style scoped lang="scss">
.empty-state {
  display: grid;
  justify-items: center;
  gap: .3rem;
  padding: 1.2rem .5rem;
  text-align: center;

  &.compact { padding: .6rem .5rem; .drawing { width: 7rem; } }
}

.drawing { width: 9.5rem; height: auto; margin-bottom: .3rem; }

.title { color: var(--ink); font-weight: 800; }
.text { max-width: 22rem; color: var(--ink-soft); font-size: .88rem; }

// Een klein beetje leven: het plantje wiegt, de druppel valt, het zaadje wipt.
.sprout { transform-box: fill-box; transform-origin: 50% 100%; animation: sway 3.5s ease-in-out infinite; }
.drip { animation: drip 2.4s ease-in infinite; }
.seed { transform-box: fill-box; transform-origin: center; animation: hop 2.8s ease-in-out infinite; }

@keyframes sway {
  0%, 100% { transform: rotate(-4deg); }
  50% { transform: rotate(4deg); }
}

@keyframes drip {
  0% { opacity: 0; transform: translateY(-4px); }
  20% { opacity: 1; }
  100% { opacity: 0; transform: translateY(30px); }
}

@keyframes hop {
  0%, 70%, 100% { transform: translateY(0); }
  80% { transform: translateY(-5px); }
}

@media (prefers-reduced-motion: reduce) {
  .sprout, .drip, .seed { animation: none; }
}
</style>
