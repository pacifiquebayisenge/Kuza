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

  /**
   * Wat er op de laatste dag over is als je niets extra meer uitgeeft. Uitgaven worden bewust
   * niet doorgetrokken: een dure week zegt niets over de volgende.
   */
  forecast: number
  lastDay: number
}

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

  // Wat over is, verdeeld over de resterende dagen: geef je een dag niets uit, dan gaat dat naar de volgende dagen.
  const perDay = left > 0 ? left / daysLeft : 0

  // Dag 1–7 binnen jouw week (maandag- of zondagstart); de week stopt ook aan het einde van de maand.
  const weekday = weekStart === 'zondag' ? today.getDay() + 1 : (today.getDay() === 0 ? 7 : today.getDay())
  const daysLeftInWeek = Math.min(8 - weekday, daysLeft)

  return {
    daysLeft,
    perDay: roundCents(perDay),
    thisWeek: roundCents(perDay * daysLeftInWeek),
    daysLeftInWeek,
    forecast: roundCents(left),
    lastDay,
  }
}
