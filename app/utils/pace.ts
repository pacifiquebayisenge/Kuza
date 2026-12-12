import type { WeekStart } from '../types/budget'
import { roundCents } from './budget'

export interface Pace {

  /** Dagen in de maand, vandaag inbegrepen, die nog over zijn. */
  daysLeft: number

  /** Wat je per dag nog vrij kunt besteden. */
  perDay: number

  /** Wat je deze week (tot het einde van de week of van de maand) nog kunt besteden. Negatief = over je weekbudget. */
  thisWeek: number
  daysLeftInWeek: number

  /** Je weekbudget, vastgelegd bij het begin van de week. */
  weekBudget: number

  /** Wat je deze week al uitgaf (buiten je plan). */
  spentThisWeek: number

  /** Wat er bij het begin van de week nog vrij was, en over hoeveel dagen dat verdeeld werd. */
  leftAtWeekStart: number
  daysFromWeekStart: number
  daysInWeek: number

  /**
   * Wat er op de laatste dag over is als je niets extra meer uitgeeft. Uitgaven worden bewust
   * niet doorgetrokken: een dure week zegt niets over de volgende.
   */
  forecast: number
  lastDay: number
}

/** Dag 1–7 binnen jouw week (maandag- of zondagstart). */
function weekdayOf(date: Date, weekStart: WeekStart): number {
  return weekStart === 'zondag' ? date.getDay() + 1 : (date.getDay() === 0 ? 7 : date.getDay())
}

/** De eerste dag van deze week, maar nooit vóór de eerste van de maand. */
export function weekStartDate(today = new Date(), weekStart: WeekStart = 'maandag'): Date {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (weekdayOf(today, weekStart) - 1))

  return start.getMonth() === today.getMonth() ? start : new Date(today.getFullYear(), today.getMonth(), 1)
}

/**
 * Weekbudget en verwachting voor de lopende maand.
 * - `free`: vrij te besteden volgens je plan (inkomen − kosten − sparen)
 * - `outsidePlan`: wat je tot nu toe uitgaf buiten je plan
 * - `outsideBeforeWeek`: daarvan, wat je vóór deze week uitgaf
 *
 * Bij het begin van de week wordt wat nog vrij is verdeeld over de resterende dagen van de maand;
 * de dagen van deze week vormen je weekbudget. Wat je deze week uitgeeft, gaat daar volledig af.
 * Geef je minder uit, dan schuift de rest door naar de volgende weken (en omgekeerd).
 */
export function monthPace(free: number, outsidePlan: number, today = new Date(), weekStart: WeekStart = 'maandag', outsideBeforeWeek = outsidePlan): Pace {
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()
  const day = today.getDate()
  const daysLeft = lastDay - day + 1
  const left = free - outsidePlan

  // De week stopt ook aan het einde van de maand.
  const daysLeftInWeek = Math.min(8 - weekdayOf(today, weekStart), daysLeft)

  // Je weekbudget: wat bij het begin van de week vrij was, verdeeld over de dagen tot het einde van de maand.
  const startDay = weekStartDate(today, weekStart).getDate()
  const daysFromWeekStart = lastDay - startDay + 1
  const daysInWeek = Math.min(day + daysLeftInWeek - 1, lastDay) - startDay + 1
  const leftAtWeekStart = free - outsideBeforeWeek
  const weekBudget = leftAtWeekStart > 0 ? (leftAtWeekStart / daysFromWeekStart) * daysInWeek : 0
  const spentThisWeek = Math.max(0, outsidePlan - outsideBeforeWeek)
  const thisWeek = weekBudget - spentThisWeek

  return {
    daysLeft,
    perDay: roundCents(thisWeek > 0 ? thisWeek / daysLeftInWeek : 0),
    thisWeek: roundCents(thisWeek),
    daysLeftInWeek,
    weekBudget: roundCents(weekBudget),
    spentThisWeek: roundCents(spentThisWeek),
    leftAtWeekStart: roundCents(leftAtWeekStart),
    daysFromWeekStart,
    daysInWeek,
    forecast: roundCents(left),
    lastDay,
  }
}
