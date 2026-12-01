import { describe, expect, it } from 'vitest'
import { plain } from './helpers'
import { NBSP, formatEuro, formatMonth, formatMonthTitle, formatNumber, formatPercent, parseAmount, shortMonth } from '../app/utils/format'

describe('formatNumber', () => {
  it('scheidt duizendtallen met een spatie en decimalen met een komma', () => {
    expect(plain(formatNumber(2563.23))).toBe('2 563,23')
    expect(plain(formatNumber(1200.53))).toBe('1 200,53')
    expect(plain(formatNumber(1234567.891))).toBe('1 234 567,89')
  })

  it('laat kleine bedragen ongemoeid', () => {
    expect(plain(formatNumber(15))).toBe('15,00')
    expect(plain(formatNumber(999.5))).toBe('999,50')
  })

  it('gebruikt een vaste spatie zodat bedragen niet afbreken', () => {
    expect(formatNumber(2563.23)).toBe(`2${NBSP}563,23`)
  })

  it('gebruikt nooit een punt als duizendtalscheiding', () => {
    expect(plain(formatNumber(5000))).not.toContain('.')
  })

  it('kan zonder decimalen', () => {
    expect(plain(formatNumber(5000, 0))).toBe('5 000')
  })

  it('toont negatieve bedragen en geen -0', () => {
    expect(plain(formatNumber(-1500))).toBe('-1 500,00')
    expect(plain(formatNumber(-0.001))).toBe('0,00')
  })

  it('valt terug op 0 bij ongeldige waarden', () => {
    expect(plain(formatNumber(Number.NaN))).toBe('0,00')
  })
})

describe('formatEuro', () => {
  it('zet het euroteken ervoor', () => {
    expect(plain(formatEuro(2563.23))).toBe('€ 2 563,23')
    expect(plain(formatEuro(-852.7))).toBe('-€ 852,70')
  })
})

describe('formatPercent', () => {
  it('rondt af en voegt een procentteken toe', () => {
    expect(plain(formatPercent(11.7))).toBe('12 %')
    expect(plain(formatPercent(11.7, 1))).toBe('11,7 %')
  })
})

describe('parseAmount', () => {
  it.each([
    ['2563,23', 2563.23],
    ['2 563,23', 2563.23],
    ['2.563,23', 2563.23],
    ['2563.23', 2563.23],
    ['1.200', 1200],
    ['€ 15', 15],
    [42, 42],
  ])('leest %s als %d', (input, expected) => {
    expect(parseAmount(input)).toBe(expected)
  })

  it('geeft NaN voor onzin', () => {
    expect(parseAmount('')).toBeNaN()
    expect(parseAmount('abc')).toBeNaN()
    expect(parseAmount('12,3,4')).toBeNaN()
  })
})

describe('maanden', () => {
  it('schrijft een maand voluit', () => {
    expect(formatMonth('2027-07')).toBe('juli 2027')
    expect(formatMonthTitle('2027-01')).toBe('Januari 2027')
  })

  it('geeft korte maandnamen, ook over de jaargrens', () => {
    expect(shortMonth(0)).toBe('jan')
    expect(shortMonth(13)).toBe('feb')
  })
})
