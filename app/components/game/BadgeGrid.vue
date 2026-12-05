<template>
  <ul ref="list" class="badges">
    <li
      v-for="badge in badgeDefinitions"
      :key="badge.id"
      class="badge-item"
      :class="[badge.pastel, { locked: !earned.includes(badge.id), fresh: fresh.includes(badge.id), flipped: fresh.includes(badge.id) && revealed }]"
      :style="{ '--n': Math.max(0, fresh.indexOf(badge.id)) }"
    >
      <span v-if="earned.includes(badge.id)" class="shine" aria-hidden="true" />
      <span class="medal">
        <component :is="icons[badge.id]" :size="24" aria-hidden="true" />
      </span>
      <p class="badge-title">{{ t(badge.title) }}</p>
      <p class="badge-text">{{ t(badge.description) }}</p>
      <span class="badge-xp">{{ earned.includes(badge.id) ? t('Behaald') : `+${badge.xp} XP` }}</span>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { onBeforeUnmount, onMounted, ref, type Component } from 'vue'
import {
  Milestone,
  CalendarCheck, Crown, Droplets, Flame, Footprints, Gem, HandCoins, Leaf, Moon, NotebookPen, Ruler, Shield, ShieldCheck, Sparkles, Target,
} from '@lucide/vue'
import { badgeDefinitions, type BadgeId } from '~/utils/game'

const props = defineProps<{ earned: BadgeId[] }>()

/**
 * Badges die je nog niet zag, draaien om met een glinster zodra je ernaartoe scrolt.
 * Welke je al zag, onthouden we op dit toestel.
 */
const SEEN_KEY = 'kuza:badges-seen'
const list = ref<HTMLElement | null>(null)
const fresh = ref<BadgeId[]>([])
const revealed = ref(false)
let observer: IntersectionObserver | undefined

function readSeen(): BadgeId[] {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]') as BadgeId[]
  }
  catch {
    return []
  }
}

function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify([...new Set([...readSeen(), ...props.earned])]))
  }
  catch {
    // Geen opslag (privémodus): dan draaien ze de volgende keer opnieuw om.
  }
}

onMounted(() => {
  const seen = readSeen()

  fresh.value = props.earned.filter(id => !seen.includes(id))

  if (fresh.value.length === 0 || !list.value || typeof IntersectionObserver === 'undefined') {
    revealed.value = true
    markSeen()

    return
  }

  observer = new IntersectionObserver((entries) => {
    if (!entries.some(entry => entry.isIntersecting)) return
    revealed.value = true
    markSeen()
    observer?.disconnect()
  }, { threshold: 0.25 })

  observer.observe(list.value)
})

onBeforeUnmount(() => observer?.disconnect())

const icons: Record<BadgeId, Component> = {
  'eerste-maand': Footprints,
  'eerste-storting': HandCoins,
  'drie-doelen': Sparkles,
  'buffer-half': Shield,
  'buffer-vol': ShieldCheck,
  'halfweg': Milestone,
  'doel-bereikt': Target,
  'reeks-3': Flame,
  'reeks-6': Crown,
  'spaarquote-20': Gem,
  'zuinig': Leaf,
  'perfecte-maand': CalendarCheck,
  'boekhouder': NotebookPen,
  'binnen-de-lijntjes': Ruler,
  'stille-week': Moon,
  'trouwe-tuinier': Droplets,
}
</script>

<style scoped lang="scss">
.badges {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(10.5rem, 1fr));
  gap: .8rem;

  @include mobile { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .6rem; }
}

.badge-item {
  position: relative;
  overflow: hidden;
  display: grid;
  justify-items: center;
  align-content: start;
  gap: .3rem;
  padding: 1rem .75rem;
  border: 1px solid var(--edge);
  border-radius: 1.1rem;
  background: color-mix(in srgb, var(--fill) 35%, var(--surface));
  text-align: center;
  transition: transform .18s ease;

  &:hover { transform: translateY(-2px); }

  &.locked {
    border-style: dashed;
    border-color: var(--line-strong);
    background: var(--surface-soft);

    .medal { color: var(--ink-faint); background: var(--track); box-shadow: 0 3px 0 var(--line-strong); filter: grayscale(1); }
    .badge-title { color: var(--ink-soft); }
  }
}

// Nieuw behaald: eerst de achterkant, dan draait hij om.
.badge-item.fresh:not(.flipped) {
  transform: rotateY(90deg);
}

.badge-item.fresh.flipped {
  animation: flip .8s cubic-bezier(.3, 1.4, .5, 1) both;
  animation-delay: calc(var(--n, 0) * 120ms);

  .shine { animation: shine 1.1s ease-out .6s both; }
  .medal { animation: medal-pop .6s cubic-bezier(.3, 1.8, .5, 1) .5s both; }
}

@keyframes flip {
  0% { transform: perspective(600px) rotateY(180deg) scale(.9); }
  100% { transform: perspective(600px) rotateY(0) scale(1); }
}

@keyframes medal-pop {
  0% { transform: scale(.6); }
  100% { transform: scale(1); }
}

// Een glinster die over de badge schuift; ook als je hem aanraakt.
.shine {
  position: absolute;
  inset: -50% auto -50% -60%;
  width: 40%;
  background: linear-gradient(100deg, transparent, rgb(255 255 255 / .75), transparent);
  transform: translateX(-100%) rotate(12deg);
  pointer-events: none;
}

.badge-item:not(.locked):hover .shine,
.badge-item:not(.locked):active .shine { animation: shine .9s ease-out; }

@keyframes shine {
  from { transform: translateX(0) rotate(12deg); }
  to { transform: translateX(480%) rotate(12deg); }
}

@media (prefers-reduced-motion: reduce) {
  .badge-item.fresh:not(.flipped) { transform: none; }
  .badge-item.fresh.flipped, .shine, .medal { animation: none !important; }
}

.medal {
  @include icon-tile(3.2rem);
  margin-bottom: .2rem;
  border-radius: 50%;
}

.badge-title { font-size: .92rem; font-weight: 800; }

.badge-text { color: var(--ink-faint); font-size: .76rem; line-height: 1.35; }

.badge-xp {
  margin-top: .2rem;
  padding: .1rem .5rem;
  border-radius: 999px;
  background: var(--surface);
  font-size: .7rem;
  font-weight: 800;
}
</style>
