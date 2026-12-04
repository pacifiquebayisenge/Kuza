import { reactive } from 'vue'
import { locale } from './i18n'

/** Vaste spatie: ziet eruit als een gewone spatie, maar breekt een bedrag nooit over twee regels. */
export const NBSP = '\u00A0'

/** Zet duizendtallen apart met een spatie: 2563.23 → "2 563,23". */
export function formatNumber(value: number, decimals = 2): string {
  const rounded = Number((Number.isFinite(value) ? value : 0).toFixed(decimals))
  const [whole = '0', fraction] = Math.abs(rounded).toFixed(decimals).split('.')
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP)

  // Engels gebruikt een decimaal punt; Nederlands en Frans een komma. Duizendtallen altijd met een spatie.
  const body = fraction ? `${grouped}${locale.value === 'en' ? '.' : ','}${fraction}` : grouped

  return rounded < 0 ? `-${body}` : body
}

/** Privacystand: verbergt alle bedragen (bv. op de trein). Reactief, zodat schermen meteen bijwerken. */
export const privacy = reactive({ hidden: false })

/** Frans zet het euroteken achter het bedrag ("2 563,23 €"), Engels zonder spatie ("€2 563.23"). */
function withEuro(body: string): string {
  if (locale.value === 'fr') return `${body}${NBSP}€`
  if (locale.value === 'en') return `€${body}`

  return `€${NBSP}${body}`
}

/** Bedrag in euro, bv. "€ 2 563,23" (of "€ •••" als bedragen verborgen zijn). */
export function formatEuro(value: number, decimals = 2): string {
  if (privacy.hidden) return withEuro('•••')
  const text = formatNumber(value, decimals)

  return text.startsWith('-') ? `-${withEuro(text.slice(1))}` : withEuro(text)
}

/** Bedrag dat ook zichtbaar blijft als bedragen verborgen zijn (bv. een gekozen extra aflossing of een besparing). */
export function formatEuroAlways(value: number, decimals = 2): string {
  const text = formatNumber(value, decimals)

  return text.startsWith('-') ? `-${withEuro(text.slice(1))}` : withEuro(text)
}

/** As-label in grafieken: zonder euroteken, verborgen in de privacystand. */
export function formatAxis(value: number): string {
  return privacy.hidden ? '•••' : formatNumber(value, 0)
}

/** Percentage zonder decimalen, bv. "42 %". */
export function formatPercent(value: number, decimals = 0): string {
  return `${formatNumber(value, decimals)}${NBSP}%`
}

/**
 * Leest een bedrag zoals mensen het typen: "2 563,23", "2563.23", "€ 15".
 * Geeft NaN terug als er geen geldig getal in staat.
 */
export function parseAmount(input: string | number): number {
  if (typeof input === 'number') return input
  let clean = input.replace(/[€\s  ]/g, '')

  if (!clean) return Number.NaN
  if (clean.includes(',')) clean = clean.replace(/\./g, '').replace(',', '.')
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(clean)) clean = clean.replace(/\./g, '')
  if (!/^-?\d+(\.\d+)?$/.test(clean)) return Number.NaN

  return Number(clean)
}

const monthNamesByLocale = {
  nl: ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'],
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
}

const weekdayNamesByLocale = {
  nl: ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'],
  fr: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
}

/** Maandnaam (0–11) in de actieve taal. */
export function monthName(index: number): string {
  return monthNamesByLocale[locale.value][((index % 12) + 12) % 12]!
}

/** Dagnaam (0 = zondag) in de actieve taal. */
export function weekdayName(index: number): string {
  return weekdayNamesByLocale[locale.value][((index % 7) + 7) % 7]!
}

/** "2 december" / "2 décembre" / "2 December" */
export function formatDayMonth(day: number, monthIndex: number): string {
  return `${day} ${monthName(monthIndex)}`
}

/** Hoofdletter vooraan, voor het begin van een zin of een titel. */
export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** "2027-07" → "juli 2027" */
export function formatMonth(yearMonth: string): string {
  const [year, month] = yearMonth.split('-').map(Number)

  if (!year || !month) return yearMonth

  return `${monthName(month - 1)} ${year}`
}

/** "2027-01" → "Januari 2027", voor het begin van een zin of een titel. */
export function formatMonthTitle(yearMonth: string): string {
  return capitalize(formatMonth(yearMonth))
}

const FRENCH_SHORT_MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']

/** Korte maandnaam voor grafieken: "jan", "feb", ... */
export function shortMonth(index: number): string {
  // Frans heeft vaste afkortingen ("juin" en "juillet" zouden anders allebei "jui" worden).
  if (locale.value === 'fr') return FRENCH_SHORT_MONTHS[((index % 12) + 12) % 12]!

  return monthName(index).slice(0, 3)
}
