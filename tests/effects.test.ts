import { describe, expect, it } from 'vitest'
import { easterSunday, holidayEffect } from '../app/utils/effects'

describe('feestdagen', () => {
  it('kent Pasen', () => {
    expect(['2025', '2026', '2027', '2028'].map(y => easterSunday(Number(y)))).toEqual(['2025-04-20', '2026-04-05', '2027-03-28', '2028-04-16'])
  })

  it('kiest het juiste feestje', () => {
    expect(holidayEffect('2026-12-24')).toBe('sneeuw')
    expect(holidayEffect('2026-12-26')).toBe('sneeuw')
    expect(holidayEffect('2027-01-01')).toBe('confetti')
    expect(holidayEffect('2026-04-05')).toBe('eitjes')
    expect(holidayEffect('2026-04-06')).toBe('eitjes')
    expect(holidayEffect('2026-04-07')).toBeNull()
    expect(holidayEffect('2026-12-05')).toBeNull()
  })
})
