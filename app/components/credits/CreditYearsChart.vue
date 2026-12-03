<template>
  <div class="years">
    <ul class="years-legend">
      <li><span class="dot capital" /> {{ t('Kapitaal (afgelost)') }}</li>
      <li><span class="dot interest" /> {{ t('Intrest') }}</li>
      <li><span class="dot paid" /> {{ t('Al betaald') }}</li>
    </ul>
    <div class="bars" role="img" :aria-label="ariaLabel">
      <div
        v-for="year in years"
        :key="year.year"
        class="bar"
        :class="year.done"
        :title="t('{a}: {b} kapitaal + {c} intrest', { a: year.year, b: formatEuro(year.capital), c: formatEuro(year.interest) })"
      >
        <span class="interest" :style="{ height: `${(year.interest / max) * 100}%` }" />
        <span class="capital" :style="{ height: `${(year.capital / max) * 100}%` }" />
      </div>
    </div>
    <div class="axis" aria-hidden="true">
      <span>{{ years[0]?.year }}</span>
      <span>{{ years.at(-1)?.year }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed } from 'vue'
import type { YearSplit } from '~/utils/credit'
import { formatEuro } from '~/utils/format'

const props = defineProps<{ years: YearSplit[] }>()

const max = computed(() => Math.max(1, ...props.years.map(y => y.capital + y.interest)))

const ariaLabel = computed(() => {
  const first = props.years[0]
  const last = props.years.at(-1)

  if (!first || !last) return t('Geen gegevens')

  return t('In {a} betaal je {b} intrest en {c} kapitaal; in {d} {e} intrest en {f} kapitaal.', { a: first.year, b: formatEuro(first.interest), c: formatEuro(first.capital), d: last.year, e: formatEuro(last.interest), f: formatEuro(last.capital) })
})
</script>

<style scoped lang="scss">
.years { display: grid; gap: .5rem; }

.years-legend {
  display: flex;
  flex-wrap: wrap;
  gap: .3rem 1rem;
  color: var(--ink-soft);
  font-size: .78rem;
  font-weight: 650;

  li { display: flex; align-items: center; gap: .35rem; }
}

.dot { width: .7rem; height: .7rem; border-radius: .25rem; }
.dot.capital { background: #9fdcbf; }
.dot.interest { background: #ffc2ab; }
.dot.paid { background: var(--line-strong); }

.bars {
  display: grid;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  align-items: end;
  gap: 2px;
  height: 9rem;
  padding: .3rem;
  border-radius: .8rem;
  background: var(--surface-soft);
}

.bar {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  height: 100%;
  border-radius: .25rem;

  span { display: block; }
  .interest { background: #ffc2ab; border-radius: .25rem .25rem 0 0; }
  .capital { background: #9fdcbf; }

  // Wat al betaald is, wordt gedimd.
  &.ja { opacity: .38; }
  &.deels { box-shadow: 0 -3px 0 var(--ink-soft) inset; }
}

.axis {
  display: flex;
  justify-content: space-between;
  color: var(--ink-faint);
  font-size: .74rem;
  font-weight: 700;
}
</style>
