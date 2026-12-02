<template>
  <section class="explainer" :aria-label="t('Zo werkt Uitgegeven')">
    <div class="side lavender">
      <span class="icon"><ClipboardList :size="18" aria-hidden="true" /></span>
      <div>
        <p class="title">{{ t('Kosten = je plan') }}</p>
        <p class="text">{{ t('Wat je deze maand verwacht uit te geven: huur € 800, boodschappen € 300…') }}</p>
      </div>
    </div>
    <ArrowRight :size="18" class="arrow" aria-hidden="true" />
    <div class="side mint">
      <span class="icon"><Receipt :size="18" aria-hidden="true" /></span>
      <div>
        <p class="title">{{ t('Uitgegeven = wat je echt betaalde') }}</p>
        <p class="text">{{ t('Elk kasticket of elke betaling. Hoort het bij je plan, dan zie je wat er nog over is ("boodschappen: nog € 84"). Iets extra\'s, zoals een etentje, gaat van je vrij te besteden geld af.') }}</p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { ArrowRight, ClipboardList, Receipt } from '@lucide/vue'
</script>

<style scoped lang="scss">
.explainer {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: .7rem;
  margin-bottom: $gap;

  @include mobile {
    grid-template-columns: minmax(0, 1fr);

    .arrow { justify-self: center; transform: rotate(90deg); }
  }
}

.side {
  display: flex;
  align-items: flex-start;
  gap: .7rem;
  height: 100%;
  padding: .8rem .9rem;
  border: 1px solid var(--edge);
  border-radius: 1rem;
  background: color-mix(in srgb, var(--fill) 40%, var(--surface));
}

.icon { @include icon-tile(2.1rem); }

.title { font-weight: 800; }

.text { margin-top: .1rem; color: var(--ink-soft); font-size: .84rem; }

.arrow { color: var(--ink-faint); }
</style>
