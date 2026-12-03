<template>
  <form class="form" @submit.prevent="submit">
    <div v-if="!initial && picks && picks.length > 0" class="picks">
      <span class="field-label">{{ t('Snel kiezen') }}</span>
      <div class="pick-list">
        <button
          v-for="pick in picks"
          :key="pick.description"
          type="button"
          class="pick"
          :class="{ on: description === pick.description }"
          @click="choose(pick)"
        >
          <span class="dot" :style="{ background: categoryColor(pick.category) }" aria-hidden="true" />
          {{ pick.description }}
          <span class="money pick-amount">{{ formatEuro(pick.amount) }}</span>
        </button>
      </div>
    </div>

    <!-- Eerst wat, dan hoeveel: zoals in elk formulier van Kuza. -->
    <label class="row">
      <span class="field-label">{{ t('Waaraan?') }}</span>
      <input v-model.trim="description" class="input field" required maxlength="60" :placeholder="t('bv. Colruyt, tankbeurt, cinema')">
    </label>

    <FormsMoneyInput v-model="amount" :label="t('Bedrag')" />

    <div class="split">
      <div class="row">
        <span class="field-label">{{ t('Categorie') }}</span>
        <AppSelect v-model="category" :options="categoryOptions" :label="t('Categorie')" />
      </div>
      <label class="row">
        <span class="field-label">{{ t('Datum') }}</span>
        <input v-model="date" class="input field" type="date" :min="`${month}-01`" :max="`${month}-${lastDay}`" required>
      </label>
    </div>

    <p v-if="remainingHint" class="hint" :class="{ over: remainingHint.over }">{{ remainingHint.text }}</p>

    <label class="row">
      <span class="field-label">{{ t('Notitie') }} <span class="optional">{{ t('optioneel') }}</span></span>
      <input v-model.trim="note" class="input field" maxlength="120" :placeholder="t('bv. cadeau voor Lisa, met korting')">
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
import { categoryColor } from '~/utils/categories'
import type { CategoryBudget, QuickPick } from '~/utils/transactions'
import type { ExpenseCategory, MonthKey, Transaction } from '~/types/budget'
import { formatEuro } from '~/utils/format'
import { categoryChoices } from '~/utils/categories'
import { isoDay } from '~/utils/transactions'

const props = defineProps<{
  month: MonthKey
  initial?: Transaction | null
  budgets?: CategoryBudget[]

  /** Vaak genoteerde uitgaven als snelkeuze. */
  picks?: QuickPick[]
}>()

/** Zichtbare categorieën, plus de huidige als die intussen verborgen is. */
const categoryList = computed(() => categoryChoices(props.initial?.category))
const categoryOptions = computed(() => categoryList.value.map(c => ({ ...c, color: categoryColor(c.value) })))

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
const note = ref(props.initial?.note ?? '')

const valid = computed(() => amount.value !== null && amount.value > 0 && description.value.length > 0 && date.value.startsWith(props.month))

/** Toont meteen wat er na deze uitgave nog overblijft in de categorie. */
const remainingHint = computed(() => {
  const budget = props.budgets?.find(b => b.category === category.value)

  if (!budget || budget.budget <= 0 || !amount.value) return null
  const before = props.initial?.category === category.value ? props.initial.amount : 0
  const left = budget.remaining + before - amount.value

  return left >= 0
    ? { over: false, text: t('Daarna nog {a} over in {b}.', { a: formatEuro(left), b: budget.label.toLowerCase() }) }
    : { over: true, text: t('Hiermee ga je {a} over je budget voor {b}.', { a: formatEuro(-left), b: budget.label.toLowerCase() }) }
})

/** Vult alles in met één tik; het bedrag kun je daarna nog aanpassen. */
function choose(pick: QuickPick) {
  description.value = pick.description
  category.value = pick.category
  amount.value = pick.amount
}

function submit() {
  if (!valid.value || amount.value === null) return

  emit('save', {
    amount: amount.value,
    description: description.value,
    category: category.value,
    date: date.value,
    expenseId: props.initial?.expenseId,
    note: note.value || undefined,
  })
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

.picks { display: grid; gap: .35rem; }

.pick-list {
  display: flex;
  gap: .4rem;
  margin: 0 -.2rem;
  padding: .2rem;
  overflow-x: auto;
  scrollbar-width: none;
}

.pick {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: .35rem;
  padding: .4rem .7rem;
  border: 1px solid var(--line-strong);
  border-radius: 999px;
  background: var(--surface-soft);
  color: var(--ink);
  font-size: .82rem;
  font-weight: 700;
  cursor: pointer;
  transition: transform .15s ease;

  &:hover { transform: translateY(-1px); }
  &.on { border-color: var(--mint-edge); background: var(--mint); }
}

.dot { width: .55rem; height: .55rem; border-radius: .2rem; }

.pick-amount { color: var(--ink-faint); font-size: .76rem; font-weight: 650; }

.hint {
  padding: .55rem .75rem;
  border-radius: .7rem;
  background: var(--mint);
  font-size: .86rem;
  font-weight: 650;

  &.over { background: var(--rose); }
}
</style>
