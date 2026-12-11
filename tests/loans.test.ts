import { describe, expect, it } from 'vitest'
import type { Loan } from '../app/types/budget'
import { annuity, extraRepayment, formatDuration, payoff, reinvestmentFee } from '../app/utils/loans'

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

    // Andere lening: 1 % van € 10 000 = € 100 (er is nog meer dan een jaar te gaan).
    expect(plain.fee).toBe(100)
    expect(effect.interestSaved - plain.interestSaved).toBeCloseTo(100 - 72.95, 2)
  })

  it('rekent bij een andere lening 1 %, of 0,5 % in het laatste jaar', () => {
    expect(reinvestmentFee(10000, 5, false, 30)).toBe(100)
    expect(reinvestmentFee(10000, 5, false, 12)).toBe(50)
    expect(reinvestmentFee(0, 5, false, 30)).toBe(0)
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

describe('eenmalige aflossing: sneller klaar of lagere maandlast', () => {
  // Zoals in de app: € 220 213,56 open, 3,55 %, € 1 120,59 per maand, € 20 500 extra.
  const loan: Loan = { id: 'w', name: 'Woonkrediet', balance: 220213.56, annualRate: 3.55, monthlyPayment: 1120.59, mortgage: true, color: 'peach' }

  it('houdt bij "sneller klaar" de maandlast en korter de looptijd in', () => {
    const effect = extraRepayment(loan, 0, 20500, 'korter')

    expect(effect.newPayment).toBe(1120.59)
    expect(effect.paymentSaved).toBe(0)
    expect(effect.monthsSaved).toBeGreaterThan(30)
  })

  it('houdt bij "lagere maandlast" de looptijd en verlaagt de maandlast', () => {
    const base = extraRepayment(loan, 0, 0)
    const effect = extraRepayment(loan, 0, 20500, 'lager')

    // Zelfde looptijd (± 1 maand door afronding) …
    expect(Math.abs(effect.withExtra.months! - base.base.months!)).toBeLessThanOrEqual(1)

    // … en een maandlast die in verhouding daalt: ongeveer 9,3 % minder.
    expect(effect.newPayment).toBeGreaterThan(1010)
    expect(effect.newPayment).toBeLessThan(1022)
    expect(effect.paymentSaved).toBe(Math.round((1120.59 - effect.newPayment) * 100) / 100)

    // Minder intrest, maar minder dan bij sneller afbetalen.
    expect(effect.interestSaved).toBeGreaterThan(0)
    expect(effect.interestSaved).toBeLessThan(extraRepayment(loan, 0, 20500, 'korter').interestSaved)
  })

  it('berekent een annuïteit die het saldo precies afbetaalt', () => {
    const payment = annuity(10000, 3, 24)

    expect(payoff(10000, 3, payment).months).toBe(24)
  })
})
