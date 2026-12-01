<template>
  <div class="shell">
    <header class="site-header">
      <div class="site-header-inner">
        <NuxtLink to="/" class="brand" aria-label="Kuza, naar het overzicht">
          <span class="brand-icon lavender"><Sprout :size="20" aria-hidden="true" /></span>
          Kuza
        </NuxtLink>

        <nav class="main-nav" aria-label="Hoofdmenu">
          <NuxtLink v-for="link in links" :key="link.to" :to="link.to" class="nav-link">
            <component :is="link.icon" :size="17" aria-hidden="true" />
            <span>{{ link.label }}</span>
          </NuxtLink>
        </nav>

        <NuxtLink to="/instellingen" class="user-chip" :aria-label="`Profiel van ${store.fullName}`">
          <span class="user-avatar peach">{{ initials }}</span>
          <span class="user-name">{{ store.fullName }}</span>
        </NuxtLink>
      </div>
    </header>

    <main class="page">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { LayoutDashboard, PiggyBank, ReceiptText, Settings, Sprout, Wallet } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'

const store = useBudgetStore()

const links = [
  { to: '/', label: 'Overzicht', icon: LayoutDashboard },
  { to: '/inkomsten', label: 'Inkomsten', icon: Wallet },
  { to: '/uitgaven', label: 'Kosten', icon: ReceiptText },
  { to: '/sparen', label: 'Sparen', icon: PiggyBank },
  { to: '/instellingen', label: 'Instellingen', icon: Settings },
]

const initials = computed(() =>
  `${store.profile.firstName.charAt(0)}${store.profile.lastName.charAt(0)}`.toUpperCase() || '?',
)
</script>

<style scoped lang="scss">
.site-header {
  position: sticky;
  top: 0;
  z-index: 20;
  border-bottom: 1px solid var(--line);
  background: rgb(255 253 253 / 92%);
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

.main-nav {
  display: flex;
  gap: .3rem;
}

.nav-link {
  display: flex;
  align-items: center;
  gap: .45rem;
  padding: .5rem .8rem;
  border-radius: $radius-small;
  color: var(--ink-soft);
  font-weight: 700;
  transition: background .18s ease, color .18s ease;

  &:hover { background: #f4effa; color: var(--ink); }

  &.router-link-exact-active {
    color: var(--ink);
    background: var(--lavender);
    box-shadow: 0 3px 0 var(--lavender-edge);
  }
}

.user-chip {
  display: flex;
  align-items: center;
  gap: .55rem;
  font-weight: 700;
}

.user-avatar {
  @include icon-tile(2.3rem);
  border-radius: 50%;
  font-size: .8rem;
  font-weight: 800;
}

.page {
  max-width: 80rem;
  margin: auto;
  padding: clamp(1rem, 3vw, 2.25rem) clamp(1rem, 4vw, 3rem) 6rem;
}

@include tablet {
  .user-name { display: none; }
}

@include mobile {
  // backdrop-filter zou de vaste menubalk onderaan aan de header vastpinnen.
  .site-header { backdrop-filter: none; background: var(--surface); }

  .main-nav {
    position: fixed;
    inset: auto .6rem .6rem;
    justify-content: space-around;
    padding: .4rem;
    border: 1px solid var(--line);
    border-radius: 1.1rem;
    background: var(--surface);
    box-shadow: 0 6px 20px rgb(75 74 92 / 12%);
  }

  .nav-link {
    flex-direction: column;
    gap: .15rem;
    padding: .4rem .5rem;
    font-size: .68rem;
  }
}
</style>
