import { THEME_STORAGE_KEY, isThemePreference, themeColors } from '~/utils/theme'

/** Past het gekozen thema toe op <html> en volgt de systeeminstelling. */
export default defineNuxtPlugin(() => {
  const { preference, systemDark, theme } = useTheme()

  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)

    if (isThemePreference(saved)) preference.value = saved
  }
  catch {
    // Geen opslag: we volgen het systeem.
  }

  const media = window.matchMedia('(prefers-color-scheme: dark)')

  systemDark.value = media.matches
  media.addEventListener('change', event => (systemDark.value = event.matches))

  function apply(name: typeof theme.value) {
    document.documentElement.setAttribute('data-theme', name)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColors[name])
  }

  apply(theme.value)

  /**
   * Wissel tussen licht en donker (zelf gekozen of via het toestel): de app herlaadt,
   * zodat grafieken en kleuren die bij het laden berekend werden ook meteen kloppen.
   * Het vroege script in <head> zet het nieuwe thema al vóór de app laadt, dus geen flits.
   */
  watch(theme, (name, previous) => {
    if (name === previous) return
    apply(name)
    window.location.reload()
  })
})
