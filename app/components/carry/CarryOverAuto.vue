<template>
  <CarryOverDialog v-model:open="open" />
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useBudgetStore } from '~/stores/budget'

/**
 * Aan het begin van een nieuwe maand: bleef er vorige maand geld over, dan vraagt Kuza wat je
 * ermee doet. Tik je op Later, dan vraagt Kuza het de volgende keer dat je de app opent opnieuw.
 */
const store = useBudgetStore()
const open = ref(false)
const later = ref(false)

const pop = usePop('overschot', computed(() => store.carryPending > 0 && !later.value))

// immediate: de wachtrij kan ons al aan de beurt zetten terwijl dit onderdeel nog opstart.
watch(pop.isActive, (active) => {
  if (active) open.value = true
}, { immediate: true })

watch(open, (value) => {
  if (value) return

  // Gekozen: carryPending wordt 0. Niet gekozen: deze keer niet meer vragen.
  if (store.carryPending > 0) later.value = true
  pop.next()
})
</script>
