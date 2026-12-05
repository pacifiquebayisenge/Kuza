import { describe, expect, it } from 'vitest'
import { storiesSoFar } from '../app/utils/report'

describe('verhalen voor een nieuw account', () => {
  it('slaat het verhaal van vorige maand en vorig jaar over, ook in januari', () => {
    expect(storiesSoFar('2026-12')).toEqual(['verhaal:2026-11', 'jaarverhaal:2025'])
    expect(storiesSoFar('2027-01')).toEqual(['verhaal:2026-12', 'jaarverhaal:2026'])
  })
})
