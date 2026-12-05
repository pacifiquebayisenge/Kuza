<template>
  <section class="surface feedback-card">
    <h2><span class="icon sky"><AudioLines :size="18" aria-hidden="true" /></span> {{ t('Geluid en trillen') }}</h2>

    <label class="switch-row">
      <span>
        <span class="field-label">{{ t('Trillen') }}</span>
        <span class="muted small block">{{ t('Een korte tik bij bevestigen, een maand afsluiten of een badge.') }}</span>
      </span>
      <input type="checkbox" class="toggle toggle-success" :checked="store.settings.haptics" @change="store.updateSettings({ haptics: !store.settings.haptics })">
    </label>

    <label class="switch-row">
      <span>
        <span class="field-label">{{ t('Geluid') }}</span>
        <span class="muted small block">{{ t('Zachte geluidjes bij dezelfde momenten.') }}</span>
      </span>
      <input type="checkbox" class="toggle toggle-success" :checked="store.settings.sound" @change="store.updateSettings({ sound: !store.settings.sound })">
    </label>

    <footer class="try">
      <button type="button" class="btn tactile btn-sm subtle" @click="feedback('confirm')">
        <Check :size="15" aria-hidden="true" /> {{ t('Bevestigen') }}
      </button>
      <button type="button" class="btn tactile btn-sm subtle" @click="feedback('celebrate')">
        <PartyPopper :size="15" aria-hidden="true" /> {{ t('Badge') }}
      </button>
      <button type="button" class="btn tactile btn-sm subtle" @click="feedback('munten')">
        <Coins :size="15" aria-hidden="true" /> {{ t('Muntjes') }}
      </button>
      <button type="button" class="btn tactile btn-sm subtle" @click="feedback('water')">
        <Droplets :size="15" aria-hidden="true" /> {{ t('Water') }}
      </button>
    </footer>
    <p class="muted small">{{ t('Staat "beweging beperken" aan op je toestel, dan trilt Kuza niet. Op iPhone werkt trillen enkel op iOS 18 tot 26.4: Apple schakelde het daarna uit voor web-apps.') }}</p>
  </section>
</template>

<script setup lang="ts">
import { AudioLines, Check, Coins, Droplets, PartyPopper } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { feedback } from '~/utils/feedback'
import { t } from '~/utils/i18n'

const store = useBudgetStore()
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

.feedback-card { display: grid; gap: 1rem; align-content: start; }

h2 { display: flex; align-items: center; gap: .6rem; font-size: 1.1rem; }

.icon { @include icon-tile(2rem); }

.small { font-size: .82rem; line-height: 1.4; }

.block { display: block; margin-top: .15rem; }

.switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  cursor: pointer;

  .toggle { flex: none; }
}

.try { display: flex; flex-wrap: wrap; gap: .5rem; }
</style>
