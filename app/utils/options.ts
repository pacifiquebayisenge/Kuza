import type { Frequency } from '../types/budget'

export const frequencyOptions: Array<{ value: Frequency, label: string }> = [
  { value: 'maandelijks', label: 'Elke maand' },
  { value: 'wekelijks', label: 'Elke week' },
  { value: 'jaarlijks', label: 'Elk jaar' },
  { value: 'eenmalig', label: 'Eenmalig' },
]

export { categoryChoices, categoryOptions } from './categories'

export function frequencyLabel(frequency: Frequency): string {
  return frequencyOptions.find(o => o.value === frequency)?.label ?? frequency
}
