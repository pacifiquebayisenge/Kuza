<template>
  <section class="surface garden-card">
    <div class="head">
      <h2><Flower2 :size="19" aria-hidden="true" /> {{ t('Je tuin') }}</h2>
      <span class="muted count">{{ tn(bloomCount, '{n} plantje', '{n} plantjes') }}</span>
    </div>
    <button v-if="plots.length" type="button" class="btn tactile btn-sm lavender year-button" @click="yearOpen = true">
      <Sparkles :size="15" aria-hidden="true" /> {{ t('Jaarverhaal {jaar}', { jaar: storyYear }) }}
    </button>
    <GameYearStory v-model:open="yearOpen" :year="storyYear" />
    <p class="muted small">{{ t('Elke geslaagde maand plant een bloem. Een maand met een tekort laat een slap plantje achter.') }}</p>

    <div v-if="plots.length" class="garden" :class="season">
      <span v-if="seasonLabel" class="season-tag">{{ seasonLabel }}</span>
      <span v-if="season === 'zomer'" class="sun" aria-hidden="true" />
      <div v-if="season" class="particles" aria-hidden="true">
        <span
          v-for="(p, i) in particles"
          :key="i"
          class="particle"
          :style="{ 'left': p.left, 'animationDelay': p.delay, 'animationDuration': p.duration, 'width': p.size, 'height': p.size, '--drift': p.drift }"
        />
      </div>
      <ol class="plots">
      <li v-for="(plot, index) in plots" :key="plot.month" class="plot" :class="plot.state" :style="{ '--i': index }" :title="`${formatMonth(plot.month)}: ${plot.label}`">
        <GameGardenPlant :state="plot.state" :kind="plot.kind" :color="plot.color" :edge="plot.edge" :index="index" />
        <span class="soil" aria-hidden="true" />
        <span class="plot-month">{{ shortMonth(Number(plot.month.slice(5)) - 1) }}</span>
        <span class="sr-only">{{ formatMonth(plot.month) }}: {{ plot.label }}</span>
      </li>
      </ol>
    </div>
    <EmptyState v-else drawing="tuin" compact :title="t('Je tuin is nog leeg')" :text="t('Je eerste maand plant het eerste zaadje.')" />
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Flower2, Sparkles } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { formatMonth, shortMonth } from '~/utils/format'
import { gardenPlots } from '~/utils/garden'
import { gardenSeason } from '~/utils/season'
import { t, tn } from '~/utils/i18n'

const store = useBudgetStore()

/** Elke maand vanaf je eerste maand met gegevens tot nu. */
const plots = computed(() => {
  const first = Object.keys(store.months).filter(key => key <= store.today).sort()[0]

  return first ? gardenPlots(store.state, first, store.today, store.today) : []
})

/** Je jaarverhaal; in januari nog dat van vorig jaar. */
const yearOpen = ref(false)

const storyYear = computed(() => {
  const year = Number(store.today.slice(0, 4))

  return store.today.endsWith('-01') ? year - 1 : year
})

/** De tuin volgt het seizoen: sneeuw, bloesem, zon of vallende blaadjes. */
const season = computed(() => gardenSeason.value)
const seasonLabel = computed(() => (season.value ? { winter: t('Winter'), lente: t('Lente'), zomer: t('Zomer'), herfst: t('Herfst') }[season.value] : ''))

/** Deeltjes voor het seizoen, telkens op een andere plek en met een andere snelheid. */
const particles = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  delay: `${-(i * 0.9) % 9}s`,
  duration: `${7 + (i % 5) * 1.6}s`,
  size: `${0.35 + (i % 3) * 0.15}rem`,
  drift: `${((i % 4) - 1.5) * 18}px`,
}))

const bloomCount = computed(() => plots.value.filter(p => p.state === 'ok').length)
</script>

<style scoped lang="scss">
.garden-card { display: grid; gap: .5rem; }

