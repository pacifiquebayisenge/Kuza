<template>
  <div class="shell">
    <a href="#inhoud" class="skip-link">{{ t('Naar de inhoud') }}</a>

    <header class="site-header">
      <div class="site-header-inner">
        <NuxtLink to="/" class="brand" :aria-label="t('Kuza, naar het overzicht')" @click="onBrandTap">
          <span class="brand-icon">
            <Sprout :size="20" aria-hidden="true" />
            <span v-if="seasonMark" class="season-mark" aria-hidden="true">{{ seasonMark }}</span>
          </span>
          <span class="brand-name">{{ t('Kuza') }}</span>
        </NuxtLink>

        <div class="header-end">
          <PrivacyToggle />
          <ThemeToggle />
          <NuxtLink to="/groei" class="level-chip" :class="{ bump: xpBump }" :aria-label="t('Level {a}: {b}, {c} XP', { a: store.progress.level.level, b: store.progress.level.name, c: store.progress.xp })">
            <span class="level-plant" :class="{ watered: xpBump }">
              <GamePlantAvatar :level="store.progress.level.level" :animated="false" :mood="store.mood" :sleeping="sleeping" />
              <span class="drop" aria-hidden="true" />
            </span>
            <span class="level-text">
              <strong>Lvl {{ store.progress.level.level }}</strong>
              <small>{{ formatNumber(store.progress.xp, 0) }} XP</small>
            </span>
          </NuxtLink>

          <NuxtLink to="/instellingen" class="user-chip" :aria-label="store.fullName ? t('Instellingen en profiel van {a}', { a: store.fullName }) : t('Instellingen')">
            <span class="user-avatar peach">
              <template v-if="initials">{{ initials }}</template>
              <UserRound v-else :size="17" aria-hidden="true" />
            </span>
          </NuxtLink>
        </div>
      </div>
    </header>

    <!--
      De inhoud scrollt in dit vak, niet de hele pagina. Safari op iOS 26 verschuift anders
      vaste balken (header en menu) naar het midden van het scherm, zeker nadat het toetsenbord open was.
    -->
    <div ref="scroller" class="scroller">
      <!-- Trek-om-te-verversen (op het overzicht): een plantje dat zichzelf tekent. -->
      <div class="pull" :class="{ dragging }" :style="{ height: `${pull}px` }" aria-hidden="true">
        <PullDrawing :progress="pull / PULL_THRESHOLD" :refreshing="refreshing" />
      </div>
      <p class="sr-only" aria-live="polite">{{ refreshing ? t('Bezig met verversen…') : '' }}</p>
      <main id="inhoud" class="page">
        <slot />
      </main>
    </div>

    <!-- Het menu zweeft onderaan, op elk scherm. Buiten de header, zodat het echt vast blijft staan. -->
    <nav ref="navEl" class="main-nav" :aria-label="t('Hoofdmenu')">
      <!-- Het actieve blokje glijdt als een elastiekje naar de nieuwe pagina. -->
      <span v-if="pill" class="nav-pill" :class="[pill.dir, { ready: pill.ready }]" :style="{ left: `${pill.left}px`, width: `${pill.width}px` }" aria-hidden="true">
        <span :key="currentRoute.path" class="nav-pill-inner" />
      </span>
      <NuxtLink v-for="link in navLinks" :key="link.to" :to="link.to" class="nav-link" :data-to="link.to">
        <component :is="link.icon" :size="20" aria-hidden="true" />
        <span>{{ link.label }}</span>
      </NuxtLink>
    </nav>

    <LogbookQuickAdd />
    <LogbookSpendToast />
    <ConfirmDialog />
    <GameCelebrationToast />
    <GameXpFlyer @landed="onXpLanded" />
    <GameMonthStoryAuto />
    <GameEffects />
    <PwaPrompts />
  </div>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, watchEffect } from 'vue'
import { LayoutDashboard, NotebookPen, PiggyBank, ReceiptText, Sprout, UserRound, Wallet } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { burst, holidayEffect } from '~/utils/effects'
import { formatNumber } from '~/utils/format'
import { PULL_THRESHOLD, usePullToRefresh } from '~/composables/usePullToRefresh'
import { season, sleeping } from '~/utils/season'
import { isoDay } from '~/utils/transactions'

const store = useBudgetStore()

/** In de eenvoudige modus valt Uitgaves weg uit het menu. */
const navLinks = computed(() => links.filter(link => !store.settings.simple || link.to !== '/logboek'))

