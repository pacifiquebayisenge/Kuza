<template>
  <article class="goal surface" :class="[goal.color, { celebrating }]" :data-goal="goal.id">
    <header class="goal-head">
      <GameSavingsJar
        :percent="withTarget ? progress : null"
        :color="pastelHex[goal.color]"
        :saved="goal.saved"
        :label="withTarget ? t('{naam}: {pct} % gevuld', { naam: goal.name, pct: Math.round(progress) }) : goal.name"
      />
      <div class="title">
        <h3>
          {{ goal.name }}
          <span v-if="goal.emergency" class="badge badge-sm tag">{{ t('Noodfonds') }}</span>
        </h3>
        <p class="money amounts">
          <strong>{{ formatEuro(shownSaved) }}</strong>
          <span v-if="withTarget" class="of">{{ t('van {bedrag}', { bedrag: formatEuro(goal.target) }) }}</span>
          <span v-else class="of">{{ t('op deze pot') }}</span>
        </p>
        <span class="goal-status" :class="statusInfo.tone">{{ statusInfo.text }}</span>
      </div>
    </header>

    <ol v-if="withTarget" class="milestones" :aria-label="t('Mijlpalen')">
      <li v-for="step in milestoneSteps" :key="step" :class="{ reached: progress + 1e-9 >= step }">
        <span class="milestone-dot">
          <Check v-if="progress + 1e-9 >= step" :size="12" :stroke-width="3" aria-hidden="true" />
        </span>
        <span class="milestone-label">{{ step }} %</span>
      </li>
    </ol>

    <dl class="facts">
      <div>
        <dt>{{ t('Per maand') }}</dt>
        <dd class="money">{{ formatEuro(goal.monthly) }}</dd>
      </div>
      <div v-if="withTarget">
        <dt>{{ t('Nog nodig') }}</dt>
        <dd class="money">{{ formatEuro(remaining) }}</dd>
      </div>
      <div v-else>
        <dt>{{ t('Over een jaar') }}</dt>
        <dd class="money">{{ formatEuro(inAYear) }}</dd>
      </div>
      <div v-if="needed !== null">
        <dt>{{ t('Nodig per maand') }}</dt>
        <dd class="money">{{ formatEuro(needed) }}</dd>
      </div>
      <div v-if="withTarget">
        <dt>{{ goal.deadline ? t('Doel') : t('Verwacht') }}</dt>
        <dd>{{ dateText }}</dd>
      </div>
    </dl>

    <!-- Wat er al gestort of uitgehaald werd: tik om te bekijken, aan te passen of te verwijderen. -->
    <button type="button" class="history-link" @click="emit('history', goal)">
      <History :size="15" aria-hidden="true" />
      <span>{{ depositCount ? tn(depositCount, '{n} storting bekijken', '{n} stortingen bekijken') : t('Nog geen stortingen') }}</span>
      <ChevronRight v-if="depositCount" :size="15" class="chev" aria-hidden="true" />
    </button>

    <footer class="goal-actions">
      <button type="button" class="btn tactile btn-sm mint" @click="emit('deposit', goal)">
        <Plus :size="15" aria-hidden="true" /> {{ t('Storten') }}
      </button>
      <button type="button" class="btn tactile btn-sm subtle" @click="emit('edit', goal)">
        <Pencil :size="15" aria-hidden="true" /> {{ t('Bewerken') }}
      </button>
      <button type="button" class="btn tactile btn-sm rose btn-square" :aria-label="t('{a} verwijderen', { a: goal.name })" @click="emit('remove', goal)">
        <Trash2 :size="15" aria-hidden="true" />
      </button>
    </footer>
  </article>
</template>

<script setup lang="ts">
import { t, tn } from '~/utils/i18n'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { Check, ChevronRight, History, Pencil, Plus, Trash2 } from '@lucide/vue'
import type { SavingsGoal } from '~/types/budget'
import { useCountUp } from '~/composables/useCountUp'
import { pastelHex } from '~/utils/colors'
import { useBudgetStore } from '~/stores/budget'
import { formatEuro, formatMonth } from '~/utils/format'
import { expectedDate, goalProgress, goalRemaining, goalStatus, hasTarget, milestoneSteps, requiredMonthly, savedAfter } from '~/utils/goals'

const props = withDefaults(defineProps<{
  goal: SavingsGoal

  /** Hoeveel stortingen (erin en eruit) deze spaarpot heeft. */
  depositCount?: number
}>(), { depositCount: 0 })

const emit = defineEmits<{
  deposit: [goal: SavingsGoal]
  edit: [goal: SavingsGoal]
  remove: [goal: SavingsGoal]
  history: [goal: SavingsGoal]
}>()

/** Het bedrag telt op samen met het water in de pot (zie SavingsJar: start na ± 750 ms, duurt 1,8 s). */
const shownSaved = useCountUp(() => props.goal.saved, 1800, { fromValue: true, riseDelay: 750 })

