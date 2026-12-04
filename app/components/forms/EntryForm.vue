<template>
  <form class="form" @submit.prevent="submit">
    <label class="row">
      <span class="field-label">{{ t('Omschrijving') }}</span>
      <input v-model.trim="name" class="input field" required maxlength="60" :placeholder="isCost ? t('bv. Huur') : t('bv. Nettoloon')">
    </label>

    <!-- Eerst wat, dan hoeveel, dan hoe vaak. -->
    <FormsMoneyInput v-model="amount" :label="frequency === 'wekelijks' ? t('Bedrag per week') : t('Bedrag')" />

    <FormsFrequencyPicker v-if="!isCredit" v-model="frequency" />

    <FormsFrequencyHint v-if="!isCredit && !planned" :frequency="frequency" :amount="amount" :month="month" :due-day="weekDay" />
    <p v-else-if="planned" class="field-hint planned-hint">
      <CalendarClock :size="14" aria-hidden="true" />
      {{ t('Ingepland vanaf {datum}. Het volledige bedrag telt telkens mee.', { datum: formatDay(start) }) }}
    </p>

    <label v-if="!isCost && frequency === 'maandelijks' && !planned" class="row">
      <span class="field-label">{{ t('Op welke dag komt het binnen?') }}</span>
      <input v-model.number="payDay" class="input field pay-day" type="number" inputmode="numeric" min="1" max="31" :placeholder="t('bv. 27')">
      <small class="field-hint">{{ t('Optioneel. Dan telt Kuza af tot je volgende loon.') }}</small>
    </label>

    <template v-if="isCost">
      <label class="check credit-check">
        <input v-model="isCredit" type="checkbox" class="checkbox checkbox-sm">
        <span>
          {{ t('Dit is een krediet') }}
          <small>{{ t('Woonkrediet, autolening, persoonlijke lening… Dan volg je ook de aflossing op.') }}</small>
        </span>
      </label>

      <FormsCreditFields v-if="isCredit" v-model="credit" :amount="amount" :month="month" @use-payment="amount = $event" />

      <div class="row">
        <span class="field-label">{{ t('Categorie') }}</span>
        <AppSelect v-model="category" :options="categoryList" :label="t('Categorie')" />
      </div>

      <label class="check">
        <input v-model="essential" type="checkbox" class="toggle toggle-success" @change="essentialTouched = true">
        {{ t('Noodzakelijk (geen luxe)') }}
      </label>

      <p class="pay-note">
        {{ autoPays
          ? t('Een vaste kost telt vanaf de 1e van de maand als betaald en verschijnt dan bij Uitgaves. Ging hij er die maand niet af? Vink hem daar uit.')
          : t('Dit is een budget: het telt pas als uitgegeven wanneer je bij Uitgaves noteert wat je betaalde.') }}
      </p>
    </template>

    <label class="row">
      <span class="field-label">{{ t('Notitie') }} <span class="optional">{{ t('optioneel') }}</span></span>
      <input v-model.trim="note" class="input field" maxlength="120" :placeholder="isCost ? t('bv. contract loopt af in juni') : t('bv. inclusief maaltijdcheques')">
    </label>

    <label class="more-toggle">
      <input v-model="more" type="checkbox" class="checkbox checkbox-xs">
      <span>{{ t('Meer opties') }}</span>
      <small v-if="!more && moreSummary" class="muted">· {{ moreSummary }}</small>
    </label>

    <div v-if="more" class="more">
      <div class="split">
        <label v-if="!isCredit" class="row">
          <span class="field-label">{{ frequency === 'eenmalig' ? t('Datum') : t('Startdatum') }}</span>
          <input v-model="start" class="input field" type="date" required>
        </label>
        <label v-if="frequency !== 'eenmalig'" class="row">
          <span class="field-label">{{ t('Tot en met (optioneel)') }}</span>
          <input v-model="until" class="input field" type="month" :min="start.slice(0, 7)">
        </label>
      </div>
      <p v-if="!isCredit" class="field-hint">
        {{ t('Valt de startdatum in een andere maand, dan plant Kuza het daar in. Bij een wekelijks bedrag bepaalt de dag of het 4 of 5 keer per maand is.') }}
      </p>
    </div>

    <footer class="form-actions">
      <button type="button" class="btn tactile subtle" @click="emit('cancel')">{{ t('Annuleren') }}</button>
      <button type="submit" class="btn tactile mint" :disabled="!valid">{{ t('Bewaren') }}</button>
    </footer>
  </form>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { CalendarClock } from '@lucide/vue'
