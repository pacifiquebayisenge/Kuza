<template>
  <div class="row">
    <span class="field-label">{{ t('Soort krediet') }}</span>
    <div class="kinds" role="radiogroup" :aria-label="t('Soort krediet')">
      <label v-for="option in options" :key="option.value ? 'woon' : 'ander'" class="kind" :class="{ on: mortgage === option.value }">
        <input v-model="mortgage" type="radio" class="sr-only" :name="name" :value="option.value">
        <component :is="option.icon" :size="16" aria-hidden="true" />
        <span>{{ option.label }}</span>
      </label>
    </div>
    <p class="field-hint">{{ mortgage ? t('Extra aflossen: de bank mag tot 3 maanden intrest aanrekenen.') : t('Extra aflossen: de bank mag tot 1 % aanrekenen (0,5 % in het laatste jaar).') }}</p>
  </div>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { useId } from 'vue'
import { Car, House } from '@lucide/vue'

/**
 * Woonkrediet of andere lening (auto, persoonlijk…). Het enige verschil: welke vergoeding de bank
 * mag vragen als je extra aflost. Kuza rekent daarmee in "Wat als je extra aflost?".
 */
const mortgage = defineModel<boolean>({ default: false })
const name = `soort-${useId()}`

const options = [
  { value: true, label: t('Woonkrediet'), icon: House },
  { value: false, label: t('Andere lening'), icon: Car },
]
</script>

<style scoped lang="scss">
.row { display: grid; gap: .35rem; }

.field-label { font-size: .86rem; font-weight: 700; }

.kinds {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: .4rem;
}

.kind {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: .4rem;
  min-height: 2.6rem;
  padding: .4rem .6rem;
  border: 1px solid var(--line-strong);
  border-radius: .8rem;
  background: var(--surface);
  color: var(--ink-soft);
  font-size: .88rem;
  font-weight: 750;
  cursor: pointer;
  transition: background .15s ease, border-color .15s ease;

  &.on {
    border-color: var(--mint-edge);
    background: var(--mint);
    color: var(--ink);
  }

  &:has(input:focus-visible) { outline: 3px solid #8e6cc0; outline-offset: 2px; }
}

.field-hint { margin: 0; color: var(--ink-faint); font-size: .78rem; }
</style>
