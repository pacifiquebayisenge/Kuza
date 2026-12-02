<template>
  <section class="surface language-card">
    <h2><span class="icon lavender"><Languages :size="18" aria-hidden="true" /></span> {{ t('Taal') }}</h2>
    <div class="options" role="radiogroup" :aria-label="t('Taal')">
      <label v-for="option in localeOptions" :key="option.value" class="option" :class="{ on: store.settings.language === option.value }" :lang="option.tag">
        <input
          type="radio"
          name="language"
          class="sr-only"
          :value="option.value"
          :checked="store.settings.language === option.value"
          @change="store.updateSettings({ language: option.value })"
        >
        <span class="code">{{ option.value.toUpperCase() }}</span>
        <span>{{ option.label }}</span>
      </label>
    </div>
    <p class="muted small">{{ t('Je eigen namen, zoals je inkomsten en spaarpotten, blijven zoals je ze schreef.') }}</p>
  </section>
</template>

<script setup lang="ts">
import { Languages } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { localeOptions, t } from '~/utils/i18n'

const store = useBudgetStore()
</script>

<style scoped lang="scss">
.language-card { display: grid; gap: .9rem; align-content: start; }

h2 { display: flex; align-items: center; gap: .6rem; font-size: 1.1rem; }

.icon { @include icon-tile(2rem); }

.options {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: .6rem;
}

.option {
  display: grid;
  justify-items: center;
  gap: .2rem;
  padding: .75rem .4rem;
  border: 1px solid var(--line-strong);
  border-radius: .9rem;
  background: var(--surface-soft);
  font-size: .86rem;
  font-weight: 700;
  cursor: pointer;
  transition: transform .15s ease;

  &:hover { transform: translateY(-1px); }

  &.on {
    border-color: var(--lavender-edge);
    background: var(--lavender);
    box-shadow: 0 3px 0 var(--lavender-edge);
  }

  &:has(input:focus-visible) { outline: 3px solid #8e6cc0; outline-offset: 2px; }
}

.code { font-size: 1.1rem; font-weight: 850; letter-spacing: .04em; }

.small { font-size: .82rem; }
</style>
