import type { ExpenseCategory, Pastel } from '../types/budget'

/** Iets voller dan de achtergrondpastels, zodat grafieken leesbaar blijven. */
export const pastelHex: Record<Pastel, string> = {
  lavender: '#cbb5f0',
  mint: '#9fdcbf',
  peach: '#ffc2ab',
  butter: '#f2d88a',
  sky: '#a9cdf2',
  rose: '#f3b0b8',
}

export const categoryColors: Record<ExpenseCategory, string> = {
  'wonen': '#cbb5f0',
  'boodschappen': '#9fdcbf',
  'nutsvoorzieningen': '#a9cdf2',
  'abonnementen': '#ffc2ab',
  'gezondheid': '#f3b0b8',
  'vervoer': '#f2d88a',
  'verzekeringen': '#c5d9a8',
  'vrije-tijd': '#e3c2ea',
  'overig': '#e2d4c3',
}

export const pastelOptions: Array<{ value: Pastel, label: string }> = [
  { value: 'lavender', label: 'Lavendel' },
  { value: 'mint', label: 'Mint' },
  { value: 'peach', label: 'Perzik' },
  { value: 'butter', label: 'Boter' },
  { value: 'sky', label: 'Hemel' },
  { value: 'rose', label: 'Roos' },
]
