<template>
  <form class="form" @submit.prevent="submit">
    <label class="row">
      <span class="field-label">{{ t('Omschrijving') }}</span>
      <input v-model.trim="name" class="input field" required maxlength="60" :placeholder="t('bv. Nettoloon')">
    </label>

    <FormsFrequencyPicker v-model="frequency" />

    <div class="split">
      <FormsMoneyInput v-model="amount" :label="frequency === 'wekelijks' ? t('Bedrag per week') : t('Bedrag')" />
      <label class="row">
        <span class="field-label">{{ frequency === 'wekelijks' ? t('Eerste keer deze maand (dag)') : t('Dag dat het binnenkomt (optioneel)') }}</span>
        <input v-model.number="dueDay" class="input field" type="number" min="1" max="31" :placeholder="frequency === 'wekelijks' ? 'bv. 3' : 'bv. 25'">
      </label>
    </div>
    <p class="field-hint">
      <template v-if="frequency === 'wekelijks'">{{ t('Op welke dag valt de eerste keer deze maand? Zo weet Kuza of het 4 of 5 keer is.') }}</template>
      <template v-else>{{ t('Op welke dag van de maand staat dit op je rekening (bv. 25 = de 25e)? Puur ter info, je budget telt het hoe dan ook mee.') }}</template>
    </p>

    <FormsFrequencyHint :frequency="frequency" :amount="amount" :month="month" :due-day="dueDay" />

    <footer class="form-actions">
      <button type="button" class="btn tactile subtle" @click="emit('cancel')">{{ t('Annuleren') }}</button>
      <button type="submit" class="btn tactile mint" :disabled="!valid">{{ t('Bewaren') }}</button>
    </footer>
  </form>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed, ref } from 'vue'
import type { Frequency, Income, MonthKey } from '~/types/budget'

const props = defineProps<{ initial?: Income | null, month: MonthKey }>()
const emit = defineEmits<{
  save: [draft: Omit<Income, 'id'>]
  cancel: []
}>()

const name = ref(props.initial?.name ?? '')
const amount = ref<number | null>(props.initial?.amount ?? null)
const frequency = ref<Frequency>(props.initial?.frequency ?? 'maandelijks')
const dueDay = ref<number | ''>(props.initial?.dueDay ?? '')

const dayValid = computed(() => dueDay.value === '' || (Number.isInteger(dueDay.value) && dueDay.value >= 1 && dueDay.value <= 31))
const valid = computed(() => name.value.length > 0 && amount.value !== null && amount.value >= 0 && dayValid.value)

function submit() {
  if (!valid.value || amount.value === null) return
  emit('save', {
    name: name.value,
    amount: amount.value,
    frequency: frequency.value,
    dueDay: dueDay.value === '' ? undefined : dueDay.value,
  })
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";
</style>
