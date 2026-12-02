<template>
  <section class="surface habits-card">
    <h2><span class="icon butter"><CalendarDays :size="18" aria-hidden="true" /></span> {{ t('Week en privacy') }}</h2>

    <div class="group">
      <p class="field-label">{{ t('Je week begint op') }}</p>
      <div class="segmented" role="radiogroup" :aria-label="t('Eerste dag van de week')">
        <label v-for="option in weekOptions" :key="option.value" class="segment" :class="{ on: store.settings.weekStart === option.value }">
          <input
            type="radio"
            name="week-start"
            class="sr-only"
            :value="option.value"
            :checked="store.settings.weekStart === option.value"
            @change="store.updateSettings({ weekStart: option.value })"
          >
          {{ option.label }}
        </label>
      </div>
      <p class="muted small">{{ t('Bepaalt wat "deze week nog vrij" is.') }}</p>
    </div>

    <label class="switch-row">
      <span>
        <span class="field-label">{{ t('Bedragen verbergen') }}</span>
        <span class="muted small block">{{ t('Toont € ••• in plaats van bedragen, handig op de trein of bij vrienden. Ook via het oogje bovenaan.') }}</span>
      </span>
      <input type="checkbox" class="toggle toggle-success" :checked="store.settings.hideAmounts" @change="store.toggleHideAmounts()">
    </label>
  </section>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { CalendarDays } from '@lucide/vue'
import type { WeekStart } from '~/types/budget'
import { useBudgetStore } from '~/stores/budget'

const store = useBudgetStore()

const weekOptions: Array<{ value: WeekStart, label: string }> = [
  { value: 'maandag', label: t('Maandag') },
  { value: 'zondag', label: t('Zondag') },
]
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

.habits-card { display: grid; gap: 1.1rem; align-content: start; }

h2 { display: flex; align-items: center; gap: .6rem; font-size: 1.1rem; }

.icon { @include icon-tile(2rem); }

.group { display: grid; gap: .45rem; }

.small { font-size: .82rem; line-height: 1.4; }

.block { display: block; margin-top: .15rem; }

.segmented {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: .5rem;
}

.segment {
  padding: .6rem;
  border: 1px solid var(--line-strong);
  border-radius: .8rem;
  background: var(--surface-soft);
  font-size: .9rem;
  font-weight: 750;
  text-align: center;
  cursor: pointer;

  &.on {
    border-color: var(--butter-edge);
    background: var(--butter);
    box-shadow: 0 3px 0 var(--butter-edge);
    color: var(--btn-ink, var(--ink));
  }

  &:has(input:focus-visible) { outline: 3px solid #8e6cc0; outline-offset: 2px; }
}

.switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  cursor: pointer;

  .toggle { flex: none; }
}
</style>
