<template>
  <Teleport to="body">
    <Transition name="story">
      <div v-if="open" ref="storyEl" class="story" :class="slide.tone" role="dialog" aria-modal="true" :aria-label="label" @keydown.esc="close" @keydown.right="next" @keydown.left="previous">
        <!-- Voortgang bovenaan, zoals bij een verhaal op Instagram -->
        <div class="bars" aria-hidden="true">
          <span v-for="(item, index) in slides" :key="item.id" class="bar">
            <span class="bar-fill" :class="{ done: index < current, active: index === current, paused }" :style="index === current ? { animationDuration: `${DURATION}ms` } : undefined" @animationend="next" />
          </span>
        </div>

        <button ref="closeButton" type="button" class="close" :aria-label="t('Sluiten')" @click="close">
          <X :size="20" aria-hidden="true" />
        </button>

        <!-- Tik links om terug te gaan, rechts om verder te gaan. Ingedrukt houden pauzeert. -->
        <div class="tap-zones" @pointerdown="paused = true" @pointerup="paused = false" @pointerleave="paused = false">
          <button type="button" class="tap prev" :aria-label="t('Vorige')" @click="previous" />
          <button type="button" class="tap next" :aria-label="t('Volgende')" @click="next" />
        </div>

        <Transition name="slide" mode="out-in">
          <section :key="slide.id" class="content" aria-live="polite">
            <p class="kicker">{{ slide.kicker }}</p>

            <div class="visual" aria-hidden="true">
              <GamePlantAvatar v-if="slide.visual === 'plant'" :level="store.progress.level.level" />
              <GameSavingsJar v-else-if="slide.visual === 'jar'" :percent="Math.min(100, slide.jarPercent ?? 0)" color="#9fdcbf" :saved="slide.amount ?? 0" label="" />
              <GameMiniGarden v-else-if="slide.visual === 'garden'" :months="slide.gardenMonths ?? []" />
              <span v-else-if="slide.visual === 'emoji'" class="emoji">{{ slide.emoji }}</span>
            </div>

            <p v-if="slide.amount !== undefined" class="big money">{{ slide.money ? formatEuro(counter) : formatNumber(counter, 0) }}</p>
            <h2 class="title">{{ slide.title }}</h2>
            <p v-if="slide.body" class="body">{{ slide.body }}</p>
            <button v-if="slide.action" type="button" class="btn tactile lavender story-action" @click.stop="runAction(slide.action)">
              {{ slide.action.label }}
            </button>
          </section>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { X } from '@lucide/vue'
import { useCountUp } from '~/composables/useCountUp'
import { useBudgetStore } from '~/stores/budget'
import { formatEuro, formatNumber } from '~/utils/format'
import { t } from '~/utils/i18n'

/** Een kaartje in een verhaal. */
export interface StorySlide {
  id: string
  tone: 'lavender' | 'mint' | 'peach' | 'sky' | 'butter' | 'rose'
  kicker: string
  title: string
  body?: string
  amount?: number
  money?: boolean
  visual?: 'plant' | 'jar' | 'emoji' | 'garden'
  emoji?: string
  jarPercent?: number
  gardenMonths?: string[]
  action?: { label: string, run: () => void }
}

/**
 * Speelt kaartjes af zoals een verhaal op Instagram: tik rechts voor verder, links voor terug,
 * ingedrukt houden pauzeert. Bedragen tellen op.
 */
const props = defineProps<{ slides: StorySlide[], label: string }>()
const open = defineModel<boolean>('open', { default: false })

const DURATION = 5000

const store = useBudgetStore()
const current = ref(0)
const paused = ref(false)
const closeButton = ref<HTMLButtonElement | null>(null)

const slide = computed(() => props.slides[current.value] ?? props.slides[0]!)
const counter = useCountUp(() => (open.value ? slide.value.amount ?? 0 : 0), 900)

function next() {
  if (current.value < props.slides.length - 1) current.value++
  else close()
}

function previous() {
  if (current.value > 0) current.value--
}

function close() {
  open.value = false
}

function runAction(action: NonNullable<StorySlide['action']>) {
  close()
  action.run()
}

watch(open, async (value) => {
  if (!value) {
    restoreBar()

    return
  }

  current.value = 0
  await nextTick()
  closeButton.value?.focus()
  paintBar()
})

/*
 * De statusbalk bovenaan (klok, batterij) kleurt mee met het kaartje. Dat gebeurt via de
 * theme-color van de pagina: Android volgt die meteen, op iPhone hangt het af van de iOS-versie.
 */
const storyEl = ref<HTMLElement | null>(null)
let savedBar: string | null = null

function barMeta(): HTMLMetaElement | null {
  return document.querySelector('meta[name="theme-color"]')
}

