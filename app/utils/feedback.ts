import { reactive } from 'vue'

export type FeedbackKind = 'tap' | 'confirm' | 'close' | 'celebrate' | 'munten' | 'water'

/** Voorkeuren, gezet vanuit de instellingen. Trillen staat standaard aan, geluid uit. */
export const feedbackPrefs = reactive({ haptics: true, sound: false })

/** Trilpatronen in milliseconden (aan, uit, aan …). */
export const vibrationPatterns: Record<FeedbackKind, number[]> = {
  tap: [8],
  confirm: [14],
  close: [14, 60, 22],
  celebrate: [12, 50, 12, 50, 30],
  munten: [8, 40, 8, 40, 8],
  water: [10],
}

/** Tonen (Hz) per gebeurtenis: een "plop", twee noten, of een klein stijgend akkoord. */
export const tones: Record<FeedbackKind, number[]> = {
  tap: [660],
  confirm: [587, 880],
  close: [523, 784],
  celebrate: [523, 659, 784, 1047],

  // Een heldere "tingel" van muntjes.
  munten: [1568, 2093, 1760, 2349, 2637],

  // Een zachte "plop" die zakt, als een druppel in de pot.
  water: [880, 660, 494],
}

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
}

/*
 * iPhone kent geen navigator.vibrate. Wel geeft iOS 18+ een korte "tik" als je een
 * schakelaar (<input type="checkbox" switch>) omzet. We houden er één onzichtbaar bij.
 */
let iosSwitch: HTMLLabelElement | null = null

function iosTick() {
  if (typeof document === 'undefined') return

  if (!iosSwitch) {
    iosSwitch = document.createElement('label')
    iosSwitch.setAttribute('aria-hidden', 'true')
    iosSwitch.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden;left:-10px;top:-10px'
    const input = document.createElement('input')

    input.type = 'checkbox'
    input.setAttribute('switch', '')
    input.tabIndex = -1
    iosSwitch.appendChild(input)
    document.body.appendChild(iosSwitch)
  }

  iosSwitch.click()
}

function vibrate(kind: FeedbackKind) {
  const pattern = vibrationPatterns[kind]

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(pattern)

    return
  }

  // Op iOS: één tik per "aan"-stuk van het patroon.
  pattern.forEach((_, i) => {
    if (i % 2 === 0) setTimeout(iosTick, pattern.slice(0, i).reduce((a, b) => a + b, 0))
  })
}

let audio: AudioContext | null = null

function play(kind: FeedbackKind) {
  const Context = typeof window === 'undefined' ? undefined : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)

  if (!Context) return
  audio ??= new Context()
  if (audio.state === 'suspended') void audio.resume()
  const start = audio.currentTime + 0.01

  tones[kind].forEach((frequency, i) => {
    const osc = audio!.createOscillator()
    const gain = audio!.createGain()
    const at = start + i * 0.09

    osc.type = 'sine'
    osc.frequency.setValueAtTime(frequency, at)

    // Zacht in en uit, zodat het een "plop" is en geen piep.
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(0.12, at + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.22)
    osc.connect(gain).connect(audio!.destination)
    osc.start(at)
    osc.stop(at + 0.25)
  })
}

/** Laat de app voelbaar en hoorbaar reageren, volgens je instellingen. Doet niets buiten de browser. */
export function feedback(kind: FeedbackKind): void {
  if (typeof window === 'undefined') return

  try {
    // "Beweging beperken" op je toestel: geen trillingen.
    if (feedbackPrefs.haptics && !reducedMotion()) vibrate(kind)
    if (feedbackPrefs.sound) play(kind)
  }
  catch {
    // Feedback is een extraatje: nooit de app laten haperen.
  }
}
