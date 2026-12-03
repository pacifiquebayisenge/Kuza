import { LEGACY_STORAGE_KEY, STORAGE_KEY, useBudgetStore } from '~/stores/budget'
import { browserLocale, isLocale, locale, type Locale } from '~/utils/i18n'
import { parseBudget, serializeBudget } from '~/utils/storage'

const LANGUAGE_KEY = 'kuza:language'

function savedLanguage(): Locale | null {
  try {
    const value = localStorage.getItem(LANGUAGE_KEY)

    return isLocale(value) ? value : null
  }
  catch {
    return null
  }
}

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

      // Geen budget (eerste keer, of na uitloggen): je laatst gekozen taal, anders die van het toestel.
      else {
        const language = savedLanguage() ?? browserLocale()

        store.updateSettings({ language })

        // De demo in die taal, niet in het Nederlands.
        locale.value = language
        if (language !== 'nl') store.resetToDemo()
      }
    }
    catch {
      // Geen toegang tot localStorage (bv. privévenster): we werken met de demodata.
    }

    // Terug in de app (bv. de volgende ochtend): vaste kosten van vandaag meteen noteren.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') store.syncAuto()
    })

    // De taal apart bewaren, zodat ze uitloggen en "Alles leegmaken" overleeft.
    watch(() => store.settings.language, (language) => {
      try {
        localStorage.setItem(LANGUAGE_KEY, language)
      }
      catch {
        // Geen opslag.
      }
    }, { immediate: true })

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
