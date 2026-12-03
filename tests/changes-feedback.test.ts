import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MonthBudget, Transaction } from '../app/types/budget'
import { categoryChanges } from '../app/utils/changes'
import { createDemoState } from '../app/utils/demo'
import { feedback, feedbackPrefs, tones, vibrationPatterns } from '../app/utils/feedback'
import { plain, TODAY } from './helpers'

let n = 0
const tx = (date: string, category: string, amount: number): Transaction => ({ id: `t${n++}`, date, category, amount, description: category })

function months(spec: Record<string, Array<[number, string, number]>>): Record<string, MonthBudget> {
  return Object.fromEntries(Object.entries(spec).map(([key, list]) => [key, {
    month: key, incomes: [], expenses: [],
    transactions: list.map(([day, category, amount]) => tx(`${key}-${String(day).padStart(2, '0')}`, category, amount)),
  }]))
}

describe('categoryChanges', () => {
  it('meldt een categorie die duidelijk meer kost dan gemiddeld', () => {
    const data = months({
      '2026-08': [[5, 'vrije-tijd', 100]],
      '2026-09': [[5, 'vrije-tijd', 120]],
      '2026-10': [[5, 'vrije-tijd', 80]],
      '2026-11': [[5, 'vrije-tijd', 160]],
    })

    const [change] = categoryChanges(data, '2026-11')

    expect(change).toMatchObject({ category: 'vrije-tijd', kind: 'verschil', direction: 'meer', average: 100, diff: 60, pct: 60, tone: 'let-op' })
    expect(plain(change!.text)).toBe('Je gaf 60 % meer uit aan vrije tijd dan gemiddeld (€ 60,00 meer).')
  })

  it('negeert kleine verschillen, in euro of in procent', () => {
    const data = months({
      '2026-09': [[5, 'abonnementen', 30], [6, 'boodschappen', 300]],
      '2026-10': [[5, 'abonnementen', 30], [6, 'boodschappen', 300]],
      '2026-11': [[5, 'abonnementen', 45], [6, 'boodschappen', 340]],
    })

    // +15 euro (te weinig) en +13 % (te weinig)
    expect(categoryChanges(data, '2026-11')).toEqual([])
  })

  it('vergelijkt een lopende maand tot dezelfde dag', () => {
    const data = months({
      '2026-10': [[3, 'boodschappen', 100], [20, 'boodschappen', 200]],
      '2026-11': [[4, 'boodschappen', 100], [22, 'boodschappen', 200]],
      '2026-12': [[2, 'boodschappen', 160]],
    })

    const [change] = categoryChanges(data, '2026-12', new Date(2026, 11, 10))

    expect(change).toMatchObject({ direction: 'meer', current: 160, average: 100, pct: 60 })
    expect(change!.text).toContain('op dezelfde dag')
  })

  it('heeft minstens twee vorige maanden nodig', () => {
    const data = months({ '2026-10': [[5, 'vervoer', 50]], '2026-11': [[5, 'vervoer', 200]] })

    expect(categoryChanges(data, '2026-11').filter(c => c.kind === 'verschil')).toEqual([])
  })

  it('herkent een dalende trend over drie maanden', () => {
    const data = months({
      '2026-09': [[5, 'boodschappen', 380]],
      '2026-10': [[5, 'boodschappen', 360]],
      '2026-11': [[5, 'boodschappen', 330]],
    })

    const trend = categoryChanges(data, '2026-11').find(c => c.kind === 'trend')

    expect(trend).toMatchObject({ category: 'boodschappen', direction: 'minder', tone: 'goed', months: 3 })
    expect(trend!.text).toBe('Je uitgaven aan boodschappen dalen al 3 maanden na elkaar 📉')
  })

  it('geeft niets voor een maand zonder genoteerde uitgaven', () => {
    expect(categoryChanges({}, '2026-11')).toEqual([])
  })

  it('werkt op de demo zonder fouten', () => {
    const state = createDemoState(TODAY)

    for (const change of categoryChanges(state.months, '2026-12', TODAY)) {
      expect(Math.abs(change.diff)).toBeGreaterThanOrEqual(20)
      expect(change.id.startsWith('2026-1')).toBe(true)
    }
  })
})

describe('feedback', () => {
  const vibrate = vi.fn()

  beforeEach(() => {
    vibrate.mockReset()
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) })
    vi.stubGlobal('navigator', { vibrate })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    Object.assign(feedbackPrefs, { haptics: true, sound: false })
  })

  it('trilt met het patroon van de gebeurtenis', () => {
    feedback('close')
    expect(vibrate).toHaveBeenCalledWith(vibrationPatterns.close)
  })

  it('trilt niet als je het uitzette of als je toestel beweging beperkt', () => {
    feedbackPrefs.haptics = false
    feedback('confirm')
    feedbackPrefs.haptics = true
    vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) })
    feedback('confirm')
    expect(vibrate).not.toHaveBeenCalled()
  })

  it('heeft voor elke gebeurtenis een patroon en tonen', () => {
    for (const kind of ['tap', 'confirm', 'close', 'celebrate'] as const) {
      expect(vibrationPatterns[kind].length).toBeGreaterThan(0)
      expect(tones[kind].length).toBeGreaterThan(0)
    }
  })

  it('doet niets buiten de browser', () => {
    vi.unstubAllGlobals()
    expect(() => feedback('celebrate')).not.toThrow()
  })
})

describe('categoryChanges en eenmalige uitgaven', () => {
  it('vergelijkt niet met een categorie die maar één keer voorkwam', () => {
    const data = months({
      '2026-08': [[5, 'boodschappen', 300]],
      '2026-09': [[5, 'boodschappen', 300], [9, 'vervoer', 140]],
      '2026-10': [[5, 'boodschappen', 300]],
      '2026-11': [[5, 'boodschappen', 300]],
    })

    expect(categoryChanges(data, '2026-11')).toEqual([])
  })
})