.head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: .4rem;

  h2 { display: flex; align-items: center; gap: .4rem; font-size: 1.1rem; }
}

.count { font-size: .85rem; font-weight: 650; }

.year-button { justify-self: start; }

.small { font-size: .82rem; }

.garden {
  position: relative;
  overflow: hidden;
  margin-top: .5rem;
  padding: 2.2rem .6rem .6rem;
  border-radius: 1rem;
  --sky-top: color-mix(in srgb, var(--sky) 45%, var(--surface));
  background: linear-gradient(to bottom, var(--sky-top), var(--surface) 80%);

  &.winter { --sky-top: color-mix(in srgb, #cfe3f7 75%, var(--surface)); }
  &.lente { --sky-top: color-mix(in srgb, #ffe0e8 70%, var(--surface)); }
  &.zomer { --sky-top: color-mix(in srgb, #fff0b8 70%, var(--surface)); }
  &.herfst { --sky-top: color-mix(in srgb, #ffd9bf 70%, var(--surface)); }
}

.plots {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(3.6rem, 1fr));
  gap: .9rem .2rem;
}

.season-tag {
  position: absolute;
  top: .6rem;
  left: .8rem;
  z-index: 2;
  padding: .15rem .55rem;
  border-radius: 999px;
  // Ondergrond in de kleur van de kaart: in donkere modus blijft de lichte tekst zo leesbaar.
  background: color-mix(in srgb, var(--surface) 78%, transparent);
  color: var(--ink-soft);
  font-size: .7rem;
  font-weight: 800;
}

.sun {
  position: absolute;
  top: -1.4rem;
  right: -1.4rem;
  width: 5rem;
  height: 5rem;
  border-radius: 50%;
  background: radial-gradient(circle, #ffe08a 45%, rgb(255 224 138 / 0) 70%);
  animation: glow 4s ease-in-out infinite;
}

@keyframes glow {
  0%, 100% { transform: scale(1); opacity: .9; }
  50% { transform: scale(1.12); opacity: 1; }
}

.particles { position: absolute; inset: 0; pointer-events: none; }

.particle {
  position: absolute;
  top: -1rem;
  animation: fall linear infinite;

  // Sneeuw: witte vlokjes.
  .winter & { border-radius: 50%; background: #fff; box-shadow: 0 0 2px rgb(120 150 190 / .5); }
  // Lente: roze bloesemblaadjes.
  .lente & { border-radius: 70% 0 70% 0; background: #f9c3d0; }
  // Herfst: oranje en bruine blaadjes.
  .herfst & { border-radius: 0 80% 0 80%; background: #e9a066; }
  .herfst &:nth-child(3n) { background: #c98a52; }
  // Zomer: af en toe een pluisje.
  .zomer & { border-radius: 50%; background: rgb(255 255 255 / .8); }
  .zomer &:nth-child(2n) { display: none; }
}

@keyframes fall {
  0% { transform: translate(0, 0) rotate(0); opacity: 0; }
  10% { opacity: 1; }
  90% { opacity: 1; }
  100% { transform: translate(var(--drift), 16rem) rotate(240deg); opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .particle, .sun { animation: none; }
  .particle { display: none; }
}

.plot { position: relative; display: grid; justify-items: center; gap: .15rem; }

.soil {
  width: 90%;
  position: relative;
  height: .45rem;
  margin-top: -.35rem;
  border-radius: 999px;
  background: #c9a98a;
  opacity: .8;

  .open & { background: repeating-linear-gradient(90deg, #c9a98a 0 5px, transparent 5px 8px); }

  // In de winter ligt er een laagje sneeuw op de grond.
  .winter &::after {
    position: absolute;
    inset: -.18rem 0 auto;
    height: .3rem;
    border-radius: 999px;
    background: #fff;
    content: "";
  }
}

.plot-month {
  color: var(--ink-faint);
  font-size: .68rem;
  font-weight: 750;

  .open & { color: var(--ink); }
}
</style>
