<template>
  <form class="form" @submit.prevent="submit">
    <label class="row">
      <span class="field-label">Omschrijving</span>
      <input v-model.trim="name" class="input field" required maxlength="60" placeholder="bv. Nettoloon">
    </label>

    <div class="split">
      <FormsMoneyInput v-model="amount" label="Bedrag" />
      <label class="row">
        <span class="field-label">Hoe vaak</span>
        <select v-model="frequency" class="select field">
          <option v-for="option in frequencyOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </label>
    </div>

    <footer class="form-actions">
      <button type="button" class="btn tactile subtle" @click="emit('cancel')">Annuleren</button>
      <button type="submit" class="btn tactile primary" :disabled="!valid">Bewaren</button>
    </footer>
  </form>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Frequency, Income } from '~/types/budget'
import { frequencyOptions } from '~/utils/options'

const props = defineProps<{ initial?: Income | null }>()
const emit = defineEmits<{
  save: [draft: Omit<Income, 'id'>]
  cancel: []
}>()

const name = ref(props.initial?.name ?? '')
const amount = ref<number | null>(props.initial?.amount ?? null)
const frequency = ref<Frequency>(props.initial?.frequency ?? 'maandelijks')

const valid = computed(() => name.value.length > 0 && amount.value !== null && amount.value >= 0)

function submit() {
  if (!valid.value || amount.value === null) return
  emit('save', { name: name.value, amount: amount.value, frequency: frequency.value })
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";
</style>
