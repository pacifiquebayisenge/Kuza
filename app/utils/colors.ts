import type { Pastel } from '../types/budget'

/** Iets voller dan de achtergrondpastels, zodat grafieken leesbaar blijven. */
export const pastelHex: Record<Pastel, string> = {
  lavender: '#cbb5f0',
  mint: '#9fdcbf',
  peach: '#ffc2ab',
  butter: '#f2d88a',
  sky: '#a9cdf2',
  rose: '#f3b0b8',
}

export { categoryColors } from './categories'

export const pastelOptions: Array<{ value: Pastel, label: string }> = [
  { value: 'lavender', label: 'Lavendel' },
  { value: 'mint', label: 'Mint' },
  { value: 'peach', label: 'Perzik' },
  { value: 'butter', label: 'Boter' },
  { value: 'sky', label: 'Hemel' },
  { value: 'rose', label: 'Roos' },
]
