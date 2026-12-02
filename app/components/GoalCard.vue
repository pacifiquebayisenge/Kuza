<template>
  <article class="goal surface" :class="goal.color">
    <header class="goal-head">
      <ChartsProgressRing v-if="withTarget" :value="progress" :color="pastelHex[goal.color]" />
      <span v-else class="pot-icon" :class="goal.color"><PiggyBank :size="30" aria-hidden="true" /></span>
      <div class="title">
        <h3>
          {{ goal.name }}
          <span v-if="goal.emergency" class="badge badge-sm tag">Noodfonds</span>
        </h3>
        <p class="money amounts">
          <strong>{{ formatEuro(goal.saved) }}</strong>
          <span v-if="withTarget"> van {{ formatEuro(goal.target) }}</span>
          <span v-else> op deze pot</span>
        </p>
        <span class="goal-status" :class="statusInfo.tone">{{ statusInfo.text }}</span>
      </div>
    </header>

    <dl class="facts">
      <div>
        <dt>Per maand</dt>
        <dd class="money">{{ formatEuro(goal.monthly) }}</dd>
      </div>
      <div v-if="withTarget">
        <dt>Nog nodig</dt>
        <dd class="money">{{ formatEuro(remaining) }}</dd>
      </div>
      <div v-else>
        <dt>Over een jaar</dt>
        <dd class="money">{{ formatEuro(goal.saved + goal.monthly * 12) }}</dd>
      </div>
      <div v-if="needed !== null">
        <dt>Nodig per maand</dt>
        <dd class="money">{{ formatEuro(needed) }}</dd>
      </div>
      <div v-if="withTarget">
        <dt>{{ goal.deadline ? 'Doel' : 'Verwacht' }}</dt>
        <dd>{{ dateText }}</dd>
      </div>
    </dl>

    <footer class="goal-actions">
      <button type="button" class="btn tactile btn-sm mint" @click="emit('deposit', goal)">
        <Plus :size="15" aria-hidden="true" /> Storten
      </button>
      <button type="button" class="btn tactile btn-sm subtle" @click="emit('edit', goal)">
        <Pencil :size="15" aria-hidden="true" /> Bewerken
      </button>
      <button type="button" class="btn tactile btn-sm rose btn-square" :aria-label="`${goal.name} verwijderen`" @click="emit('remove', goal)">
        <Trash2 :size="15" aria-hidden="true" />
      </button>
    </footer>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Pencil, PiggyBank, Plus, Trash2 } from '@lucide/vue'
import type { SavingsGoal } from '~/types/budget'
import { pastelHex } from '~/utils/colors'
import { formatEuro, formatMonth } from '~/utils/format'
import { expectedDate, goalProgress, goalRemaining, goalStatus, hasTarget, requiredMonthly } from '~/utils/goals'

const props = defineProps<{ goal: SavingsGoal }>()
const emit = defineEmits<{
  deposit: [goal: SavingsGoal]
  edit: [goal: SavingsGoal]
  remove: [goal: SavingsGoal]
}>()

const withTarget = computed(() => hasTarget(props.goal))
const progress = computed(() => goalProgress(props.goal))
const remaining = computed(() => goalRemaining(props.goal))
const needed = computed(() => requiredMonthly(props.goal))

const statusInfo = computed(() => {
  switch (goalStatus(props.goal)) {
    case 'bereikt': return { tone: 'ok', text: 'Doel bereikt 🎉' }
    case 'op-schema': return { tone: 'ok', text: 'Op schema' }
    case 'achter': return { tone: 'warn', text: 'Loopt achter' }
    case 'geen-inleg': return { tone: 'warn', text: 'Geen maandbedrag' }
    case 'zonder-doel': return { tone: 'neutral', text: 'Zonder doelbedrag' }
    default: return { tone: 'neutral', text: 'Zonder einddatum' }
  }
})

const dateText = computed(() => {
  if (props.goal.deadline) return formatMonth(props.goal.deadline)
  const expected = expectedDate(props.goal)
  return expected ? formatMonth(expected) : 'Onbekend'
})
</script>

<style scoped lang="scss">
.goal {
  display: grid;
  gap: 1rem;
  border-top: 6px solid var(--fill);
}

.goal-head { display: flex; align-items: center; gap: 1rem; }

.pot-icon { @include icon-tile(84px); border-radius: 50%; }

.title { min-width: 0; }

h3 {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: .4rem;
  font-size: 1.1rem;
  font-weight: 800;
}

.tag { border-color: var(--mint-edge); background: var(--mint); color: var(--ink); }

.amounts {
  white-space: normal;
  color: var(--ink-soft);
  font-size: .9rem;

  strong { color: var(--ink); font-size: 1.05rem; }
}

.goal-status {
  display: inline-block;
  margin-top: .3rem;
  padding: .1rem .5rem;
  border-radius: 999px;
  font-size: .74rem;
  font-weight: 750;

  &.ok { background: var(--mint); }
  &.warn { background: var(--butter); }
  &.neutral { background: var(--track); }
}

.facts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: .6rem;
  padding: .75rem;
  border-radius: .9rem;
  background: var(--surface-soft);

  dt { color: var(--ink-faint); font-size: .74rem; font-weight: 700; }
  dd { font-weight: 750; }
}

.goal-actions { display: flex; flex-wrap: wrap; gap: .5rem; }
</style>
