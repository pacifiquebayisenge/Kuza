import type { ExpenseCategory, Frequency } from '../types/budget'
import { categoryLabels } from './budget'

export const frequencyOptions: Array<{ value: Frequency, label: string }> = [
  { value: 'maandelijks', label: 'Elke maand' },
  { value: 'driemaandelijks', label: 'Elk kwartaal' },
  { value: 'jaarlijks', label: 'Elk jaar' },
]

export const categoryOptions = (Object.keys(categoryLabels) as ExpenseCategory[])
  .map(value => ({ value, label: categoryLabels[value] }))

export function frequencyLabel(frequency: Frequency): string {
  return frequencyOptions.find(o => o.value === frequency)?.label ?? frequency
}
