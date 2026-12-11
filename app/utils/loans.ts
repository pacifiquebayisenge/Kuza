import type { Loan } from '../types/budget'
import { roundCents } from './budget'
import { t, tn } from './i18n'

export interface PayoffResult {

  /** Aantal maandbetalingen tot de lening afbetaald is. null = nooit (maandlast dekt de rente niet). */
  months: number | null
  totalInterest: number

  /** Openstaand saldo aan het begin van elk jaar, startend met vandaag. */
  yearlyBalance: number[]
}

/** Rekent een lening maand per maand af (annuïteit met vaste maandlast). */
export function payoff(balance: number, annualRate: number, monthlyPayment: number, extraMonthly = 0): PayoffResult {
  // Gelijkwaardige maandrente, zoals Belgische banken rekenen.
  const rate = (1 + annualRate / 100) ** (1 / 12) - 1
  const payment = monthlyPayment + extraMonthly
  let remaining = balance
  let interestTotal = 0
  let months = 0
  const yearlyBalance = [roundCents(remaining)]

  if (remaining <= 0) return { months: 0, totalInterest: 0, yearlyBalance }
  if (payment <= remaining * rate) return { months: null, totalInterest: Number.POSITIVE_INFINITY, yearlyBalance }

  // Max. 100 jaar, als vangnet tegen eindeloze lussen.
  while (remaining > 0.005 && months < 1200) {
    const interest = remaining * rate

    interestTotal += interest
    remaining = remaining + interest - payment
    months++
    if (months % 12 === 0) yearlyBalance.push(roundCents(Math.max(0, remaining)))
  }

  if (yearlyBalance.at(-1) !== 0) yearlyBalance.push(0)

  return { months, totalInterest: roundCents(interestTotal), yearlyBalance }
}

/**
 * Maximale wederbeleggingsvergoeding als je vervroegd terugbetaalt (Belgisch recht):
 * - woonkrediet: 3 maanden intrest op het terugbetaalde kapitaal;
 * - andere lening (consumentenkrediet): 1 % van het terugbetaalde kapitaal, of 0,5 % als er
 *   nog hooguit een jaar te gaan is.
 */
export function reinvestmentFee(amount: number, annualRate: number, mortgage = true, monthsLeft: number | null = null): number {
  if (amount <= 0) return 0
  if (mortgage) return roundCents(amount * ((1 + annualRate / 100) ** (3 / 12) - 1))

  return roundCents(amount * (monthsLeft !== null && monthsLeft <= 12 ? 0.005 : 0.01))
}

/** Maandlast om een saldo in `months` maanden af te betalen (annuïteit, gelijkwaardige maandrente). */
export function annuity(balance: number, annualRate: number, months: number): number {
  if (balance <= 0 || months <= 0) return 0
  const rate = (1 + annualRate / 100) ** (1 / 12) - 1

  if (rate === 0) return roundCents(balance / months)

  // Naar boven afgerond op de cent, zodat de laatste betaling geen extra maand vraagt.
  return Math.ceil(((balance * rate) / (1 - (1 + rate) ** -months)) * 100 - 1e-6) / 100
}

/**
 * Na een eenmalige aflossing laat de bank je meestal kiezen:
 * - "korter": dezelfde maandlast, sneller afbetaald;
 * - "lager": dezelfde looptijd, een lagere maandlast.
 */
export type RepaymentChoice = 'korter' | 'lager'

export interface ExtraRepaymentEffect {
  base: PayoffResult
  withExtra: PayoffResult
  monthsSaved: number | null
  interestSaved: number

  /** Maximale wederbeleggingsvergoeding voor de eenmalige aflossing (zie reinvestmentFee). */
  fee: number

  /** Maandlast na de aflossing (zonder het maandelijkse extraatje). */
  newPayment: number

  /** Zoveel betaal je elke maand minder (enkel bij "lager"). */
  paymentSaved: number
}

/** Wat levert extra aflossen op: elke maand een bedrag erbij en/of één keer een som? */
export function extraRepayment(loan: Loan, extraMonthly: number, lumpSum: number, choice: RepaymentChoice = 'korter'): ExtraRepaymentEffect {
  const base = payoff(loan.balance, loan.annualRate, loan.monthlyPayment)
  const lump = Math.min(Math.max(0, lumpSum), loan.balance)

  // Lagere maandlast: de resterende looptijd blijft, de maandlast wordt herberekend op het kleinere saldo.
  const newPayment = choice === 'lager' && lump > 0 && base.months
    ? annuity(loan.balance - lump, loan.annualRate, base.months)
    : loan.monthlyPayment

  const withExtra = payoff(loan.balance - lump, loan.annualRate, newPayment, Math.max(0, extraMonthly))
  const fee = reinvestmentFee(lump, loan.annualRate, Boolean(loan.mortgage), base.months)
  const monthsSaved = base.months !== null && withExtra.months !== null ? base.months - withExtra.months : null

  const interestSaved = Number.isFinite(base.totalInterest) && Number.isFinite(withExtra.totalInterest)
    ? roundCents(base.totalInterest - withExtra.totalInterest - fee)
    : 0

  return { base, withExtra, monthsSaved, interestSaved, fee, newPayment, paymentSaved: roundCents(Math.max(0, loan.monthlyPayment - newPayment)) }
}

/** "14 jaar en 3 maanden" */
export function formatDuration(months: number | null): string {
  if (months === null) return t('nooit afbetaald')
  const years = Math.floor(months / 12)
  const rest = months % 12
  const parts: string[] = []

  if (years > 0) parts.push(tn(years, '1 jaar', '{n} jaar'))
  if (rest > 0 || years === 0) parts.push(tn(rest, '{n} maand', '{n} maanden'))

  return parts.join(` ${t('en')} `)
}
