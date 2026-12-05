<template>
  <div class="empty-state" :class="{ compact }">
    <svg class="drawing" viewBox="0 0 160 110" aria-hidden="true">
      <ellipse cx="80" cy="100" rx="56" ry="6" fill="var(--track)" />

      <!-- Uitgaves: een tevreden portemonnee waar een mot uit fladdert -->
      <g v-if="drawing === 'uitgaves'" :stroke="ink" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
        <path d="M42 50 H118 Q126 50 126 58 V90 Q126 98 118 98 H42 Q34 98 34 90 V58 Q34 50 42 50 Z" fill="#ffc2ab" />
        <path d="M100 66 H130 V82 H100 Q94 82 94 74 Q94 66 100 66 Z" fill="#ffe1d5" />
        <circle cx="104" cy="74" r="3" :fill="ink" stroke="none" />
        <!-- gezichtje: tevreden gesloten oogjes en blosjes -->
        <path d="M54 70 q5 -5 10 0 M72 70 q5 -5 10 0" fill="none" />
        <path d="M62 80 q6 5 12 0" fill="none" />
        <circle cx="52" cy="80" r="3.5" fill="#f3a0a8" stroke="none" />
        <circle cx="84" cy="80" r="3.5" fill="#f3a0a8" stroke="none" />
        <g class="moth">
          <path d="M80 30 C70 18 58 22 62 32 C64 38 74 36 80 30 Z" fill="#e5d8fa" stroke-width="3" />
          <path d="M80 30 C90 18 102 22 98 32 C96 38 86 36 80 30 Z" fill="#e5d8fa" stroke-width="3" />
          <path d="M80 26 V36" stroke-width="3" />
        </g>
      </g>

      <!-- Inkomsten: een envelop die blij uitkijkt naar je eerste loon -->
      <g v-else-if="drawing === 'inkomsten'" :stroke="ink" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
        <g class="bob">
          <rect x="36" y="36" width="88" height="60" rx="8" fill="#cbb5f0" />
          <path d="M38 40 L80 70 L122 40" fill="none" />
          <circle cx="62" cy="80" r="3.5" :fill="ink" stroke="none" />
          <circle cx="98" cy="80" r="3.5" :fill="ink" stroke="none" />
          <path d="M74 86 q6 5 12 0" fill="none" />
          <circle cx="80" cy="64" r="7" fill="#f3a0a8" stroke-width="3" />
        </g>
        <g class="sparkle" stroke-width="3">
          <path d="M132 26 v10 M127 31 h10" />
          <path d="M24 30 v8 M20 34 h8" />
        </g>
      </g>

      <!-- Kosten: een bonnetje dat ontspannen in de zon ligt -->
      <g v-else-if="drawing === 'kosten'" :stroke="ink" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
        <circle class="sun" cx="126" cy="26" r="11" fill="#ffe39a" />
        <path d="M54 24 H106 V96 l-8.6 -6 l-8.6 6 l-8.6 -6 l-8.6 6 l-8.6 -6 l-8.6 6 Z" fill="#ffffff" />
        <!-- zonnebril en een glimlach -->
        <path d="M62 50 H98" fill="none" />
        <rect x="62" y="48" width="14" height="10" rx="4" :fill="ink" />
        <rect x="84" y="48" width="14" height="10" rx="4" :fill="ink" />
        <path d="M72 70 q8 7 16 0" fill="none" />
      </g>

      <!-- Sparen: een lege pot met één zaadje -->
      <g v-else-if="drawing === 'sparen'" :stroke="ink" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
        <path d="M58 40 H102 Q110 40 110 48 V88 Q110 98 100 98 H60 Q50 98 50 88 V48 Q50 40 58 40 Z" fill="#ffffff" />
        <rect x="56" y="28" width="48" height="12" rx="4" fill="#9fdcbf" />
        <path d="M58 54 V72" stroke="#ffffff" />
        <ellipse class="seed" cx="80" cy="90" rx="6" ry="4" fill="#c9a98a" />
      </g>

      <!-- Tuin en algemeen: een zaadje dat nog slaapt in de grond -->
      <g v-else :stroke="ink" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
        <circle cx="128" cy="24" r="11" fill="#ffe39a" />
        <path d="M22 98 Q80 70 138 98 Z" fill="#c9a98a" />
        <g class="breathe">
          <ellipse cx="80" cy="78" rx="18" ry="13" fill="#e2b07a" />
          <path d="M71 78 q3 3 6 0 M83 78 q3 3 6 0" fill="none" stroke-width="3" />
          <path d="M80 65 V56" fill="none" stroke-width="3" />
          <path d="M80 58 C80 50 86 46 94 46 C94 54 88 58 80 58 Z" fill="#9fdcbf" stroke-width="3" />
        </g>
        <text x="98" y="66" class="zz" stroke="none">z</text>
        <text x="106" y="56" class="zz zz2" stroke="none">z</text>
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

  &.compact { padding: .6rem .5rem; }
}

.drawing { width: 9.5rem; height: auto; margin-bottom: .3rem; }

.title { color: var(--ink); font-weight: 800; }
.text { max-width: 22rem; color: var(--ink-soft); font-size: .88rem; }

// Een klein beetje leven: de mot fladdert, de envelop wipt, de zon draait, het zaadje ademt.
.moth { transform-box: fill-box; transform-origin: center; animation: flutter 2.2s ease-in-out infinite; }
.bob { animation: bob 2.6s ease-in-out infinite; }
.sparkle { animation: twinkle 1.8s ease-in-out infinite; }
.sun { transform-box: fill-box; transform-origin: center; animation: pulse-sun 3s ease-in-out infinite; }
.breathe { transform-box: fill-box; transform-origin: 50% 100%; animation: breathe-seed 3.2s ease-in-out infinite; }
.zz { fill: var(--ink-soft); font-size: 12px; font-weight: 900; animation: float-z 2.6s ease-in-out infinite; }
.zz2 { font-size: 15px; animation-delay: .7s; }
.seed { transform-box: fill-box; transform-origin: center; animation: hop 2.8s ease-in-out infinite; }

@keyframes flutter {
  0%, 100% { transform: translate(0, 0) scaleX(1); }
  25% { transform: translate(-4px, -6px) scaleX(.7); }
  50% { transform: translate(2px, -10px) scaleX(1); }
  75% { transform: translate(6px, -5px) scaleX(.7); }
}

@keyframes bob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
}

@keyframes twinkle {
  0%, 100% { opacity: .3; }
  50% { opacity: 1; }
}

@keyframes pulse-sun {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.12); }
}

@keyframes breathe-seed {
  0%, 100% { transform: scale(1, 1); }
  50% { transform: scale(1.04, .97); }
}

@keyframes float-z {
  0% { opacity: 0; transform: translate(0, 4px); }
  40% { opacity: 1; }
  100% { opacity: 0; transform: translate(4px, -8px); }
}

@keyframes hop {
  0%, 70%, 100% { transform: translateY(0); }
  80% { transform: translateY(-5px); }
}

@media (prefers-reduced-motion: reduce) {
  .moth, .bob, .sparkle, .sun, .breathe, .zz, .seed { animation: none; }
}
</style>
