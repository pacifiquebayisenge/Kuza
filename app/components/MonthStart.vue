<template>
  <section class="month-start surface">
    <div class="sprout mint"><Sprout :size="30" aria-hidden="true" /></div>
    <h2>{{ t('{maand} is nog leeg', { maand: formatMonthTitle(store.selectedMonth) }) }}</h2>
    <p class="muted">
      {{ t('Geef elke maand opnieuw je inkomsten en kosten in. Zo klopt je budget altijd met wat er echt binnenkwam en buitenging.') }}
    </p>

    <div class="choices">
      <button v-if="store.template" type="button" class="choice lavender" @click="store.startMonth(true)">
        <Copy :size="20" aria-hidden="true" />
        <strong>{{ t('Vertrek van {maand}', { maand: formatMonth(store.template.month) }) }}</strong>
        <span>{{ tn(sourceCount, '{n} bron als voorstel. Je bevestigt elk bedrag zelf.', '{n} bronnen als voorstel. Je bevestigt elk bedrag zelf.') }}</span>
      </button>
      <button type="button" class="choice subtle" @click="store.startMonth(false)">
        <FilePlus2 :size="20" aria-hidden="true" />
        <strong>{{ t('Leeg beginnen') }}</strong>
        <span>{{ t('Alles zelf opnieuw ingeven.') }}</span>
      </button>
    </div>

    <p v-if="store.monthExtras.length > 0" class="planned">
      {{ tn(store.monthExtras.length, 'Er staat al {n} extra post gepland voor deze maand.', 'Er staan al {n} extra posten gepland voor deze maand.') }}
    </p>

    <p class="reward"><Sparkles :size="15" aria-hidden="true" /> {{ t('Elke volledige check-in levert tot 150 XP op.') }}</p>
  </section>
</template>

<script setup lang="ts">
import { t, tn } from '~/utils/i18n'
import { computed } from 'vue'
import { Copy, FilePlus2, Sparkles, Sprout } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { formatMonth, formatMonthTitle } from '~/utils/format'

const store = useBudgetStore()

const sourceCount = computed(() => (store.template ? store.template.incomes.length + store.template.expenses.length : 0))
</script>

<style scoped lang="scss">
.month-start {
  display: grid;
  justify-items: center;
  gap: .8rem;
  padding: clamp(1.5rem, 5vw, 3rem) clamp(1rem, 4vw, 2.5rem);
  text-align: center;
  background: radial-gradient(ellipse at 50% 0%, var(--glow-mint), transparent 60%), var(--surface);

  h2 { font-size: clamp(1.3rem, 3vw, 1.7rem); }
  > p { max-width: 46ch; }
}

.sprout { @include icon-tile(3.6rem); border-radius: 1.1rem; }

.choices {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(14rem, 100%), 1fr));
  gap: .8rem;
  width: min(100%, 36rem);
  margin-top: .4rem;
}

.choice {
  display: grid;
  justify-items: start;
  gap: .3rem;
  padding: 1rem;
  border: 1px solid var(--edge);
  border-radius: 1rem;
  color: var(--ink);
  background: var(--fill);
  box-shadow: 0 4px 0 var(--edge);
  text-align: left;
  cursor: pointer;
  transition: transform .18s ease, box-shadow .18s ease;

  &:hover { transform: translateY(-2px); box-shadow: 0 6px 0 var(--edge); }
  &:active { transform: translateY(3px); box-shadow: 0 1px 0 var(--edge); }

  span { color: var(--ink-soft); font-size: .84rem; }
}

.planned {
  padding: .45rem .8rem;
  border-radius: .7rem;
  background: var(--sky);
  font-size: .86rem;
  font-weight: 650;
}

.reward {
  display: flex;
  align-items: center;
  gap: .35rem;
  color: var(--ink-soft);
  font-size: .84rem;
  font-weight: 650;
}
</style>
