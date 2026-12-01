import { STORAGE_KEY, useBudgetStore } from '~/stores/budget'
import { parseBudget, serializeBudget } from '~/utils/storage'

/** Bewaart het budget in localStorage en laadt het bij het opstarten. */
export default defineNuxtPlugin(() => {
  const store = useBudgetStore()

  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    const data = saved ? parseBudget(saved) : null
    if (data) store.load(data)
  }
  catch {
    // Geen toegang tot localStorage (bv. privévenster): we werken met de demodata.
  }

  watch(
    () => store.state,
    (state) => {
      try {
        localStorage.setItem(STORAGE_KEY, serializeBudget(state))
      }
      catch {
        // Opslaan mislukt; de app blijft gewoon werken in het geheugen.
      }
    },
    { deep: true },
  )
})
