<template>
  <div class="detail">
    <p class="as-of muted">Stand na de betaling van {{ formatMonth(month) }}</p>

    <dl class="key-facts">
      <div><dt>Geleend bedrag</dt><dd class="money">{{ formatEuro(credit.principal) }}</dd></div>
      <div><dt>Rentevoet</dt><dd>{{ formatNumber(credit.annualRate, 2) }} % per jaar</dd></div>
      <div><dt>Looptijd</dt><dd>{{ formatTerm(credit.termMonths) }}</dd></div>
      <div><dt>Maandlast</dt><dd class="money">{{ formatEuro(status.payment) }}</dd></div>
    </dl>

    <section class="progress-block">
      <div class="progress-head">
        <strong>{{ status.capitalPercent }} % afgelost</strong>
        <span class="muted">{{ status.paymentsMade }} van {{ status.totalPayments }} betalingen · {{ formatMonth(credit.start) }} – {{ formatMonth(status.endMonth) }}</span>
      </div>
      <div class="big-track" role="progressbar" :aria-valuenow="status.capitalPercent" aria-valuemin="0" aria-valuemax="100" aria-label="Deel van het geleende bedrag dat al afgelost is">
        <div :style="{ width: `${status.capitalPercent}%` }" />
      </div>
      <p v-if="status.finished" class="done-note">Dit krediet is volledig afbetaald. 🎉</p>
      <p v-else class="muted small">Nog {{ formatTerm(status.paymentsLeft) }} te gaan.</p>
    </section>

    <section class="split-cards">
      <article class="split-card paid">
        <h3>Al betaald</h3>
        <p class="money total">{{ formatEuro(status.paidTotal) }}</p>
        <dl>
          <div><dt><span class="dot capital" /> Van het geleende bedrag</dt><dd class="money">{{ formatEuro(status.paidCapital) }}</dd></div>
          <div><dt><span class="dot interest" /> Intrest</dt><dd class="money">{{ formatEuro(status.paidInterest) }}</dd></div>
        </dl>
        <div class="mini-bar" aria-hidden="true">
          <span class="capital" :style="{ flexGrow: status.paidCapital }" />
          <span class="interest" :style="{ flexGrow: status.paidInterest }" />
        </div>
      </article>
      <article class="split-card open">
        <h3>Nog open</h3>
        <p class="money total">{{ formatEuro(status.remainingTotal) }}</p>
        <dl>
          <div><dt><span class="dot capital" /> Van het geleende bedrag</dt><dd class="money">{{ formatEuro(status.remainingCapital) }}</dd></div>
          <div><dt><span class="dot interest" /> Intrest</dt><dd class="money">{{ formatEuro(status.remainingInterest) }}</dd></div>
        </dl>
        <div class="mini-bar" aria-hidden="true">
          <span class="capital" :style="{ flexGrow: status.remainingCapital }" />
          <span class="interest" :style="{ flexGrow: status.remainingInterest }" />
        </div>
      </article>
    </section>

    <section class="composition">
      <div class="donut-wrap">
        <ChartsDonutChart :segments="costSegments" caption="Totaal terug te betalen" aria-label="Opbouw van wat je in totaal terugbetaalt" />
      </div>
      <div class="composition-text">
        <h3>Hoe zit dit krediet in elkaar?</h3>
        <p>
          Je leende <strong class="money">{{ formatEuro(credit.principal) }}</strong> en betaalt in totaal
          <strong class="money">{{ formatEuro(status.totalCost) }}</strong> terug: daarvan is
          <strong class="money">{{ formatEuro(status.totalInterest) }}</strong> intrest
          ({{ formatPercent(interestShare) }} van wat je terugbetaalt).
        </p>
        <p v-if="status.next">
          Je volgende maandlast van <strong class="money">{{ formatEuro(status.next.payment) }}</strong> is
          <strong class="money">{{ formatEuro(status.next.interest) }}</strong> intrest en
          <strong class="money">{{ formatEuro(status.next.capital) }}</strong> aflossing.
          Elke maand gaat er iets minder naar intrest en iets meer naar je lening.
        </p>
      </div>
    </section>

    <section>
      <h3>Per jaar</h3>
      <CreditsCreditYearsChart :years="status.years" />
      <details class="table-toggle">
        <summary>Aflossingstabel per jaar</summary>
        <div class="table-scroll">
          <table>
            <thead>
              <tr><th>Jaar</th><th>Kapitaal</th><th>Intrest</th><th>Saldo einde jaar</th></tr>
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
      Je kost staat op {{ formatEuro(expense.amount) }}, de berekende maandlast is {{ formatEuro(status.payment) }}.
      Kleine verschillen komen van afrondingen of kosten bij de bank.
    </p>
    <p class="disclaimer">
      Berekend zoals Belgische banken: vaste maandlast en de gelijkwaardige maandrente van {{ formatNumber(credit.annualRate, 2) }} % per jaar.
      Door afrondingen kan je bank per maand een cent afwijken.
    </p>
  </div>
</template>

<script setup lang="ts">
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
  { label: 'Geleend bedrag', value: credit.value.principal, color: '#9fdcbf' },
  { label: 'Intrest', value: status.value.totalInterest, color: '#ffc2ab' },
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
