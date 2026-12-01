<template>
  <form class="form" @submit.prevent="submit">
    <FormsMoneyInput v-model="amount" label="Bedrag" />

    <label class="row">
      <span class="field-label">Waaraan?</span>
      <input v-model.trim="description" class="input field" required maxlength="60" placeholder="bv. Colruyt, tankbeurt, cinema">
    </label>

    <div class="split">
      <label class="row">
        <span class="field-label">Categorie</span>
        <select v-model="category" class="select field">
          <option v-for="option in categoryOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </label>
      <label class="row">
        <span class="field-label">Datum</span>
        <input v-model="date" class="input field" type="date" :min="`${month}-01`" :max="`${month}-${lastDay}`" required>
      </label>
    </div>

    <p v-if="remainingHint" class="hint" :class="{ over: remainingHint.over }">{{ remainingHint.text }}</p>

    <footer class="form-actions">
      <button type="button" class="btn tactile subtle" @click="emit('cancel')">Annuleren</button>
      <button type="submit" class="btn tactile mint" :disabled="!valid">Bewaren</button>
    </footer>
  </form>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { CategoryBudget } from '~/utils/transactions'
import type { ExpenseCategory, MonthKey, Transaction } from '~/types/budget'
import { formatEuro } from '~/utils/format'
import { categoryOptions } from '~/utils/options'
import { isoDay } from '~/utils/transactions'

const props = defineProps<{
  month: MonthKey
  initial?: Transaction | null
  budgets?: CategoryBudget[]
}>()

const emit = defineEmits<{
  save: [draft: Omit<Transaction, 'id'>]
  cancel: []
}>()

const [year, monthNumber] = props.month.split('-').map(Number)
const lastDay = String(new Date(year!, monthNumber!, 0).getDate()).padStart(2, '0')
const today = isoDay()
const defaultDate = today.startsWith(props.month) ? today : `${props.month}-01`

const amount = ref<number | null>(props.initial?.amount ?? null)
const description = ref(props.initial?.description ?? '')
const category = ref<ExpenseCategory>(props.initial?.category ?? 'boodschappen')
const date = ref(props.initial?.date ?? defaultDate)

const valid = computed(() => amount.value !== null && amount.value > 0 && description.value.length > 0 && date.value.startsWith(props.month))

/** Toont meteen wat er na deze uitgave nog overblijft in de categorie. */
const remainingHint = computed(() => {
  const budget = props.budgets?.find(b => b.category === category.value)
  if (!budget || budget.budget <= 0 || !amount.value) return null
  const before = props.initial?.category === category.value ? props.initial.amount : 0
  const left = budget.remaining + before - amount.value
  return left >= 0
    ? { over: false, text: `Daarna nog ${formatEuro(left)} over in ${budget.label.toLowerCase()}.` }
    : { over: true, text: `Hiermee ga je ${formatEuro(-left)} over je budget voor ${budget.label.toLowerCase()}.` }
})

function submit() {
  if (!valid.value || amount.value === null) return
  emit('save', {
    amount: amount.value,
    description: description.value,
    category: category.value,
    date: date.value,
    expenseId: props.initial?.expenseId,
  })
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

.hint {
  padding: .55rem .75rem;
  border-radius: .7rem;
  background: var(--mint);
  font-size: .86rem;
  font-weight: 650;

  &.over { background: var(--rose); }
}
</style>
