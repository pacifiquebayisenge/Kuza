import { monthName } from './format'
import { t } from './i18n'
import { shiftMonth } from './months'

export type NotificationKind = 'maand-bijna-om' | 'maandverhaal'

export interface KuzaNotification {
  title: string
  body: string

  /** Zelfde tag vervangt een oudere melding van dezelfde soort, zodat er nooit twee naast elkaar staan. */
  tag: string
  url: string
}

/** Tekst van een melding, voor de maand waarin ze verstuurd wordt (bv. "2026-12"). */
export function notificationFor(kind: NotificationKind, month: string): KuzaNotification {
  const year = month.slice(0, 4)

  // Eind december: niet alleen je maand, je hele jaar is bijna om.
  if (kind === 'maand-bijna-om' && month.endsWith('-12')) {
    return {
      title: t('Nog 3 dagjes in {jaar} 🎆', { jaar: year }),
      body: t('Je jaar is bijna om! Even samen checken of december klopt, dan sluiten we {jaar} mooi af. Je plantje rekent op je.', { jaar: year }),
      tag: `kuza-maand-${month}`,
      url: '/',
    }
  }

  if (kind === 'maand-bijna-om') {
    const name = monthName(Number(month.slice(5)) - 1)

    return {
      title: t('Nog 3 dagjes in {maand} 🌱', { maand: name }),
      body: t('Je maand is bijna om. Even samen checken of alles klopt voor we afsluiten? Je plantje rekent op je.'),
      tag: `kuza-maand-${month}`,
      url: '/',
    }
  }

  // In januari: je jaarverhaal in plaats van het maandverhaal van december.
  if (month.endsWith('-01')) {
    const ended = shiftMonth(month, -1).slice(0, 4)

    return {
      title: t('Gelukkig nieuwjaar! 🎆'),
      body: t('{jaar} zit erop en je jaarverhaal staat klaar. Kom kijken wat je allemaal bereikte!', { jaar: ended }),
      tag: `kuza-verhaal-${month}`,
      url: '/',
    }
  }

  const previous = monthName(Number(shiftMonth(month, -1).slice(5)) - 1)

  return {
    title: t('Psst… 👀'),
    body: t('{maand} zit erop en je maandverhaal staat klaar. Kom kijken hoe het ging!', { maand: previous.charAt(0).toUpperCase() + previous.slice(1) }),
    tag: `kuza-verhaal-${month}`,
    url: '/',
  }
}

export type NotificationSupport = 'ok' | 'installeren' | 'niet'

/** Of dit toestel meldingen kan tonen. Op iPhone en iPad lukt dat alleen vanuit de app op je beginscherm. */
export function notificationSupport(): NotificationSupport {
  if (typeof window === 'undefined') return 'niet'
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

  if (ios && !standalone) return 'installeren'
  if (!('Notification' in window) || !('serviceWorker' in navigator)) return 'niet'

  return 'ok'
}

export async function askNotificationPermission(): Promise<NotificationPermission> {
  if (!('Notification' in window)) return 'denied'

  return Notification.permission === 'default' ? Notification.requestPermission() : Notification.permission
}

/** Toont een melding meteen, via de service worker zodat tikken erop de app opent. */
export async function showNotification(note: KuzaNotification): Promise<void> {
  const options = { body: note.body, icon: '/kuza-mark-192.png', badge: '/kuza-mark-64.png', tag: note.tag, data: { url: note.url } }
  const registration = await navigator.serviceWorker?.getRegistration()

  if (registration) {
    await registration.showNotification(note.title, options)

    return
  }

  // Geen service worker (bv. tijdens het ontwikkelen): een gewone melding.
  new Notification(note.title, options)
}

/** Wat de gebruiker antwoordde op de vraag om meldingen aan te zetten. */
export type NotifyChoice = 'ja' | 'nee'

export const NOTIFY_CHOICE_KEY = 'kuza:notify-choice'

export const NOTIFY_LATER_KEY = 'kuza:notify-later'

/** Nog niet gekozen? Dan komt de vraag na 4 uur terug. */
export const NOTIFY_LATER_MS = 4 * 60 * 60 * 1000

type Store = Pick<Storage, 'getItem'>

function read(storage: Store | undefined, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null
  }
  catch {
    return null
  }
}

function write(storage: Pick<Storage, 'setItem'> | undefined, key: string, value: string) {
  try {
    storage?.setItem(key, value)
  }
  catch {
    // Geen opslag (privévenster): dan geldt de keuze enkel voor deze sessie.
  }
}

export function notifyChoice(storage: Store | undefined): NotifyChoice | null {
  const value = read(storage, NOTIFY_CHOICE_KEY)

  return value === 'ja' || value === 'nee' ? value : null
}

export function rememberNotifyChoice(storage: Pick<Storage, 'setItem'> | undefined, choice: NotifyChoice) {
  write(storage, NOTIFY_CHOICE_KEY, choice)
}

export function rememberNotifyLater(storage: Pick<Storage, 'setItem'> | undefined, now = Date.now()): number {
  const until = now + NOTIFY_LATER_MS

  write(storage, NOTIFY_LATER_KEY, String(until))

  return until
}

/**
 * Moet de vraag om meldingen aan te zetten nu komen? Alleen als het toestel nog niets koos,
 * de gebruiker geen "nee" zei en "later" meer dan 4 uur geleden is.
 */
export function notifyPromptDue(storage: Store | undefined, permission: NotificationPermission, now = Date.now()): boolean {
  if (permission !== 'default') return false
  if (notifyChoice(storage)) return false
  const until = Number(read(storage, NOTIFY_LATER_KEY))

  return !(Number.isFinite(until) && until > now)
}

/** Een vrolijk welkom zodra meldingen aanstaan. */
export function welcomeNotification(pick = Math.random()): KuzaNotification {
  const options = [
    { title: t('Yeeey! 🎉'), body: t('Zo houden we contact. Je plantje zwaait al naar je 🌱') },
    { title: t('Gelukt! 🌱'), body: t('Vanaf nu fluister ik je af en toe iets toe. Beloofd: niet te vaak.') },
    { title: t('Hoi hoi! 👋'), body: t('Meldingen staan aan. Je spaarpot rammelt van blijdschap 🪙') },
  ]

  const note = options[Math.min(options.length - 1, Math.floor(pick * options.length))]!

  return { ...note, tag: 'kuza-welkom', url: '/' }
}

/** Vraagt toestemming en stuurt bij "ja" meteen het welkom. Geeft de nieuwe toestemming terug. */
export async function enableNotifications(storage: Pick<Storage, 'setItem'> | undefined): Promise<NotificationPermission> {
  const permission = await askNotificationPermission()

  if (permission === 'granted') {
    rememberNotifyChoice(storage, 'ja')
    await showNotification(welcomeNotification()).catch(() => {})
  }
  else if (permission === 'denied') {
    rememberNotifyChoice(storage, 'nee')
  }
  else {
    // Venster weggeklikt zonder te kiezen: later opnieuw.
    rememberNotifyLater(storage)
  }

  return permission
}
