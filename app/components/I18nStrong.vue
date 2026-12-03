<template>
  <template v-for="(part, index) in parts" :key="index">
    <strong v-if="part.value !== undefined && part.bold" :class="strongClass">{{ part.value }}</strong>
    <template v-else>{{ part.value ?? part.text }}</template>
  </template>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { t } from '~/utils/i18n'

/**
 * Vertaalt een zin en zet de ingevulde waarden in het vet, bv.
 * een zin met {bedrag} en values { bedrag: "€ 224 000,00" }.
 * Zo blijft de zin in elke taal heel, ook als de volgorde van de woorden verschilt.
 */
const props = withDefaults(defineProps<{
  text: string
  values: Record<string, string | number>
  strongClass?: string

  /** Waarden die niet vet moeten, bv. een datum. */
  plain?: string[]
}>(), {
  strongClass: 'money',
  plain: () => [],
})

const parts = computed(() => t(props.text).split(/(\{\w+\})/).filter(Boolean).map((piece) => {
  const key = /^\{(\w+)\}$/.exec(piece)?.[1]

  return key !== undefined && key in props.values
    ? { value: String(props.values[key]), bold: !props.plain.includes(key) }
    : { text: piece, value: undefined, bold: false }
}))
</script>

<style scoped lang="scss">
</style>
