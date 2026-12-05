import { computed, ref } from 'vue'
import { seasonOf, type Season } from './garden'
import { monthKey } from './months'

/**
 * Het seizoen van de app: volgt de kalender, tenzij je in de instellingen
 * een seizoen kiest om te bekijken (enkel op dit toestel).
 */
export const SEASON_KEY = 'kuza:seizoen'

/** Geen seizoensthema ('uit', de standaard), volgens de kalender, of een vast seizoen om te bekijken. */
export type SeasonChoice = 'uit' | 'kalender' | Season

const choices: SeasonChoice[] = ['uit', 'kalender', 'winter', 'lente', 'zomer', 'herfst']

function savedSeason(): SeasonChoice {
  try {
    const value = localStorage.getItem(SEASON_KEY) as SeasonChoice | null

    return value && choices.includes(value) ? value : 'uit'
  }
  catch {
    return 'uit'
  }
}

export const seasonOverride = ref<SeasonChoice>(typeof window === 'undefined' ? 'uit' : savedSeason())

/** Het seizoen van de app, of null als het seizoensthema uit staat. */
export const season = computed<Season | null>(() => {
  if (seasonOverride.value === 'uit') return null
  if (seasonOverride.value === 'kalender') return seasonOf(monthKey(new Date()))

  return seasonOverride.value
})

/**
 * Het seizoen in je tuin: volgt altijd de natuur, ook als je het seizoensthema van de app uitzette.
 * Kies je een seizoen om te bekijken, dan volgt de tuin dat.
 */
export const gardenSeason = computed<Season>(() => {
  const choice = seasonOverride.value

  return choice === 'uit' || choice === 'kalender' ? seasonOf(monthKey(new Date())) : choice
})

export function previewSeason(value: SeasonChoice) {
  seasonOverride.value = value

  try {
    if (value === 'uit') localStorage.removeItem(SEASON_KEY)
    else localStorage.setItem(SEASON_KEY, value)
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
