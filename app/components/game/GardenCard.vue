<template>
  <section class="surface garden-card">
    <div class="head">
      <h2><Flower2 :size="19" aria-hidden="true" /> {{ t('Je tuin') }}</h2>
      <span class="muted count">{{ tn(bloomCount, '{n} plantje', '{n} plantjes') }}</span>
    </div>
    <p class="muted small">{{ t('Elke geslaagde maand plant een bloem. Een maand met een tekort laat een slap plantje achter.') }}</p>

    <ol v-if="plots.length" class="garden">
      <li v-for="(plot, index) in plots" :key="plot.month" class="plot" :class="plot.state" :style="{ '--i': index }" :title="`${formatMonth(plot.month)}: ${plot.label}`">
        <svg class="plant" viewBox="0 0 60 80" aria-hidden="true">
          <!-- Geslaagd: een bloem, elke maand een andere soort en kleur -->
          <g v-if="plot.state === 'ok'" class="grow">
            <g class="sway">
              <path d="M30 78 V40" stroke="#6fbf98" stroke-width="3" stroke-linecap="round" />
              <path d="M30 62 q-12 -2 -15 -12 q10 0 15 10 Z" fill="#9fdcbf" stroke="#6fbf98" stroke-width="1.2" />
              <path d="M30 56 q12 -2 15 -12 q-10 0 -15 10 Z" fill="#c8f0dd" stroke="#6fbf98" stroke-width="1.2" />

              <!-- tulp -->
              <path v-if="plot.kind === 0" d="M20 26 q0 16 10 16 q10 0 10 -16 l-5 5 l-5 -9 l-5 9 Z" :fill="plot.color" :stroke="plot.edge" stroke-width="1.5" stroke-linejoin="round" />
              <!-- madeliefje -->
              <g v-else-if="plot.kind === 1">
                <ellipse v-for="angle in petals" :key="angle" cx="30" cy="24" rx="4" ry="9" :fill="plot.color" :stroke="plot.edge" stroke-width="1" :transform="`rotate(${angle} 30 32)`" />
                <circle cx="30" cy="32" r="5" fill="#f2d88a" stroke="#d9b95c" stroke-width="1" />
              </g>
              <!-- struikje met bessen -->
              <g v-else-if="plot.kind === 2">
                <circle cx="30" cy="32" r="13" fill="#9fdcbf" stroke="#6fbf98" stroke-width="1.5" />
                <circle cx="24" cy="29" r="3" :fill="plot.color" :stroke="plot.edge" />
                <circle cx="35" cy="27" r="3" :fill="plot.color" :stroke="plot.edge" />
                <circle cx="31" cy="37" r="3" :fill="plot.color" :stroke="plot.edge" />
              </g>
              <!-- bolle bloem -->
              <g v-else>
                <circle cx="30" cy="30" r="11" :fill="plot.color" :stroke="plot.edge" stroke-width="1.5" />
                <circle cx="30" cy="30" r="6" fill="#ffffff" opacity=".55" />
              </g>
            </g>
          </g>

          <!-- Tekort: een slap plantje -->
          <g v-else-if="plot.state === 'miss'" class="grow">
            <path d="M30 78 V60 q0 -8 -8 -10" stroke="#b9a58f" stroke-width="3" fill="none" stroke-linecap="round" />
            <path d="M22 50 q-8 2 -10 10 q8 -2 10 -10 Z" fill="#d8cbb8" stroke="#b9a58f" stroke-width="1.2" />
          </g>

          <!-- Lopend: een kiemplantje dat nog groeit -->
          <g v-else-if="plot.state === 'open'" class="grow">
            <g class="sway">
              <path d="M30 78 V60" stroke="#6fbf98" stroke-width="3" stroke-linecap="round" />
              <path d="M30 62 q-9 -2 -11 -9 q7 0 11 8 Z" fill="#c8f0dd" stroke="#6fbf98" stroke-width="1.2" />
              <path d="M30 60 q9 -2 11 -9 q-7 0 -11 8 Z" fill="#9fdcbf" stroke="#6fbf98" stroke-width="1.2" />
            </g>
          </g>
        </svg>
        <span class="soil" aria-hidden="true" />
        <span class="plot-month">{{ shortMonth(Number(plot.month.slice(5)) - 1) }}</span>
        <span class="sr-only">{{ formatMonth(plot.month) }}: {{ plot.label }}</span>
      </li>
    </ol>
    <p v-else class="muted empty">{{ t('Je tuin is nog leeg. Je eerste maand plant het eerste zaadje.') }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Flower2 } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { formatMonth, shortMonth } from '~/utils/format'
import { monthSucceeded } from '~/utils/game'
import { t, tn } from '~/utils/i18n'
import { shiftMonth } from '~/utils/months'

const store = useBudgetStore()

const palette = [
  { color: '#f3b0b8', edge: '#d98e98' },
  { color: '#cbb5f0', edge: '#a58bd6' },
  { color: '#ffc2ab', edge: '#e39d82' },
  { color: '#a9cdf2', edge: '#7fa9d6' },
  { color: '#f2d88a', edge: '#d1b45e' },
  { color: '#ffffff', edge: '#cfc8da' },
]

const petals = [0, 60, 120, 180, 240, 300]

/** Elke maand vanaf je eerste maand met gegevens tot nu. */
const plots = computed(() => {
  const keys = Object.keys(store.months).filter(key => key <= store.today).sort()
  const first = keys[0]

  if (!first) return []
  const list = []

  for (let month = first; month <= store.today; month = shiftMonth(month, 1)) {
    const index = Number(month.slice(5)) - 1
    const data = store.months[month]
    const look = palette[(index * 5 + Number(month.slice(0, 4))) % palette.length]!
    const kind = (index + Number(month.slice(0, 4))) % 4

    if (monthSucceeded(store.state, month)) list.push({ month, state: 'ok', label: t('geslaagd'), kind, ...look })
    else if (!data && month < store.today) list.push({ month, state: 'leeg', label: t('geen gegevens'), kind, ...look })
    else if (data?.closedAt || month < store.today) list.push({ month, state: 'miss', label: t('met een tekort'), kind, ...look })
    else list.push({ month, state: 'open', label: t('groeit nog'), kind, ...look })
  }

  return list
})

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

.small { font-size: .82rem; }

.garden {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(3.6rem, 1fr));
  gap: .9rem .2rem;
  margin-top: .5rem;
  padding: 1rem .6rem .6rem;
  border-radius: 1rem;
  background: linear-gradient(to bottom, color-mix(in srgb, var(--sky) 45%, var(--surface)), var(--surface) 80%);
}

.plot { position: relative; display: grid; justify-items: center; gap: .15rem; }

.plant { width: 100%; max-width: 3.6rem; height: auto; overflow: visible; }

.soil {
  width: 90%;
  height: .45rem;
  margin-top: -.35rem;
  border-radius: 999px;
  background: #c9a98a;
  opacity: .8;

  .open & { background: repeating-linear-gradient(90deg, #c9a98a 0 5px, transparent 5px 8px); }
}

.plot-month {
  color: var(--ink-faint);
  font-size: .68rem;
  font-weight: 750;

  .open & { color: var(--ink); }
}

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
