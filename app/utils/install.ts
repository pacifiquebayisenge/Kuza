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
