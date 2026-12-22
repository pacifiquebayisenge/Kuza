<template>
  <GameMonthStory v-if="month" v-model:open="open" :month="month" @year="showYear" />
  <GameYearStory v-if="year" v-model:open="yearOpen" :year="year" />
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { auth, authReady } from '~/composables/useAuth'
import { useBudgetStore } from '~/stores/budget'
import { monthKey, shiftMonth } from '~/utils/months'
import { monthReport } from '~/utils/report'

/**
 * Open je de app voor het eerst in een nieuwe maand, dan speelt eerst het maandverhaal
 * van de vorige maand af. In januari is het een nieuw jaar: dan komt je jaarverhaal in de plaats
 * van het maandverhaal van december (dat kan je nog altijd openen bij het maandrapport). Eén keer per maand, ook over al je toestellen heen
 * (dat onthouden we bij de andere felicitaties in je budget).
 *
 * Nooit midden in het gebruik: blijft de app open over de maandwissel, dan wacht het verhaal
 * tot je de app opnieuw opent (of terugkomt nadat je ze even wegzette).
 */
const store = useBudgetStore()
const open = ref(false)
const month = ref<string | null>(null)

/** In januari: je jaarverhaal in plaats van het maandverhaal van december. */
const yearOpen = ref(false)
const year = ref<number | null>(null)

/** Het verhaal staat klaar en wacht op zijn beurt in de wachtrij. */
const pending = ref<string | null>(null)
const pop = usePop('verhaal', computed(() => pending.value !== null))

function showYear(value: number) {
  year.value = value
  yearOpen.value = true
  store.markCelebrated([`jaarverhaal:${value}`])
}

watch(open, (value) => {
  if (!value && !yearOpen.value) pending.value = null
})

watch(yearOpen, (value) => {
  if (!value) pending.value = null
})

// Aan de beurt: nu pas speelt het verhaal af (en onthouden we dat je het zag).
watch(pop.isActive, (active) => {
  const previous = pending.value

  if (!active || !previous) return
  store.markCelebrated([storyId(previous)])

  if (isDecember(previous)) {
    showYear(Number(previous.slice(0, 4)))

    return
  }

  month.value = previous
  open.value = true
}, { immediate: true })

const isDecember = (key: string) => key.endsWith('-12')

const storyId = (key: string) => `verhaal:${key}`

function check() {
  if (open.value || yearOpen.value || pending.value || store.isDemo) return
  const previous = shiftMonth(monthKey(new Date()), -1)

  if (store.game.celebrated.includes(storyId(previous))) return
  if (isDecember(previous) && store.game.celebrated.includes(`jaarverhaal:${previous.slice(0, 4)}`)) return
  if (!monthReport(store.state, previous, new Date()).hasData) return

  pending.value = previous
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