const links = [
  { to: '/', label: t('Overzicht'), icon: LayoutDashboard },
  { to: '/inkomsten', label: t('Inkomsten'), icon: Wallet },
  { to: '/uitgaven', label: t('Kosten'), icon: ReceiptText },
  { to: '/logboek', label: t('Uitgaves'), icon: NotebookPen },
  { to: '/sparen', label: t('Sparen'), icon: PiggyBank },
]

const initials = computed(() =>
  `${store.profile.firstName.charAt(0)}${store.profile.lastName.charAt(0)}`.toUpperCase(),
)

/** Het vak waarin de inhoud scrollt; bij een andere pagina weer naar boven. */
const scroller = ref<HTMLElement | null>(null)

/** Even oplichten en een druppel op het plantje zodra de XP in je level landt. */
const xpBump = ref(false)
let bumpTimer: ReturnType<typeof setTimeout> | undefined

function onXpLanded() {
  xpBump.value = false
  clearTimeout(bumpTimer)

  requestAnimationFrame(() => {
    xpBump.value = true
    bumpTimer = setTimeout(() => (xpBump.value = false), 900)
  })
}

const currentRoute = useRoute()

/** Positie van het glijdende blokje in het menu onderaan. */
const navEl = ref<HTMLElement | null>(null)
const pill = ref<{ left: number, width: number, dir: 'naar-rechts' | 'naar-links' | '', ready: boolean } | null>(null)

function placePill(animate = true) {
  const link = navEl.value?.querySelector<HTMLElement>(`.nav-link[data-to="${currentRoute.path}"]`)

  if (!link) {
    pill.value = null

    return
  }

  const previous = pill.value
  const left = link.offsetLeft
  const dir = !previous || !animate || previous.left === left ? '' : left > previous.left ? 'naar-rechts' : 'naar-links'

  pill.value = { left, width: link.offsetWidth, dir, ready: Boolean(previous) && animate }
}

watch(() => [currentRoute.path, navLinks.value.length], () => nextTick(() => placePill()))

const onResize = () => placePill(false)

/**
 * Safari schuift de hele pagina omhoog om een invulveld boven het toetsenbord te houden,
 * en zet ze daarna niet altijd terug. Alleen het vak binnenin hoort te scrollen: terug naar boven.
 */
let resetTimer: ReturnType<typeof setTimeout> | undefined

function keepPageInPlace() {
  clearTimeout(resetTimer)

  resetTimer = setTimeout(() => {
    if (window.scrollY !== 0 && !document.activeElement?.matches('input, textarea, select, [contenteditable]')) window.scrollTo(0, 0)
  }, 120)
}

onMounted(() => {
  nextTick(() => placePill(false))
  window.addEventListener('resize', onResize)
  window.visualViewport?.addEventListener('resize', keepPageInPlace)
  document.addEventListener('focusout', keepPageInPlace)
  window.addEventListener('scroll', keepPageInPlace, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  window.visualViewport?.removeEventListener('resize', keepPageInPlace)
  document.removeEventListener('focusout', keepPageInPlace)
  window.removeEventListener('scroll', keepPageInPlace)
})

/** Trek-om-te-verversen op het overzicht: vaste kosten bijwerken en vergelijken met je account. */
const nuxtApp = useNuxtApp()

/** Kaarten aan het schikken? Dan geen trek-om-te-verversen. */
const tileEditing = useTileEditing()

const { pull, refreshing, dragging } = usePullToRefresh(scroller, () => currentRoute.path === '/' && !tileEditing.value, async () => {
  store.syncAuto()
  await (nuxtApp.$refreshSync as (() => Promise<void>) | undefined)?.()
})

/** Het seizoen kleurt de accenten van de app (logo, menu, achtergrond). */
const seasonMark = computed(() => (season.value ? { winter: '❄️', lente: '🌸', zomer: '☀️', herfst: '🍂' }[season.value] : ''))

watchEffect(() => {
  if (typeof document === 'undefined') return
  if (season.value) document.documentElement.dataset.season = season.value
  else delete document.documentElement.dataset.season
})

/** Paaseitje: tik vijf keer snel op het logo en het regent blaadjes. */
let taps: number[] = []

function onBrandTap() {
  const now = Date.now()

  taps = [...taps.filter(at => now - at < 2500), now]

  if (taps.length >= 5) {
    taps = []
    burst('blaadjes')
  }
}

/** Op feestdagen, één keer per dag bij het openen: sneeuw, confetti of paaseitjes. */
const HOLIDAY_KEY = 'kuza:feestdag'

onMounted(() => {
  const day = isoDay()
  const kind = holidayEffect(day)

  try {
    if (!kind || localStorage.getItem(HOLIDAY_KEY) === day) return
    localStorage.setItem(HOLIDAY_KEY, day)
  }
  catch {
    if (!kind) return
  }

  setTimeout(() => burst(kind), 900)
})

watch(() => currentRoute.path, () => {
  scroller.value?.scrollTo({ top: 0 })
})

// Enkel met deze layout: de pagina zelf scrollt niet meer, het vak wel.
useHead({ htmlAttrs: { class: 'inner-scroll' } })
</script>

<style scoped lang="scss">
.skip-link {
  position: absolute;
  top: -3rem;
  left: 1rem;
  z-index: 50;
  padding: .5rem .8rem;
  border-radius: .6rem;
  background: var(--lavender);
  font-weight: 700;

  &:focus { top: .75rem; }
}

.shell {
  // Vast aan het scherm: in Safari (niet als app) kon de hele pagina anders mee wegschuiven,
  // en dan verdween de balk bovenaan.
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
}

.site-header {
  position: relative;
  z-index: 20;
  flex: none;
  border-bottom: 1px solid var(--line);
  background: color-mix(in srgb, var(--surface) 92%, transparent);
  backdrop-filter: blur(8px);
}

.site-header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: $gap;
  max-width: 80rem;
  min-height: 4.5rem;
  margin: auto;
  padding: .6rem clamp(1rem, 4vw, 3rem);
}

