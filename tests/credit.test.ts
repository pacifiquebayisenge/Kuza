import { describe, expect, it } from 'vitest'
import type { CreditInfo, MonthBudget } from '../app/types/budget'
import { createDemoState } from '../app/utils/demo'
import { annuityPayment, creditAsLoan, creditRunning, creditSchedule, creditStatus, formatTerm } from '../app/utils/credit'
import { startMonth } from '../app/utils/months'
import { THIS_MONTH, TODAY } from './helpers'

const car: CreditInfo = { principal: 15000, annualRate: 4.5, termMonths: 60, start: '2025-06' }

describe('annuityPayment', () => {
  it('berekent de vaste maandlast', () => {
    expect(annuityPayment(15000, 4.5, 60)).toBe(279.65)
    expect(annuityPayment(254557, 2.95, 300)).toBe(1200.53)
  })

  it('werkt zonder rente', () => {
    expect(annuityPayment(12000, 0, 24)).toBe(500)
  })
})

describe('creditSchedule', () => {
  const rows = creditSchedule(car)

  it('heeft één rij per maand en eindigt op nul', () => {
    expect(rows).toHaveLength(60)
    expect(rows[0]!.month).toBe('2025-06')
    expect(rows.at(-1)!.month).toBe('2030-05')
    expect(rows.at(-1)!.balance).toBe(0)
  })

  it('splitst elke betaling in intrest en kapitaal, met dalende intrest', () => {
    // eerste maand: 15 000 × 4,5 % / 12 = 56,25 intrest
    expect(rows[0]).toMatchObject({ interest: 56.25, capital: 223.4, payment: 279.65 })
    expect(rows[30]!.interest).toBeLessThan(rows[0]!.interest)
    expect(rows[30]!.capital).toBeGreaterThan(rows[0]!.capital)
  })

  it('lost precies het geleende bedrag af', () => {
    const capital = rows.reduce((sum, r) => sum + r.capital, 0)
    expect(Math.round(capital * 100) / 100).toBe(15000)
  })
})

describe('creditStatus', () => {
  it('toont wat al betaald is en wat nog open staat', () => {
    // juni 2025 t.e.m. december 2026 = 19 betalingen
    const status = creditStatus(car, '2026-12')
    expect(status.paymentsMade).toBe(19)
    expect(status.paymentsLeft).toBe(41)
    expect(status.paidCapital + status.remainingCapital).toBeCloseTo(15000, 2)
    expect(status.paidInterest + status.remainingInterest).toBeCloseTo(status.totalInterest, 2)
    expect(status.totalCost).toBeCloseTo(15000 + status.totalInterest, 2)
    expect(status.endMonth).toBe('2030-05')
    expect(status.next?.index).toBe(20)
  })

  it('staat op nul vóór de eerste betaling en is klaar na de laatste', () => {
    expect(creditStatus(car, '2025-01')).toMatchObject({ paymentsMade: 0, paidTotal: 0, remainingCapital: 15000, capitalPercent: 0 })
    expect(creditStatus(car, '2031-01')).toMatchObject({ finished: true, remainingCapital: 0, capitalPercent: 100, next: null })
  })

  it('geeft een overzicht per jaar met wat al betaald is', () => {
    const years = creditStatus(car, '2026-12').years
    expect(years.map(y => y.year)).toEqual([2025, 2026, 2027, 2028, 2029, 2030])
    expect(years.map(y => y.done)).toEqual(['ja', 'ja', 'nee', 'nee', 'nee', 'nee'])
    expect(creditStatus(car, '2026-06').years[1]!.done).toBe('deels')
  })

  it('klopt voor het woonkrediet uit de demo', () => {
    const expense = createDemoState(TODAY).months[THIS_MONTH]!.expenses.find(e => e.name === 'Woonkrediet')!
    const status = creditStatus(expense.credit!, THIS_MONTH)
    expect(status.paymentsMade).toBe(110)
    expect(status.remainingCapital).toBeGreaterThan(181000)
    expect(status.remainingCapital).toBeLessThan(183000)
  })
})

describe('hulpfuncties', () => {
  it('weet of een krediet nog loopt', () => {
    expect(creditRunning(car, '2030-05')).toBe(true)
    expect(creditRunning(car, '2030-06')).toBe(false)
  })

  it('maakt van een kost met krediet een lening met het openstaande saldo', () => {
    const loan = creditAsLoan({ id: 'a', name: 'Auto', amount: 279.65, frequency: 'maandelijks', category: 'vervoer', essential: true, credit: car }, '2026-12')
    expect(loan).toMatchObject({ name: 'Auto', monthlyPayment: 279.65, annualRate: 4.5, mortgage: false })
    expect(loan!.balance).toBe(creditStatus(car, '2026-12').remainingCapital)
    expect(creditAsLoan({ id: 'b', name: 'Huur', amount: 800, frequency: 'maandelijks', category: 'wonen', essential: true }, '2026-12')).toBeNull()
  })

  it('schrijft een looptijd leesbaar', () => {
    expect(formatTerm(300)).toBe('25 jaar')
    expect(formatTerm(54)).toBe('4 jaar en 6 maanden')
    expect(formatTerm(7)).toBe('7 maanden')
  })

  it('neemt een afbetaald krediet niet meer over naar een nieuwe maand', () => {
    const may: MonthBudget = {
      month: '2030-05',
      incomes: [],
      expenses: [{ id: 'a', name: 'Auto', amount: 279.65, frequency: 'maandelijks', category: 'vervoer', essential: true, credit: car }],
    }
    expect(startMonth('2030-05', may).expenses).toHaveLength(1)
    expect(startMonth('2030-06', may).expenses).toHaveLength(0)
  })
})
