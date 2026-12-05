import type { BudgetState, MonthKey } from '../types/budget'
import { monthSucceeded } from './game'
import { t } from './i18n'
import { shiftMonth } from './months'

export type PlotState = 'ok' | 'miss' | 'open' | 'leeg'

/** Eén maand in je tuin. */
export interface GardenPlot {
  month: MonthKey
  state: PlotState
  label: string

  /** Soort bloem (0–3) en kleur: vast per maand, zodat je tuin er elke keer hetzelfde uitziet. */
  kind: number
  color: string
  edge: string
}

const palette = [
  { color: '#f3b0b8', edge: '#d98e98' },
  { color: '#cbb5f0', edge: '#a58bd6' },
  { color: '#ffc2ab', edge: '#e39d82' },
  { color: '#a9cdf2', edge: '#7fa9d6' },
  { color: '#f2d88a', edge: '#d1b45e' },
  { color: '#ffffff', edge: '#cfc8da' },
]

/** Elke maand van `from` tot en met `to`: een bloem, een slap plantje, een kiemplantje of lege grond. */
export function gardenPlots(state: BudgetState, from: MonthKey, to: MonthKey, today: MonthKey): GardenPlot[] {
  const list: GardenPlot[] = []

  for (let month = from; month <= to; month = shiftMonth(month, 1)) {
    const index = Number(month.slice(5)) - 1
    const year = Number(month.slice(0, 4))
    const look = palette[(index * 5 + year) % palette.length]!
    const kind = (index + year) % 4
    const data = state.months[month]
    const plot = { month, kind, ...look }

    if (monthSucceeded(state, month)) list.push({ ...plot, state: 'ok', label: t('geslaagd') })
    else if (!data) list.push({ ...plot, state: month < today ? 'leeg' : 'open', label: month < today ? t('geen gegevens') : t('groeit nog') })
    else if (data.closedAt || month < today) list.push({ ...plot, state: 'miss', label: t('met een tekort') })
    else list.push({ ...plot, state: 'open', label: t('groeit nog') })
  }

  return list
}

export type Season = 'winter' | 'lente' | 'zomer' | 'herfst'

/** Het seizoen van een maand (noordelijk halfrond). */
export function seasonOf(month: MonthKey): Season {
  const m = Number(month.slice(5))

  if (m === 12 || m <= 2) return 'winter'
  if (m <= 5) return 'lente'
  if (m <= 8) return 'zomer'

  return 'herfst'
}
