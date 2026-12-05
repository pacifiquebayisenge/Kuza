<template>
  <Teleport to="body">
    <Transition name="story">
      <div v-if="open" class="story" :class="slide.tone" role="dialog" aria-modal="true" :aria-label="t('Maandverhaal van {maand}', { maand: monthName })" @keydown.esc="close" @keydown.right="next" @keydown.left="previous">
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
              <GameSavingsJar v-else-if="slide.visual === 'jar'" :percent="Math.min(100, report.savingsRate)" color="#9fdcbf" :saved="report.saved" label="" />
              <span v-else-if="slide.visual === 'emoji'" class="emoji">{{ slide.emoji }}</span>
            </div>

            <p v-if="slide.amount !== undefined" class="big money">{{ slide.money ? formatEuro(counter) : formatNumber(counter, 0) }}</p>
            <h2 class="title">{{ slide.title }}</h2>
            <p v-if="slide.body" class="body">{{ slide.body }}</p>
          </section>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { X } from '@lucide/vue'
import { useCountUp } from '~/composables/useCountUp'
import { useBudgetStore } from '~/stores/budget'
import { formatEuro, formatMonth, formatMonthTitle, formatNumber, formatPercent } from '~/utils/format'
import { spendCalendar } from '~/utils/game'
import { t, tn } from '~/utils/i18n'
import { shiftMonth } from '~/utils/months'
import { monthReport } from '~/utils/report'
import { isoDay } from '~/utils/transactions'

/**
 * Je maand als een kort verhaal in kaartjes: wat binnenkwam, wat je spaarde,
 * waar het meeste naartoe ging, je stille dagen en je XP.
 */
const props = defineProps<{ month: string }>()
const open = defineModel<boolean>('open', { default: false })

const DURATION = 5000

const store = useBudgetStore()
const report = computed(() => monthReport(store.state, props.month, new Date()))
const monthName = computed(() => formatMonth(props.month))
const current = ref(0)
const paused = ref(false)
const closeButton = ref<HTMLButtonElement | null>(null)

const quietDays = computed(() => spendCalendar(store.state, props.month, isoDay()).filter(d => d.state === 'vrij').length)

interface Slide {
  id: string
  tone: 'lavender' | 'mint' | 'peach' | 'sky' | 'butter' | 'rose'
  kicker: string
  title: string
  body?: string
  amount?: number
  money?: boolean
  visual?: 'plant' | 'jar' | 'emoji'
  emoji?: string
}

const slides = computed<Slide[]>(() => {
  const r = report.value

  const list: Slide[] = [
    { id: 'intro', tone: 'lavender', kicker: t('Je maandverhaal'), title: t('{maand} zit erop!', { maand: formatMonthTitle(props.month) }), body: t('Even terugkijken? Tik om verder te gaan.'), visual: 'plant' },
    { id: 'inkomen', tone: 'sky', kicker: t('Binnengekomen'), title: t('Zoveel verdiende je'), body: r.previous ? diffText(r.income - r.previous.income) : undefined, amount: r.income, money: true },
    { id: 'gespaard', tone: 'mint', kicker: t('Gespaard'), title: r.saved > 0 ? t('{pct} van je inkomen ging je spaarpot in', { pct: formatPercent(r.savingsRate) }) : t('Deze maand ging er niets naar je spaarpot'), body: r.saved >= r.plannedSavings && r.saved > 0 ? t('Je haalde je spaarplan. Knap!') : undefined, amount: r.saved, money: true, visual: 'jar' },
  ]

  if (r.topCategory) {
    list.push({ id: 'top', tone: 'peach', kicker: t('Grootste kostenpost'), title: r.topCategory.label, body: t('Daar ging het meeste naartoe.'), amount: r.topCategory.amount, money: true })
  }

  if (r.logged) {
    list.push({ id: 'stil', tone: 'butter', kicker: t('Stille dagen'), title: tn(quietDays.value, 'dag zonder uitgaves', 'dagen zonder uitgaves'), body: quietDays.value >= 10 ? t('Je portemonnee had af en toe vakantie.') : t('Elke stille dag telt.'), amount: quietDays.value, visual: 'emoji', emoji: '🌙' })
  }

  list.push(
    { id: 'xp', tone: 'lavender', kicker: t('Je plantje groeide'), title: t('XP verdiend met je quests'), body: t('{done} van {totaal} quests voltooid · nu {level}', { done: r.questsDone, totaal: r.questsTotal, level: store.progress.level.name }), amount: r.questXp, visual: 'plant' },
    { id: 'einde', tone: r.rest >= 0 ? 'mint' : 'rose', kicker: r.rest >= 0 ? t('Over gehouden') : t('Tekort'), title: t('Op naar {maand}!', { maand: formatMonth(shiftMonth(props.month, 1)) }), body: r.rest >= 0 ? t('Dit hield je over na je uitgaves en sparen.') : t('Je gaf meer uit dan er binnenkwam. Volgende maand beter!'), amount: Math.abs(r.rest), money: true, visual: 'emoji', emoji: r.rest >= 0 ? '🌱' : '🌧️' },
  )

  return list
})

const slide = computed(() => slides.value[current.value] ?? slides.value[0]!)
const counter = useCountUp(() => (open.value ? slide.value.amount ?? 0 : 0), 900)

function diffText(diff: number): string {
  if (Math.abs(diff) < 0.5) return t('Net evenveel als vorige maand.')

  return diff > 0 ? t('{bedrag} meer dan vorige maand', { bedrag: formatEuro(diff) }) : t('{bedrag} minder dan vorige maand', { bedrag: formatEuro(-diff) })
}

function next() {
  if (current.value < slides.value.length - 1) current.value++
  else close()
}

function previous() {
  if (current.value > 0) current.value--
}

function close() {
  open.value = false
}

watch(open, async (value) => {
  if (!value) return
  current.value = 0
  await nextTick()
  closeButton.value?.focus()
})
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
  width: 9rem;
  min-height: 1rem;

  :deep(.jar) { width: 7rem; }
}

.emoji { font-size: 5rem; line-height: 1; animation: bob 2.4s ease-in-out infinite; }

.big { font-size: clamp(2.6rem, 12vw, 3.6rem); font-weight: 900; letter-spacing: -.05em; line-height: 1; font-variant-numeric: tabular-nums; }

.title { font-size: 1.45rem; font-weight: 850; line-height: 1.2; }

.body { color: var(--ink-soft); font-size: 1rem; }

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
