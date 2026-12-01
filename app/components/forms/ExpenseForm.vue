<template>
  <form class="form" @submit.prevent="submit">
    <label class="row">
      <span class="field-label">Omschrijving</span>
      <input v-model.trim="name" class="input field" required maxlength="60" placeholder="bv. Huur">
    </label>

    <FormsFrequencyPicker v-model="frequency" />

    <div class="split">
      <FormsMoneyInput v-model="amount" :label="frequency === 'wekelijks' ? 'Bedrag per week' : 'Bedrag'" />
      <label class="row">
        <span class="field-label">{{ frequency === 'wekelijks' ? 'Eerste keer deze maand (dag)' : 'Betaaldag (optioneel)' }}</span>
        <input v-model.number="dueDay" class="input field" type="number" min="1" max="31" placeholder="bv. 1">
      </label>
    </div>

    <FormsFrequencyHint :frequency="frequency" :amount="amount" :month="month" :due-day="dueDay" />

    <div class="split">
      <label class="row">
        <span class="field-label">Categorie</span>
        <select v-model="category" class="select field">
          <option v-for="option in categoryOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </label>
      <label class="check">
        <input v-model="essential" type="checkbox" class="toggle toggle-success">
        Noodzakelijk (geen luxe)
      </label>
    </div>

    <footer class="form-actions">
      <button type="button" class="btn tactile subtle" @click="emit('cancel')">Annuleren</button>
      <button type="submit" class="btn tactile mint" :disabled="!valid">Bewaren</button>
    </footer>
  </form>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Expense, ExpenseCategory, Frequency, MonthKey } from '~/types/budget'
import { categoryOptions } from '~/utils/options'

const props = defineProps<{ initial?: Expense | null, month: MonthKey }>()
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

const dayValid = computed(() => dueDay.value === '' || (Number.isInteger(dueDay.value) && dueDay.value >= 1 && dueDay.value <= 31))
const valid = computed(() => name.value.length > 0 && amount.value !== null && amount.value >= 0 && dayValid.value)

function submit() {
  if (!valid.value || amount.value === null) return
  emit('save', {
    name: name.value,
    amount: amount.value,
    frequency: frequency.value,
    category: category.value,
    essential: essential.value,
    dueDay: dueDay.value === '' ? undefined : dueDay.value,
  })
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

.check { align-self: end; min-height: 2.5rem; }
</style>
