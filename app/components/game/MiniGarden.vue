<template>
  <ol class="mini-garden">
    <li v-for="(plot, index) in plots" :key="plot.month">
      <GameGardenPlant :state="plot.state" :kind="plot.kind" :color="plot.color" :edge="plot.edge" :index="index" />
      <span class="soil" />
      <small>{{ shortMonth(Number(plot.month.slice(5)) - 1).slice(0, 1) }}</small>
    </li>
  </ol>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useBudgetStore } from '~/stores/budget'
import { shortMonth } from '~/utils/format'
import { gardenPlots } from '~/utils/garden'

/** Je tuin van een heel jaar op één rij, voor het jaarverhaal. */
const props = defineProps<{ months: string[] }>()

const store = useBudgetStore()

const plots = computed(() => {
  const sorted = [...props.months].sort()

  return sorted.length ? gardenPlots(store.state, sorted[0]!, sorted.at(-1)!, store.today) : []
})
</script>

<style scoped lang="scss">
.mini-garden {
  display: grid;
  grid-template-columns: repeat(6, 2.6rem);
  gap: .5rem .3rem;
  justify-content: center;

  li { display: grid; justify-items: center; }
  :deep(.plant) { max-width: 2.4rem; }
  small { color: var(--ink-soft); font-size: .62rem; font-weight: 800; }
}

.soil { width: 90%; height: .3rem; margin-top: -.25rem; border-radius: 999px; background: #c9a98a; opacity: .8; }
</style>
