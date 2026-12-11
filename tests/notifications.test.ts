import { describe, expect, it } from 'vitest'
import { notificationFor, notifyPromptDue, rememberNotifyChoice, rememberNotifyLater, welcomeNotification } from '../app/utils/notifications'

describe('meldingen', () => {
  it('noemt de maand die bijna om is', () => {
    const note = notificationFor('maand-bijna-om', '2026-11')

    expect(note.title).toContain('november')
    expect(note.tag).toBe('kuza-maand-2026-11')
    expect(note.url).toBe('/')
  })

  it('eind december gaat het over het jaar dat bijna om is', () => {
    const note = notificationFor('maand-bijna-om', '2026-12')

    expect(note.title).toContain('2026')
    expect(note.body).toContain('jaar')
    expect(note.tag).toBe('kuza-maand-2026-12')
  })

  it('noemt de vorige maand voor het maandverhaal', () => {
    expect(notificationFor('maandverhaal', '2026-12').body).toMatch(/^November zit erop/)
  })

  it('in januari kondigt de melding het jaarverhaal aan', () => {
    const note = notificationFor('maandverhaal', '2027-01')

    expect(note.title).toContain('nieuwjaar')
    expect(note.body).toMatch(/^2026 zit erop en je jaarverhaal/)
  })
})

describe('vraag om meldingen', () => {
  const store = (data: Record<string, string> = {}) => ({
    getItem: (key: string) => data[key] ?? null,
    setItem: (key: string, value: string) => { data[key] = value },
    removeItem: (key: string) => { delete data[key] },
  })

  it('komt zolang er niets gekozen is', () => {
    expect(notifyPromptDue(store(), 'default')).toBe(true)
  })

  it('komt niet meer na ja of nee, of als het toestel al koos', () => {
    const s = store()

    rememberNotifyChoice(s, 'nee')
    expect(notifyPromptDue(s, 'default')).toBe(false)
    expect(notifyPromptDue(store(), 'granted')).toBe(false)
    expect(notifyPromptDue(store(), 'denied')).toBe(false)
  })

  it('komt na "Later" pas 4 uur later terug', () => {
    const s = store()
    const now = Date.UTC(2026, 11, 6, 12)

    rememberNotifyLater(s, now)
    expect(notifyPromptDue(s, 'default', now + 3 * 60 * 60 * 1000)).toBe(false)
    expect(notifyPromptDue(s, 'default', now + 4 * 60 * 60 * 1000 + 1)).toBe(true)
  })

  it('heeft een vrolijk welkom', () => {
    expect(welcomeNotification(0).title).toBe('Yeeey! 🎉')
    expect(welcomeNotification(0.99).tag).toBe('kuza-welkom')
  })
})
