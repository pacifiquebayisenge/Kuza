<template>
  <label class="money-field">
    <span class="field-label">{{ label }}</span>
    <span class="input field" :class="{ 'input-error': error }">
      <span class="prefix" aria-hidden="true">€</span>
      <input
        v-model="text"
        type="text"
        inputmode="decimal"
        autocomplete="off"
        :required="required"
        :placeholder="placeholder ?? formatNumber(0)"
        @blur="tidy"
      >
    </span>
    <span v-if="error" class="error">{{ t('Geef een geldig bedrag in, bv. 1 200,50') }}</span>
  </label>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed, ref, watch } from 'vue'
import { formatNumber, parseAmount } from '~/utils/format'

withDefaults(defineProps<{
  label: string
  required?: boolean
  placeholder?: string
}>(), {
  required: true,

  // Geen vaste tekst: "0,00" of "0.00" volgens de taal.
  placeholder: undefined,
})

const model = defineModel<number | null>({ default: null })
const text = ref(model.value === null ? '' : formatNumber(model.value))

const parsed = computed(() => parseAmount(text.value))
const error = computed(() => text.value.trim() !== '' && (Number.isNaN(parsed.value) || parsed.value < 0))

watch(parsed, (value) => {
  if (text.value.trim() === '') model.value = null
  else if (!Number.isNaN(value) && value >= 0) model.value = value
})

watch(model, (value) => {
  if (value === null) text.value = ''
  else if (value !== parsed.value) text.value = formatNumber(value)
})

function tidy() {
  if (!error.value && model.value !== null) text.value = formatNumber(model.value)
}
</script>

<style scoped lang="scss">
.money-field { display: grid; gap: .3rem; }

.field-label { font-size: .86rem; font-weight: 700; }

.prefix { color: var(--ink-faint); font-weight: 700; }

.error { color: var(--danger-ink); font-size: .78rem; font-weight: 600; }
</style>
