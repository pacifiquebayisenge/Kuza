<template>
  <article class="loan surface">
    <header class="loan-head">
      <span class="loan-icon" :class="loan.color"><Landmark :size="20" aria-hidden="true" /></span>
      <div class="loan-title">
        <h2>{{ loan.name }}</h2>
        <p class="muted">{{ t('{pct} % per jaar', { pct: formatNumber(loan.annualRate, 2) }) }} · <span class="money">{{ formatEuro(loan.monthlyPayment) }}</span> {{ t('per maand') }}</p>
      </div>
      <NuxtLink v-if="readonly" to="/uitgaven" class="from-costs">{{ t('Uit je kosten') }}</NuxtLink>
      <div v-else class="loan-actions">
        <button type="button" class="btn tactile btn-sm subtle btn-square" :aria-label="t('{a} bewerken', { a: loan.name })" @click="emit('edit', loan)">
          <Pencil :size="15" aria-hidden="true" />
        </button>
        <button type="button" class="btn tactile btn-sm rose btn-square" :aria-label="t('{a} verwijderen', { a: loan.name })" @click="emit('remove', loan)">
          <Trash2 :size="15" aria-hidden="true" />
        </button>
      </div>
    </header>

    <dl class="facts">
      <div><dt>{{ t('Nog af te betalen') }}</dt><dd class="money">{{ formatEuro(loan.balance) }}</dd></div>
      <div><dt>{{ t('Nog te gaan') }}</dt><dd>{{ formatDuration(effect.base.months) }}</dd></div>
      <div><dt>{{ t('Afbetaald in') }}</dt><dd>{{ endDate(effect.base.months) }}</dd></div>
      <div><dt>{{ t('Intrest die je nog betaalt') }}</dt><dd class="money">{{ formatInterest(effect.base.totalInterest) }}</dd></div>
    </dl>

    <div class="what-if">
      <h3>{{ t('Wat als je extra aflost?') }}</h3>
      <div class="sliders">
        <label class="control">
          <span class="field-label">{{ t('Elke maand extra') }}</span>
          <span class="slider-row">
            <input v-model.number="extraMonthly" type="range" min="0" max="1000" step="25" class="range range-sm" :aria-label="t('Extra aflossing per maand voor {a}', { a: loan.name })">
            <strong class="money">+ {{ formatEuroAlways(extraMonthly, 0) }}</strong>
          </span>
        </label>
        <label class="control">
          <span class="field-label">{{ t('Eén keer extra') }}</span>
          <span class="slider-row">
            <input v-model.number="lumpSum" type="range" min="0" :max="lumpMax" :step="lumpStep" class="range range-sm" :aria-label="t('Eenmalige aflossing voor {a}', { a: loan.name })">
            <strong class="money">{{ formatEuroAlways(lumpSum, 0) }}</strong>
          </span>
        </label>
      </div>

      <div v-if="lumpSum > 0" class="choice">
        <span class="field-label">{{ t('Na de eenmalige aflossing') }}</span>
        <div class="segmented" role="radiogroup" :aria-label="t('Na de eenmalige aflossing')">
          <label v-for="option in choiceOptions" :key="option.value" class="segment" :class="{ on: choice === option.value }">
            <input v-model="choice" type="radio" class="sr-only" :name="`keuze-${loan.id}`" :value="option.value">
            <strong>{{ option.label }}</strong>
            <small>{{ option.hint }}</small>
          </label>
        </div>
      </div>

      <div v-if="changed" class="outcome">
        <div v-if="choice === 'lager' && lumpSum > 0" class="outcome-item mint">
          <span>{{ t('Nieuwe maandlast') }}</span>
          <strong class="money">{{ formatEuroAlways(effect.newPayment) }}</strong>
          <small>{{ t('{bedrag} minder per maand', { bedrag: formatEuro(effect.paymentSaved) }) }}<template v-if="extraMonthly > 0"> · {{ t('klaar in {datum}', { datum: endDate(effect.withExtra.months) }) }}</template></small>
        </div>
        <button
          v-else
          type="button"
          class="outcome-item mint switchable"
          :aria-pressed="showRemaining"
          :title="t('Tik om te wisselen')"
          @click="showRemaining = !showRemaining"
        >
          <span class="switch-head">
            {{ showRemaining ? t('Nog te gaan') : t('Sneller afbetaald') }}
            <ArrowLeftRight :size="14" aria-hidden="true" />
          </span>
          <strong>{{ showRemaining ? formatDuration(effect.withExtra.months) : (effect.monthsSaved !== null ? formatDuration(effect.monthsSaved) : '–') }}</strong>
          <small>
            <template v-if="showRemaining">{{ t('i.p.v. {duur}', { duur: formatDuration(effect.base.months) }) }} · </template>{{ t('klaar in {datum}', { datum: endDate(effect.withExtra.months) }) }}
          </small>
        </button>
        <div class="outcome-item butter">
          <span>{{ t('Minder intrest') }}</span>
          <strong class="money">{{ formatEuroAlways(Math.max(0, effect.interestSaved)) }}</strong>
          <small v-if="effect.fee > 0">{{ t('na max.') }} <span class="money">{{ formatEuro(effect.fee) }}</span> {{ t('wederbeleggingsvergoeding') }}</small>
          <small v-else>{{ t('over de hele looptijd') }}</small>
        </div>
      </div>
      <p v-else class="muted small">{{ t('Schuif hierboven om het effect te zien.') }}</p>

      <ChartsBalanceChart :lines="lines" :start-year="startYear" />

      <p class="disclaimer">
        {{ t('Indicatieve berekening met een vaste maandlast en rente.') }}
        <template v-if="loan.mortgage">{{ t('Bij een woonkrediet mag de bank bij vervroegd terugbetalen een wederbeleggingsvergoeding vragen van maximaal 3 maanden intrest op het terugbetaalde bedrag. Vraag je bank naar de exacte voorwaarden.') }}</template>
      </p>
    </div>
  </article>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed, ref } from 'vue'
