import type { CreditInfo, Expense, Loan, MonthKey } from '../types/budget'
import { roundCents } from './budget'
import { monthDiff, shiftMonth } from './months'
import { t, tn } from './i18n'

/**
 * Maandrente zoals Belgische banken ze rekenen: de gelijkwaardige maandrente van de
 * jaarrente, (1 + j)^(1/12) − 1. Dus niet gewoon de jaarrente gedeeld door 12.
 */
export function equivalentMonthlyRate(annualRate: number): number {
  return (1 + annualRate / 100) ** (1 / 12) - 1
}

function annuity(principal: number, monthlyRate: number, termMonths: number): number {
  if (monthlyRate === 0) return principal / termMonths

  return (principal * monthlyRate) / (1 - (1 + monthlyRate) ** -termMonths)
}

/** Vaste maandlast van een annuïtair krediet. */
export function annuityPayment(principal: number, annualRate: number, termMonths: number): number {
  if (principal <= 0 || termMonths <= 0) return 0

  return roundCents(annuity(principal, equivalentMonthlyRate(annualRate), termMonths))
}

/**
 * Zoekt de maandrente die bij de maandlast van je bank past. Banken werken met een
 * maandrente met 5 decimalen in procent (bv. 0,29111 %); valt de afgeronde rente
 * op dezelfde maandlast uit, dan gebruiken we die, zodat elke maand op de cent klopt.
 */
function rateForPayment(principal: number, payment: number, termMonths: number): number {
  let low = 0
  let high = 0.05

  for (let i = 0; i < 100; i++) {
    const mid = (low + high) / 2

    if (annuity(principal, mid, termMonths) > payment) high = mid
    else low = mid
  }

  const exact = (low + high) / 2
  const bankRate = Math.round(exact * 1e7) / 1e7

  return roundCents(annuity(principal, bankRate, termMonths)) === roundCents(payment) ? bankRate : exact
}

/** Hoe ver de maandlast van je bank mag afwijken van de berekende om ze te volgen (2 %). */
const PAYMENT_TOLERANCE = 0.02

/**
 * Maandlast en maandrente van een krediet. Ligt de maandlast van je bank dicht bij de
 * berekende, dan volgen we die van de bank: zo kloppen intrest en kapitaal op de cent.
 */
export function creditTerms(credit: CreditInfo): { payment: number, monthlyRate: number, followsBank: boolean } {
  const monthlyRate = equivalentMonthlyRate(credit.annualRate)
  const computed = annuityPayment(credit.principal, credit.annualRate, credit.termMonths)
  const bank = credit.payment

  if (bank && computed > 0 && Math.abs(bank - computed) / computed <= PAYMENT_TOLERANCE && bank * credit.termMonths > credit.principal) {
    return { payment: roundCents(bank), monthlyRate: rateForPayment(credit.principal, bank, credit.termMonths), followsBank: true }
  }

  return { payment: computed, monthlyRate, followsBank: false }
}

export interface ScheduleRow {

  /** 1 = eerste betaling */
  index: number
  month: MonthKey
  payment: number
  interest: number
  capital: number

  /** Openstaand kapitaal na deze betaling. */
  balance: number
}

/** Volledige aflossingstabel, maand per maand. De laatste betaling vangt afrondingsverschillen op. */
export function creditSchedule(credit: CreditInfo): ScheduleRow[] {
  const { payment, monthlyRate: rate } = creditTerms(credit)
  const rows: ScheduleRow[] = []
  let balance = credit.principal

  for (let index = 1; index <= credit.termMonths; index++) {
    const interest = roundCents(balance * rate)
    const last = index === credit.termMonths
    const capital = last ? roundCents(balance) : roundCents(payment - interest)

    balance = roundCents(balance - capital)
    rows.push({ index, month: shiftMonth(credit.start, index - 1), payment: roundCents(capital + interest), interest, capital, balance: Math.max(0, balance) })
  }

  return rows
}

export interface YearSplit {
  year: number
  capital: number
  interest: number
  balance: number

  /** Al betaald (tot en met de gekozen maand)? */
  done: 'ja' | 'deels' | 'nee'
}

