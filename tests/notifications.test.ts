import { describe, expect, it } from 'vitest'
import { notificationFor } from '../app/utils/notifications'

describe('meldingen', () => {
  it('noemt de maand die bijna om is', () => {
    const note = notificationFor('maand-bijna-om', '2026-12')

    expect(note.title).toContain('december')
    expect(note.tag).toBe('kuza-maand-2026-12')
    expect(note.url).toBe('/')
  })

  it('noemt de vorige maand voor het maandverhaal, ook over de jaarwissel', () => {
    expect(notificationFor('maandverhaal', '2027-01').body).toMatch(/^December zit erop/)
  })
})
