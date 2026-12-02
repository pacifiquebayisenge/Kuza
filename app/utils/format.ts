import { reactive } from 'vue'

/** Vaste spatie: ziet eruit als een gewone spatie, maar breekt een bedrag nooit over twee regels. */
export const NBSP = '\u00A0'

/** Zet duizendtallen apart met een spatie: 2563.23 → "2 563,23". */
export function formatNumber(value: number, decimals = 2): string {
  const rounded = Number((Number.isFinite(value) ? value : 0).toFixed(decimals))
  const [whole = '0', fraction] = Math.abs(rounded).toFixed(decimals).split('.')
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP)
  const body = fraction ? `${grouped},${fraction}` : grouped
  return rounded < 0 ? `-${body}` : body
}

/** Privacystand: verbergt alle bedragen (bv. op de trein). Reactief, zodat schermen meteen bijwerken. */
export const privacy = reactive({ hidden: false })

export const HIDDEN_AMOUNT = `€${NBSP}•••`

/** Bedrag in euro, bv. "€ 2 563,23" (of "€ •••" als bedragen verborgen zijn). */
export function formatEuro(value: number, decimals = 2): string {
  if (privacy.hidden) return HIDDEN_AMOUNT
  const text = formatNumber(value, decimals)
  return text.startsWith('-') ? `-€${NBSP}${text.slice(1)}` : `€${NBSP}${text}`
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

const monthNames = [
  'januari', 'februari', 'maart', 'april', 'mei', 'juni',
  'juli', 'augustus', 'september', 'oktober', 'november', 'december',
]

/** "2027-07" → "juli 2027" */
export function formatMonth(yearMonth: string): string {
  const [year, month] = yearMonth.split('-').map(Number)
  if (!year || !month) return yearMonth
  return `${monthNames[month - 1]} ${year}`
}

/** "2027-01" → "Januari 2027", voor het begin van een zin of een titel. */
export function formatMonthTitle(yearMonth: string): string {
  const text = formatMonth(yearMonth)
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** Korte maandnaam voor grafieken: "jan", "feb", ... */
export function shortMonth(index: number): string {
  return monthNames[((index % 12) + 12) % 12]!.slice(0, 3)
}
