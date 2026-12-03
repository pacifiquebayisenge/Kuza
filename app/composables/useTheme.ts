import { computed } from 'vue'
import { isThemePreference, resolveTheme, THEME_STORAGE_KEY, themeColors, type ThemePreference } from '~/utils/theme'

/** Gedeelde themakeuze (licht, donker of zoals het systeem). */
export function useTheme() {
  const preference = useState<ThemePreference>('theme-preference', () => 'systeem')
  const systemDark = useState('theme-system-dark', () => false)

  const theme = computed(() => resolveTheme(preference.value, systemDark.value))
  const isDark = computed(() => theme.value === 'kuza-dark')

  function setPreference(value: ThemePreference) {
    preference.value = value

    try {
      localStorage.setItem(THEME_STORAGE_KEY, value)
    }
    catch {
      // Niet bewaard, maar het thema wisselt wel voor deze sessie.
    }
  }

  /** Snelle wissel in de header: altijd naar het tegenovergestelde van wat je nu ziet. */
  function toggle() {
    setPreference(isDark.value ? 'licht' : 'donker')
  }

  return { preference, systemDark, theme, isDark, setPreference, toggle, themeColors, isThemePreference }
}
