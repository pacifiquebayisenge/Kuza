<template>
  <GameMonthStory v-if="month" v-model:open="open" :month="month" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { auth, authReady } from '~/composables/useAuth'
import { useBudgetStore } from '~/stores/budget'
import { monthKey, shiftMonth } from '~/utils/months'
import { monthReport } from '~/utils/report'

/**
 * Open je de app voor het eerst in een nieuwe maand, dan speelt eerst het maandverhaal
 * van de vorige maand af. Eén keer per maand, ook over al je toestellen heen
 * (dat onthouden we bij de andere felicitaties in je budget).
 *
 * Nooit midden in het gebruik: blijft de app open over de maandwissel, dan wacht het verhaal
 * tot je de app opnieuw opent (of terugkomt nadat je ze even wegzette).
 */
const store = useBudgetStore()
const open = ref(false)
const month = ref<string | null>(null)

const storyId = (key: string) => `verhaal:${key}`

function check() {
  if (open.value || store.isDemo) return
  const previous = shiftMonth(monthKey(new Date()), -1)

  if (store.game.celebrated.includes(storyId(previous))) return
  if (!monthReport(store.state, previous, new Date()).hasData) return

  month.value = previous
  open.value = true
  store.markCelebrated([storyId(previous)])
}

onMounted(async () => {
  // Wacht tot je account geladen is: misschien zag je het verhaal al op een ander toestel.
  await authReady
  if (auth.user) await new Promise(resolve => setTimeout(resolve, 1500))
  check()
  document.addEventListener('visibilitychange', onVisible)
})

function onVisible() {
  if (document.visibilityState === 'visible') check()
}

onBeforeUnmount(() => document.removeEventListener('visibilitychange', onVisible))
</script>
