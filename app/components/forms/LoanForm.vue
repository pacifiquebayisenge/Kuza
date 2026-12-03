<template>
  <form class="form" @submit.prevent="submit">
    <label class="row">
      <span class="field-label">{{ t('Naam') }}</span>
      <input v-model.trim="name" class="input field" required maxlength="60" :placeholder="t('bv. Woonkrediet, autolening')">
    </label>

    <div class="split">
      <FormsMoneyInput v-model="balance" :label="t('Openstaand saldo')" />
      <FormsMoneyInput v-model="monthlyPayment" :label="t('Maandlast')" />
    </div>

    <label class="row">
      <span class="field-label">{{ t('Rentevoet per jaar (%)') }}</span>
      <input v-model="rateText" class="input field" inputmode="decimal" required :placeholder="t('bv. 2,95')">
    </label>

    <p v-if="tooLow" class="warning">{{ t('Met deze maandlast betaal je nooit af: ze dekt de rente niet.') }}</p>

    <label class="check">
      <input v-model="mortgage" type="checkbox" class="toggle toggle-success">
      {{ t('Hypothecair krediet (voor een woning)') }}
    </label>

    <footer class="form-actions">
      <button type="button" class="btn tactile subtle" @click="emit('cancel')">{{ t('Annuleren') }}</button>
      <button type="submit" class="btn tactile mint" :disabled="!valid">{{ t('Bewaren') }}</button>
    </footer>
  </form>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed, ref } from 'vue'
import type { Loan, Pastel } from '~/types/budget'
import { formatNumber, parseAmount } from '~/utils/format'

const props = defineProps<{ initial?: Loan | null }>()

const emit = defineEmits<{
  save: [draft: Omit<Loan, 'id'>]
  cancel: []
}>()

const name = ref(props.initial?.name ?? '')
const balance = ref<number | null>(props.initial?.balance ?? null)
const monthlyPayment = ref<number | null>(props.initial?.monthlyPayment ?? null)
const rateText = ref(props.initial ? formatNumber(props.initial.annualRate, 2) : '')
const mortgage = ref(props.initial?.mortgage ?? false)
const color: Pastel = props.initial?.color ?? 'lavender'

const rate = computed(() => parseAmount(rateText.value))

const tooLow = computed(() => Boolean(balance.value && monthlyPayment.value && rate.value >= 0
  && monthlyPayment.value <= balance.value * (rate.value / 100 / 12)))

const valid = computed(() => name.value.length > 0
  && (balance.value ?? 0) > 0
  && (monthlyPayment.value ?? 0) > 0
  && !Number.isNaN(rate.value) && rate.value >= 0 && rate.value < 30
  && !tooLow.value)

function submit() {
  if (!valid.value || balance.value === null || monthlyPayment.value === null) return

  emit('save', {
    name: name.value,
    balance: balance.value,
    monthlyPayment: monthlyPayment.value,
    annualRate: rate.value,
    mortgage: mortgage.value,
    color,
  })
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

.warning {
  padding: .55rem .75rem;
  border-radius: .7rem;
  background: var(--rose);
  font-size: .86rem;
  font-weight: 650;
}
</style>
