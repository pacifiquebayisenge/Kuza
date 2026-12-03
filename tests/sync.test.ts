import { describe, expect, it } from 'vitest'
import { decideSync, type SyncMeta } from '../app/utils/sync'

const user = 'u1'
const meta = (over: Partial<SyncMeta> = {}): SyncMeta => ({ owner: null, syncedAt: null, localAt: null, ...over })

describe('decideSync', () => {
  it('nieuw account, niets gewijzigd op dit toestel: gewoon opsturen', () => {
    expect(decideSync(meta(), user, null)).toBe('push')
  })

  it('nieuw account met eigen gegevens: vragen of je ze meeneemt', () => {
    expect(decideSync(meta({ localAt: '2026-12-03T09:00:00Z' }), user, null)).toBe('ask-upload')
  })

  it('nieuw toestel zonder eigen gegevens: je account ophalen', () => {
    expect(decideSync(meta(), user, '2026-12-03T09:00:00Z')).toBe('pull')
  })

  it('nieuw toestel met eigen gegevens én een account met gegevens: vragen', () => {
    expect(decideSync(meta({ localAt: '2026-12-03T08:00:00Z' }), user, '2026-12-03T09:00:00Z')).toBe('ask-conflict')
  })

  it('een ander toestel wijzigde iets: ophalen', () => {
    const synced = '2026-12-03T08:00:00Z'

    expect(decideSync(meta({ owner: user, syncedAt: synced, localAt: synced }), user, '2026-12-03T09:00:00Z')).toBe('pull')
  })

  it('offline iets gewijzigd: opsturen', () => {
    const synced = '2026-12-03T08:00:00Z'

    expect(decideSync(meta({ owner: user, syncedAt: synced, localAt: '2026-12-03T08:30:00Z' }), user, synced)).toBe('push')
  })

  it('beide gewijzigd: de laatste wijziging wint', () => {
    const synced = '2026-12-03T08:00:00Z'

    expect(decideSync(meta({ owner: user, syncedAt: synced, localAt: '2026-12-03T10:00:00Z' }), user, '2026-12-03T09:00:00Z')).toBe('push')
    expect(decideSync(meta({ owner: user, syncedAt: synced, localAt: '2026-12-03T08:30:00Z' }), user, '2026-12-03T09:00:00Z')).toBe('pull')
  })

  it('niets veranderd: niets doen', () => {
    const synced = '2026-12-03T08:00:00Z'

    expect(decideSync(meta({ owner: user, syncedAt: synced, localAt: synced }), user, synced)).toBe('none')
  })

  it('een ander account op dit toestel telt als nieuw toestel', () => {
    expect(decideSync(meta({ owner: 'u2', syncedAt: 'x', localAt: '2026-12-03T08:00:00Z' }), user, '2026-12-03T09:00:00Z')).toBe('ask-conflict')
  })
})