export interface CreditStatus {
  payment: number
  totalPayments: number
  totalCost: number
  totalInterest: number
  paymentsMade: number
  paymentsLeft: number
  paidTotal: number
  paidCapital: number
  paidInterest: number
  remainingCapital: number
  remainingInterest: number
  remainingTotal: number
  endMonth: MonthKey

  /** 0–100: hoeveel van het geleende bedrag al afgelost is. */
  capitalPercent: number
  finished: boolean

  /** Verdeling van de volgende betaling. */
  next: ScheduleRow | null
  years: YearSplit[]
}

/** Hoe een krediet ervoor staat na de betaling van `month` (die maand inbegrepen). */
export function creditStatus(credit: CreditInfo, month: MonthKey): CreditStatus {
  const rows = creditSchedule(credit)
  const made = Math.min(rows.length, Math.max(0, monthDiff(credit.start, month) + 1))
  const paid = rows.slice(0, made)
  const open = rows.slice(made)
  const sum = (list: ScheduleRow[], pick: (r: ScheduleRow) => number) => roundCents(list.reduce((t, r) => t + pick(r), 0))

  const totalInterest = sum(rows, r => r.interest)
  const paidCapital = sum(paid, r => r.capital)
  const paidInterest = sum(paid, r => r.interest)

  const byYear = new Map<number, YearSplit & { paidRows: number, rows: number }>()

  rows.forEach((row, i) => {
    const year = Number(row.month.slice(0, 4))
    const entry = byYear.get(year) ?? { year, capital: 0, interest: 0, balance: 0, done: 'nee', paidRows: 0, rows: 0 }

    entry.capital = roundCents(entry.capital + row.capital)
    entry.interest = roundCents(entry.interest + row.interest)
    entry.balance = row.balance
    entry.rows++
    if (i < made) entry.paidRows++
    byYear.set(year, entry)
  })

  return {
    payment: rows[0]?.payment ?? 0,
    totalPayments: rows.length,
    totalCost: roundCents(credit.principal + totalInterest),
    totalInterest,
    paymentsMade: made,
    paymentsLeft: rows.length - made,
    paidTotal: roundCents(paidCapital + paidInterest),
    paidCapital,
    paidInterest,
    remainingCapital: roundCents(credit.principal - paidCapital),
    remainingInterest: roundCents(totalInterest - paidInterest),
    remainingTotal: sum(open, r => r.payment),
    endMonth: rows.at(-1)?.month ?? credit.start,
    capitalPercent: credit.principal > 0 ? Math.round((paidCapital / credit.principal) * 100) : 0,
    finished: made >= rows.length,
    next: open[0] ?? null,
    years: [...byYear.values()].map(({ paidRows, rows: count, ...rest }) => ({
      ...rest,
      done: paidRows === 0 ? 'nee' : paidRows === count ? 'ja' : 'deels',
    })),
  }
}

/** Is het krediet in deze maand nog niet volledig afbetaald? */
export function creditRunning(credit: CreditInfo, month: MonthKey): boolean {
  return monthDiff(credit.start, month) < credit.termMonths
}

/** Een kost met krediet als lening voor de leningenpagina (openstaand saldo van vandaag). */
export function creditAsLoan(expense: Expense, month: MonthKey): Loan | null {
  if (!expense.credit) return null
  const status = creditStatus(expense.credit, month)

  if (status.finished) return null

  return {
    id: `credit-${expense.name}`,
    name: expense.name,
    balance: status.remainingCapital,
    annualRate: expense.credit.annualRate,
    monthlyPayment: status.payment,
    mortgage: expense.credit.mortgage ?? false,
    color: 'peach',
  }
}

/** "25 jaar" of "4 jaar en 6 maanden" */
export function formatTerm(months: number): string {
  const years = Math.floor(months / 12)
  const rest = months % 12
  const monthsText = tn(rest, '{n} maand', '{n} maanden')

  if (years === 0) return monthsText
  const yearsText = tn(years, '1 jaar', '{n} jaar')

  return rest === 0 ? yearsText : t('{jaren} en {maanden}', { jaren: yearsText, maanden: monthsText })
}
