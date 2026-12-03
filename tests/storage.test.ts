import { describe, expect, it } from 'vitest'
import { createDemoState } from '../app/utils/demo'
import { monthHistory } from '../app/utils/history'
import { isBudgetState, migrateLegacy, parseBudget, serializeBudget } from '../app/utils/storage'
import { THIS_MONTH, TODAY } from './helpers'

const legacy = {
  profile: { firstName: 'Jan', lastName: 'Peeters', bufferMonths: 6 },
  incomes: [{ id: 'a', name: 'Loon', amount: 3000, frequency: 'maandelijks' }],
  expenses: [{ id: 'b', name: 'Huur', amount: 800, frequency: 'maandelijks', category: 'wonen', essential: true }],
  goals: [],
}

describe('opslag', () => {
  it('bewaart en laadt een budget ongewijzigd', () => {
    const state = createDemoState(TODAY)

    expect(parseBudget(serializeBudget(state), TODAY)).toEqual(state)
  })

  it('zet een back-up van de eerste versie om naar de huidige maand', () => {
    const migrated = parseBudget(JSON.stringify(legacy), TODAY)

    expect(migrated?.version).toBe(2)
    expect(Object.keys(migrated!.months)).toEqual([THIS_MONTH])
    expect(migrated!.months[THIS_MONTH]!.incomes[0]!.amount).toBe(3000)
    expect(migrated!.profile.bufferMonths).toBe(6)
    expect(migrated!.deposits).toEqual([])
    expect(migrated!.loans).toEqual([])
  })

  it('geeft een standaardbuffer als de oude versie er geen had', () => {
    const old = { ...legacy, profile: { firstName: 'Jan', lastName: 'Peeters' } }

    expect(migrateLegacy(old as never, TODAY).profile.bufferMonths).toBe(3)
  })

  it('vult leningen en extra\'s aan bij een oudere back-up', () => {
    const { loans: _loans, extras: _extras, ...older } = createDemoState(TODAY)
    const parsed = parseBudget(JSON.stringify({ ...older, version: 2 }), TODAY)!

    expect(parsed.loans).toEqual([])
    expect(parsed.extras).toEqual([])
  })

  it('zet "elk kwartaal" om naar eenmalig (niets wordt nog verdeeld)', () => {
    const old = { ...legacy, incomes: [{ id: 'q', name: 'Huur garage', amount: 300, frequency: 'driemaandelijks' }] }
    const migrated = parseBudget(JSON.stringify(old), TODAY)!

    expect(migrated.months[THIS_MONTH]!.incomes[0]!.frequency).toBe('eenmalig')
  })

  it('weigert ongeldige back-ups', () => {
    expect(parseBudget('niet json')).toBeNull()
    expect(parseBudget('{"incomes": []}')).toBeNull()
    expect(parseBudget('[]')).toBeNull()
    expect(isBudgetState(null)).toBe(false)
    expect(isBudgetState({ ...createDemoState(TODAY), version: 3 })).toBe(false)
  })
})

describe('monthHistory', () => {
  it('geeft zes maanden, oudste eerst, met wat er echt gestort werd', () => {
    const history = monthHistory(createDemoState(TODAY), THIS_MONTH, 6)

    expect(history.map(p => p.month)).toEqual(['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'])

    // juli: 190 gestort, 280 opgenomen voor autopech
    expect(history[0]!.saved).toBe(-90)
    expect(history[4]!.saved).toBe(380)
    expect(history[3]!.expenses).toBe(1552.53)
  })

  it('markeert maanden zonder gegevens', () => {
    const history = monthHistory(createDemoState(TODAY), THIS_MONTH, 8)

    expect(history[0]!.hasData).toBe(false)
    expect(history[0]!.income).toBe(0)
  })
})
