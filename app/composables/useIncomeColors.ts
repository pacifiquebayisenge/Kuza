import { computed } from 'vue'
import { useBudgetStore } from '~/stores/budget'
import { pastelHex } from '~/utils/colors'
import { incomeByMonth } from '~/utils/incomeInsights'

const palette = Object.values(pastelHex)

/**
 * Eén kleur per inkomstenbron, overal dezelfde: in de lijst, de ring en het jaaroverzicht.
 * De bronnen van de gekozen maand eerst, dan wat er het voorbije jaar nog was.
 */
export function useIncomeColors() {
  const store = useBudgetStore()

  const year = computed(() => incomeByMonth(store.state, store.selectedMonth, 12))

  const colors = computed(() => {
    const keys: string[] = []

    for (const slice of [...(year.value.at(-1)?.slices ?? []), ...year.value.flatMap(m => m.slices)]) {
      if (!keys.includes(slice.key)) keys.push(slice.key)
    }

    return new Map(keys.map((key, index) => [key, palette[index % palette.length]!]))
  })

  function colorOf(key: string): string {
    return colors.value.get(key) ?? pastelHex.lavender
  }

  return { year, colorOf }
}
