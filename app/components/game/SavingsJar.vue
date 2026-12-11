<template>
  <svg class="jar" :class="{ dropping, landed }" viewBox="0 0 100 116" role="img" :aria-label="label">
    <defs>
      <clipPath :id="clipId">
        <path d="M22 34 H78 Q86 34 86 44 V98 Q86 110 74 110 H26 Q14 110 14 98 V44 Q14 34 22 34 Z" />
      </clipPath>
    </defs>

    <!-- Muntjes die één voor één in de pot vallen -->
    <template v-if="dropping">
      <g v-for="(coin, index) in coins" :key="index" class="coin" :style="{ animationDelay: `${coin.delay}ms` }">
        <circle :cx="coin.x" cy="6" r="7" fill="#ffd77a" stroke="#d9a93f" stroke-width="2" />
        <path :d="`M${coin.x} 2.5 V9.5`" stroke="#d9a93f" stroke-width="1.6" stroke-linecap="round" />
      </g>
    </template>

    <!-- Glas -->
    <path d="M22 34 H78 Q86 34 86 44 V98 Q86 110 74 110 H26 Q14 110 14 98 V44 Q14 34 22 34 Z" fill="var(--surface)" />

    <!-- Vulling met golfje -->
    <g :clip-path="`url(#${clipId})`">
      <g class="liquid" :style="{ transform: `translateY(${liquidY}px)` }">
        <path class="wave" :fill="color" d="M-100 6 q12.5 -6 25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 V120 H-100 Z" />
        <path class="wave back" :fill="color" opacity=".45" d="M-100 4 q12.5 6 25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 V120 H-100 Z" />
      </g>
      <template v-if="dropping">
        <circle
          v-for="(coin, index) in coins"
          :key="index"
          class="splash"
          :cx="coin.x"
          :cy="splashY"
          r="3"
          fill="#ffffff"
          :style="{ animationDelay: `${coin.delay + COIN_FALL_MS - 80}ms` }"
        />
      </template>
    </g>

    <!-- Rand en deksel -->
    <path d="M22 34 H78 Q86 34 86 44 V98 Q86 110 74 110 H26 Q14 110 14 98 V44 Q14 34 22 34 Z" fill="none" stroke="#4b4a5c" stroke-width="3.5" />
    <rect x="20" y="22" width="60" height="12" rx="4" :fill="color" stroke="#4b4a5c" stroke-width="3.5" />
    <rect x="42" y="25.5" width="16" height="4" rx="2" fill="#4b4a5c" />
    <path d="M24 48 V70" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".7" />

    <text v-if="percent !== null" x="50" y="80" text-anchor="middle" class="pct">{{ Math.round(shownPercent) }}%</text>
  </svg>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import { useCountUp } from '~/composables/useCountUp'

/**
 * Een glazen spaarpot die zich vult. Bij een storting vallen er drie muntjes in, stijgt het niveau
 * rustig met een golfje, telt het percentage mee op en wipt de pot even op. Alles samen ± 3 seconden,
 * zodat je het echt ziet gebeuren.
 */
const props = defineProps<{

  /** 0–100, of null voor een pot zonder doelbedrag. */
  percent: number | null
  color: string
  saved: number
  label: string
}>()

const clipId = `jar-${useId()}`

// Pot zonder doel: half gevuld zodra er iets in zit.
const fill = computed(() => (props.percent === null ? (props.saved > 0 ? 55 : 0) : Math.min(100, Math.max(0, props.percent))))

/** Hoogte van het oppervlak: van de bodem (110) tot net onder de rand (38). */
const shownFill = ref(fill.value)
const liquidY = computed(() => 110 - (shownFill.value / 100) * 72 - 4)

/** Hoelang één muntje valt, en wanneer de volgende start. */
const COIN_FALL_MS = 900

const coins = [
  { x: 46, delay: 0 },
  { x: 54, delay: 380 },
  { x: 50, delay: 760 },
]

