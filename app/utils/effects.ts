import { reactive } from 'vue'

/** Kleine feestjes over het hele scherm. */
export type EffectKind = 'munten' | 'blaadjes' | 'confetti' | 'sneeuw' | 'eitjes'

export interface EffectPiece {
  left: number
  delay: number
  duration: number
  size: number
  rotate: number
  drift: number
  color: string
}

export interface Effect {
  id: number
  kind: EffectKind
  pieces: EffectPiece[]

  /** Hoelang het effect duurt, in ms (voor het opruimen). */
  lasts: number
}

const colors: Record<EffectKind, string[]> = {
  munten: ['#ffd77a', '#f2c45a', '#ffe39a'],
  blaadjes: ['#9fdcbf', '#c8f0dd', '#6fbf98', '#b8ecd2'],
  confetti: ['#cbb5f0', '#9fdcbf', '#ffc2ab', '#ffe39a', '#a9cdf2', '#f3b0b8'],
  sneeuw: ['#ffffff'],
  eitjes: ['#f3b0b8', '#cbb5f0', '#a9cdf2', '#ffe39a', '#9fdcbf'],
}

/** Hoeveel stukjes en hoe traag: sneeuw dwarrelt rustig, munten regenen snel. */
const settings: Record<EffectKind, { count: number, duration: [number, number], size: [number, number] }> = {
  munten: { count: 26, duration: [1400, 2200], size: [16, 26] },
  blaadjes: { count: 30, duration: [2200, 3400], size: [12, 20] },
  confetti: { count: 60, duration: [1800, 3000], size: [7, 12] },
  sneeuw: { count: 50, duration: [4500, 7000], size: [5, 11] },
  eitjes: { count: 16, duration: [1800, 2600], size: [20, 30] },
}

export const effects = reactive<Effect[]>([])

let nextId = 0

function reducedMotion(): boolean {
  return typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
}

/** Een willekeurig getal tussen a en b. */
const between = (a: number, b: number) => a + Math.random() * (b - a)

/** Laat iets over het scherm regenen. Doet niets voor wie minder beweging wil. */
export function burst(kind: EffectKind) {
  if (reducedMotion()) return
  const { count, duration, size } = settings[kind]
  const palette = colors[kind]

  const pieces = Array.from({ length: count }, (_, i) => ({
    left: between(0, 100),
    delay: between(0, kind === 'sneeuw' ? 2500 : 600),
    duration: between(...duration),
    size: between(...size),
    rotate: between(-360, 360),
    drift: between(-60, 60),
    color: palette[i % palette.length]!,
  }))

  const lasts = Math.max(...pieces.map(p => p.delay + p.duration)) + 100
  const id = nextId++

  effects.push({ id, kind, pieces, lasts })

  setTimeout(() => {
    const index = effects.findIndex(e => e.id === id)

    if (index >= 0) effects.splice(index, 1)
  }, lasts)
}

/* ---------- Feestdagen ---------- */

/** Paaszondag (gregoriaans, algoritme van Meeus/Jones/Butcher). */
export function easterSunday(year: number): string {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1

  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/** Welk feestje er vandaag hoort: sneeuw met Kerstmis, confetti op Nieuwjaar, eitjes met Pasen. */
export function holidayEffect(day: string): EffectKind | null {
  const monthDay = day.slice(5)

  if (monthDay >= '12-24' && monthDay <= '12-26') return 'sneeuw'
  if (monthDay === '01-01') return 'confetti'

  const easter = easterSunday(Number(day.slice(0, 4)))
  const [y, m, d] = easter.split('-').map(Number) as [number, number, number]
  const monday = new Date(y, m - 1, d + 1)
  const easterMonday = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`

  if (day === easter || day === easterMonday) return 'eitjes'

  return null
}
