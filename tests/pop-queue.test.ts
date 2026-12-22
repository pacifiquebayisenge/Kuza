import { describe, expect, it } from 'vitest'
import { nextPop, POP_MAX_PER_SESSION } from '../app/utils/popQueue'

const fresh = { shown: [], dialogOpen: false, opening: true }

describe('wachtrij voor wat opduikt', () => {
  it('kiest volgens voorrang', () => {
    expect(nextPop(['installeren', 'badge', 'verhaal', 'level'], fresh)).toBe('verhaal')
    expect(nextPop(['installeren', 'badge', 'level'], fresh)).toBe('level')
    expect(nextPop(['nieuw', 'meldingen'], fresh)).toBe('nieuw')
  })

  it('wacht zolang er een venster openstaat', () => {
    expect(nextPop(['badge'], { ...fresh, dialogOpen: true })).toBeNull()
  })

  it('toont bij het openen niet meer dan de limiet, behalve een nieuwe versie', () => {
    const shown = Array.from({ length: POP_MAX_PER_SESSION }, () => 'badge' as const)

    expect(nextPop(['level', 'nieuw'], { ...fresh, shown })).toBeNull()
    expect(nextPop(['versie'], { ...fresh, shown })).toBe('versie')
    expect(nextPop(['overschot', 'badge'], { ...fresh, shown })).toBe('overschot')
  })

  it('vraagt niets (installeren, meldingen) na een feestmoment', () => {
    expect(nextPop(['meldingen', 'installeren'], { ...fresh, shown: ['verhaal'] })).toBeNull()
    expect(nextPop(['meldingen'], { ...fresh, shown: ['nieuw'] })).toBe('meldingen')
  })

  it('een felicitatie voor iets wat je net deed, komt altijd', () => {
    const shown = Array.from({ length: POP_MAX_PER_SESSION }, () => 'nieuw' as const)

    expect(nextPop(['badge'], { shown, dialogOpen: false, opening: false })).toBe('badge')
    expect(nextPop(['meldingen'], { shown, dialogOpen: false, opening: false })).toBeNull()
  })
})
