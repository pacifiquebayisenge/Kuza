import type { ExpenseCategory, Accent } from '../types/budget'

/** Gedempte, volle tinten voor grafieken: leesbaar zonder schreeuwerig te worden. */
export const accentHex: Record<Accent, string> = {
  slate: '#5b7a99',
  sage: '#7fa58f',
  clay: '#cf8f72',
  ochre: '#d2ae62',
  sand: '#9fb3c8',
  brick: '#c48a8a',
}

export const categoryColors: Record<ExpenseCategory, string> = {
  'wonen': '#5b7a99',
  'boodschappen': '#7fa58f',
  'nutsvoorzieningen': '#9fb3c8',
  'abonnementen': '#cf8f72',
  'gezondheid': '#c48a8a',
  'vervoer': '#d2ae62',
  'verzekeringen': '#8f9d74',
  'vrije-tijd': '#9b88a8',
  'overig': '#b3a898',
}

export const accentOptions: Array<{ value: Accent, label: string }> = [
  { value: 'slate', label: 'Leisteen' },
  { value: 'sage', label: 'Salie' },
  { value: 'clay', label: 'Klei' },
  { value: 'ochre', label: 'Oker' },
  { value: 'sand', label: 'Zand' },
  { value: 'brick', label: 'Baksteen' },
]
