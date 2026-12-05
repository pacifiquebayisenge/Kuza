import { computed, ref } from 'vue'
import { seasonOf, type Season } from './garden'
import { monthKey } from './months'

/**
 * Het seizoen van de app: volgt de kalender, tenzij je in de instellingen
 * een seizoen kiest om te bekijken (enkel op dit toestel).
 */
export const SEASON_KEY = 'kuza:seizoen'

/** Een vast seizoen, 'uit' (geen seizoensthema) of null (volgens de kalender). */
export type SeasonChoice = Season | 'uit'

function savedSeason(): SeasonChoice | null {
  try {
    const value = localStorage.getItem(SEASON_KEY)

    return value === 'winter' || value === 'lente' || value === 'zomer' || value === 'herfst' || value === 'uit' ? value : null
  }
  catch {
    return null
  }
}

export const seasonOverride = ref<SeasonChoice | null>(typeof window === 'undefined' ? null : savedSeason())

/** Het seizoen van de app, of null als je het seizoensthema uitzette. */
export const season = computed<Season | null>(() => {
  if (seasonOverride.value === 'uit') return null

  return seasonOverride.value ?? seasonOf(monthKey(new Date()))
})

/**
 * Het seizoen in je tuin: volgt altijd de natuur, ook als je het seizoensthema van de app uitzette.
 * Kies je een seizoen om te bekijken, dan volgt de tuin dat.
 */
export const gardenSeason = computed<Season>(() => {
  const choice = seasonOverride.value

  return choice && choice !== 'uit' ? choice : seasonOf(monthKey(new Date()))
})

export function previewSeason(value: SeasonChoice | null) {
  seasonOverride.value = value

  try {
    if (value) localStorage.setItem(SEASON_KEY, value)
    else localStorage.removeItem(SEASON_KEY)
  }
  catch {
    // Geen opslag: dan geldt het tot je de app sluit.
  }
}

/* ---------- Slaapstand ---------- */

/** Tussen 23 u en 6 u slaapt je plantje. */
export function isNight(date = new Date()): boolean {
  const hour = date.getHours()

  return hour >= 23 || hour < 6
}

/** Om de slaapstand overdag te bekijken (niet bewaard). */
export const sleepPreview = ref(false)

const now = ref(new Date())

if (typeof window !== 'undefined') setInterval(() => (now.value = new Date()), 60_000)

export const sleeping = computed(() => sleepPreview.value || isNight(now.value))