/** Een kleur als [r, g, b], via een canvas zodat elke CSS-kleur werkt. */
function rgb(color: string): [number, number, number] | null {
  const context = document.createElement('canvas').getContext('2d')

  if (!context) return null
  context.fillStyle = '#000'
  context.fillStyle = color.trim()
  const value = context.fillStyle

  if (value.startsWith('#')) return [1, 3, 5].map(i => Number.parseInt(value.slice(i, i + 2), 16)) as [number, number, number]
  const match = value.match(/\d+(\.\d+)?/g)

  return match && match.length >= 3 ? [Number(match[0]), Number(match[1]), Number(match[2])] : null
}

/** Zelfde mengsel als de achtergrond van het verhaal: 85 % kaartkleur, 15 % ondergrond. */
function storyColor(element: HTMLElement): string | null {
  const styles = getComputedStyle(element)
  const fill = rgb(styles.getPropertyValue('--fill'))
  const surface = rgb(styles.getPropertyValue('--surface'))

  if (!fill || !surface) return null
  const mixed = fill.map((value, index) => Math.round(value * 0.85 + surface[index]! * 0.15))

  return `#${mixed.map(value => value.toString(16).padStart(2, '0')).join('')}`
}

async function paintBar() {
  await nextTick()
  const meta = barMeta()
  const element = storyEl.value

  if (!meta || !element) return
  if (savedBar === null) savedBar = meta.getAttribute('content')
  const color = storyColor(element)

  if (color) meta.setAttribute('content', color)
}

function restoreBar() {
  const meta = barMeta()

  if (meta && savedBar !== null) meta.setAttribute('content', savedBar)
  savedBar = null
}

watch(current, () => {
  if (open.value) paintBar()
})

onBeforeUnmount(restoreBar)
</script>

<style scoped lang="scss">
.story {
  position: fixed;
  inset: 0;
  z-index: 80;
  display: grid;
  place-items: center;
  padding: calc(env(safe-area-inset-top) + 3.5rem) 1.5rem calc(env(safe-area-inset-bottom) + 2rem);
  background: color-mix(in srgb, var(--fill) 85%, var(--surface));
  color: var(--ink);
  transition: background .5s ease;
  user-select: none;
}

.bars {
  position: absolute;
  top: calc(env(safe-area-inset-top) + .8rem);
  right: 1rem;
  left: 1rem;
  display: flex;
  gap: .3rem;
}

.bar {
  flex: 1;
  height: .25rem;
  overflow: hidden;
  border-radius: 999px;
  background: rgb(63 62 79 / .15);
}

.bar-fill {
  display: block;
  width: 100%;
  height: 100%;
  background: var(--ink);
  transform: scaleX(0);
  transform-origin: left;

  &.done { transform: scaleX(1); }
  &.active { animation: progress linear forwards; }
  &.paused { animation-play-state: paused; }
}

@keyframes progress {
  to { transform: scaleX(1); }
}

.close {
  position: absolute;
  top: calc(env(safe-area-inset-top) + 1.6rem);
  right: 1rem;
  z-index: 2;
  display: grid;
  place-items: center;
  width: 2.4rem;
  height: 2.4rem;
  border: 0;
  border-radius: 50%;
  background: rgb(255 255 255 / .6);
  color: var(--ink);
  cursor: pointer;
}

.tap-zones { position: absolute; inset: 0; z-index: 1; display: grid; grid-template-columns: 1fr 2fr; }

.tap { border: 0; background: transparent; cursor: pointer; }

.content {
  position: relative;
  display: grid;
  justify-items: center;
  gap: .6rem;
  max-width: 24rem;
  text-align: center;
  pointer-events: none;
}

.kicker { font-size: .8rem; font-weight: 850; letter-spacing: .08em; text-transform: uppercase; opacity: .7; }

.visual {
  display: grid;
  place-items: center;
  min-width: 9rem;
  min-height: 1rem;

  :deep(.jar) { width: 7rem; }
}

.emoji { font-size: 5rem; line-height: 1; animation: bob 2.4s ease-in-out infinite; }

.big { font-size: clamp(2.6rem, 12vw, 3.6rem); font-weight: 900; letter-spacing: -.05em; line-height: 1; font-variant-numeric: tabular-nums; }

.title { font-size: 1.45rem; font-weight: 850; line-height: 1.2; }

.body { color: var(--ink-soft); font-size: 1rem; }

.story-action { position: relative; z-index: 2; margin-top: .6rem; pointer-events: auto; }

@keyframes bob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-8px); }
}

.story-enter-active, .story-leave-active { transition: opacity .3s ease, transform .3s ease; }
.story-enter-from, .story-leave-to { opacity: 0; transform: scale(.96); }

.slide-enter-active { transition: opacity .35s ease, transform .35s cubic-bezier(.3, 1.4, .5, 1); }
.slide-leave-active { transition: opacity .15s ease; }
.slide-enter-from { opacity: 0; transform: translateY(16px) scale(.97); }
.slide-leave-to { opacity: 0; }

@media (prefers-reduced-motion: reduce) {
  .emoji { animation: none; }
  .slide-enter-active, .story-enter-active { transition: opacity .2s ease; }
  .slide-enter-from, .story-enter-from { transform: none; }
}
</style>
