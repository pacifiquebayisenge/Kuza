<template>
  <div class="xp-layer" aria-hidden="true">
    <span v-for="chip in chips" :key="chip.id" :ref="el => start(el as HTMLElement | null, chip)" class="xp-chip">+{{ chip.xp }} XP</span>
    <span v-for="leaf in leaves" :key="leaf.id" class="leaf" :style="leaf.style" />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useBudgetStore } from '~/stores/budget'

/**
 * Wanneer je XP verdient (een quest voltooid, een badge behaald), vliegt er een "+XP"-label
 * van waar je tikte naar je level bovenaan. Gaat het level omhoog, dan dwarrelen er blaadjes.
 */
const emit = defineEmits<{ landed: [] }>()

interface Chip { id: number, xp: number, x: number, y: number, started?: boolean }

const store = useBudgetStore()
const chips = ref<Chip[]>([])
const leaves = ref<{ id: number, style: Record<string, string> }[]>([])

let nextId = 0
let lastPointer: { x: number, y: number } | null = null
let baseline = { xp: store.progress.xp, level: store.progress.level.level, loads: store.loadCount }
let readyAt = 0

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true

function target(): DOMRect | null {
  return document.querySelector('.level-chip')?.getBoundingClientRect() ?? null
}

function trackPointer(event: PointerEvent) {
  lastPointer = { x: event.clientX, y: event.clientY }
}

/** Laat een label in een boogje naar het level vliegen. */
function start(el: HTMLElement | null, chip: Chip) {
  if (!el || chip.started) return
  chip.started = true
  const to = target()

  if (!to) {
    chips.value = chips.value.filter(c => c.id !== chip.id)

    return
  }

  el.style.left = `${chip.x}px`
  el.style.top = `${chip.y}px`
  const dx = to.left + to.width / 2 - chip.x
  const dy = to.top + to.height / 2 - chip.y

  const animation = el.animate([
    { transform: 'translate(-50%, -50%) scale(.6)', opacity: 0 },
    { transform: 'translate(-50%, -150%) scale(1.15)', opacity: 1, offset: 0.2 },
    { transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${dy * 0.5 - 60}px)) scale(1)`, opacity: 1, offset: 0.6 },
    { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.4)`, opacity: 0.2 },
  ], { duration: 950, easing: 'cubic-bezier(.45, 0, .3, 1)', fill: 'forwards' })

  animation.onfinish = () => {
    chips.value = chips.value.filter(c => c.id !== chip.id)
    emit('landed')
  }
}

const leafColors = ['#9fdcbf', '#c8f0dd', '#6fbf98', '#cbb5f0', '#f3b0b8']

/** Blaadjes die rond je level opwaaien. */
function leafBurst() {
  const to = target()

  if (!to) return
  const x = to.left + to.width / 2
  const y = to.top + to.height / 2

  leaves.value = Array.from({ length: 14 }, (_, i) => {
    const angle = (i / 14) * Math.PI * 2
    const distance = 50 + (i % 3) * 22

    return {
      id: nextId++,
      style: {
        'left': `${x}px`,
        'top': `${y}px`,
        'background': leafColors[i % leafColors.length]!,
        '--dx': `${Math.cos(angle) * distance}px`,
        '--dy': `${Math.sin(angle) * distance + 40}px`,
        '--r': `${i * 47}deg`,
        'animationDelay': `${(i % 4) * 40}ms`,
      },
    }
  })

  setTimeout(() => (leaves.value = []), 1500)
}

watch(() => [store.progress.xp, store.progress.level.level, store.loadCount] as const, ([xp, level, loads]) => {
  const gained = xp - baseline.xp
  const levelUp = level > baseline.level
  const fresh = loads !== baseline.loads || performance.now() < readyAt

  baseline = { xp, level, loads }
  if (fresh || gained <= 0 || reducedMotion()) return

  const point = lastPointer ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 }

  chips.value.push({ id: nextId++, xp: gained, x: point.x, y: point.y })
  if (levelUp) setTimeout(leafBurst, 950)
})

onMounted(() => {
  // Bij het opstarten (gegevens laden, vaste kosten bijwerken) springt de XP ook: dat vieren we niet.
  readyAt = performance.now() + 2500
  window.addEventListener('pointerdown', trackPointer, true)
})

onBeforeUnmount(() => window.removeEventListener('pointerdown', trackPointer, true))
</script>

<style scoped lang="scss">
.xp-layer { position: fixed; inset: 0; z-index: 70; pointer-events: none; }

.xp-chip {
  position: fixed;
  padding: .3rem .65rem;
  border: 1px solid var(--lavender-edge);
  border-radius: 999px;
  background: var(--lavender);
  box-shadow: 0 3px 0 var(--lavender-edge), 0 8px 20px var(--shadow);
  color: var(--ink);
  font-size: .9rem;
  font-weight: 850;
  white-space: nowrap;
  opacity: 0;
}

.leaf {
  position: fixed;
  width: .7rem;
  height: 1rem;
  border-radius: 0 100% 0 100%;
  animation: leaf 1.2s cubic-bezier(.2, .8, .4, 1) forwards;
}

@keyframes leaf {
  0% { opacity: 1; transform: translate(-50%, -50%) rotate(0) scale(.4); }
  100% { opacity: 0; transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) rotate(var(--r)) scale(1); }
}
</style>
