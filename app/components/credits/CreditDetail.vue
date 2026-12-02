<template>
  <div class="detail">
    <p class="as-of muted">{{ t('Stand na de betaling van {maand}', { maand: formatMonth(month) }) }}</p>

    <dl class="key-facts">
      <div><dt>{{ t('Geleend bedrag') }}</dt><dd class="money">{{ formatEuro(credit.principal) }}</dd></div>
      <div><dt>{{ t('Rentevoet') }}</dt><dd>{{ t('{pct} % per jaar', { pct: formatNumber(credit.annualRate, 2) }) }}</dd></div>
      <div><dt>{{ t('Looptijd') }}</dt><dd>{{ formatTerm(credit.termMonths) }}</dd></div>
      <div><dt>{{ t('Maandlast') }}</dt><dd class="money">{{ formatEuro(status.payment) }}</dd></div>
    </dl>

    <section class="progress-block">
      <div class="progress-head">
        <strong>{{ t('{pct} % afgelost', { pct: status.capitalPercent }) }}</strong>
        <span class="muted">{{ t('{n} van {totaal} betalingen', { n: status.paymentsMade, totaal: status.totalPayments }) }} · {{ formatMonth(credit.start) }} – {{ formatMonth(status.endMonth) }}</span>
      </div>
      <div class="big-track" role="progressbar" :aria-valuenow="status.capitalPercent" aria-valuemin="0" aria-valuemax="100" :aria-label="t('Deel van het geleende bedrag dat al afgelost is')">
        <div :style="{ width: `${status.capitalPercent}%` }" />
      </div>
      <p v-if="status.finished" class="done-note">{{ t('Dit krediet is volledig afbetaald. 🎉') }}</p>
      <p v-else class="muted small">{{ t('Nog {duur} te gaan.', { duur: formatTerm(status.paymentsLeft) }) }}</p>
    </section>

    <section class="split-cards">
      <article class="split-card paid">
        <h3>{{ t('Al betaald') }}</h3>
        <p class="money total">{{ formatEuro(status.paidTotal) }}</p>
        <dl>
          <div><dt><span class="dot capital" /> {{ t('Van het geleende bedrag') }}</dt><dd class="money">{{ formatEuro(status.paidCapital) }}</dd></div>
          <div><dt><span class="dot interest" /> {{ t('Intrest') }}</dt><dd class="money">{{ formatEuro(status.paidInterest) }}</dd></div>
        </dl>
        <div class="mini-bar" aria-hidden="true">
          <span class="capital" :style="{ flexGrow: status.paidCapital }" />
          <span class="interest" :style="{ flexGrow: status.paidInterest }" />
        </div>
      </article>
      <article class="split-card open">
        <h3>{{ t('Nog open') }}</h3>
        <p class="money total">{{ formatEuro(status.remainingTotal) }}</p>
        <dl>
          <div><dt><span class="dot capital" /> {{ t('Van het geleende bedrag') }}</dt><dd class="money">{{ formatEuro(status.remainingCapital) }}</dd></div>
          <div><dt><span class="dot interest" /> {{ t('Intrest') }}</dt><dd class="money">{{ formatEuro(status.remainingInterest) }}</dd></div>
        </dl>
        <div class="mini-bar" aria-hidden="true">
          <span class="capital" :style="{ flexGrow: status.remainingCapital }" />
          <span class="interest" :style="{ flexGrow: status.remainingInterest }" />
        </div>
      </article>
    </section>

    <section class="composition">
      <div class="donut-wrap">
        <ChartsDonutChart :segments="costSegments" :caption="t('Totaal terug te betalen')" :aria-label="t('Opbouw van wat je in totaal terugbetaalt')" />
      </div>
      <div class="composition-text">
        <h3>{{ t('Hoe zit dit krediet in elkaar?') }}</h3>
        <p>
          <I18nStrong
            text="Je leende {geleend} en betaalt in totaal {totaal} terug: daarvan is {intrest} intrest ({pct} van wat je terugbetaalt)."
            :values="{ geleend: formatEuro(credit.principal), totaal: formatEuro(status.totalCost), intrest: formatEuro(status.totalInterest), pct: formatPercent(interestShare) }"
          />
        </p>
        <p v-if="status.next">
          <I18nStrong
            text="Je volgende maandlast van {maandlast} is {intrest} intrest en {aflossing} aflossing. Elke maand gaat er iets minder naar intrest en iets meer naar je lening."
            :values="{ maandlast: formatEuro(status.next.payment), intrest: formatEuro(status.next.interest), aflossing: formatEuro(status.next.capital) }"
          />
        </p>
      </div>
    </section>

    <section>
      <h3>{{ t('Per jaar') }}</h3>
      <CreditsCreditYearsChart :years="status.years" />
      <details class="table-toggle">
        <summary>{{ t('Aflossingstabel per jaar') }}</summary>
        <div class="table-scroll">
          <table>
            <thead>
              <tr><th>{{ t('Jaar') }}</th><th>{{ t('Kapitaal') }}</th><th>{{ t('Intrest') }}</th><th>{{ t('Saldo einde jaar') }}</th></tr>
            </thead>
            <tbody>
              <tr v-for="year in status.years" :key="year.year" :class="year.done">
                <td>{{ year.year }}</td>
                <td class="money">{{ formatEuro(year.capital) }}</td>
                <td class="money">{{ formatEuro(year.interest) }}</td>
                <td class="money">{{ formatEuro(year.balance) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>
    </section>

    <p v-if="mismatch" class="mismatch">
      {{ t('Je kost staat op {kost}, de berekende maandlast is {maandlast}. Kleine verschillen komen van afrondingen of kosten bij de bank.', { kost: formatEuro(expense.amount), maandlast: formatEuro(status.payment) }) }}
    </p>
    <p class="disclaimer">
      {{ t('Berekend zoals Belgische banken: vaste maandlast en de gelijkwaardige maandrente van {pct} % per jaar. Door afrondingen kan je bank per maand een cent afwijken.', { pct: formatNumber(credit.annualRate, 2) }) }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed } from 'vue'
import type { CreditInfo, Expense, MonthKey } from '~/types/budget'
import { creditStatus, formatTerm } from '~/utils/credit'
import { formatEuro, formatMonth, formatNumber, formatPercent } from '~/utils/format'

const props = defineProps<{
  expense: Expense & { credit: CreditInfo }
  month: MonthKey
}>()

const credit = computed(() => props.expense.credit)
const status = computed(() => creditStatus(credit.value, props.month))
const interestShare = computed(() => (status.value.totalCost > 0 ? (status.value.totalInterest / status.value.totalCost) * 100 : 0))
const mismatch = computed(() => Math.abs(props.expense.amount - status.value.payment) >= 1)

const costSegments = computed(() => [
  { label: t('Geleend bedrag'), value: credit.value.principal, color: '#9fdcbf' },
  { label: t('Intrest'), value: status.value.totalInterest, color: '#ffc2ab' },
])
</script>

<style scoped lang="scss">
.detail { display: grid; gap: 1.2rem; }

.as-of { margin-top: -.6rem; font-size: .84rem; font-weight: 650; }

h3 { margin-bottom: .5rem; font-size: 1rem; font-weight: 800; }

.key-facts {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: .6rem;

  @include mobile { grid-template-columns: repeat(2, minmax(0, 1fr)); }

  div { padding: .6rem .7rem; border-radius: .8rem; background: var(--surface-soft); }
  dt { color: var(--ink-faint); font-size: .74rem; font-weight: 700; }
  dd { font-weight: 800; }
}

.progress-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: .3rem 1rem;
  margin-bottom: .4rem;

  span { font-size: .82rem; }
}

.big-track {
  height: 1rem;
  padding: 2px;
  border: 1px solid var(--mint-edge);
  border-radius: 999px;
  background: var(--surface);

  div { height: 100%; min-width: .5rem; border-radius: inherit; background: linear-gradient(90deg, #9fdcbf, #6fbf98); }
}

.small { margin-top: .35rem; font-size: .82rem; }

.done-note { margin-top: .4rem; font-weight: 750; }

.split-cards {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: .8rem;

  @include mobile { grid-template-columns: minmax(0, 1fr); }
}

.split-card {
  display: grid;
  gap: .45rem;
  padding: .9rem;
  border: 1px solid var(--line);
  border-radius: 1rem;

  &.paid { background: color-mix(in srgb, var(--mint) 30%, var(--surface)); }
  &.open { background: color-mix(in srgb, var(--peach) 30%, var(--surface)); }

  h3 { margin: 0; color: var(--ink-soft); font-size: .84rem; }
  .total { font-size: 1.45rem; font-weight: 850; letter-spacing: -.03em; }

  dl { display: grid; gap: .25rem; }
  dl div { display: flex; justify-content: space-between; gap: .6rem; font-size: .86rem; }
  dt { display: flex; align-items: center; gap: .35rem; color: var(--ink-soft); }
  dd { font-weight: 750; }
}

.dot { width: .65rem; height: .65rem; flex: none; border-radius: .2rem; }
.dot.capital, .mini-bar .capital { background: #9fdcbf; }
.dot.interest, .mini-bar .interest { background: #ffc2ab; }

.mini-bar {
  display: flex;
  gap: 2px;
  height: .5rem;
  overflow: hidden;
  border-radius: 999px;

  span { min-width: 2px; }
}

.composition {
  display: grid;
  grid-template-columns: 12rem minmax(0, 1fr);
  align-items: center;
  gap: 1.2rem;

  @include mobile { grid-template-columns: minmax(0, 1fr); }

  p { color: var(--ink-soft); font-size: .9rem; line-height: 1.5; }
  p + p { margin-top: .5rem; }
  strong { color: var(--ink); }
}

.donut-wrap { width: 12rem; justify-self: center; }

.table-toggle {
  margin-top: .7rem;

  summary { color: var(--ink-soft); font-size: .86rem; font-weight: 750; cursor: pointer; }
}

.table-scroll { max-height: 16rem; margin-top: .5rem; overflow: auto; border-radius: .7rem; }

table {
  width: 100%;
  border-collapse: collapse;
  font-size: .84rem;

  th {
    position: sticky;
    top: 0;
    padding: .45rem .6rem;
    background: var(--track);
    color: var(--ink-soft);
    font-size: .76rem;
    text-align: right;

    &:first-child { text-align: left; }
  }

  td {
    padding: .4rem .6rem;
    border-bottom: 1px solid var(--track);
    text-align: right;

    &:first-child { font-weight: 750; text-align: left; }
  }

  tr.ja td { color: var(--ink-faint); }
  tr.deels td:first-child::after { content: ' ·'; color: var(--mint-edge); }
}

.mismatch {
  padding: .6rem .8rem;
  border-radius: .7rem;
  background: var(--butter);
  font-size: .84rem;
}

.disclaimer { color: var(--ink-faint); font-size: .76rem; }
</style>
