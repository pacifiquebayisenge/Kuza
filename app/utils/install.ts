export type InstallPlatform = 'ios' | 'android' | 'desktop'

/** Bepaalt welke installatie-uitleg past bij het toestel. */
export function installPlatform(userAgent: string, maxTouchPoints = 0): InstallPlatform {
  const ua = userAgent.toLowerCase()

  // iPadOS doet zich voor als een Mac, maar heeft een touchscreen.
  const isIpad = ua.includes('macintosh') && maxTouchPoints > 1

  if (/iphone|ipad|ipod/.test(ua) || isIpad) return 'ios'
  if (ua.includes('android')) return 'android'

  return 'desktop'
}

/** Draait de app al als geïnstalleerde app (los van de browser)? */
export function isStandalone(matchMedia: (query: string) => { matches: boolean }, navigatorStandalone?: boolean): boolean {
  return navigatorStandalone === true || matchMedia('(display-mode: standalone)').matches
}

export const installSteps: Record<InstallPlatform, string[]> = {
  ios: [
    'Open Kuza in Safari.',
    'Tik onderaan op de deelknop (vierkant met pijl omhoog).',
    'Kies "Zet op beginscherm" en tik op "Voeg toe".',
  ],
  android: [
    'Open het menu van je browser (de drie puntjes).',
    'Kies "App installeren" of "Toevoegen aan startscherm".',
  ],
  desktop: [
    'Klik in de adresbalk op het installatie-icoon (scherm met pijl).',
    'Of open het browsermenu en kies "Kuza installeren".',
  ],
}

/** Hoelang "Later" de installatievraag verbergt. */
export const INSTALL_LATER_MS = 12 * 60 * 60 * 1000

export const INSTALL_LATER_KEY = 'kuza:install-later'

/** Bewaart dat je "Later" koos; geeft het tijdstip terug waarop de vraag weer mag komen. */
export function rememberInstallLater(storage: Pick<Storage, 'setItem'> | undefined, now = Date.now()): number {
  const until = now + INSTALL_LATER_MS

  try {
    storage?.setItem(INSTALL_LATER_KEY, String(until))
  }
  catch {
    // Geen opslag (privévenster): dan geldt "Later" enkel voor deze sessie.
  }

  return until
}

/** Is de installatievraag nog uitgesteld? */
export function installPostponed(storage: Pick<Storage, 'getItem'> | undefined, now = Date.now()): boolean {
  try {
    const until = Number(storage?.getItem(INSTALL_LATER_KEY))

    return Number.isFinite(until) && until > now
  }
  catch {
    return false
  }
}