import { ArrowLeftRight, Landmark, Pencil, Trash2 } from '@lucide/vue'
import type { Loan } from '~/types/budget'

// Bij verborgen bedragen blijven je keuzes (extra aflossing), de nieuwe maandlast en de besparing op intrest zichtbaar;
// het saldo, wat je per maand minder betaalt en de wederbeleggingsvergoeding niet.
import { formatEuro, formatEuroAlways, formatMonth, formatNumber } from '~/utils/format'
import { type RepaymentChoice, extraRepayment, formatDuration } from '~/utils/loans'
import { monthKey } from '~/utils/months'

const props = withDefaults(defineProps<{ loan: Loan, readonly?: boolean }>(), { readonly: false })

const emit = defineEmits<{
  edit: [loan: Loan]
  remove: [loan: Loan]
}>()

const extraMonthly = ref(0)
const lumpSum = ref(0)
const choice = ref<RepaymentChoice>('korter')

/** Tik op het kader: wisselen tussen gewonnen tijd en resterende looptijd. */
const showRemaining = ref(false)

const choiceOptions: Array<{ value: RepaymentChoice, label: string, hint: string }> = [
  { value: 'korter', label: t('Sneller klaar'), hint: t('zelfde maandlast') },
  { value: 'lager', label: t('Lagere maandlast'), hint: t('zelfde looptijd') },
]

const lumpMax = computed(() => Math.max(1000, Math.min(50000, Math.floor(props.loan.balance / 1000) * 1000)))
const lumpStep = computed(() => (lumpMax.value > 10000 ? 500 : 100))

const effect = computed(() => extraRepayment(props.loan, extraMonthly.value, lumpSum.value, choice.value))
const changed = computed(() => extraMonthly.value > 0 || lumpSum.value > 0)
const startYear = new Date().getFullYear()

