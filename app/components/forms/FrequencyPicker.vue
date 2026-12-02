<template>
  <fieldset class="picker">
    <legend class="field-label">{{ t('Hoe vaak?') }}</legend>
    <div class="options">
      <label v-for="option in frequencyOptions" :key="option.value" class="option" :class="{ on: model === option.value }">
        <input v-model="model" type="radio" :name="name" :value="option.value" class="sr-only">
        {{ t(option.label) }}
      </label>
    </div>
  </fieldset>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { useId } from 'vue'
import type { Frequency } from '~/types/budget'
import { frequencyOptions } from '~/utils/options'

const model = defineModel<Frequency>({ required: true })
const name = `frequency-${useId()}`
</script>

<style scoped lang="scss">
.picker { display: grid; gap: .3rem; margin: 0; padding: 0; border: 0; }

.field-label { font-size: .86rem; font-weight: 700; }

.options {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: .4rem;

  @include mobile { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

.option {
  padding: .55rem .4rem;
  border: 1px solid var(--line-strong);
  border-radius: .7rem;
  background: var(--surface-soft);
  font-size: .84rem;
  font-weight: 700;
  text-align: center;
  cursor: pointer;

  &.on { border-color: var(--lavender-edge); background: var(--lavender); box-shadow: 0 3px 0 var(--lavender-edge); }
  &:has(input:focus-visible) { outline: 3px solid #8e6cc0; outline-offset: 2px; }
}
</style>
