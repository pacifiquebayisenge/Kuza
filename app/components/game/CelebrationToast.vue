<template>
  <Transition name="pop">
    <div v-if="current" class="celebration" role="status" aria-live="polite">
      <!-- Sterrennacht: in donkere modus schiet er een vallende ster over het scherm. -->
      <span :key="current.title" class="shooting-star" aria-hidden="true" />
      <div class="confetti" :class="{ big: current.big }" aria-hidden="true">
        <span v-for="piece in pieces" :key="piece.id" :class="{ extra: piece.extra }" :style="piece.style" />
      </div>
      <div class="toast-card">
        <span class="toast-icon" :class="current.pastel"><PartyPopper :size="22" aria-hidden="true" /></span>
        <div class="toast-text">
          <p class="toast-kicker">{{ current.kicker }}</p>
          <p class="toast-title">{{ current.title }}</p>
          <p class="toast-body">{{ current.body }}</p>
        </div>
        <button type="button" class="btn tactile btn-sm subtle btn-square" :aria-label="t('Sluiten')" @click="dismiss">
          <X :size="15" aria-hidden="true" />
        </button>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed, onBeforeUnmount, watch } from 'vue'
import { PartyPopper, X } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { feedback } from '~/utils/feedback'
import { formatEuro, formatMonth } from '~/utils/format'
import { badgeDefinitions, levels } from '~/utils/game'

const store = useBudgetStore()
let timer: ReturnType<typeof setTimeout> | undefined

/** Toont telkens één mijlpaal; de rest volgt na het sluiten. */
const current = computed(() => {
  const id = store.toCelebrate[0]

  if (!id) return null
  const [kind, value, step] = id.split(':')
  const extra = store.toCelebrate.length - 1
  const more = extra > 0 ? ` ${t('(+{n} meer)', { n: extra })}` : ''

  if (kind === 'record') {
    const record = store.records.find(r => r.id === value)

    return { id, kicker: `${t('Nieuw record')}${more}`, title: `🏆 ${record?.title ?? t('Persoonlijk record')}`, body: record ? t('{waarde} in {maand}, beter dan ooit tevoren.', { waarde: record.value, maand: formatMonth(step!) }) : '', pastel: record?.pastel ?? 'butter', big: false }
  }

  if (kind === 'goal') {
    const goal = store.goals.find(g => g.id === value)
    const name = goal?.name ?? t('Je spaarpot')

    if (step === '100') {
      return { id, kicker: `${t('Doel bereikt')}${more}`, title: t('{naam} is vol! 🎉', { naam: name }), body: t('Je spaarde {bedrag} bij elkaar. Tijd om ervan te genieten.', { bedrag: formatEuro(goal?.target ?? 0) }), pastel: goal?.color ?? 'mint', big: true }
    }

    const left = goal ? formatEuro(Math.max(0, goal.target - goal.saved)) : ''
    const cheer = step === '25' ? t('Mooie start!') : step === '50' ? t('Halfweg!') : t('Bijna daar!')

    return { id, kicker: `${t('Mijlpaal {pct} %', { pct: step! })}${more}`, title: `${cheer} ${t('{naam} is voor {pct} % gevuld', { naam: name, pct: step! })}`, body: t('Nog {bedrag} te gaan.', { bedrag: left }), pastel: goal?.color ?? 'mint', big: false }
  }

  if (kind === 'level') {
    const level = levels[Number(value) - 1]

    return { id, kicker: `Level ${value}${more}`, title: t('Je groeide naar {level}!', { level: level ? t(level.name) : t('een nieuw level') }), body: t('Je plant is weer een stukje groter.'), pastel: 'mint', big: false }
  }

  const badge = badgeDefinitions.find(b => b.id === value)

  return { id, kicker: `${t('Nieuwe badge')}${more}`, title: badge ? t(badge.title) : t('Badge behaald'), body: badge ? t(badge.description) : '', pastel: badge?.pastel ?? 'lavender', big: false }
})

const colors = ['#cbb5f0', '#9fdcbf', '#ffc2ab', '#f2d88a', '#a9cdf2', '#f3b0b8']

const pieces = Array.from({ length: 44 }, (_, i) => ({
  id: i,
  style: {
    left: `${(i * 37) % 100}%`,
    background: colors[i % colors.length],
    animationDelay: `${(i % 7) * 0.08}s`,
    transform: `rotate(${i * 29}deg)`,
  },

  // De laatste stukjes verschijnen enkel bij een volle spaarpot.
  extra: i >= 28,
}))

function dismiss() {
  if (current.value) store.markCelebrated([current.value.id])
}

watch(() => current.value?.id, (id) => {
  clearTimeout(timer)

  if (id) {
    timer = setTimeout(dismiss, 6000)
    feedback('celebrate')
  }
}, { immediate: true })

onBeforeUnmount(() => clearTimeout(timer))
</script>

<style scoped lang="scss">
.celebration {
  position: fixed;
  top: 5.25rem;
  right: 1rem;
  z-index: 60;
  width: min(24rem, calc(100vw - 2rem));

  @include narrow { top: auto; right: .75rem; bottom: 5.75rem; left: .75rem; width: auto; }
}

.shooting-star {
  display: none;
  position: fixed;
  top: 12vh;
  left: -10vw;
  width: 7rem;
  height: 2px;
  border-radius: 2px;
  background: linear-gradient(90deg, transparent, rgb(239 224 174 / 90%));
  pointer-events: none;
  transform: rotate(-18deg);

  &::after {
    content: "";
    position: absolute;
    top: -2px;
    right: -2px;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #fff6d6;
  }
}

:global([data-theme="kuza-dark"]) .shooting-star {
  display: block;
  animation: shoot 1.4s ease-out forwards;
}

@keyframes shoot {
  0% { opacity: 0; transform: translate(0, 0) rotate(-18deg); }
  15% { opacity: 1; }
  100% { opacity: 0; transform: translate(120vw, -38vh) rotate(-18deg); }
}

@media (prefers-reduced-motion: reduce) {
  :global([data-theme="kuza-dark"]) .shooting-star { display: none; }
}

.toast-card {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: .8rem;
  padding: .9rem;
  border: 1px solid var(--lavender-edge);
  border-radius: 1.1rem;
  background: var(--surface);
  box-shadow: 0 5px 0 var(--lavender-edge), 0 18px 40px var(--shadow);
}

.toast-icon { @include icon-tile(2.6rem); }

.toast-text { flex: 1; min-width: 0; }

.toast-kicker { color: var(--ink-faint); font-size: .72rem; font-weight: 800; letter-spacing: .04em; text-transform: uppercase; }

.toast-title { font-weight: 800; }

.toast-body { color: var(--ink-soft); font-size: .84rem; }

.confetti {
  position: absolute;
  inset: -1rem 0 auto;
  height: 0;
  pointer-events: none;

  span {
    position: absolute;
    top: 0;
    width: .45rem;
    height: .75rem;
    border-radius: 2px;
    animation: fall 1.4s ease-out forwards;
  }

  span.extra { display: none; }

  &.big span {
    display: block;
    animation-duration: 2.2s;
    animation-iteration-count: 2;
  }
}

@keyframes fall {
  0% { opacity: 1; translate: 0 0; }
  100% { opacity: 0; translate: 0 7rem; rotate: 300deg; }
}

.pop-enter-active, .pop-leave-active { transition: opacity .25s ease, transform .25s ease; }
.pop-enter-from, .pop-leave-to { opacity: 0; transform: translateY(-10px) scale(.97); }
</style>
