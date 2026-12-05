<template>
  <section class="surface plant-card">
    <div class="art">
      <GamePlantAvatar :level="store.progress.level.level" :mood="store.mood" :sleeping="sleeping" />
      <span class="weather" aria-hidden="true">
        <Droplet v-if="incomeQuest?.done" :size="18" class="drop" />
        <Sun v-if="hasExtra" :size="20" class="sun" />
      </span>
    </div>

    <div class="text">
      <h2>{{ t('Je plantje drinkt mee') }}</h2>
      <ul class="rows">
        <li>
          <Droplet :size="16" class="drop" aria-hidden="true" />
          <span>{{ incomeQuest?.done ? t('Inkomsten bevestigd deze maand') : t('Bevestig je inkomsten om je plantje water te geven') }}</span>
          <span class="tag" :class="{ done: incomeQuest?.done }">+{{ incomeQuest?.xp ?? 0 }} XP</span>
        </li>
        <li>
          <Sun :size="16" class="sun" aria-hidden="true" />
          <span>{{ hasExtra ? t('Extra inkomen deze maand: een zonnetje voor je plant') : t('Nog geen extra inkomen deze maand') }}</span>
        </li>
        <li>
          <Sprout :size="16" class="sprout" aria-hidden="true" />
          <span>{{ store.progress.xp }} XP<template v-if="store.progress.level.next !== null"> · {{ t('nog {xp} tot {level}', { xp: formatNumber(store.progress.level.next - store.progress.xp, 0), level: nextName }) }}</template><template v-else> {{ t('· hoogste level bereikt') }}</template></span>
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Droplet, Sprout, Sun } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { sleeping } from '~/utils/season'
import { formatNumber } from '~/utils/format'
import { levels } from '~/utils/game'
import { t } from '~/utils/i18n'

const store = useBudgetStore()

const incomeQuest = computed(() => store.quests.find(q => q.id === 'inkomsten'))

/** Een ingeplande extra (premie, bijles…) telt als zonnetje. */
const hasExtra = computed(() => store.monthExtras.some(e => e.item.kind === 'inkomen'))

const nextName = computed(() => t(levels[store.progress.level.level]?.name ?? ''))
</script>

<style scoped lang="scss">
.plant-card { display: flex; align-items: center; gap: 1.1rem; }

.art { position: relative; flex: none; width: 7rem; }

.weather { position: absolute; top: 0; right: -.2rem; display: grid; gap: .2rem; }

.text { flex: 1; min-width: 0; }

h2 { margin-bottom: .6rem; }

.rows { display: grid; gap: .5rem; font-size: .86rem; }

li { display: grid; grid-template-columns: 1rem minmax(0, 1fr) auto; align-items: center; gap: .55rem; }

.drop { color: #7fa3c9; }

.sun { color: #c9a33f; }

.sprout { color: #5e9e7f; }

.tag {
  padding: .1rem .5rem;
  border-radius: 999px;
  background: var(--track);
  color: var(--ink-faint);
  font-size: .72rem;
  font-weight: 800;

  &.done { background: var(--mint); color: var(--success-ink); }
}

@media (width <= 30rem) {
  .plant-card { flex-direction: column; align-items: stretch; }

  .art { align-self: center; }
}
</style>
