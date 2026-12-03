import { LEGACY_STORAGE_KEY, STORAGE_KEY, useBudgetStore } from '~/stores/budget'
import { browserLocale } from '~/utils/i18n'
import { parseBudget, serializeBudget } from '~/utils/storage'

/** Bewaart het budget in localStorage en laadt het bij het opstarten. */
export default defineNuxtPlugin({
  name: 'kuza-persist',
  setup() {
    const store = useBudgetStore()

    try {
      // Een budget uit de eerste versie wordt automatisch omgezet naar maanden.
      const saved = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY)
      const data = saved ? parseBudget(saved) : null

      if (data) store.load(data)

      // Eerste keer: de taal van het toestel kiezen (Nederlands, Frans of Engels).
      else store.updateSettings({ language: browserLocale() })
    }
    catch {
      // Geen toegang tot localStorage (bv. privévenster): we werken met de demodata.
    }

    // Terug in de app (bv. de volgende ochtend): vaste kosten van vandaag meteen noteren.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') store.syncAuto()
    })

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
  },
})
