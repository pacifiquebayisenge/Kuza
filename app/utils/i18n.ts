import { ref } from 'vue'
import { en } from '../i18n/en'
import { fr } from '../i18n/fr'

export type Locale = 'nl' | 'fr' | 'en'

export const localeOptions: Array<{ value: Locale, label: string, tag: string }> = [
  { value: 'nl', label: 'Nederlands', tag: 'nl-BE' },
  { value: 'fr', label: 'Français', tag: 'fr-BE' },
  { value: 'en', label: 'English', tag: 'en-GB' },
]

/** De actieve taal. Reactief: alle schermen en berekende teksten volgen meteen. */
export const locale = ref<Locale>('nl')

/*
 * Nederlands is de brontaal: de Nederlandse zin is zelf de sleutel.
 * Zo blijft de code leesbaar en valt een ontbrekende vertaling terug op het Nederlands.
 */
const dictionaries: Record<Exclude<Locale, 'nl'>, Record<string, string>> = { fr, en }

export function isLocale(value: unknown): value is Locale {
  return value === 'nl' || value === 'fr' || value === 'en'
}

export function localeTag(value: Locale = locale.value): string {
  return localeOptions.find(o => o.value === value)?.tag ?? 'nl-BE'
}

/** Vertaalt een Nederlandse zin; {naam} wordt vervangen door de waarde in `params`. */
/** Dezelfde tekst in elke taal (Nederlands eerst). */
export function inAllLanguages(text: string): string[] {
  return [text, dictionaries.fr[text] ?? text, dictionaries.en[text] ?? text]
}

export function t(text: string, params?: Record<string, string | number>): string {
  const current = locale.value
  const out = current === 'nl' ? text : (dictionaries[current][text] ?? text)

  if (!params) return out

  return out.replace(/\{(\w+)\}/g, (match, key: string) => (key in params ? String(params[key]) : match))
}

/** Enkelvoud of meervoud: tn(1, '{n} dag', '{n} dagen') → "1 dag". */
export function tn(n: number, one: string, many: string, params?: Record<string, string | number>): string {
  return t(n === 1 ? one : many, { n, ...params })
}

const PICKED_KEY = 'kuza:language-picked'

/** Taal die iemand op de loginpagina koos: wint van de taal in het account, bij die ene keer inloggen. */
export function rememberPickedLanguage(language: Locale) {
  try {
    sessionStorage.setItem(PICKED_KEY, language)
  }
  catch {
    // Geen opslag.
  }
}

export function takePickedLanguage(): Locale | null {
  try {
    const value = sessionStorage.getItem(PICKED_KEY)

    sessionStorage.removeItem(PICKED_KEY)

    return isLocale(value) ? value : null
  }
  catch {
    return null
  }
}

/** Raadt de taal van het toestel, voor de eerste keer dat iemand de app opent. */
export function browserLocale(languages: readonly string[] = typeof navigator === 'undefined' ? [] : navigator.languages): Locale {
  for (const lang of languages) {
    const code = lang.slice(0, 2).toLowerCase()

    if (isLocale(code)) return code
  }

  return 'nl'
}
