<template>
  <form class="form" @submit.prevent="submit">
    <label class="row">
      <span class="field-label">{{ t('Omschrijving') }}</span>
      <input v-model.trim="name" class="input field" required maxlength="60" :placeholder="kind === 'inkomen' ? 'bv. Eindejaarspremie, bijles' : 'bv. Tandarts, poetshulp'">
    </label>

    <div class="split">
      <FormsMoneyInput v-model="amount" :label="repeat === 'eenmalig' ? t('Bedrag') : t('Bedrag per keer')" />
      <label class="row">
        <span class="field-label">{{ repeat === 'eenmalig' ? t('Datum') : t('Eerste keer') }}</span>
        <input v-model="date" class="input field" type="date" required>
      </label>
    </div>

    <fieldset class="row">
      <legend class="field-label">{{ t('Hoe vaak?') }}</legend>
      <div class="repeat-options">
        <label v-for="option in repeatOptions" :key="option" class="repeat-option" :class="{ on: repeat === option }">
          <input v-model="repeat" type="radio" name="extra-repeat" :value="option" class="sr-only">
          {{ t(repeatLabels[option]) }}
        </label>
      </div>
    </fieldset>

    <label v-if="repeat !== 'eenmalig'" class="row">
      <span class="field-label">{{ t('Tot en met (optioneel)') }}</span>
      <input v-model="until" class="input field" type="month" :min="date.slice(0, 7)">
    </label>

    <div v-if="kind === 'uitgave'" class="split">
      <label class="row">
        <span class="field-label">{{ t('Categorie') }}</span>
        <select v-model="category" class="select field">
          <option v-for="option in categoryList" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </label>
      <label class="check">
        <input v-model="essential" type="checkbox" class="toggle toggle-success">
        {{ t('Noodzakelijk') }}
      </label>
    </div>

    <p v-if="preview" class="preview">{{ preview }}</p>

    <footer class="form-actions">
      <button type="button" class="btn tactile subtle" @click="emit('cancel')">{{ t('Annuleren') }}</button>
      <button type="submit" class="btn tactile mint" :disabled="!valid">{{ t('Bewaren') }}</button>
    </footer>
  </form>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed, ref } from 'vue'
import type { ExpenseCategory, ExtraItem, MonthKey, Repeat } from '~/types/budget'
import { extraTotal, occurrencesIn, repeatLabels } from '~/utils/extras'
import { formatEuro, formatMonth } from '~/utils/format'
import { categoryChoices } from '~/utils/categories'
import { isoDay } from '~/utils/transactions'

const props = defineProps<{
  kind: ExtraItem['kind']
  /** De maand die open staat; daar komt een nieuwe extra standaard terecht. */
  month: MonthKey
  initial?: ExtraItem | null
}>()

/** Zichtbare categorieën, plus de huidige als die intussen verborgen is. */
const categoryList = computed(() => categoryChoices(props.initial?.category))

const emit = defineEmits<{
  save: [draft: Omit<ExtraItem, 'id'>]
  cancel: []
}>()

const repeatOptions: Repeat[] = ['eenmalig', 'wekelijks', 'maandelijks', 'jaarlijks']
const today = isoDay()

const name = ref(props.initial?.name ?? '')
const amount = ref<number | null>(props.initial?.amount ?? null)
const date = ref(props.initial?.date ?? (today.startsWith(props.month) ? today : `${props.month}-01`))
const repeat = ref<Repeat>(props.initial?.repeat ?? 'eenmalig')
const until = ref(props.initial?.until ?? '')
const category = ref<ExpenseCategory>(props.initial?.category ?? 'overig')
const essential = ref(props.initial?.essential ?? false)

const valid = computed(() => name.value.length > 0 && (amount.value ?? 0) > 0 && /^\d{4}-\d{2}-\d{2}$/.test(date.value)
  && (!until.value || until.value >= date.value.slice(0, 7)))

const draft = computed<Omit<ExtraItem, 'id'>>(() => ({
  kind: props.kind,
  name: name.value,
  amount: amount.value ?? 0,
  date: date.value,
  repeat: repeat.value,
  until: repeat.value !== 'eenmalig' && until.value ? until.value : undefined,
  ...(props.kind === 'uitgave' ? { category: category.value, essential: essential.value } : {}),
}))

/** Laat zien wat er in de eerste maand bijkomt, zodat het effect van de herhaling duidelijk is. */
const preview = computed(() => {
  if (!valid.value) return ''
  const item = { ...draft.value, id: 'voorbeeld' }
  const firstMonth = date.value.slice(0, 7)
  const count = occurrencesIn(item, firstMonth).length
  const total = formatEuro(extraTotal(item, firstMonth))
  const times = count > 1 ? `${count} × ${formatEuro(item.amount)} = ` : ''
  const suffix = {
    eenmalig: '',
    wekelijks: t(' Daarna elke week opnieuw het volledige bedrag (4 of 5 keer per maand).'),
    maandelijks: t(' Daarna elke maand opnieuw het volledige bedrag.'),
    jaarlijks: t(' Daarna elk jaar in dezelfde maand het volledige bedrag.'),
  }[repeat.value]
  const line = props.kind === 'inkomen'
    ? t('In {maand}: {keer}{totaal} erbij.', { maand: formatMonth(firstMonth), keer: times, totaal: total })
    : t('In {maand}: {keer}{totaal} eraf.', { maand: formatMonth(firstMonth), keer: times, totaal: total })
  return `${line}${suffix}`
})

function submit() {
  if (valid.value) emit('save', draft.value)
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

fieldset { border: 0; padding: 0; margin: 0; }

.repeat-options {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: .4rem;

  @include mobile { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

.repeat-option {
  padding: .55rem .4rem;
  border: 1px solid var(--line-strong);
  border-radius: .7rem;
  background: var(--surface-soft);
  font-size: .84rem;
  font-weight: 700;
  text-align: center;
  cursor: pointer;

  &.on { border-color: var(--lavender-edge); background: var(--lavender); box-shadow: 0 3px 0 var(--lavender-edge); }
  &:has(input:focus-visible) { outline: 3px solid #8e6cc0; outline-offset: 2px; }
}

.check { align-self: end; min-height: 2.5rem; }

.preview {
  padding: .6rem .8rem;
  border-radius: .7rem;
  background: var(--track);
  color: var(--ink-soft);
  font-size: .86rem;
  font-weight: 600;
}
</style>
