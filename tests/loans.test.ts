import { describe, expect, it } from 'vitest'
import type { Loan } from '../app/types/budget'
import { extraRepayment, formatDuration, payoff, reinvestmentFee } from '../app/utils/loans'

const loan: Loan = { id: 'l', name: 'Woonkrediet', balance: 182450, annualRate: 2.95, monthlyPayment: 1200.53, mortgage: true, color: 'lavender' }

describe('payoff', () => {
  it('berekent de resterende looptijd en intrest', () => {
    const result = payoff(loan.balance, loan.annualRate, loan.monthlyPayment)
    // met de gelijkwaardige maandrente (1,0295^(1/12) − 1): 190 betalingen
    expect(result.months).toBe(190)
    expect(result.totalInterest).toBeCloseTo(45433.83, 0)
    expect(result.yearlyBalance[0]).toBe(182450)
    expect(result.yearlyBalance.at(-1)).toBe(0)
    expect(result.yearlyBalance).toHaveLength(17)
  })

  it('werkt zonder rente', () => {
    expect(payoff(1200, 0, 100)).toMatchObject({ months: 12, totalInterest: 0 })
  })

  it('betaalt nooit af als de maandlast de rente niet dekt', () => {
    expect(payoff(100000, 6, 400).months).toBeNull()
  })

  it('is meteen klaar zonder saldo', () => {
    expect(payoff(0, 3, 100).months).toBe(0)
  })
})

describe('extraRepayment', () => {
  it('toont hoeveel sneller en goedkoper extra aflossen is', () => {
    const effect = extraRepayment(loan, 200, 0)
    expect(effect.withExtra.months).toBeLessThan(effect.base.months!)
    expect(effect.monthsSaved).toBe(effect.base.months! - effect.withExtra.months!)
    expect(effect.interestSaved).toBeGreaterThan(8000)
    expect(effect.fee).toBe(0)
  })

  it('rekent bij een woonkrediet de wederbeleggingsvergoeding mee', () => {
    const effect = extraRepayment(loan, 0, 10000)
    expect(effect.fee).toBe(reinvestmentFee(10000, 2.95))
    // 3 maanden intrest op € 10 000 aan 2,95 %: (1,0295^(3/12) − 1) × 10 000
    expect(effect.fee).toBe(72.95)
    const plain = extraRepayment({ ...loan, mortgage: false }, 0, 10000)
    expect(plain.interestSaved - effect.interestSaved).toBeCloseTo(72.95, 2)
  })

  it('lost nooit meer af dan het saldo', () => {
    const effect = extraRepayment({ ...loan, balance: 5000, mortgage: false }, 0, 999999)
    expect(effect.withExtra.months).toBe(0)
  })
})

describe('formatDuration', () => {
  it('schrijft een looptijd leesbaar', () => {
    expect(formatDuration(202)).toBe('16 jaar en 10 maanden')
    expect(formatDuration(24)).toBe('2 jaar')
    expect(formatDuration(1)).toBe('1 maand')
    expect(formatDuration(0)).toBe('0 maanden')
    expect(formatDuration(null)).toBe('nooit afbetaald')
  })
})