const lines = computed(() => {
  const list = [{ label: t('Zoals nu'), values: effect.value.base.yearlyBalance, color: '#cbb5f0' }]

  if (changed.value) list.push({ label: t('Met extra aflossen'), values: effect.value.withExtra.yearlyBalance, color: '#6fbf98' })

  return list
})

function endDate(months: number | null): string {
  if (months === null) return t('nooit')
  const now = new Date()

  return formatMonth(monthKey(new Date(now.getFullYear(), now.getMonth() + months, 1)))
}

function formatInterest(value: number): string {
  return Number.isFinite(value) ? formatEuro(value) : '∞'
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

.loan { display: grid; gap: 1.1rem; }

.loan-head { display: flex; align-items: center; gap: .9rem; }

.loan-icon { @include icon-tile(2.8rem); }

.loan-title {
  flex: 1;
  min-width: 0;

  h2 { font-size: 1.2rem; }
  p { font-size: .86rem; }
}

.loan-actions { display: flex; gap: .4rem; }

.from-costs {
  padding: .2rem .6rem;
  border: 1px solid var(--peach-edge);
  border-radius: 999px;
  background: var(--peach);
  font-size: .76rem;
  font-weight: 750;
  white-space: nowrap;
}

.facts {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: .8rem;
  padding: .9rem;
  border-radius: .9rem;
  background: var(--surface-soft);

  @include tablet { grid-template-columns: repeat(2, minmax(0, 1fr)); }

  dt { color: var(--ink-faint); font-size: .76rem; font-weight: 700; }
  dd { font-size: 1.05rem; font-weight: 800; }
}

.what-if { display: grid; gap: .9rem; }

h3 { font-size: 1rem; font-weight: 800; }

.sliders {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;

  @include mobile { grid-template-columns: minmax(0, 1fr); }
}

.control { display: grid; gap: .3rem; }

.slider-row {
  display: flex;
  align-items: center;
  gap: .8rem;

  .range { flex: 1; color: var(--mint-edge); }
  strong { min-width: 5.5rem; text-align: right; }
}

.outcome {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: .8rem;

  @include mobile { grid-template-columns: minmax(0, 1fr); }
}

.outcome-item {
  display: grid;
  gap: .1rem;
  padding: .8rem .9rem;
  border: 1px solid var(--edge);
  border-radius: .9rem;
  background: color-mix(in srgb, var(--fill) 50%, transparent);

  span { color: var(--ink-soft); font-size: .8rem; font-weight: 700; }
  strong { font-size: 1.3rem; font-weight: 850; letter-spacing: -.02em; }
  small { color: var(--ink-soft); font-size: .78rem; }
}

.small { font-size: .85rem; }

.disclaimer { color: var(--ink-faint); font-size: .76rem; line-height: 1.45; }
.choice { display: grid; gap: .4rem; }

.segmented {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: .5rem;
}

.segment {
  display: grid;
  gap: .05rem;
  padding: .6rem .7rem;
  border: 1px solid var(--line-strong);
  border-radius: .8rem;
  background: var(--surface-soft);
  text-align: center;
  cursor: pointer;

  strong { font-size: .9rem; }
  small { color: var(--ink-soft); font-size: .74rem; }

  &.on {
    border-color: var(--mint-edge);
    background: var(--mint);
    box-shadow: 0 3px 0 var(--mint-edge);
  }

  &:has(input:focus-visible) { outline: 3px solid #8e6cc0; outline-offset: 2px; }
}
.switchable {
  width: 100%;
  font: inherit;
  text-align: left;
  color: inherit;
  cursor: pointer;
  transition: transform .15s ease;

  &:hover { transform: translateY(-1px); }
  &:focus-visible { outline: 3px solid #8e6cc0; outline-offset: 2px; }
}

.switch-head { display: flex; align-items: center; gap: .35rem; }
</style>