import type { CreditInfo, EntryResult, Expense, ExpenseCategory, ExtraItem, Frequency, Income, MonthKey } from '~/types/budget'
import { categoryChoices, categoryColor, defaultEssential, guessCategory } from '~/utils/categories'
import { isAutoPay } from '~/utils/autopay'
import { GROCERIES } from '~/utils/groceries'
import { useBudgetStore } from '~/stores/budget'
import { formatMonth } from '~/utils/format'
import { t } from '~/utils/i18n'
import { formatDay, isoDay } from '~/utils/transactions'

const props = defineProps<{
  kind: 'inkomen' | 'uitgave'
  month: MonthKey
  initial?: Income | Expense | null

  /** Bewerken van iets ingeplands. */
  initialPlanned?: ExtraItem | null
}>()

const emit = defineEmits<{
  save: [result: EntryResult<Income> | EntryResult<Expense>]
  cancel: []
}>()

const isCost = computed(() => props.kind === 'uitgave')
const asExpense = props.initial && 'category' in props.initial ? props.initial : null
const planned0 = props.initialPlanned ?? null

/** Standaard: vandaag als je de lopende maand bekijkt, anders de 1e van die maand. */
function defaultStart(): string {
  const today = isoDay()

  if (today.startsWith(props.month)) return today
  if (props.initial?.dueDay) return `${props.month}-${String(props.initial.dueDay).padStart(2, '0')}`

  return `${props.month}-01`
}

const name = ref(planned0?.name ?? props.initial?.name ?? '')
const amount = ref<number | null>(planned0?.amount ?? props.initial?.amount ?? null)
const frequency = ref<Frequency>(planned0?.repeat ?? props.initial?.frequency ?? 'maandelijks')
const category = ref<ExpenseCategory>(planned0?.category ?? asExpense?.category ?? 'overig')
const essential = ref(planned0?.essential ?? asExpense?.essential ?? defaultEssential('overig'))
const essentialTouched = ref(Boolean(planned0 || asExpense))
const isCredit = ref(Boolean(asExpense?.credit))
const credit = ref<CreditInfo | null>(asExpense?.credit ?? null)
const payDay = ref<number | ''>(props.initial && 'payDay' in props.initial ? props.initial.payDay ?? '' : '')

/** Een geldige betaaldag (1–31), of niets. */
const payDayValue = computed(() => (typeof payDay.value === 'number' && Number.isInteger(payDay.value) && payDay.value >= 1 && payDay.value <= 31 ? payDay.value : undefined))

const start = ref(planned0?.date ?? (props.initial?.dueDay ? `${props.month}-${String(props.initial.dueDay).padStart(2, '0')}` : defaultStart()))
const until = ref<string>(planned0?.until ?? props.initial?.until ?? '')
const note = ref(planned0?.note ?? props.initial?.note ?? '')
const more = ref(Boolean(planned0 || props.initial?.until))

// Boodschappen zijn geen kost: die noteer je bij Uitgaves. Een oude kost met die categorie blijft wel kiesbaar.
const startCategory = category.value

// Boodschappen noteer je bij Uitgaves; in de eenvoudige modus plan je ze gewoon als kost.
const store = useBudgetStore()
const categoryList = computed(() => categoryChoices(startCategory, store.settings.simple ? [] : [GROCERIES]).map(c => ({ ...c, color: categoryColor(c.value) })))

