import { describe, expect, it } from 'vitest'
import { demoView, plain } from './helpers'
import { buildInsights, freePerDay, recommendedBuffer, upcomingPayments, yearlyCost } from '../app/utils/insights'

const today = new Date(2026, 11, 10) // 10 december 2026

describe('recommendedBuffer', () => {
  it('is X maanden noodzakelijke kosten', () => {
    expect(recommendedBuffer(demoView())).toBe(4996.59)
  })
})

describe('yearlyCost', () => {
  it('rekent alles om naar een jaarbedrag', () => {
    const subs = demoView().expenses.filter(e => e.category === 'abonnementen')
    expect(yearlyCost(subs)).toBe(360)
  })
})

describe('freePerDay', () => {
  it('verdeelt het vrije bedrag over de resterende dagen', () => {
    // 10 t.e.m. 31 december = 22 dagen
    expect(freePerDay(220, today)).toBe(10)
  })

  it('is 0 bij een tekort', () => {
    expect(freePerDay(-50, today)).toBe(0)
  })
})

describe('buildInsights', () => {
  it('meldt een tekort als eerste', () => {
    const state = demoView()
    state.incomes[0]!.amount = 1000
    const insights = buildInsights(state, today)
    expect(insights[0]?.id).toBe('tekort')
    expect(insights[0]?.tone).toBe('probleem')
  })

  it('waarschuwt als er geen noodfonds is', () => {
    const state = demoView()
    state.goals = state.goals.filter(g => !g.emergency)
    expect(buildInsights(state, today).some(i => i.id === 'buffer-ontbreekt')).toBe(true)
  })

  it('vraagt om bronnen te bevestigen', () => {
    const insight = buildInsights(demoView(), today).find(i => i.id === 'te-bevestigen')
    expect(insight?.title).toBe('Nog 7 bronnen te bevestigen')
  })

  it('geeft een compliment bij een goede spaarquote', () => {
    expect(buildInsights(demoView(), today).some(i => i.id === 'spaarquote')).toBe(true)
  })

  it('gebruikt spaties als duizendtalscheiding in teksten', () => {
    const state = demoView()
    state.goals = []
    const text = buildInsights(state, today).find(i => i.id === 'buffer-ontbreekt')?.text ?? ''
    expect(plain(text)).toContain('€ 4 996,59')
  })
})

describe('upcomingPayments', () => {
  it('sorteert op eerstvolgende betaaldag', () => {
    const payments = upcomingPayments(demoView().expenses, today)
    expect(payments.map(p => p.name).slice(0, 3)).toEqual(['Internet & telefoon', 'Netflix', 'Water'])
    expect(payments[0]?.inDays).toBe(2)
  })

  it('schuift betalingen die al voorbij zijn naar volgende maand', () => {
    const payments = upcomingPayments(demoView().expenses, today)
    const loan = payments.find(p => p.name === 'Woonkrediet')
    expect(loan?.date.getMonth()).toBe(0)
    expect(loan?.date.getFullYear()).toBe(2027)
  })

  it('gebruikt de laatste dag van korte maanden', () => {
    const payments = upcomingPayments(
      [{ id: 'x', name: 'Huur', amount: 700, frequency: 'maandelijks', category: 'wonen', essential: true, dueDay: 31 }],
      new Date(2027, 1, 1),
    )
    expect(payments[0]?.date.getDate()).toBe(28)
  })
})
