<template>
  <svg class="jar" :class="{ dropping }" viewBox="0 0 100 116" role="img" :aria-label="label">
    <defs>
      <clipPath :id="clipId">
        <path d="M22 34 H78 Q86 34 86 44 V98 Q86 110 74 110 H26 Q14 110 14 98 V44 Q14 34 22 34 Z" />
      </clipPath>
    </defs>

    <!-- Muntje dat in de pot valt -->
    <g v-if="dropping" class="coin">
      <circle cx="50" cy="6" r="7" fill="#ffd77a" stroke="#d9a93f" stroke-width="2" />
      <path d="M50 2.5 V9.5" stroke="#d9a93f" stroke-width="1.6" stroke-linecap="round" />
    </g>

    <!-- Glas -->
    <path d="M22 34 H78 Q86 34 86 44 V98 Q86 110 74 110 H26 Q14 110 14 98 V44 Q14 34 22 34 Z" fill="var(--surface)" />

    <!-- Vulling met golfje -->
    <g :clip-path="`url(#${clipId})`">
      <g class="liquid" :style="{ transform: `translateY(${liquidY}px)` }">
        <path class="wave" :fill="color" d="M-100 6 q12.5 -6 25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 V120 H-100 Z" />
        <path class="wave back" :fill="color" opacity=".45" d="M-100 4 q12.5 6 25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 V120 H-100 Z" />
      </g>
      <circle v-if="dropping" class="splash" cx="50" :cy="liquidY + 4" r="3" fill="#ffffff" />
    </g>

    <!-- Rand en deksel -->
    <path d="M22 34 H78 Q86 34 86 44 V98 Q86 110 74 110 H26 Q14 110 14 98 V44 Q14 34 22 34 Z" fill="none" stroke="#4b4a5c" stroke-width="3.5" />
    <rect x="20" y="22" width="60" height="12" rx="4" :fill="color" stroke="#4b4a5c" stroke-width="3.5" />
    <rect x="42" y="25.5" width="16" height="4" rx="2" fill="#4b4a5c" />
    <path d="M24 48 V70" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".7" />

    <text v-if="percent !== null" x="50" y="80" text-anchor="middle" class="pct">{{ Math.round(percent) }}%</text>
  </svg>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'

/** Een glazen spaarpot die zich vult. Bij een storting valt er een muntje in en stijgt het niveau met een golfje. */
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

const dropping = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

watch(() => props.saved, (now, before) => {
  clearTimeout(timer)

  if (now > before && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    dropping.value = true

    // Het niveau stijgt pas als het muntje in het water valt.
    timer = setTimeout(() => {
      shownFill.value = fill.value
      timer = setTimeout(() => (dropping.value = false), 700)
    }, 450)
  }
  else {
    shownFill.value = fill.value
  }
})

watch(fill, (value) => {
  if (!dropping.value) shownFill.value = value
})

onBeforeUnmount(() => clearTimeout(timer))
</script>

<style scoped lang="scss">
.jar { display: block; width: 84px; height: auto; flex: none; overflow: visible; }

.liquid { transition: transform .9s cubic-bezier(.3, 1.3, .5, 1); }

.wave { animation: wave 3s linear infinite; }
.wave.back { animation-duration: 4.5s; animation-direction: reverse; }

@keyframes wave {
  from { transform: translateX(0); }
  to { transform: translateX(50px); }
}

.pct { fill: #3f3e4f; font-size: 17px; font-weight: 850; }

.coin { animation: coin .5s cubic-bezier(.5, 0, .9, .6) forwards; }

@keyframes coin {
  from { transform: translateY(-14px) rotate(-20deg); opacity: 0; }
  20% { opacity: 1; }
  to { transform: translateY(62px) rotate(30deg); opacity: 0; }
}

.splash {
  opacity: 0;
  transform-box: fill-box;
  transform-origin: center;
  animation: splash .6s ease-out .45s;
}

@keyframes splash {
  0% { opacity: .9; transform: scale(.5); }
  100% { opacity: 0; transform: scale(4); }
}

@media (prefers-reduced-motion: reduce) {
  .wave, .liquid { animation: none; transition: none; }
}
</style>
