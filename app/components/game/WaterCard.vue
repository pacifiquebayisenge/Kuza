<template>
  <article class="surface water-card" :class="{ done: store.wateredToday, pouring }">
    <div class="plant-box" aria-hidden="true">
      <span class="can"><Droplets :size="20" /></span>
      <span v-for="n in 4" :key="n" class="drop" :style="{ '--n': n }" />
      <GamePlantAvatar :level="store.progress.level.level" :mood="store.mood" :sleeping="sleeping" />
    </div>

    <div class="text">
      <h2>{{ title }}</h2>
      <p class="muted">{{ moodText }}</p>
      <p v-if="streak.current > 0" class="streak">
        <Flame :size="15" aria-hidden="true" /> {{ tn(streak.current, '{n} dag op rij water gegeven', '{n} dagen op rij water gegeven') }}
      </p>
    </div>

    <button v-if="!store.wateredToday" type="button" class="btn tactile sky water-button" @click="water">
      <Droplets :size="16" aria-hidden="true" /> {{ t('Water geven') }} <small>+{{ WATER_XP }} XP</small>
    </button>
    <p v-else class="done-note"><Check :size="15" aria-hidden="true" /> {{ t('Morgen weer') }}</p>
  </article>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Check, Droplets, Flame } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { sleeping } from '~/utils/season'
import { WATER_XP, wateringStreak } from '~/utils/game'
import { t, tn } from '~/utils/i18n'

/**
 * Elke dag één tik: je plantje water geven, voor een paar XP en een reeks.
 * Het plantje toont meteen ook hoe je ervoor staat.
 */
const store = useBudgetStore()
const pouring = ref(false)

const streak = computed(() => wateringStreak(store.state))

const title = computed(() => (store.wateredToday ? t('Je plantje heeft water gehad') : t('Tijd voor wat water')))

const moodText = computed(() => sleeping.value ? t('Het slaapt. Zachtjes, morgen groeit het verder.') : ({
  dorstig: t('Het hangt wat slap: je hebt bijna niets meer vrij te besteden.'),
  fier: t('Het staat fier rechtop: gisteren gaf je niets uit.'),
  gewoon: t('Het stelt het goed.'),
})[store.mood])

function water() {
  pouring.value = true

  // Eerst de druppels, dan pas de XP: zo vliegt die net als het water landt.
  setTimeout(() => store.waterPlant(), 500)
  setTimeout(() => (pouring.value = false), 1400)
}
</script>

<style scoped lang="scss">
.water-card {
  display: grid;
  grid-template-columns: 4.5rem minmax(0, 1fr);
  align-items: center;
  gap: .4rem 1rem;
}

.plant-box { position: relative; width: 4.5rem; }

.text {
  display: grid;
  gap: .15rem;

  h2 { font-size: 1.02rem; }
  p { font-size: .84rem; }
}

.streak { display: inline-flex; align-items: center; gap: .3rem; color: var(--warning-ink); font-weight: 750; }

.water-button, .done-note { grid-column: 1 / -1; justify-self: stretch; }

.water-button small { margin-left: .2rem; opacity: .7; font-weight: 800; }

.done-note {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: .35rem;
  color: var(--success-ink);
  font-size: .85rem;
  font-weight: 750;
}

// De gieter kantelt boven het plantje en de druppels vallen.
.can {
  position: absolute;
  top: -.3rem;
  right: -.6rem;
  z-index: 1;
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  background: var(--sky);
  color: #3f7fc4;
  opacity: 0;
  transform: rotate(0);
  transition: opacity .2s ease;

  .pouring & { opacity: 1; animation: tilt 1.2s ease-in-out; }
}

.drop {
  position: absolute;
  top: .9rem;
  left: calc(1.6rem + var(--n) * .35rem);
  width: .35rem;
  height: .5rem;
  border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
  background: #8fc2f5;
  opacity: 0;

  .pouring & { animation: fall-drop .7s ease-in calc(.25s + var(--n) * .1s); }
}

.pouring :deep(.plant) { animation: happy .6s cubic-bezier(.3, 1.6, .5, 1) .8s; transform-origin: 50% 100%; }

@keyframes tilt {
  0% { transform: rotate(0); }
  25%, 75% { transform: rotate(-35deg); }
  100% { transform: rotate(0); opacity: 0; }
}

@keyframes fall-drop {
  0% { opacity: 0; transform: translateY(0); }
  20% { opacity: 1; }
  100% { opacity: 0; transform: translateY(2.2rem); }
}

@keyframes happy {
  0% { transform: scale(1); }
  40% { transform: scale(1.12, .92); }
  70% { transform: scale(.96, 1.06); }
  100% { transform: scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .can, .drop, .pouring :deep(.plant) { animation: none !important; }
}
</style>
