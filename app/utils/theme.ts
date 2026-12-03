export type ThemePreference = 'systeem' | 'licht' | 'donker'

export type ThemeName = 'kuza' | 'kuza-dark'

export const THEME_STORAGE_KEY = 'kuza:theme'

export const themeColors: Record<ThemeName, string> = {
  'kuza': '#f7f5fa',
  'kuza-dark': '#241e3d',
}

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'systeem' || value === 'licht' || value === 'donker'
}

/** Welk thema er echt getoond wordt. */
export function resolveTheme(preference: ThemePreference, systemPrefersDark: boolean): ThemeName {
  if (preference === 'donker') return 'kuza-dark'
  if (preference === 'licht') return 'kuza'

  return systemPrefersDark ? 'kuza-dark' : 'kuza'
}

/**
 * Klein script dat al in de <head> draait, vóór de app laadt,
 * zodat je in donkere modus geen witte flits ziet.
 */
export const earlyThemeScript = `(function(){try{var p=localStorage.getItem('${THEME_STORAGE_KEY}')||'systeem';var d=p==='donker'||(p==='systeem'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.setAttribute('data-theme',d?'kuza-dark':'kuza')}catch(e){}})()`
