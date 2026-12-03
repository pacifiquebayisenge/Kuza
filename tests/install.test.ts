import { describe, expect, it } from 'vitest'
import { installPlatform, installPostponed, installSteps, isStandalone, rememberInstallLater } from '../app/utils/install'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'
const IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15'
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/142.0 Mobile Safari/537.36'
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/142.0 Safari/537.36'

describe('installPlatform', () => {
  it('herkent iPhone en iPad (ook als die zich als Mac voordoet)', () => {
    expect(installPlatform(IPHONE)).toBe('ios')
    expect(installPlatform(IPAD, 5)).toBe('ios')
  })

  it('ziet een echte Mac als desktop', () => {
    expect(installPlatform(IPAD, 0)).toBe('desktop')
  })

  it('herkent Android en desktop', () => {
    expect(installPlatform(ANDROID)).toBe('android')
    expect(installPlatform(WINDOWS)).toBe('desktop')
  })

  it('heeft uitleg voor elk platform', () => {
    expect(installSteps.ios.join(' ')).toContain('Zet op beginscherm')
    expect(installSteps.android.length).toBeGreaterThan(0)
    expect(installSteps.desktop.length).toBeGreaterThan(0)
  })
})

describe('isStandalone', () => {
  it('ziet een geïnstalleerde app via display-mode of iOS', () => {
    expect(isStandalone(() => ({ matches: true }))).toBe(true)
    expect(isStandalone(() => ({ matches: false }), true)).toBe(true)
    expect(isStandalone(() => ({ matches: false }))).toBe(false)
  })
})

describe('Later bij de installatievraag', () => {
  function memoryStorage() {
    const data = new Map<string, string>()

    return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) }
  }

  it('verbergt de vraag 12 uur en daarna komt ze terug', () => {
    const storage = memoryStorage()
    const now = Date.UTC(2026, 11, 3, 12)

    expect(installPostponed(storage, now)).toBe(false)
    rememberInstallLater(storage, now)
    expect(installPostponed(storage, now + 11 * 3600_000)).toBe(true)
    expect(installPostponed(storage, now + 12 * 3600_000 + 1)).toBe(false)
  })

  it('werkt zonder opslag', () => {
    expect(installPostponed(undefined)).toBe(false)
    expect(() => rememberInstallLater(undefined)).not.toThrow()
  })
})
