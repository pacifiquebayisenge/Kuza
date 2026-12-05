<template>
  <GameMonthStory v-if="month" v-model:open="open" :month="month" />
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { auth, authReady } from '~/composables/useAuth'
import { useBudgetStore } from '~/stores/budget'
import { shiftMonth } from '~/utils/months'
import { monthReport } from '~/utils/report'

/**
 * Open je de app voor het eerst in een nieuwe maand, dan speelt eerst het maandverhaal
 * van de vorige maand af. Eén keer per maand, ook over al je toestellen heen
 * (dat onthouden we bij de andere felicitaties in je budget).
 */
const store = useBudgetStore()
const open = ref(false)
const month = ref<string | null>(null)

const storyId = (key: string) => `verhaal:${key}`

function check() {
  if (open.value || store.isDemo) return
  const previous = shiftMonth(store.today, -1)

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

  // De app bleef open over de maandwissel heen.
  watch(() => store.today, check)
})
</script>
