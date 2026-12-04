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

/** Een stap van de installatie-uitleg, met het icoon dat je op je scherm zoekt. */
export interface InstallStep {
  text: string
  icon: 'safari' | 'share' | 'add' | 'menu' | 'install' | 'monitor' | 'home'

  /** Korte naam van de knop, getoond naast het icoon. */
  button?: string
}

export const installGuide: Record<InstallPlatform, InstallStep[]> = {
  ios: [
    { icon: 'safari', button: 'Safari', text: 'Open Kuza in Safari.' },
    { icon: 'share', button: 'Delen', text: 'Tik op de deelknop: het vierkantje met de pijl omhoog. Zie je die niet? Tik eerst op ••• rechtsonder.' },
    { icon: 'add', button: 'Zet op beginscherm', text: 'Scrol een beetje naar beneden en kies "Zet op beginscherm".' },
    { icon: 'home', button: 'Voeg toe', text: 'Tik rechtsboven op "Voeg toe". Kuza staat nu tussen je apps.' },
  ],
  android: [
    { icon: 'menu', button: '⋮', text: 'Open het menu van je browser: de drie puntjes rechtsboven.' },
    { icon: 'install', button: 'App installeren', text: 'Kies "App installeren" of "Toevoegen aan startscherm".' },
    { icon: 'home', button: 'Installeren', text: 'Bevestig met "Installeren". Kuza staat nu tussen je apps.' },
  ],
  desktop: [
    { icon: 'monitor', button: 'Installeren', text: 'Klik in de adresbalk op het installatie-icoon (scherm met pijl).' },
    { icon: 'menu', button: '⋮', text: 'Zie je dat niet? Open het browsermenu en kies "Kuza installeren".' },
  ],
}

export const installSteps: Record<InstallPlatform, string[]> = {
  ios: installGuide.ios.map(step => step.text),
  android: installGuide.android.map(step => step.text),
  desktop: installGuide.desktop.map(step => step.text),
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