// Behoefte of wens volgt de categorie, tot je het zelf aanpast.
watch(category, (value) => {
  if (!essentialTouched.value) essential.value = defaultEssential(value)
})

// Een nieuwe kost: de categorie volgt de naam ("Huur" → Wonen), tot je zelf een categorie kiest.
let guessed: ExpenseCategory = category.value
const categoryTouched = computed(() => Boolean(planned0 || asExpense) || category.value !== guessed)

watch(name, (value) => {
  if (!isCost.value || categoryTouched.value) return
  guessed = guessCategory(value) ?? 'overig'
  category.value = guessed
})

/** Gaat deze kost vanzelf van je rekening (alles behalve een budget zoals boodschappen)? */
const autoPays = computed(() => isAutoPay({ category: category.value, credit: isCredit.value ? credit.value ?? undefined : undefined }) || isCredit.value)

// Een krediet betaal je elke maand af.
watch(isCredit, (on) => {
  if (on) frequency.value = 'maandelijks'
})

/** Ingepland: iets ingeplands bewerken, of een startdatum in een andere maand kiezen. */
const planned = computed(() => !isCredit.value && (Boolean(planned0) || (more.value && start.value.slice(0, 7) !== props.month)))

/** Wekelijks in deze maand: de dag van de eerste keer. */
const weekDay = computed(() => (frequency.value === 'wekelijks' && start.value.startsWith(props.month) ? Number(start.value.slice(8)) : undefined))

/** Wat er onder "Meer opties" ingevuld staat, zodat je het ziet zonder open te klappen. */
const moreSummary = computed(() => (until.value ? t('tot {maand}', { maand: formatMonth(until.value) }) : ''))

const valid = computed(() => name.value.length > 0 && amount.value !== null && amount.value >= 0
  && (!isCredit.value || credit.value !== null)
  && (!more.value || isCredit.value || /^\d{4}-\d{2}-\d{2}$/.test(start.value))
  && (!until.value || until.value >= start.value.slice(0, 7)))

function submit() {
  if (!valid.value || amount.value === null) return
  const untilMonth = frequency.value === 'eenmalig' || !until.value ? undefined : until.value
  const extra = { note: note.value || undefined }

  if (planned.value) {
    emit('save', {
      target: 'ingepland',
      draft: {
        kind: props.kind,
        name: name.value,
        amount: amount.value,
        date: start.value,
        repeat: frequency.value,
        until: untilMonth,
        ...(isCost.value ? { category: category.value, essential: essential.value } : {}),
        ...extra,
      },
    })

    return
  }

  const base = { name: name.value, amount: amount.value, frequency: frequency.value, dueDay: weekDay.value, until: untilMonth, ...extra }

  if (isCost.value) {
    emit('save', {
      target: 'maand',
      draft: { ...base, category: category.value, essential: essential.value, credit: isCredit.value && credit.value ? credit.value : undefined },
    })
  }
  else {
    emit('save', { target: 'maand', draft: { ...base, payDay: frequency.value === 'maandelijks' ? payDayValue.value : undefined } })
  }
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

.check { min-height: 2.5rem; }

.pay-day { max-width: 7rem; }

.pay-note { margin-top: -.4rem; color: var(--ink-faint); font-size: .78rem; line-height: 1.35; }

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

// Subtiel: klein, geen kader, gewoon een vinkje met tekst.
.more-toggle {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .45rem;
  justify-self: start;
  color: var(--ink-soft);
  font-size: .86rem;
  font-weight: 700;
  cursor: pointer;

  small { font-weight: 600; }
}

.more {
  display: grid;
  gap: .8rem;
  padding: .85rem;
  border: 1px dashed var(--line-strong);
  border-radius: .9rem;
}

.planned-hint { display: flex; align-items: center; gap: .35rem; }
</style>
