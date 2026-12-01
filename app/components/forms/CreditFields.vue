<template>
  <div class="credit-fields">
    <FormsMoneyInput v-model="principal" label="Volledig geleend bedrag" />

    <div class="split">
      <div class="row">
        <span class="field-label">Looptijd</span>
        <div class="term">
          <label class="term-part">
            <input v-model.number="years" class="input field" type="number" min="0" max="40" inputmode="numeric" aria-label="Looptijd in jaren">
            <span>jaar</span>
          </label>
          <label class="term-part">
            <input v-model.number="months" class="input field" type="number" min="0" max="11" inputmode="numeric" aria-label="en maanden">
            <span>mnd</span>
          </label>
        </div>
      </div>
      <label class="row">
        <span class="field-label">Rentevoet per jaar (%)</span>
        <input v-model="rateText" class="input field" inputmode="decimal" placeholder="bv. 2,95">
      </label>
    </div>

    <div class="split">
      <label class="row">
        <span class="field-label">Eerste afbetaling</span>
        <input v-model="start" class="input field" type="month">
      </label>
      <label class="check">
        <input v-model="mortgage" type="checkbox" class="toggle toggle-success">
        Woonkrediet (hypothecair)
      </label>
    </div>

    <div v-if="preview" class="preview">
      <p>
        Maandlast <strong class="money">{{ formatEuro(preview.payment) }}</strong>
        · in totaal <strong class="money">{{ formatEuro(preview.totalCost) }}</strong>,
        waarvan <strong class="money">{{ formatEuro(preview.totalInterest) }}</strong> intrest.
      </p>
      <p>Laatste afbetaling in {{ formatMonth(preview.endMonth) }}.</p>
      <p v-if="terms?.followsBank && Math.abs(computedPayment - preview.payment) >= 0.01" class="note">
        Berekend kom je op {{ formatEuro(computedPayment) }}; Kuza volgt de maandlast van je bank ({{ formatEuro(preview.payment) }}).
      </p>
      <template v-else-if="!terms?.followsBank">
        <p v-if="amount" class="note warn">
          Je bedrag ({{ formatEuro(amount) }}) wijkt sterk af van de berekende maandlast. Kloppen de rente en de looptijd?
        </p>
        <button type="button" class="btn tactile btn-sm lavender" @click="emit('use-payment', preview.payment)">
          Gebruik {{ formatEuro(preview.payment) }} als bedrag
        </button>
      </template>
    </div>
    <p v-else class="muted small">Vul het geleende bedrag, de looptijd en de rente in om de maandlast te berekenen.</p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { CreditInfo, MonthKey } from '~/types/budget'
import { annuityPayment, creditStatus, creditTerms } from '~/utils/credit'
import { formatEuro, formatMonth, formatNumber, parseAmount } from '~/utils/format'

const props = defineProps<{
  /** Het bedrag van de kost, om te vergelijken met de berekende maandlast. */
  amount: number | null
  /** Standaard eerste afbetaling. */
  month: MonthKey
}>()

const model = defineModel<CreditInfo | null>({ default: null })
const emit = defineEmits<{ 'use-payment': [payment: number] }>()

const principal = ref<number | null>(model.value?.principal ?? null)
const years = ref<number | ''>(model.value ? Math.floor(model.value.termMonths / 12) : '')
const months = ref<number | ''>(model.value ? model.value.termMonths % 12 : 0)
const rateText = ref(model.value ? formatNumber(model.value.annualRate, 2) : '')
const start = ref(model.value?.start ?? props.month)
const mortgage = ref(model.value?.mortgage ?? false)

const draft = computed<CreditInfo | null>(() => {
  const rate = parseAmount(rateText.value)
  const term = (Number(years.value) || 0) * 12 + (Number(months.value) || 0)
  if (!principal.value || principal.value <= 0 || term <= 0 || Number.isNaN(rate) || rate < 0 || rate >= 30 || !/^\d{4}-\d{2}$/.test(start.value)) return null
  return {
    principal: principal.value,
    annualRate: rate,
    termMonths: term,
    start: start.value,
    mortgage: mortgage.value,
    // Het bedrag van de kost is je maandlast volgens de bank.
    payment: props.amount && props.amount > 0 ? props.amount : undefined,
  }
})

// Het formulier ziet alleen een volledig ingevuld krediet; anders null (= nog niet geldig).
watch(draft, value => (model.value = value), { immediate: true })

const preview = computed(() => (draft.value ? creditStatus(draft.value, draft.value.start) : null))
const terms = computed(() => (draft.value ? creditTerms(draft.value) : null))
const computedPayment = computed(() => (draft.value ? annuityPayment(draft.value.principal, draft.value.annualRate, draft.value.termMonths) : 0))
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

.credit-fields {
  display: grid;
  gap: .8rem;
  padding: .9rem;
  border: 1px dashed var(--peach-edge);
  border-radius: .9rem;
  background: color-mix(in srgb, var(--peach) 25%, transparent);
}

.term { display: grid; grid-template-columns: 1fr 1fr; gap: .4rem; }

.term-part {
  display: flex;
  align-items: center;
  gap: .35rem;

  span { color: var(--ink-faint); font-size: .8rem; font-weight: 700; }
}

.check { align-self: end; min-height: 2.5rem; }

.preview {
  display: grid;
  gap: .35rem;
  justify-items: start;
  padding: .7rem .8rem;
  border-radius: .7rem;
  background: var(--surface);
  font-size: .86rem;
}

.small { font-size: .82rem; }

.note { color: var(--ink-soft); font-size: .8rem; }
.note.warn { color: var(--danger-ink); font-weight: 650; }
</style>
