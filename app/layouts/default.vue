<template>
  <div class="shell">
    <a href="#inhoud" class="skip-link">{{ t('Naar de inhoud') }}</a>

    <header class="site-header">
      <div class="site-header-inner">
        <NuxtLink to="/" class="brand" :aria-label="t('Kuza, naar het overzicht')">
          <span class="brand-icon lavender"><Sprout :size="20" aria-hidden="true" /></span>
          <span class="brand-name">{{ t('Kuza') }}</span>
        </NuxtLink>

        <nav class="main-nav" :aria-label="t('Hoofdmenu')">
          <NuxtLink v-for="link in links" :key="link.to" :to="link.to" class="nav-link">
            <component :is="link.icon" :size="18" aria-hidden="true" />
            <span>{{ link.label }}</span>
          </NuxtLink>
        </nav>

        <div class="header-end">
          <PrivacyToggle />
          <ThemeToggle />
          <NuxtLink to="/groei" class="level-chip" :aria-label="t('Level {a}: {b}, {c} XP', { a: store.progress.level.level, b: store.progress.level.name, c: store.progress.xp })">
            <span class="level-plant"><GamePlantAvatar :level="store.progress.level.level" :animated="false" /></span>
            <span class="level-text">
              <strong>Lvl {{ store.progress.level.level }}</strong>
              <small>{{ formatNumber(store.progress.xp, 0) }} XP</small>
            </span>
            <span v-if="store.progress.streak.current > 0" class="streak" :title="t('{a} geslaagde maanden op rij', { a: store.progress.streak.current })">
              <Flame :size="14" aria-hidden="true" />{{ store.progress.streak.current }}
            </span>
          </NuxtLink>

          <NuxtLink to="/instellingen" class="user-chip" :aria-label="t('Instellingen en profiel van {a}', { a: store.fullName })">
            <span class="user-avatar peach">{{ initials }}</span>
            <span class="user-name">{{ store.fullName }}</span>
          </NuxtLink>
        </div>
      </div>
    </header>

    <main id="inhoud" class="page">
      <slot />
    </main>

    <LogbookQuickAdd />
    <LogbookSpendToast />
    <ConfirmDialog />
    <GameCelebrationToast />
    <PwaPrompts />
  </div>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed } from 'vue'
import { Flame, LayoutDashboard, NotebookPen, PiggyBank, ReceiptText, Sprout, Wallet } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { formatNumber } from '~/utils/format'

const store = useBudgetStore()

const links = [
  { to: '/', label: t('Overzicht'), icon: LayoutDashboard },
  { to: '/inkomsten', label: t('Inkomsten'), icon: Wallet },
  { to: '/uitgaven', label: t('Kosten'), icon: ReceiptText },
  { to: '/logboek', label: t('Uitgaves'), icon: NotebookPen },
  { to: '/sparen', label: t('Sparen'), icon: PiggyBank },
]

const initials = computed(() =>
  `${store.profile.firstName.charAt(0)}${store.profile.lastName.charAt(0)}`.toUpperCase() || '?',
)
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

.site-header {
  position: sticky;
  top: 0;
  z-index: 20;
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

.brand-icon { @include icon-tile(2.5rem); }

.main-nav { display: flex; gap: .25rem; }

.nav-link {
  display: flex;
  align-items: center;
  gap: .45rem;
  min-height: 2.5rem;
  padding: .5rem .8rem;
  border-radius: $radius-small;
  color: var(--ink-soft);
  font-weight: 700;
  transition: background .18s ease, color .18s ease;

  &:hover { background: var(--track); color: var(--ink); }

  &.router-link-exact-active {
    color: var(--ink);
    background: var(--lavender);
    box-shadow: 0 3px 0 var(--lavender-edge);
  }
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
  // Op de groeipagina toont de chip dat je daar bent, want Groei staat niet meer in het menu.
  &.router-link-active { outline: 2px solid var(--mint-edge); outline-offset: 2px; }
}

.level-plant {
  width: 2.1rem;
  height: 2.1rem;
  padding: .1rem;
  border-radius: .55rem;
  background: var(--surface);
}

.level-text {
  display: grid;
  line-height: 1.05;

  strong { font-size: .84rem; }
  small { color: var(--ink-soft); font-size: .68rem; font-weight: 700; }
}

.streak {
  display: flex;
  align-items: center;
  gap: .1rem;
  padding: .1rem .4rem;
  border-radius: .45rem;
  background: var(--peach);
  font-size: .75rem;
  font-weight: 800;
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

.page {
  max-width: 80rem;
  margin: auto;
  padding: clamp(1rem, 3vw, 2.25rem) clamp(1rem, 4vw, 3rem) 4rem;
}

// Volledige naam alleen als er echt plaats is.
@media (max-width: 1320px) {
  .user-name { display: none; }
}

.level-text small, .user-name { white-space: nowrap; }

@include compact {
  .user-name, .brand-name, .level-text small { display: none; }
  .site-header-inner { gap: .6rem; }
  .main-nav { gap: .1rem; }
  .nav-link { gap: .35rem; padding: .45rem .55rem; font-size: .92rem; }
}

@include tablet {
  .level-text small, .brand-name { display: none; }
  .nav-link { gap: .35rem; font-size: .92rem; }
}

@include narrow {
  // backdrop-filter zou de vaste menubalk onderaan aan de header vastpinnen.
  .site-header { backdrop-filter: none; background: var(--surface); }
  .site-header-inner { min-height: 3.75rem; }
  .brand-name { display: inline; }
  .level-text small { display: block; }

  .main-nav {
    position: fixed;
    inset: auto .5rem calc(.5rem + env(safe-area-inset-bottom));
    z-index: 30;
    justify-content: space-around;
    padding: .35rem;
    border: 1px solid var(--line);
    border-radius: 1.2rem;
    background: var(--surface);
    box-shadow: 0 6px 24px var(--shadow);
  }

  .nav-link {
    flex: 1;
    flex-direction: column;
    justify-content: center;
    gap: .15rem;
    min-height: 3.2rem;
    padding: .35rem .1rem;
    font-size: .64rem;
  }

  .page { padding-bottom: calc(6.5rem + env(safe-area-inset-bottom)); }
}

@include mobile {
  .brand-icon { width: 2.2rem; height: 2.2rem; }
  .streak { display: none; }
}

// Heel smalle telefoons: plaats maken voor het oogje en de thema-knop.
@media (max-width: 380px) {
  .brand-name, .level-text small { display: none !important; }
}
</style>
