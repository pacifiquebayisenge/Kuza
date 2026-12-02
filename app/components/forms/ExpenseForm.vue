<template>
  <form class="form" @submit.prevent="submit">
    <label class="row">
      <span class="field-label">{{ t('Omschrijving') }}</span>
      <input v-model.trim="name" class="input field" required maxlength="60" :placeholder="t('bv. Huur')">
    </label>

    <FormsFrequencyPicker v-if="!isCredit" v-model="frequency" />

    <div class="split">
      <FormsMoneyInput v-model="amount" :label="frequency === 'wekelijks' ? t('Bedrag per week') : t('Bedrag')" />
      <label class="row">
        <span class="field-label">{{ frequency === 'wekelijks' ? t('Eerste keer deze maand (dag)') : t('Dag van afschrijving (optioneel)') }}</span>
        <input v-model.number="dueDay" class="input field" type="number" min="1" max="31" :placeholder="t('bv. 1')">
      </label>
    </div>
    <p class="field-hint">
      <template v-if="frequency === 'wekelijks'">{{ t('Op welke dag valt de eerste keer deze maand? Zo weet Kuza of het 4 of 5 keer is.') }}</template>
      <template v-else>{{ t('Op welke dag van de maand gaat dit van je rekening (bv. 1 = de 1e)? Op die dag staat het vanzelf bij Uitgegeven. Laat leeg voor een budget dat je zelf opmaakt, zoals boodschappen.') }}</template>
    </p>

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
    dueDay: dueDay.value === '' ? undefined : dueDay.value,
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
