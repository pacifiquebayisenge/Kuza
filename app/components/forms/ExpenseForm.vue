<template>
  <form class="form" @submit.prevent="submit">
    <label class="row">
      <span class="field-label">{{ t('Omschrijving') }}</span>
      <input v-model.trim="name" class="input field" required maxlength="60" :placeholder="t('bv. Huur')">
    </label>

    <FormsFrequencyPicker v-if="!isCredit" v-model="frequency" />

    <div :class="frequency === 'wekelijks' ? 'split' : ''">
      <FormsMoneyInput v-model="amount" :label="frequency === 'wekelijks' ? t('Bedrag per week') : t('Bedrag')" />
      <label v-if="frequency === 'wekelijks'" class="row">
        <span class="field-label">{{ t('Eerste keer deze maand (dag)') }}</span>
        <input v-model.number="dueDay" class="input field" type="number" min="1" max="31" :placeholder="t('bv. 1')">
      </label>
    </div>
    <p v-if="frequency === 'wekelijks'" class="field-hint">{{ t('Op welke dag valt de eerste keer deze maand? Zo weet Kuza of het 4 of 5 keer is.') }}</p>

    <FormsFrequencyHint v-if="!isCredit" :frequency="frequency" :amount="amount" :month="month" :due-day="dueDay" />

    <label class="check credit-check">
      <input v-model="isCredit" type="checkbox" class="checkbox checkbox-sm">
      <span>
        {{ t('Dit is een krediet') }}
        <small>{{ t('Woonkrediet, autolening, persoonlijke lening… Dan volg je ook de aflossing op.') }}</small>
      </span>
    </label>

    <FormsCreditFields v-if="isCredit" v-model="credit" :amount="amount" :month="month" @use-payment="amount = $event" />

    <div class="split">
      <label class="row">
        <span class="field-label">{{ t('Categorie') }}</span>
        <select v-model="category" class="select field">
          <option v-for="option in categoryList" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </label>
      <label class="check">
        <input v-model="essential" type="checkbox" class="toggle toggle-success">
        {{ t('Noodzakelijk (geen luxe)') }}
      </label>
    </div>

    <label v-if="!isCredit && frequency !== 'wekelijks'" class="check credit-check">
      <input v-model="autoPay" type="checkbox" class="checkbox checkbox-sm" @change="autoPayTouched = true">
      <span>
        {{ t('Gaat vanzelf van mijn rekening') }}
        <small>{{ t('Domiciliëring of doorlopende opdracht, zoals huur of Netflix. Dan staat het bij Uitgegeven zodra je de kost bevestigt. Laat uit voor een budget dat je zelf opmaakt, zoals boodschappen.') }}</small>
      </span>
    </label>

    <footer class="form-actions">
      <button type="button" class="btn tactile subtle" @click="emit('cancel')">{{ t('Annuleren') }}</button>
      <button type="submit" class="btn tactile mint" :disabled="!valid">{{ t('Bewaren') }}</button>
    </footer>
  </form>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed, ref, watch } from 'vue'
import type { CreditInfo, Expense, ExpenseCategory, Frequency, MonthKey } from '~/types/budget'
import { defaultAutoPay, isAutoPay } from '~/utils/autopay'
import { categoryChoices } from '~/utils/categories'

const props = defineProps<{ initial?: Expense | null, month: MonthKey }>()

/** Zichtbare categorieën, plus de huidige als die intussen verborgen is. */
const categoryList = computed(() => categoryChoices(props.initial?.category))
const emit = defineEmits<{
  save: [draft: Omit<Expense, 'id'>]
  cancel: []
}>()

const name = ref(props.initial?.name ?? '')
const amount = ref<number | null>(props.initial?.amount ?? null)
const frequency = ref<Frequency>(props.initial?.frequency ?? 'maandelijks')
const category = ref<ExpenseCategory>(props.initial?.category ?? 'overig')
const essential = ref(props.initial?.essential ?? true)
/** Gaat vanzelf van je rekening: standaard volgens de categorie, tot je het zelf aan- of uitzet. */
const autoPay = ref(props.initial ? isAutoPay(props.initial) : defaultAutoPay('overig'))
const autoPayTouched = ref(props.initial?.autoPay !== undefined)
watch(category, (value) => {
  if (!autoPayTouched.value) autoPay.value = defaultAutoPay(value)
})
const dueDay = ref<number | ''>(props.initial?.dueDay ?? '')
const isCredit = ref(Boolean(props.initial?.credit))
const credit = ref<CreditInfo | null>(props.initial?.credit ?? null)

// Een krediet betaal je elke maand af.
watch(isCredit, (on) => {
  if (on) frequency.value = 'maandelijks'
})

const dayValid = computed(() => dueDay.value === '' || (Number.isInteger(dueDay.value) && dueDay.value >= 1 && dueDay.value <= 31))
const valid = computed(() => name.value.length > 0 && amount.value !== null && amount.value >= 0 && dayValid.value
  && (!isCredit.value || credit.value !== null))

function submit() {
  if (!valid.value || amount.value === null) return
  emit('save', {
    name: name.value,
    amount: amount.value,
    frequency: frequency.value,
    category: category.value,
    essential: essential.value,
    // Een dag is enkel nodig bij wekelijkse kosten (4 of 5 keer per maand).
    dueDay: frequency.value === 'wekelijks' && dueDay.value !== '' ? dueDay.value : undefined,
    autoPay: isCredit.value || frequency.value === 'wekelijks' ? undefined : autoPay.value,
    credit: isCredit.value && credit.value ? credit.value : undefined,
  })
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

.check { align-self: end; min-height: 2.5rem; }

.credit-check {
  align-items: flex-start;
  padding: .7rem .8rem;
  border: 1px solid var(--line-strong);
  border-radius: .8rem;
  background: var(--surface-soft);
  cursor: pointer;

  .checkbox { margin-top: .15rem; }

  span { display: grid; gap: .1rem; }
  small { color: var(--ink-faint); font-size: .78rem; font-weight: 600; }
}
</style>
