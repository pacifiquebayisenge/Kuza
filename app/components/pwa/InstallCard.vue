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

      <div v-else class="steps">
        <p class="steps-title">{{ platformLabel }}</p>
        <ol>
          <li v-for="step in installSteps[platform]" :key="step">{{ t(step) }}</li>
        </ol>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed, onMounted, ref } from 'vue'
import { CircleCheck, Download, Smartphone } from '@lucide/vue'
import { installPlatform, installSteps, isStandalone, type InstallPlatform } from '~/utils/install'

const { $pwa: pwa } = useNuxtApp()

const platform = ref<InstallPlatform>('desktop')
const standalone = ref(false)

onMounted(() => {
  platform.value = installPlatform(navigator.userAgent, navigator.maxTouchPoints)
  standalone.value = isStandalone(window.matchMedia.bind(window), (navigator as Navigator & { standalone?: boolean }).standalone)
})

const installed = computed(() => standalone.value || Boolean(pwa?.isPWAInstalled))
const canPrompt = computed(() => Boolean(pwa?.showInstallPrompt))

const platformLabel = computed(() => ({
  ios: t('Op iPhone of iPad'),
  android: 'Op Android',
  desktop: t('Op je computer (Chrome of Edge)'),
})[platform.value])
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

.steps {
  padding: .8rem .9rem;
  border-radius: .9rem;
  background: var(--surface-soft);
}

.steps-title { margin-bottom: .35rem; font-weight: 750; }

ol {
  display: grid;
  gap: .25rem;
  padding-left: 1.2rem;
  color: var(--ink-soft);
  font-size: .88rem;
  list-style: decimal;
}
</style>
