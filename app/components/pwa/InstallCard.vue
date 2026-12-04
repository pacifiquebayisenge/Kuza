<template>
  <section class="surface install">
    <h2><span class="icon lavender"><Smartphone :size="18" aria-hidden="true" /></span> {{ t('App installeren') }}</h2>

    <p v-if="installed" class="done">
      <CircleCheck :size="18" aria-hidden="true" /> {{ t('Kuza is geïnstalleerd op dit toestel.') }}
    </p>

    <template v-else>
      <p class="muted">{{ t('Zet Kuza op je beginscherm of bureaublad. Dan opent hij als een gewone app, ook offline.') }}</p>

      <button v-if="canPrompt" type="button" class="btn tactile mint install-btn" @click="pwa?.install()">
        <Download :size="16" aria-hidden="true" /> {{ t('Kuza installeren') }}
      </button>

      <template v-else>
        <div class="tabs" role="tablist" :aria-label="t('Kies je toestel')">
          <button
            v-for="option in platforms"
            :key="option.id"
            type="button"
            role="tab"
            class="tab"
            :class="{ active: shown === option.id }"
            :aria-selected="shown === option.id"
            @click="chosen = option.id"
          >
            <component :is="option.icon" :size="15" aria-hidden="true" /> {{ option.label }}
          </button>
        </div>

        <ol class="guide">
          <li v-for="(step, index) in installGuide[shown]" :key="step.text" class="guide-step">
            <span class="number">{{ index + 1 }}</span>
            <span class="button-look" :class="step.icon">
              <component :is="icons[step.icon]" :size="22" aria-hidden="true" />
              <small v-if="step.button">{{ t(step.button) }}</small>
            </span>
            <span class="step-text">{{ t(step.text) }}</span>
          </li>
        </ol>
      </template>
    </template>
  </section>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed, onMounted, ref } from 'vue'
import { CircleCheck, Compass, Download, EllipsisVertical, House, Monitor, MonitorDown, Share, Smartphone, SquarePlus, TabletSmartphone } from '@lucide/vue'
import { installGuide, installPlatform, isStandalone, type InstallPlatform, type InstallStep } from '~/utils/install'

const { $pwa: pwa } = useNuxtApp()

const platform = ref<InstallPlatform>('desktop')
const standalone = ref(false)

onMounted(() => {
  platform.value = installPlatform(navigator.userAgent, navigator.maxTouchPoints)
  standalone.value = isStandalone(window.matchMedia.bind(window), (navigator as Navigator & { standalone?: boolean }).standalone)
})

const installed = computed(() => standalone.value || Boolean(pwa?.isPWAInstalled))
const canPrompt = computed(() => Boolean(pwa?.showInstallPrompt))

/** Je eigen toestel staat standaard open, maar je kunt de uitleg voor een ander toestel bekijken. */
const chosen = ref<InstallPlatform | null>(null)
const shown = computed(() => chosen.value ?? platform.value)

const platforms = computed(() => [
  { id: 'ios' as const, label: t('iPhone of iPad'), icon: Smartphone },
  { id: 'android' as const, label: 'Android', icon: TabletSmartphone },
  { id: 'desktop' as const, label: t('Computer'), icon: Monitor },
])

/** Het icoon zoals je het op je scherm ziet. */
const icons: Record<InstallStep['icon'], unknown> = {
  safari: Compass,
  share: Share,
  add: SquarePlus,
  menu: EllipsisVertical,
  install: Download,
  monitor: MonitorDown,
  home: House,
}
</script>

<style scoped lang="scss">
.install { display: grid; gap: .8rem; align-content: start; }

h2 {
  display: flex;
  align-items: center;
  gap: .6rem;
  font-size: 1.1rem;
}

.icon { @include icon-tile(2rem); }

.done {
  display: flex;
  align-items: center;
  gap: .45rem;
  padding: .65rem .8rem;
  border-radius: .8rem;
  background: var(--mint);
  font-weight: 700;
}

.install-btn { justify-self: start; }

.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: .4rem;
}

.tab {
  display: inline-flex;
  align-items: center;
  gap: .35rem;
  padding: .35rem .75rem;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
  color: var(--ink-soft);
  font-size: .82rem;
  font-weight: 750;
  cursor: pointer;

  &.active { border-color: var(--lavender-edge, var(--line-strong)); background: var(--lavender); color: var(--ink); }
}

.guide {
  display: grid;
  gap: .55rem;
  padding: .8rem;
  border-radius: .9rem;
  background: var(--surface-soft);
}

.guide-step {
  display: grid;
  grid-template-columns: 1.5rem 4.6rem minmax(0, 1fr);
  align-items: center;
  gap: .7rem;
}

.number {
  display: grid;
  place-items: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 50%;
  background: var(--lavender);
  font-size: .78rem;
  font-weight: 850;
}

// Lijkt op de knop die je op je scherm zoekt.
.button-look {
  display: grid;
  justify-items: center;
  gap: .15rem;
  padding: .5rem .3rem;
  border: 1px solid var(--line);
  border-radius: .8rem;
  background: var(--surface);
  box-shadow: 0 2px 0 var(--line);
  color: #2f7de1;
  text-align: center;

  small { color: var(--ink-soft); font-size: .62rem; font-weight: 750; line-height: 1.15; }

  &.home { color: var(--success-ink); }
}

.step-text { color: var(--ink-soft); font-size: .86rem; line-height: 1.4; }
</style>