.brand {
  display: flex;
  align-items: center;
  gap: .7rem;
  font-size: 1.3rem;
  font-weight: 850;
  letter-spacing: -.04em;
}

.brand-icon {
  @include icon-tile(2.5rem);

  position: relative;
  --fill: var(--season, var(--lavender));
  --edge: var(--season-edge, var(--lavender-edge));
  transition: background .4s ease;
}

// Een klein seizoensteken op het logo.
.season-mark {
  position: absolute;
  right: -.35rem;
  bottom: -.3rem;
  font-size: .8rem;
  line-height: 1;
  filter: drop-shadow(0 1px 1px rgb(0 0 0 / .15));
}

.main-nav {
  position: fixed;
  bottom: calc(1rem + env(safe-area-inset-bottom));
  left: 50%;
  z-index: 30;
  display: flex;
  justify-content: space-around;
  width: min(34rem, calc(100vw - 2rem));
  padding: .35rem;
  border: 1px solid var(--line);
  border-radius: 1.2rem;
  background: var(--surface);
  box-shadow: 0 6px 24px var(--shadow);
  translate: -50% 0;
  // Het elastische blokje mag even uitrekken, maar niet buiten de balk.
  overflow: hidden;
}

.nav-link {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: .2rem;
  min-height: 3.4rem;
  padding: .35rem .2rem;
  border-radius: $radius-small;
  color: var(--ink-soft);
  font-size: .74rem;
  font-weight: 700;
  transition: background .18s ease, color .18s ease;

  &:hover { background: var(--track); color: var(--ink); }

  &.router-link-exact-active { color: var(--ink); }

  &.router-link-exact-active:hover { background: none; }
}

.nav-link { position: relative; z-index: 1; }

.nav-pill {
  position: absolute;
  top: .35rem;
  bottom: .35rem;
  pointer-events: none;

  // Zonder vorige positie (eerste keer laden, ander schermformaat) springt het blokje gewoon op zijn plaats.
  &.ready { transition: left .5s cubic-bezier(.34, 1.25, .5, 1), width .5s cubic-bezier(.34, 1.25, .5, 1); }
}

.nav-pill-inner {
  display: block;
  height: 100%;
  border-radius: $radius-small;
  background: var(--season, var(--lavender));
  box-shadow: 0 3px 0 var(--season-edge, var(--lavender-edge));
}

// Elastiek: onderweg rekt het blokje uit in de looprichting en veert dan terug.
.ready.naar-rechts .nav-pill-inner { transform-origin: left center; animation: kuza-rubber .5s ease-out; }
.ready.naar-links .nav-pill-inner { transform-origin: right center; animation: kuza-rubber .5s ease-out; }

@keyframes kuza-rubber {
  0% { transform: scale(1, 1); }
  30% { transform: scale(1.22, .88); }
  60% { transform: scale(.94, 1.05); }
  80% { transform: scale(1.02, .99); }
  100% { transform: scale(1, 1); }
}

@media (prefers-reduced-motion: reduce) {
  .nav-pill.ready { transition: none; }
  .ready .nav-pill-inner { animation: none; }
}

.header-end { display: flex; align-items: center; gap: .6rem; }