/** Hoelang het niveau stijgt (zie `.liquid` in de stijl). */
const RISE_MS = 1800

/** Het niveau begint te stijgen als het eerste muntje het water raakt. */
const RISE_START_MS = COIN_FALL_MS - 150

const dropping = ref(false)

/** Waar de muntjes het water raken: het oude niveau, want het water stijgt pas daarna. */
const splashY = ref(0)
const landed = ref(false)
const timers: ReturnType<typeof setTimeout>[] = []

/** Het percentage in de pot telt mee op met het water. */
const targetPercent = ref(props.percent ?? 0)
const shownPercent = useCountUp(() => targetPercent.value, RISE_MS, { fromValue: true })

function later(ms: number, run: () => void) {
  timers.push(setTimeout(run, ms))
}

function stopAll() {
  timers.splice(0).forEach(clearTimeout)
}

watch(() => props.saved, (now, before) => {
  stopAll()
  landed.value = false

  if (now > before && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    splashY.value = liquidY.value + 4
    dropping.value = true

    later(RISE_START_MS, () => {
      shownFill.value = fill.value
      targetPercent.value = props.percent ?? 0
    })

    later(RISE_START_MS + RISE_MS - 200, () => (landed.value = true))

    later(RISE_START_MS + RISE_MS + 500, () => {
      dropping.value = false
      landed.value = false
    })
  }
  else {
    dropping.value = false
    shownFill.value = fill.value
    targetPercent.value = props.percent ?? 0
  }
})

watch(fill, (value) => {
  if (!dropping.value) shownFill.value = value
})

watch(() => props.percent, (value) => {
  if (!dropping.value) targetPercent.value = value ?? 0
})

onBeforeUnmount(stopAll)
</script>

<style scoped lang="scss">
.jar { display: block; width: 84px; height: auto; flex: none; overflow: visible; }

// Rustig stijgen met een klein overschot op het einde (RISE_MS in het script).
.liquid { transition: transform 1.8s cubic-bezier(.25, 1.15, .45, 1); }

.jar.landed { animation: landed .6s cubic-bezier(.3, 1.6, .5, 1); transform-origin: 50% 100%; }

@keyframes landed {
  0% { transform: scale(1); }
  40% { transform: scale(1.1, .94); }
  70% { transform: scale(.96, 1.05); }
  100% { transform: scale(1); }
}

.wave { animation: wave 3s linear infinite; }
.wave.back { animation-duration: 4.5s; animation-direction: reverse; }

@keyframes wave {
  from { transform: translateX(0); }
  to { transform: translateX(50px); }
}

.pct { fill: #3f3e4f; font-size: 17px; font-weight: 850; }

// Donkere modus: het glas is donker. Lichte cijfers met een donkere rand: leesbaar op glas én water.
:root[data-theme="kuza-dark"] .pct {
  fill: #f1efff;
  stroke: rgb(32 33 66 / .85);
  stroke-width: 3.5px;
  stroke-linejoin: round;
  paint-order: stroke;
}

// Elk muntje hangt even boven de pot, valt dan in het water (COIN_FALL_MS in het script).
.coin {
  opacity: 0;
  transform-box: fill-box;
  transform-origin: center;
  animation: coin .9s cubic-bezier(.55, 0, .85, .55) both;
}

@keyframes coin {
  0% { transform: translateY(-22px) rotate(-25deg); opacity: 0; }
  20% { transform: translateY(-10px) rotate(-10deg); opacity: 1; }
  85% { opacity: 1; }
  100% { transform: translateY(66px) rotate(35deg); opacity: 0; }
}

.splash {
  opacity: 0;
  transform-box: fill-box;
  transform-origin: center;
  animation: splash .7s ease-out forwards;
}

@keyframes splash {
  0% { opacity: .9; transform: scale(.5); }
  100% { opacity: 0; transform: scale(4); }
}

@media (prefers-reduced-motion: reduce) {
  .wave, .liquid, .jar.landed { animation: none; transition: none; }
}
</style>