/** Na een storting gloeit de kaart even, zodat je ziet welke pot er net bij kreeg. */
const celebrating = ref(false)
let glowTimer: ReturnType<typeof setTimeout> | undefined

watch(() => props.goal.saved, (now, before) => {
  if (now <= before || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  clearTimeout(glowTimer)
  celebrating.value = true
  glowTimer = setTimeout(() => (celebrating.value = false), 3200)
})

onBeforeUnmount(() => clearTimeout(glowTimer))

const store = useBudgetStore()

/** Wat je deze maand al in deze pot stortte: die storting telt niet nog eens mee in de vooruitblik. */
const addedNow = computed(() => store.addedThisMonth[props.goal.id] ?? 0)

/** Over een jaar: wat er nu in zit, plus de rest van deze maand en elf maandbedragen. */
const inAYear = computed(() => savedAfter(props.goal, 12, addedNow.value))

const withTarget = computed(() => hasTarget(props.goal))
const progress = computed(() => goalProgress(props.goal))
const remaining = computed(() => goalRemaining(props.goal))
const needed = computed(() => requiredMonthly(props.goal))

const statusInfo = computed(() => {
  switch (goalStatus(props.goal)) {
    case 'bereikt': return { tone: 'ok', text: t('Doel bereikt 🎉') }
    case 'op-schema': return { tone: 'ok', text: t('Op schema') }
    case 'achter': return { tone: 'warn', text: t('Loopt achter') }
    case 'geen-inleg': return { tone: 'warn', text: t('Geen maandbedrag') }
    case 'zonder-doel': return { tone: 'neutral', text: t('Zonder doelbedrag') }
    default: return { tone: 'neutral', text: t('Zonder einddatum') }
  }
})

const dateText = computed(() => {
  if (props.goal.deadline) return formatMonth(props.goal.deadline)
  const expected = expectedDate(props.goal, new Date(), addedNow.value)

  return expected ? formatMonth(expected) : t('Onbekend')
})
</script>

<style scoped lang="scss">
.amounts .of { margin-left: .3em; }

.goal {
  display: grid;
  gap: 1rem;
  border-top: 6px solid var(--fill);

  // Zachte gloed in de kleur van de pot, zolang de storting-animatie loopt.
  &.celebrating { animation: glow 3.2s ease-in-out; }
}

@keyframes glow {
  0%, 100% { box-shadow: 0 0 0 0 transparent; }
  25%, 75% { box-shadow: 0 0 0 4px var(--fill), 0 10px 30px -6px var(--fill); }
}

@media (prefers-reduced-motion: reduce) {
  .goal.celebrating { animation: none; }
}

.goal-head { display: flex; align-items: center; gap: 1rem; }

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

  // Een oneven laatste gegeven neemt de volle breedte in plaats van een halve rij.
  > :last-child:nth-child(odd) { grid-column: 1 / -1; }
  padding: .75rem;
  border-radius: .9rem;
  background: var(--surface-soft);

  dt { color: var(--ink-faint); font-size: .74rem; font-weight: 700; }
  dd { font-weight: 750; }
}

.goal-actions { display: flex; flex-wrap: wrap; gap: .5rem; }

.history-link {
  display: flex;
  align-items: center;
  gap: .45rem;
  width: 100%;
  padding: .55rem .7rem;
  border: 1px dashed var(--line-strong);
  border-radius: .8rem;
  color: var(--ink-soft);
  font-size: .84rem;
  font-weight: 700;
  text-align: left;
  cursor: pointer;
  transition: background .15s ease, color .15s ease;

  &:hover, &:focus-visible { background: var(--surface-soft); color: var(--ink); }
  &:focus-visible { outline: 3px solid #8e6cc0; outline-offset: 2px; }

  .chev { margin-left: auto; }
}
.milestones {
  position: relative;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  margin: -.2rem 0 0;

  // Verbindingslijn achter de bolletjes
  &::before {
    position: absolute;
    top: .7rem;
    right: 12.5%;
    left: 12.5%;
    height: 3px;
    border-radius: 3px;
    background: var(--track);
    content: '';
  }

  li {
    position: relative;
    display: grid;
    justify-items: center;
    gap: .2rem;
  }
}

.milestone-dot {
  display: grid;
  place-items: center;
  width: 1.4rem;
  height: 1.4rem;
  border: 2px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
  color: var(--ink);

  .reached & {
    border-color: var(--btn-edge, var(--edge));
    background: var(--btn-fill, var(--fill));
    box-shadow: 0 2px 0 var(--btn-edge, var(--edge));
    color: var(--btn-ink, var(--ink));
  }
}

.milestone-label {
  color: var(--ink-faint);
  font-size: .7rem;
  font-weight: 750;

  .reached & { color: var(--ink-soft); }
}
</style>
