import type { Frequency } from '../types/budget'
import { t } from './i18n'

export const frequencyOptions: Array<{ value: Frequency, label: string }> = [
  { value: 'maandelijks', label: 'Elke maand' },
  { value: 'wekelijks', label: 'Elke week' },
  { value: 'jaarlijks', label: 'Elk jaar' },
  { value: 'eenmalig', label: 'Eenmalig' },
]


export function frequencyLabel(frequency: Frequency): string {
  return t(frequencyOptions.find(o => o.value === frequency)?.label ?? frequency)
}
