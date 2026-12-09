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
          <span class="control-head">
            <span class="field-label">{{ t('Elke maand extra') }}</span>
            <strong class="money">+ {{ formatEuroAlways(extraMonthly, 0) }}</strong>
          </span>
          <input v-model.number="extraMonthly" type="range" min="0" max="1000" step="25" class="range range-sm" :aria-label="t('Extra aflossing per maand voor {a}', { a: loan.name })">
        </label>
        <label class="control">
          <span class="control-head">
            <span class="field-label">{{ t('Eén keer extra') }}</span>
            <strong class="money">{{ formatEuroAlways(lumpSum, 0) }}</strong>
          </span>
          <input v-model.number="lumpSum" type="range" min="0" :max="lumpMax" :step="lumpStep" class="range range-sm" :aria-label="t('Eenmalige aflossing voor {a}', { a: loan.name })">
        </label>
      </div>

      <!-- Alles wat je uitkomst toont, samen in één gekleurd kader. -->
      <div v-if="changed" class="result">
        <!-- Na een eenmalige aflossing: kleine schakelaar, met één zin uitleg eronder. -->
        <div v-if="lumpSum > 0" class="choice">
          <div class="pills" role="radiogroup" :aria-label="t('Na de eenmalige aflossing')">
            <label v-for="option in choiceOptions" :key="option.value" class="pill" :class="{ on: choice === option.value }">
              <input v-model="choice" type="radio" class="sr-only" :name="`keuze-${loan.id}`" :value="option.value">
              {{ option.label }}
            </label>
          </div>
          <p class="muted small">{{ choice === 'korter' ? t('Je maandlast blijft gelijk, je bent sneller klaar.') : t('Je looptijd blijft gelijk, je betaalt minder per maand.') }}</p>
        </div>

        <!-- Eén overzicht: zoals nu → met extra. Daaronder de winst in twee vrolijke labels. -->
        <div class="compare">
          <span />
          <span class="col-head">{{ t('Zoals nu') }}</span>
          <span />
          <span class="col-head new">{{ t('Met extra') }}</span>

          <span class="row-label">{{ t('Klaar in') }}</span>
          <span class="old">{{ endDate(effect.base.months) }}</span>
          <ArrowRight :size="14" class="arrow" aria-hidden="true" />
          <strong>{{ endDate(effect.withExtra.months) }}</strong>

          <template v-if="choice === 'lager' && lumpSum > 0">
            <span class="row-label">{{ t('Maandlast') }}</span>
            <span class="old money">{{ formatEuro(loan.monthlyPayment) }}</span>
            <ArrowRight :size="14" class="arrow" aria-hidden="true" />
            <strong class="money">{{ formatEuroAlways(effect.newPayment) }}</strong>
          </template>

          <span class="row-label">{{ t('Intrest') }}</span>
          <span class="old money">{{ formatInterest(effect.base.totalInterest) }}</span>
          <ArrowRight :size="14" class="arrow" aria-hidden="true" />
          <strong class="money">{{ formatInterest(effect.base.totalInterest - Math.max(0, effect.interestSaved)) }}</strong>
        </div>

        <div class="wins">
          <span v-if="effect.monthsSaved" class="win sky">⏱️ {{ t('{duur} sneller', { duur: formatDuration(effect.monthsSaved) }) }}</span>
          <span v-if="effect.interestSaved > 0" class="win butter">💰 {{ t('{bedrag} minder intrest', { bedrag: formatEuroAlways(effect.interestSaved, 0) }) }}</span>
        </div>
        <p v-if="effect.fee > 0" class="disclaimer">
          {{ t('na max.') }} <span class="money">{{ formatEuro(effect.fee) }}</span> {{ t('wederbeleggingsvergoeding') }}
        </p>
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
import { ArrowRight, Landmark, Pencil, Trash2 } from '@lucide/vue'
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

const choiceOptions: Array<{ value: RepaymentChoice, label: string }> = [
  { value: 'korter', label: t('Sneller klaar') },
  { value: 'lager', label: t('Lagere maandlast') },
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

.control {
  display: grid;
  gap: .35rem;

  .range { width: 100%; color: var(--mint-edge); }
}

// Label links, bedrag rechts, op één lijn boven de schuifbalk: geen lege ruimte ernaast.
.control-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: .6rem;

  strong { font-size: 1rem; font-weight: 850; }
}

// Gekleurd kader rond keuze, vergelijking en winst.
// Zacht getint kader rond keuze, vergelijking en winst: net genoeg kleur, geen harde rand.
.result {
  display: grid;
  gap: .75rem;
  padding: .85rem;
  border-radius: 1.1rem;
  background: color-mix(in srgb, var(--mint) 28%, var(--surface));
}

.choice {
  display: grid;
  justify-items: center;
  gap: .3rem;
  text-align: center;

  p { margin: 0; font-size: .8rem; }
}

.pills {
  display: inline-flex;
  gap: .15rem;
  padding: .2rem;
  border-radius: 999px;
  background: color-mix(in srgb, var(--surface) 80%, transparent);
}

.pill {
  padding: .3rem .8rem;
  border-radius: 999px;
  color: var(--ink-faint);
  font-size: .8rem;
  font-weight: 700;
  cursor: pointer;
  transition: background .15s ease, color .15s ease;

  &.on {
    background: color-mix(in srgb, var(--mint) 70%, var(--surface));
    color: var(--ink-soft);
  }

  &:has(input:focus-visible) { outline: 3px solid #8e6cc0; outline-offset: 2px; }
}

// Vergelijking: label · zoals nu → met extra.
.compare {
  display: grid;
  grid-template-columns: auto 1fr auto 1fr;
  align-items: center;
  gap: .45rem .6rem;
  padding: .7rem .8rem;
  border-radius: .85rem;
  background: color-mix(in srgb, var(--surface) 80%, transparent);

  .col-head { color: var(--ink-faint); font-size: .68rem; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; }
  .col-head.new { color: var(--mint-ink, var(--ink-soft)); }
  .row-label { color: var(--ink-soft); font-size: .82rem; font-weight: 700; }
  .row-label, .old, strong { white-space: nowrap; }
  .old { color: var(--ink-faint); font-size: .86rem; text-decoration: line-through; text-decoration-color: color-mix(in srgb, var(--ink-faint) 50%, transparent); }
  .arrow { color: var(--ink-faint); }
  strong { font-size: .95rem; font-weight: 800; }
}

.wins {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: .5rem;
}

// Kleine, zachte labels zonder rand.
.win {
  padding: .3rem .7rem;
  border-radius: 999px;
  background: color-mix(in srgb, var(--fill) 65%, var(--surface));
  color: var(--ink-soft);
  font-size: .8rem;
  font-weight: 750;
  animation: pop .35s cubic-bezier(.3, 1.6, .5, 1);
}

@keyframes pop {
  from { transform: scale(.85); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .win { animation: none; }
}

.small { font-size: .85rem; }

.result .disclaimer { margin: -.4rem 0 0; text-align: center; }

.disclaimer { color: var(--ink-faint); font-size: .76rem; line-height: 1.45; }

</style>
