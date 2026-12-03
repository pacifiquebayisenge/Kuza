import { describe, expect, it } from 'vitest'
import type { CreditInfo, MonthBudget } from '../app/types/budget'
import { createDemoState } from '../app/utils/demo'
import { annuityPayment, creditAsLoan, creditRunning, creditSchedule, creditStatus, creditTerms, equivalentMonthlyRate, formatTerm } from '../app/utils/credit'
import { startMonth } from '../app/utils/months'
import { THIS_MONTH, TODAY } from './helpers'

const car: CreditInfo = { principal: 15000, annualRate: 4.5, termMonths: 60, start: '2025-06' }

describe('annuityPayment', () => {
  it('berekent de vaste maandlast met de gelijkwaardige maandrente (zoals Belgische banken)', () => {
    expect(equivalentMonthlyRate(4.5)).toBeCloseTo(0.0036748, 7)
    expect(annuityPayment(15000, 4.5, 60)).toBe(279.03)
    expect(annuityPayment(224000, 3.55, 300)).toBe(1120.62)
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
    // eerste maand: 15 000 × ((1,045)^(1/12) − 1) = 55,12 intrest
    expect(rows[0]).toMatchObject({ interest: 55.12, capital: 223.91, payment: 279.03 })
    expect(rows[30]!.interest).toBeLessThan(rows[0]!.interest)
    expect(rows[30]!.capital).toBeGreaterThan(rows[0]!.capital)
  })

  it('lost precies het geleende bedrag af', () => {
    const capital = rows.reduce((sum, r) => sum + r.capital, 0)

    expect(Math.round(capital * 100) / 100).toBe(15000)
  })
})

describe('vergelijking met een echte aflossingstabel van de bank', () => {
  // Woonkrediet € 224 000, 3,55 %, 25 jaar, eerste afbetaling mei 2026; maandlast bij de bank € 1 120,59.
  const mortgage: CreditInfo = { principal: 224000, annualRate: 3.55, termMonths: 300, start: '2026-05', mortgage: true, payment: 1120.59 }

  const bank = [
    { interest: 652.09, capital: 468.5 }, { interest: 650.72, capital: 469.87 }, { interest: 649.35, capital: 471.24 },
    { interest: 647.98, capital: 472.61 }, { interest: 646.61, capital: 473.98 }, { interest: 645.23, capital: 475.36 },
    { interest: 643.84, capital: 476.75 }, { interest: 642.46, capital: 478.13 },
  ]

  it('volgt de maandlast van de bank als die dicht bij de berekende ligt', () => {
    expect(creditTerms(mortgage)).toMatchObject({ payment: 1120.59, followsBank: true })
  })

  it('splitst elke maand op de cent zoals de bank', () => {
    const rows = creditSchedule(mortgage)

    bank.forEach((expected, i) => {
      expect(rows[i]).toMatchObject(expected)
    })
  })

  it('komt na december 2026 uit op het openstaande kapitaal van de bank', () => {
    const status = creditStatus(mortgage, '2026-12')

    expect(status.paymentsMade).toBe(8)
    expect(status.paymentsLeft).toBe(292)
    expect(status.paidCapital).toBe(3786.44)
    expect(status.remainingCapital).toBe(220213.56)
    expect(status.endMonth).toBe('2051-04')
  })

  it('heeft dezelfde aflossingstabel per jaar als de bank, tot de laatste betaling', () => {
    const bankYears: Record<number, [number, number]> = {
      2026: [3786.44, 5178.28], 2027: [5847.35, 7599.73], 2028: [6054.91, 7392.17], 2029: [6269.83, 7177.25],
      2030: [6492.41, 6954.67], 2031: [6722.9, 6724.18], 2032: [6961.55, 6485.53], 2033: [7208.64, 6238.44],
      2034: [7464.55, 5982.53], 2035: [7729.52, 5717.56], 2036: [8003.91, 5443.17], 2037: [8288.03, 5159.05],
      2038: [8582.25, 4864.83], 2039: [8886.89, 4560.19], 2040: [9202.36, 4244.72], 2041: [9529.04, 3918.04],
      2042: [9867.3, 3579.78], 2043: [10217.57, 3229.51], 2044: [10580.26, 2866.82], 2045: [10955.84, 2491.24],
      2046: [11344.73, 2102.35], 2047: [11747.46, 1699.62], 2048: [12164.46, 1282.62], 2049: [12596.27, 850.81],
      2050: [13043.44, 403.64], 2051: [4452.09, 32.46],
    }

    const years = creditStatus(mortgage, '2026-12').years

    expect(years).toHaveLength(26)

    for (const year of years) {
      expect([year.capital, year.interest]).toEqual(bankYears[year.year])
    }

    // Laatste betaling (april 2051) vangt de afronding op, net als bij de bank: 2051 = € 4 484,55.
    expect(creditSchedule(mortgage).at(-1)!.payment).toBe(1122.78)
  })

  it('negeert een maandlast die te ver afwijkt (dan klopt er iets niet)', () => {
    expect(creditTerms({ ...mortgage, payment: 900 })).toMatchObject({ payment: 1120.62, followsBank: false })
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
    const loan = creditAsLoan({ id: 'a', name: 'Auto', amount: 279.03, frequency: 'maandelijks', category: 'vervoer', essential: true, credit: car }, '2026-12')

    expect(loan).toMatchObject({ name: 'Auto', monthlyPayment: 279.03, annualRate: 4.5, mortgage: false })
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