.level-chip {
  display: flex;
  align-items: center;
  gap: .45rem;
  height: 2.5rem;
  padding: .2rem .65rem .2rem .25rem;
  border: 1px solid var(--mint-edge);
  border-radius: $radius-small;
  background: color-mix(in srgb, var(--mint) 45%, var(--surface));
  box-shadow: 0 3px 0 var(--mint-edge);
  transition: transform .18s ease;

  &:hover { transform: translateY(-1px); }
  // Op de groeipagina is de chip iets voller, zonder extra rand: zo zie je dat je daar bent.
  &.router-link-active { background: var(--mint); }
}

.level-chip.bump { animation: chip-bump .5s cubic-bezier(.3, 1.6, .5, 1); }

@keyframes chip-bump {
  0% { transform: scale(1); }
  35% { transform: scale(1.14); }
  100% { transform: scale(1); }
}

.level-plant {
  position: relative;
  width: 2.1rem;
  height: 2.1rem;
  padding: .1rem;
  border-radius: .55rem;
  background: var(--surface);
}

// De druppel valt op het plantje, dat even wiebelt.
.level-plant .drop {
  position: absolute;
  top: -.7rem;
  left: 50%;
  width: .45rem;
  height: .6rem;
  border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
  background: #8fc2f5;
  opacity: 0;
  translate: -50% 0;
  pointer-events: none;
}

.level-plant.watered {
  .drop { animation: drop .55s ease-in; }
  :deep(.plant) { animation: wiggle .7s ease-in-out .35s; transform-origin: 50% 100%; }
}

@keyframes drop {
  0% { opacity: 0; transform: translateY(-.3rem); }
  20% { opacity: 1; }
  80% { opacity: 1; transform: translateY(1rem); }
  100% { opacity: 0; transform: translateY(1.2rem) scale(1.4, .4); }
}

@keyframes wiggle {
  0%, 100% { transform: rotate(0); }
  25% { transform: rotate(-8deg); }
  60% { transform: rotate(6deg); }
}

.level-text {
  display: grid;
  line-height: 1.05;

  strong { font-size: .84rem; }
  small { color: var(--ink-soft); font-size: .68rem; font-weight: 700; }
}

.user-chip {
  display: flex;
  align-items: center;
  gap: .55rem;
  font-weight: 700;
}

.user-avatar {
  @include icon-tile(2.5rem);
  border-radius: $radius-small;
  font-size: .8rem;
  font-weight: 800;
}

.pull {
  display: grid;
  place-items: end center;
  overflow: hidden;
  padding-bottom: .4rem;
  color: var(--ink-faint);
  transition: height .25s cubic-bezier(.3, 1.4, .5, 1);

  // Tijdens het trekken volgt het je vinger meteen; daarna veert het terug.
  &.dragging { transition: none; }
}

.scroller {
  // Relative: absoluut geplaatste elementen (bv. verborgen checkboxen) blijven in het vak
  // en maken de pagina zelf niet hoger dan het scherm.
  position: relative;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior-y: contain;
  -webkit-overflow-scrolling: touch;
}

.page {
  max-width: 80rem;
  margin: auto;
  // Onderaan plaats voor het zwevende menu.
  padding: clamp(1rem, 3vw, 2.25rem) clamp(1rem, 4vw, 3rem) calc(7rem + env(safe-area-inset-bottom));
}

.level-text small { white-space: nowrap; }

@include compact {
  .brand-name, .level-text small { display: none; }
  .site-header-inner { gap: .6rem; }
}

@include tablet {
  .level-text small, .brand-name { display: none; }
}

@include narrow {
  // backdrop-filter zou de vaste menubalk onderaan aan de header vastpinnen.
  .site-header { backdrop-filter: none; background: var(--surface); }
  .site-header-inner { min-height: 3.75rem; }
  .brand-name { display: inline; }
  .level-text small { display: block; }

  // Even breed als de tegels: dezelfde zijmarge als de pagina (zie .page).
  .main-nav {
    bottom: calc(.5rem + env(safe-area-inset-bottom));
    width: calc(100vw - 2 * clamp(1rem, 4vw, 3rem));
  }

  .nav-link {
    min-height: 3.2rem;
    padding: .35rem .1rem;
    font-size: .64rem;
  }
}

@include mobile {
  .brand-icon { width: 2.2rem; height: 2.2rem; }
}

// Heel smalle telefoons: plaats maken voor het oogje en de thema-knop.
@media (max-width: 380px) {
  .brand-name, .level-text small { display: none !important; }
}
</style>
