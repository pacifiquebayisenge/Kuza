<template>
  <article class="checkin surface">
    <header class="checkin-head">
      <div>
        <h2>Maandelijkse check-in</h2>
        <p class="muted">{{ subtitle }}</p>
      </div>
      <ChartsProgressRing :value="questPercent" color="#cbb5f0" :size="64" />
    </header>

    <ol class="quests">
      <li v-for="quest in store.quests" :key="quest.id" :class="{ done: quest.done }">
        <span class="tick" aria-hidden="true">
          <Check v-if="quest.done" :size="15" />
        </span>
        <div class="quest-text">
          <p class="quest-title">{{ quest.title }}</p>
          <p class="quest-hint">{{ quest.hint }}</p>
        </div>
        <span class="xp-pill">+{{ quest.xp }} XP</span>
        <span class="sr-only">{{ quest.done ? 'voltooid' : 'nog te doen' }}</span>
      </li>
    </ol>

    <footer class="checkin-actions">
      <template v-if="store.isClosed">
        <p class="closed-note"><Lock :size="15" aria-hidden="true" /> Deze maand is afgesloten.</p>
        <button type="button" class="btn tactile btn-sm subtle" @click="store.reopenMonth()">Heropenen</button>
        <NuxtLink to="/maandrapport" class="btn tactile btn-sm lavender">
          <FileText :size="15" aria-hidden="true" /> Maandrapport
        </NuxtLink>
      </template>
      <template v-else>
        <NuxtLink v-if="store.confirmation.pending > 0" to="/uitgaven" class="btn tactile btn-sm butter">
          {{ store.confirmation.pending }} te bevestigen
        </NuxtLink>
        <NuxtLink to="/maandrapport" class="btn tactile btn-sm subtle">
          <FileText :size="15" aria-hidden="true" /> Rapport
        </NuxtLink>
        <button
          type="button"
          class="btn tactile btn-sm mint"
          :disabled="store.confirmation.pending > 0 || store.confirmation.total === 0"
          @click="closeAndReport"
        >
          <Lock :size="15" aria-hidden="true" /> Maand afsluiten
        </button>
      </template>
    </footer>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Check, FileText, Lock } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'

const store = useBudgetStore()

const questPercent = computed(() => {
  const done = store.quests.filter(q => q.done).length
  return (done / store.quests.length) * 100
})

/** Na het afsluiten meteen het maandrapport tonen. */
function closeAndReport() {
  store.closeMonth()
  if (store.isClosed) navigateTo('/maandrapport')
}

const subtitle = computed(() => {
  const open = store.quests.filter(q => !q.done)
  if (open.length === 0) return 'Alle quests voltooid. Knap gedaan! 🌟'
  const xp = open.reduce((sum, q) => sum + q.xp, 0)
  return `Nog ${open.length} ${open.length === 1 ? 'quest' : 'quests'} · ${xp} XP te verdienen`
})
</script>

<style scoped lang="scss">
.checkin { display: grid; gap: 1rem; align-content: start; }

.checkin-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: $gap;

  h2 { font-size: 1.1rem; }
  p { margin-top: .15rem; font-size: .85rem; }
}

.quests { display: grid; gap: .5rem; }

li {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: .7rem;
  padding: .55rem .65rem;
  border: 1px solid var(--line);
  border-radius: .9rem;
  background: var(--surface-soft);
  transition: background .2s ease, border-color .2s ease;

  &.done {
    border-color: var(--mint-edge);
    background: color-mix(in srgb, var(--mint) 40%, var(--surface));

    .quest-title { color: var(--ink-soft); text-decoration: line-through; text-decoration-color: var(--success-ink); text-decoration-thickness: .14em; }
  }
}

.tick {
  display: grid;
  place-items: center;
  width: 1.6rem;
  height: 1.6rem;
  border: 2px solid var(--lavender-edge);
  border-radius: .5rem;
  background: var(--surface);

  .done & { border-color: var(--mint-edge); background: var(--mint); }
}

.quest-title { font-size: .92rem; font-weight: 750; }

.quest-hint { color: var(--ink-faint); font-size: .76rem; }

.xp-pill {
  padding: .15rem .5rem;
  border-radius: 999px;
  background: var(--lavender);
  font-size: .72rem;
  font-weight: 800;
  white-space: nowrap;
}

.checkin-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: .5rem;
}

.closed-note {
  display: flex;
  align-items: center;
  gap: .35rem;
  margin-right: auto;
  color: var(--ink-soft);
  font-size: .85rem;
  font-weight: 650;
}
</style>
