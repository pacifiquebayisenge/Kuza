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

  watch(theme, (name) => {
    document.documentElement.setAttribute('data-theme', name)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColors[name])
  }, { immediate: true })
})
