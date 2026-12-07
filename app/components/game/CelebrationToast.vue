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

/** Levels gaan voor op badges, records en spaarmijlpalen (wachtrij: zie usePop). */
const levelIds = computed(() => store.toCelebrate.filter(id => id.startsWith('level:')))
const otherIds = computed(() => store.toCelebrate.filter(id => !id.startsWith('level:')))
const levelPop = usePop('level', computed(() => levelIds.value.length > 0))
const badgePop = usePop('badge', computed(() => otherIds.value.length > 0))

/** Toont telkens één mijlpaal; de rest volgt na het sluiten. */
const current = computed(() => {
  const id = levelPop.isActive.value ? levelIds.value[0] : badgePop.isActive.value ? otherIds.value[0] : undefined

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

/**
 * Confetti die vóór de melding uit het kaartje springt, even zweeft en dan rustig naar beneden dwarrelt
 * (± 3,5 s). Elk stukje krijgt een eigen richting, hoogte, snelheid en vorm.
 */
const pieces = Array.from({ length: 60 }, (_, i) => {
  const left = (i * 37) % 100
  const spread = (left - 50) / 50

  return {
    id: i,
    style: {
      'left': `${left}%`,
      'width': i % 3 === 0 ? '.55rem' : '.4rem',
      'height': i % 3 === 0 ? '.55rem' : '.8rem',
      'borderRadius': i % 3 === 0 ? '50%' : '2px',
      'background': colors[i % colors.length],
      'animationDelay': `${(i % 9) * 0.07}s`,
      'animationDuration': `${3 + (i % 5) * 0.2}s`,
      '--dx': `${(spread * 5 + ((i % 4) - 1.5)).toFixed(2)}rem`,
      '--up': `${-(3 + (i % 6) * 0.9).toFixed(1)}rem`,
      '--spin': `${(i % 2 ? 1 : -1) * (360 + (i % 5) * 120)}deg`,
    },

    // De laatste stukjes verschijnen enkel bij een volle spaarpot.
    extra: i >= 40,
  }
})

function dismiss() {
  if (!current.value) return
  const { id } = current.value
  const pop = levelPop.isActive.value ? levelPop : badgePop

  pop.next()
  store.markCelebrated([id])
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

// Vóór het kaartje (z-index), zodat de confetti over de melding valt in plaats van erachter.
.confetti {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;

  span {
    position: absolute;
    top: 45%;
    opacity: 0;
    animation-name: burst;
    animation-timing-function: linear;
    animation-fill-mode: both;
  }

  span.extra { display: none; }

  &.big span {
    display: block;
    animation-iteration-count: 2;
  }
}

// Eerst omhoog en opzij uit het kaartje, even hangen, dan zachtjes zwalpend naar beneden.
@keyframes burst {
  0% { opacity: 0; translate: 0 0; rotate: 0deg; scale: .4; animation-timing-function: cubic-bezier(.2, .8, .3, 1); }
  6% { opacity: 1; scale: 1; }
  22% { translate: calc(var(--dx) * .6) var(--up); rotate: calc(var(--spin) * .3); animation-timing-function: ease-in-out; }
  45% { translate: calc(var(--dx) * .8 + .6rem) calc(var(--up) + 2rem); }
  65% { translate: calc(var(--dx) * .9 - .6rem) calc(var(--up) + 5rem); opacity: 1; }
  100% { opacity: 0; translate: var(--dx) calc(var(--up) + 10rem); rotate: var(--spin); }
}

@media (prefers-reduced-motion: reduce) {
  .confetti { display: none; }
}

.pop-enter-active, .pop-leave-active { transition: opacity .25s ease, transform .25s ease; }
.pop-enter-from, .pop-leave-to { opacity: 0; transform: translateY(-10px) scale(.97); }
</style>
