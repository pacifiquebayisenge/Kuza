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
  if (kind === 'maand-bijna-om') {
    const name = monthName(Number(month.slice(5)) - 1)

    return {
      title: t('Nog 3 dagjes in {maand} 🌱', { maand: name }),
      body: t('Je maand is bijna om. Even samen checken of alles klopt voor we afsluiten? Je plantje rekent op je.'),
      tag: `kuza-maand-${month}`,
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
