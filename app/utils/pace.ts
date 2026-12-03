import type { WeekStart } from '../types/budget'
import { roundCents } from './budget'

export interface Pace {

  /** Dagen in de maand, vandaag inbegrepen, die nog over zijn. */
  daysLeft: number

  /** Wat je per dag nog vrij kunt besteden. */
  perDay: number

  /** Wat je deze week (tot het einde van de week of van de maand) nog kunt besteden. */
  thisWeek: number
  daysLeftInWeek: number

  /** Verwacht saldo op de laatste dag als je in hetzelfde tempo extra blijft uitgeven. */
  forecast: number
  lastDay: number

  /** Of er al genoeg gegevens zijn om een tempo te berekenen. */
  hasTrend: boolean
}

/**
 * Pas vanaf deze dag trekken we je tempo door. Daarvoor zegt één grote aankoop
 * (bv. een volle kar boodschappen op dag 2) nog niets over de rest van de maand.
 */
export const TREND_FROM_DAY = 7

/**
 * Weekbudget en verwachting voor de lopende maand.
 * - `free`: vrij te besteden volgens je plan (inkomen − kosten − sparen)
 * - `outsidePlan`: wat je tot nu toe uitgaf buiten je plan
 */
export function monthPace(free: number, outsidePlan: number, today = new Date(), weekStart: WeekStart = 'maandag'): Pace {
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()
  const day = today.getDate()
  const daysLeft = lastDay - day + 1
  const left = free - outsidePlan
  const perDay = left > 0 ? left / daysLeft : 0

  // Dag 1–7 binnen jouw week (maandag- of zondagstart); de week stopt ook aan het einde van de maand.
  const weekday = weekStart === 'zondag' ? today.getDay() + 1 : (today.getDay() === 0 ? 7 : today.getDay())
  const daysLeftInWeek = Math.min(8 - weekday, daysLeft)

  // Tempo van extra uitgaven tot nu toe, doorgetrokken tot het einde van de maand.
  // In de eerste week nog niet: dan tonen we wat er over is als je niets extra uitgeeft.
  const hasTrend = outsidePlan > 0 && day >= TREND_FROM_DAY
  const forecast = hasTrend ? free - (outsidePlan / day) * lastDay : left

  return {
    daysLeft,
    perDay: roundCents(perDay),
    thisWeek: roundCents(perDay * daysLeftInWeek),
    daysLeftInWeek,
    forecast: roundCents(forecast),
    lastDay,
    hasTrend,
  }
}
