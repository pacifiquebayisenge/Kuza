<template>
  <section class="simulator surface">
    <header class="sim-head">
      <span class="sim-icon sky"><FlaskConical :size="20" aria-hidden="true" /></span>
      <div>
        <h2>{{ t('Wat als ik meer spaar?') }}</h2>
        <p class="muted">{{ t('Speel met een extra maandbedrag en zie meteen wanneer je je doelen haalt. Er verandert niets tot je op "Toepassen" klikt.') }}</p>
      </div>
    </header>

    <div class="controls">
      <label class="control">
        <span class="field-label">{{ t('Extra per maand') }}</span>
        <span class="slider-row">
          <input v-model.number="extra" type="range" min="0" max="500" step="10" class="range range-sm" :aria-label="t('Extra spaarbedrag per maand')">
          <strong class="money value">+ {{ formatEuro(extra, 0) }}</strong>
        </span>
      </label>
      <div class="control">
        <span class="field-label">{{ t('Naar welk doel?') }}</span>
        <AppSelect v-model="split" :options="splitOptions" :label="t('Naar welk doel?')" />
      </div>
    </div>

    <p class="budget-note" :class="{ warn: freeAfter < 0 }">
      <template v-if="freeAfter >= 0">
        <I18nStrong text="Daarna hou je nog {bedrag} per maand vrij te besteden." :values="{ bedrag: formatEuro(freeAfter) }" />
      </template>
      <template v-else>
        <I18nStrong text="Let op: dan kom je {bedrag} per maand tekort." :values="{ bedrag: formatEuro(-freeAfter) }" />
      </template>
    </p>

    <ul class="results">
      <li v-for="row in results" :key="row.goal.id" :class="row.goal.color">
        <div class="result-name">
          <strong>{{ row.goal.name }}</strong>
          <span v-if="row.extra > 0" class="money extra">+ {{ t('{bedrag} / maand', { bedrag: formatEuro(row.extra) }) }}</span>
        </div>
        <div v-if="row.withoutTarget" class="dates">
          <span class="muted year-label">{{ t('Over een jaar') }}</span>
          <span class="date-old money">{{ formatEuro(row.inYearNow) }}</span>
          <ArrowRight :size="15" aria-hidden="true" />
          <span class="date-new money">{{ formatEuro(row.inYearNew) }}</span>
        </div>
        <div v-else class="dates">
          <span class="date-old">{{ dateText(row.currentDate) }}</span>
          <ArrowRight :size="15" aria-hidden="true" />
          <span class="date-new">{{ dateText(row.newDate) }}</span>
        </div>
        <span class="gain" :class="{ none: row.withoutTarget ? row.extra <= 0 : !row.monthsFaster && !row.becomesReachable }">{{ gainText(row) }}</span>
      </li>
      <li v-if="results.length === 0" class="muted">{{ t('Voeg eerst een spaardoel toe.') }}</li>
    </ul>

    <footer class="sim-actions">
      <button type="button" class="btn tactile btn-sm subtle" :disabled="extra === 0" @click="extra = 0">{{ t('Terugzetten') }}</button>
      <button type="button" class="btn tactile btn-sm mint" :disabled="extra === 0" @click="apply">
        <Check :size="15" aria-hidden="true" /> {{ t('Toepassen op mijn doelen') }}
      </button>
    </footer>
  </section>
</template>

<script setup lang="ts">
import { t, tn } from '~/utils/i18n'
import { computed, ref } from 'vue'
import { ArrowRight, Check, FlaskConical } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { roundCents } from '~/utils/budget'
import { formatEuro, formatMonth } from '~/utils/format'
import { canReceiveExtra, simulateSavings, type GoalSimulation } from '~/utils/simulator'

const store = useBudgetStore()
const extra = ref(50)
const split = ref('evenredig')

const splitOptions = computed(() => [
  { value: 'evenredig', label: t('Verdeeld over alle doelen') },
  ...openGoals.value.map(goal => ({ value: goal.id, label: goal.name, color: `var(--${goal.color})` })),
])

const openGoals = computed(() => store.goals.filter(canReceiveExtra))
const results = computed(() => simulateSavings(store.goals, extra.value, split.value, new Date(), store.addedThisMonth))
const freeAfter = computed(() => roundCents(store.summary.free - extra.value))

function dateText(date: string | null): string {
  return date ? formatMonth(date) : 'nooit'
}

function gainText(row: GoalSimulation): string {
  if (row.becomesReachable) return t('wordt haalbaar')
  if (row.withoutTarget) return row.extra > 0 ? t('+ {bedrag} na een jaar', { bedrag: formatEuro(row.inYearNew - row.inYearNow) }) : t('geen verschil')
  if (!row.monthsFaster) return row.goal.saved >= row.goal.target ? t('al bereikt') : t('geen verschil')

  return tn(row.monthsFaster, '{n} maand sneller', '{n} maanden sneller')
}

function apply() {
  for (const row of results.value) {
    if (row.extra > 0) store.updateGoal(row.goal.id, { monthly: row.newMonthly })
  }

  extra.value = 0
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

.simulator { display: grid; gap: 1rem; }

.sim-head {
  display: flex;
  align-items: flex-start;
  gap: .9rem;

  h2 { font-size: 1.1rem; }
  p { margin-top: .15rem; font-size: .88rem; }
}

.sim-icon { @include icon-tile(2.6rem); }

.controls {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
  gap: 1rem;

  @include mobile { grid-template-columns: minmax(0, 1fr); }
}

.control { display: grid; gap: .35rem; }

.slider-row {
  display: flex;
  align-items: center;
  gap: .8rem;
  min-height: 2.5rem;

  .range { flex: 1; color: var(--mint-edge); }
}

.value { min-width: 5.5rem; font-size: 1.05rem; text-align: right; }

.budget-note {
  padding: .6rem .8rem;
  border-radius: .8rem;
  background: color-mix(in srgb, var(--mint) 45%, transparent);
  font-size: .9rem;

  &.warn { background: var(--rose); }
}

.results { display: grid; gap: .5rem; }

.results li {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  align-items: center;
  gap: .4rem 1rem;
  padding: .65rem .8rem;
  border-left: 4px solid var(--edge);
  border-radius: .8rem;
  background: var(--surface-soft);

  @include mobile { grid-template-columns: minmax(0, 1fr) auto; .dates { grid-column: 1 / -1; grid-row: 2; } }
}

.result-name {
  display: grid;
  min-width: 0;

  .extra { color: var(--ink-faint); font-size: .76rem; font-weight: 650; }
}

.dates {
  display: flex;
  align-items: center;
  gap: .4rem;
  font-size: .88rem;
}

.date-old { color: var(--ink-faint); text-decoration: line-through; }

.date-new { font-weight: 750; }

.gain {
  padding: .15rem .55rem;
  border-radius: 999px;
  background: var(--mint);
  font-size: .76rem;
  font-weight: 750;
  white-space: nowrap;

  &.none { background: var(--track); color: var(--ink-soft); }
}

.sim-actions { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: .5rem; }

.year-label { margin-right: .2rem; font-size: .82rem; }
</style>
