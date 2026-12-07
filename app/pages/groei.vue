<template>
  <div>
    <PageHeader :title="t('Je groei')" :intro="t('Elke goede budgetgewoonte laat je plant groeien. Verdien XP met maandquests, bouw een reeks op en verzamel badges.')" />

    <div class="top">
      <GameLevelCard :progress="store.progress" />

      <article class="surface streak-card">
        <h2><Flame :size="19" aria-hidden="true" /> {{ t('Reeks') }}</h2>
        <p class="streak-number">
          <strong>{{ store.progress.streak.current }}</strong>
          <span>{{ tn(store.progress.streak.current, 'maand op rij', 'maanden op rij') }}</span>
        </p>
        <p class="muted small">{{ t('Beste reeks: {n} · Een maand telt als ze eindigt zonder tekort.', { n: store.progress.streak.best }) }}</p>
        <ol class="calendar" :aria-label="t('Laatste 12 maanden')">
          <li v-for="cell in calendar" :key="cell.month" :class="cell.state" :title="`${formatMonth(cell.month)}: ${cell.label}`">
            <span class="cell-dot">
              <Check v-if="cell.state === 'ok'" :size="13" aria-hidden="true" />
            </span>
            <span class="cell-month">{{ shortMonth(Number(cell.month.slice(5)) - 1) }}</span>
            <span class="sr-only">{{ formatMonth(cell.month) }}: {{ cell.label }}</span>
          </li>
        </ol>
      </article>
    </div>

    <GameGardenCard class="garden-section" />

    <GameNoSpendCard class="no-spend-section" />

    <section class="surface records-section">
      <div class="section-head">
        <h2>{{ t('Persoonlijke records') }}</h2>
        <span class="muted">{{ t('Je beste maanden ooit') }}</span>
      </div>
      <GameRecordGrid :records="store.records" />
    </section>

    <section class="surface">
      <div class="section-head">
        <h2>{{ t('Badges') }}</h2>
        <span class="muted">{{ t('{n} van {totaal} verzameld', { n: store.progress.badges.length, totaal: badgeDefinitions.length }) }}</span>
      </div>
      <GameBadgeGrid :earned="store.progress.badges" />
    </section>

    <section class="levels surface">
      <h2>{{ t('Levels') }}</h2>
      <ol class="level-list">
        <li v-for="(level, index) in levels" :key="level.name" :class="{ reached: store.progress.xp >= level.min, current: store.progress.level.level === index + 1 }">
          <span class="level-plant"><GamePlantAvatar :level="index + 1" :animated="false" /></span>
          <strong>{{ t(level.name) }}</strong>
          <span class="muted">{{ formatNumber(level.min, 0) }} XP</span>
        </li>
      </ol>
    </section>

    <section class="surface how">
      <h2>{{ t('Zo verdien je XP') }}</h2>
      <ul>
        <li><span class="xp-pill">+20</span> {{ t('Bevestig al je inkomsten van een maand') }}</li>
        <li><span class="xp-pill">+20</span> {{ t('Bevestig al je kosten van een maand') }}</li>
        <li><span class="xp-pill">+60</span> {{ t('Stort minstens je geplande spaarbedrag') }}</li>
        <li><span class="xp-pill">+50</span> {{ t('Blijf binnen je budget') }}</li>
        <li><span class="xp-pill">+30 – 200</span> {{ t('Behaal een badge') }}</li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import { t, tn } from '~/utils/i18n'
import { computed } from 'vue'
import { Check, Flame } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { formatMonth, formatNumber, shortMonth } from '~/utils/format'
import { badgeDefinitions, levels, monthSucceeded } from '~/utils/game'
import { shiftMonth } from '~/utils/months'

useHead({ title: t('Groei') })

const store = useBudgetStore()

const calendar = computed(() => Array.from({ length: 12 }, (_, i) => {
  const month = shiftMonth(store.today, i - 11)
  const data = store.months[month]

  if (monthSucceeded(store.state, month)) return { month, state: 'ok', label: t('geslaagd') }
  if (data?.closedAt) return { month, state: 'miss', label: t('afgesloten met tekort') }
  if (data) return { month, state: 'open', label: t('nog open') }

  return { month, state: 'none', label: t('geen gegevens') }
}))
</script>

<style scoped lang="scss">
.top {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  gap: $gap;
  margin-bottom: $gap;

  @include tablet { grid-template-columns: minmax(0, 1fr); }
}

h2 {
  display: flex;
  align-items: center;
  gap: .4rem;
  font-size: 1.1rem;
}

.streak-card { display: grid; gap: .6rem; align-content: start; container-type: inline-size; }

.streak-number {
  display: flex;
  align-items: baseline;
  gap: .5rem;

  strong { font-size: 3rem; font-weight: 850; letter-spacing: -.05em; line-height: 1; }
  span { font-weight: 700; }
}

.small { font-size: .82rem; }

.calendar {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: .3rem;
  margin-top: .3rem;

  @include mobile { grid-template-columns: repeat(6, minmax(0, 1fr)); }

  // In een smalle kaart passen 12 maandnamen niet naast elkaar: dan twee rijen van zes.
  @container (max-width: 30rem) { grid-template-columns: repeat(6, minmax(0, 1fr)); }

  li { display: grid; min-width: 0; justify-items: center; gap: .2rem; }
}

.cell-dot {
  display: grid;
  place-items: center;
  width: 100%;
  max-width: 2rem;
  aspect-ratio: 1;
  border-radius: .55rem;
  background: var(--track);

  .ok & { background: var(--mint); box-shadow: 0 2px 0 var(--mint-edge); }
  .miss & { background: var(--rose); }
  .open & { background: var(--surface); border: 2px dashed var(--lavender-edge); }
}

.cell-month {
  overflow: hidden;
  max-width: 100%;
  color: var(--ink-faint);
  font-size: .68rem;
  font-weight: 700;
  white-space: nowrap;
}

section.surface, .garden-section, .no-spend-section { margin-bottom: $gap; }

.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: .5rem;
  margin-bottom: 1rem;

  span { font-size: .85rem; font-weight: 650; }
}

.levels h2, .how h2 { margin-bottom: 1rem; }

.level-list {
  display: grid;
  grid-template-columns: repeat(9, minmax(6rem, 1fr));
  gap: .6rem;
  overflow-x: auto;
  padding-bottom: .4rem;
  scroll-snap-type: x mandatory;

  li {
    display: grid;
    justify-items: center;
    gap: .15rem;
    padding: .6rem .4rem;
    border: 1px solid var(--line);
    border-radius: 1rem;
    font-size: .8rem;
    text-align: center;
    opacity: .5;
    scroll-snap-align: start;

    &.reached { opacity: 1; }
    &.current { border-color: var(--mint-edge); background: color-mix(in srgb, var(--mint) 40%, var(--surface)); box-shadow: 0 3px 0 var(--mint-edge); }
  }
}

.level-plant { width: 4rem; }

.how ul {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(17rem, 100%), 1fr));
  gap: .6rem;

  li { display: flex; align-items: center; gap: .6rem; font-size: .9rem; }
}

.xp-pill {
  flex: none;
  min-width: 3.2rem;
  padding: .15rem .5rem;
  border-radius: 999px;
  background: var(--lavender);
  font-size: .75rem;
  font-weight: 800;
  text-align: center;
}

</style>
